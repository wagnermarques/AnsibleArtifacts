// Prevents an extra console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod playbooks;
mod runner;

use serde::Serialize;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Arc;
use tauri::{AppHandle, State};

struct AppState {
    repo_root: PathBuf,
    runs: Arc<runner::Runs>,
}

impl AppState {
    fn playbooks_dir(&self) -> PathBuf {
        self.repo_root.join("playbooks")
    }
}

/// Repository root: `$FZL_ANSIBLE_REPO`, else the checkout this binary was
/// built from (`gui/src-tauri/../..`).
fn resolve_repo_root() -> PathBuf {
    let candidates = [
        std::env::var_os("FZL_ANSIBLE_REPO").map(PathBuf::from),
        Some(Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")),
    ];
    for c in candidates.into_iter().flatten() {
        if c.join("playbooks").is_dir() {
            return c.canonicalize().unwrap_or(c);
        }
    }
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct RepoInfo {
    root: String,
    ansible_version: Option<String>,
}

#[tauri::command]
fn repo_info(state: State<'_, AppState>) -> RepoInfo {
    let ansible_version = Command::new("ansible-playbook")
        .arg("--version")
        .output()
        .ok()
        .and_then(|o| String::from_utf8(o.stdout).ok())
        .and_then(|s| s.lines().next().map(str::to_string));
    RepoInfo { root: state.repo_root.display().to_string(), ansible_version }
}

#[tauri::command]
fn list_playbooks(state: State<'_, AppState>) -> Result<Vec<playbooks::Playbook>, String> {
    playbooks::list(&state.playbooks_dir())
}

#[tauri::command]
fn read_playbook(state: State<'_, AppState>, file: String) -> Result<String, String> {
    let dir = state.playbooks_dir();
    if !playbooks::is_known(&dir, &file) {
        return Err(format!("unknown playbook: {file}"));
    }
    std::fs::read_to_string(dir.join(&file)).map_err(|e| e.to_string())
}

#[tauri::command]
fn run_playbook(
    app: AppHandle,
    state: State<'_, AppState>,
    request: runner::RunRequest,
) -> Result<u64, String> {
    if !playbooks::is_known(&state.playbooks_dir(), &request.file) {
        return Err(format!("unknown playbook: {}", request.file));
    }
    runner::start(app, state.runs.clone(), &state.repo_root, request)
}

#[tauri::command]
fn cancel_run(state: State<'_, AppState>, run_id: u64) -> Result<(), String> {
    runner::cancel(&state.runs, run_id)
}

fn main() {
    tauri::Builder::default()
        .manage(AppState { repo_root: resolve_repo_root(), runs: Arc::default() })
        .invoke_handler(tauri::generate_handler![
            repo_info,
            list_playbooks,
            read_playbook,
            run_playbook,
            cancel_run
        ])
        .run(tauri::generate_context!())
        .expect("error while running fzl-ansible-gui");
}
