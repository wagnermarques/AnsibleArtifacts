//! Runs `ansible-playbook` for the UI: streams stdout/stderr as Tauri events,
//! hands secrets over through 0600 files (never argv), supports cancel.

use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap};
use std::fs::{self, OpenOptions};
use std::io::{BufRead, BufReader, Read, Write};
use std::os::unix::fs::OpenOptionsExt;
use std::os::unix::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, Copy, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum Mode {
    /// `--syntax-check`
    Syntax,
    /// `--check --diff` (dry run)
    Check,
    Run,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RunRequest {
    pub file: String,
    pub mode: Mode,
    /// Answers to vars_prompt and changed play vars, sent as `-e @file`.
    #[serde(default)]
    pub vars: BTreeMap<String, serde_json::Value>,
    /// sudo password, sent as `--become-password-file`.
    #[serde(default)]
    pub become_password: Option<String>,
    #[serde(default)]
    pub verbosity: u8,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct OutputEvent<'a> {
    run_id: u64,
    stream: &'a str,
    line: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct FinishedEvent {
    run_id: u64,
    code: Option<i32>,
    cancelled: bool,
}

#[derive(Default)]
pub struct Runs {
    next: AtomicU64,
    /// run id → process group id (the child's pid).
    active: Mutex<HashMap<u64, i32>>,
    cancelled: Mutex<Vec<u64>>,
}

/// Secret files live in `$XDG_RUNTIME_DIR` (a per-user tmpfs) when there is
/// one; they are created with mode 0600 and removed when the run ends.
fn secrets_dir() -> PathBuf {
    std::env::var_os("XDG_RUNTIME_DIR")
        .map(PathBuf::from)
        .filter(|p| p.is_dir())
        .unwrap_or_else(std::env::temp_dir)
}

fn write_secret(path: &Path, bytes: &[u8]) -> Result<(), String> {
    let mut f = OpenOptions::new()
        .write(true)
        .create_new(true)
        .mode(0o600)
        .open(path)
        .map_err(|e| format!("cannot create {}: {e}", path.display()))?;
    f.write_all(bytes).map_err(|e| e.to_string())
}

/// Builds the argv (without the program) for a request. Pure, so it is tested.
pub fn build_args(
    req: &RunRequest,
    vars_file: Option<&Path>,
    become_file: Option<&Path>,
) -> Vec<String> {
    let mut args = vec![format!("playbooks/{}", req.file)];
    match req.mode {
        Mode::Syntax => args.push("--syntax-check".into()),
        Mode::Check => {
            args.push("--check".into());
            args.push("--diff".into());
        }
        Mode::Run => {}
    }
    if let Some(p) = vars_file {
        args.push("-e".into());
        args.push(format!("@{}", p.display()));
    }
    if let Some(p) = become_file {
        args.push("--become-password-file".into());
        args.push(p.display().to_string());
    }
    let v = req.verbosity.min(4);
    if v > 0 {
        args.push(format!("-{}", "v".repeat(v as usize)));
    }
    args
}

pub fn start(app: AppHandle, runs: Arc<Runs>, repo_root: &Path, req: RunRequest) -> Result<u64, String> {
    let run_id = runs.next.fetch_add(1, Ordering::SeqCst) + 1;
    let pid_tag = std::process::id();
    let dir = secrets_dir();

    let mut temp_files: Vec<PathBuf> = vec![];
    let vars_file = if req.vars.is_empty() || req.mode == Mode::Syntax {
        None
    } else {
        let p = dir.join(format!("fzl-ansible-gui-{pid_tag}-{run_id}-vars.json"));
        let json = serde_json::to_vec(&req.vars).map_err(|e| e.to_string())?;
        write_secret(&p, &json)?;
        temp_files.push(p.clone());
        Some(p)
    };
    let become_file = match req.become_password.as_deref() {
        Some(pw) if !pw.is_empty() && req.mode != Mode::Syntax => {
            let p = dir.join(format!("fzl-ansible-gui-{pid_tag}-{run_id}-become"));
            if let Err(e) = write_secret(&p, pw.as_bytes()) {
                cleanup(&temp_files);
                return Err(e);
            }
            temp_files.push(p.clone());
            Some(p)
        }
        _ => None,
    };

    let args = build_args(&req, vars_file.as_deref(), become_file.as_deref());
    let mut cmd = Command::new("ansible-playbook");
    cmd.args(&args)
        .current_dir(repo_root)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .env("ANSIBLE_NOCOLOR", "1")
        .env("ANSIBLE_FORCE_COLOR", "0")
        .env("PYTHONUNBUFFERED", "1")
        // Own process group, so cancel stops ansible and everything it forked.
        .process_group(0);

    let mut child = match cmd.spawn() {
        Ok(c) => c,
        Err(e) => {
            cleanup(&temp_files);
            return Err(format!("cannot start ansible-playbook: {e}"));
        }
    };
    let pid = child.id() as i32;
    runs.active.lock().unwrap().insert(run_id, pid);

    let _ = app.emit(
        "run-output",
        OutputEvent { run_id, stream: "meta", line: format!("$ ansible-playbook {}", args.join(" ")) },
    );

    let readers: Vec<_> = [
        ("stdout", child.stdout.take().map(|s| Box::new(s) as Box<dyn Read + Send>)),
        ("stderr", child.stderr.take().map(|s| Box::new(s) as Box<dyn Read + Send>)),
    ]
    .into_iter()
    .filter_map(|(name, pipe)| pipe.map(|p| (name, p)))
    .map(|(name, pipe)| {
        let app = app.clone();
        thread::spawn(move || {
            for line in BufReader::new(pipe).lines() {
                let Ok(line) = line else { break };
                let _ = app.emit("run-output", OutputEvent { run_id, stream: name, line });
            }
        })
    })
    .collect();

    thread::spawn(move || {
        let status = child.wait();
        for r in readers {
            let _ = r.join();
        }
        cleanup(&temp_files);
        runs.active.lock().unwrap().remove(&run_id);
        let cancelled = {
            let mut c = runs.cancelled.lock().unwrap();
            let was = c.contains(&run_id);
            c.retain(|id| *id != run_id);
            was
        };
        let code = status.ok().and_then(|s| s.code());
        let _ = app.emit("run-finished", FinishedEvent { run_id, code, cancelled });
    });

    Ok(run_id)
}

pub fn cancel(runs: &Runs, run_id: u64) -> Result<(), String> {
    let pid = runs
        .active
        .lock()
        .unwrap()
        .get(&run_id)
        .copied()
        .ok_or_else(|| format!("run {run_id} is not active"))?;
    runs.cancelled.lock().unwrap().push(run_id);
    // SAFETY: plain syscall; a negative pid targets the process group we created.
    let rc = unsafe { libc::kill(-pid, libc::SIGTERM) };
    if rc != 0 {
        return Err(format!("kill failed: {}", std::io::Error::last_os_error()));
    }
    Ok(())
}

fn cleanup(files: &[PathBuf]) {
    for f in files {
        let _ = fs::remove_file(f);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn req(mode: Mode) -> RunRequest {
        RunRequest { file: "x.yml".into(), mode, vars: BTreeMap::new(), become_password: None, verbosity: 0 }
    }

    #[test]
    fn args_per_mode() {
        assert_eq!(build_args(&req(Mode::Run), None, None), vec!["playbooks/x.yml"]);
        assert_eq!(build_args(&req(Mode::Syntax), None, None), vec!["playbooks/x.yml", "--syntax-check"]);
        assert_eq!(build_args(&req(Mode::Check), None, None), vec!["playbooks/x.yml", "--check", "--diff"]);
    }

    #[test]
    fn secrets_are_files_not_values() {
        let mut r = req(Mode::Run);
        r.verbosity = 9;
        let args = build_args(&r, Some(Path::new("/run/v.json")), Some(Path::new("/run/b")));
        assert_eq!(
            args,
            vec!["playbooks/x.yml", "-e", "@/run/v.json", "--become-password-file", "/run/b", "-vvvv"]
        );
    }

    #[test]
    fn secret_file_is_0600_and_exclusive() {
        use std::os::unix::fs::PermissionsExt;
        let p = std::env::temp_dir().join(format!("fzl-gui-test-{}", std::process::id()));
        let _ = fs::remove_file(&p);
        write_secret(&p, b"pw").unwrap();
        assert_eq!(fs::metadata(&p).unwrap().permissions().mode() & 0o777, 0o600);
        assert!(write_secret(&p, b"again").is_err(), "must not overwrite");
        fs::remove_file(&p).unwrap();
    }
}
