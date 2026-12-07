//! Playbook discovery: reads `playbooks/*.yml` and extracts what the UI needs
//! to build a form (vars_prompt, play-level scalar vars, become, description).

use serde::Serialize;
use serde_yaml::Value;
use std::collections::HashMap;
use std::fs;
use std::path::Path;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PromptVar {
    pub name: String,
    pub prompt: String,
    pub default: Option<String>,
    /// Ansible's default for vars_prompt is `private: true`.
    pub private: bool,
    pub confirm: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayVar {
    pub name: String,
    pub default: String,
    /// "string" | "number" | "bool"
    pub kind: String,
    /// The default is a Jinja expression (computed by Ansible).
    pub templated: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Playbook {
    /// File name, e.g. `desktop-rclone-gdrive-setup.yml`; the only identifier
    /// the UI may send back to run something.
    pub file: String,
    pub stem: String,
    pub group: String,
    pub title: String,
    pub description: String,
    pub hosts: Vec<String>,
    pub needs_become: bool,
    pub imports: Vec<String>,
    pub prompts: Vec<PromptVar>,
    pub vars: Vec<PlayVar>,
    pub parse_error: Option<String>,
}

/// Lists the playbooks directory and parses every `*.yml` / `*.yaml` file.
pub fn list(playbooks_dir: &Path) -> Result<Vec<Playbook>, String> {
    let entries = fs::read_dir(playbooks_dir)
        .map_err(|e| format!("cannot read {}: {e}", playbooks_dir.display()))?;

    let mut books: Vec<Playbook> = entries
        .filter_map(Result::ok)
        .filter(|e| e.file_type().map(|t| t.is_file()).unwrap_or(false))
        .filter_map(|e| {
            let file = e.file_name().to_string_lossy().into_owned();
            (file.ends_with(".yml") || file.ends_with(".yaml")).then_some(file)
        })
        .map(|file| {
            let text = fs::read_to_string(playbooks_dir.join(&file)).unwrap_or_default();
            parse(&file, &text)
        })
        .collect();

    // Prefixes used by a single playbook go to "other": a drawer section with
    // one item is noise.
    let mut counts: HashMap<String, usize> = HashMap::new();
    for b in &books {
        *counts.entry(b.group.clone()).or_default() += 1;
    }
    for b in &mut books {
        if counts.get(&b.group).copied().unwrap_or(0) < 2 {
            b.group = "other".into();
        }
    }
    books.sort_by(|a, b| a.group.cmp(&b.group).then(a.stem.cmp(&b.stem)));
    Ok(books)
}

/// Is `file` a plain file name of an existing playbook? Guards every command
/// that runs something: no paths, no `..`, only what `list` would return.
pub fn is_known(playbooks_dir: &Path, file: &str) -> bool {
    !file.is_empty()
        && !file.contains('/')
        && !file.contains('\\')
        && !file.starts_with('.')
        && (file.ends_with(".yml") || file.ends_with(".yaml"))
        && playbooks_dir.join(file).is_file()
}

pub fn group_of(stem: &str) -> String {
    if stem.starts_with("ia-harness") {
        return "ia-harness".into();
    }
    let first = stem.split(['-', '_']).next().unwrap_or(stem);
    match first {
        "desktopmachine" => "desktop".into(),
        "devmachine" | "gamedevmachine" => "devmachine".into(),
        "azure" | "cloud" => "cloud".into(),
        "uml" | "modellingmachine" => "modelling".into(),
        other => other.to_string(),
    }
}

pub fn parse(file: &str, text: &str) -> Playbook {
    let stem = file
        .trim_end_matches(".yml")
        .trim_end_matches(".yaml")
        .to_string();
    let mut book = Playbook {
        file: file.to_string(),
        group: group_of(&stem),
        title: stem.clone(),
        stem,
        description: leading_comment(text),
        hosts: vec![],
        needs_become: mentions_become(text),
        imports: vec![],
        prompts: vec![],
        vars: vec![],
        parse_error: None,
    };

    let plays = match serde_yaml::from_str::<Value>(text) {
        Ok(Value::Sequence(plays)) => plays,
        Ok(_) => {
            book.parse_error = Some("not a list of plays".into());
            return book;
        }
        Err(e) => {
            book.parse_error = Some(e.to_string());
            return book;
        }
    };

    let mut titled = false;
    for play in plays.iter().filter_map(Value::as_mapping) {
        if let Some(imp) = play.get("import_playbook").and_then(Value::as_str) {
            book.imports.push(imp.to_string());
            continue;
        }
        if !titled {
            if let Some(name) = play.get("name").and_then(Value::as_str) {
                book.title = name.to_string();
                titled = true;
            }
        }
        if let Some(hosts) = play.get("hosts") {
            for h in scalar_or_list(hosts) {
                if !book.hosts.contains(&h) {
                    book.hosts.push(h);
                }
            }
        }
        if let Some(prompts) = play.get("vars_prompt").and_then(Value::as_sequence) {
            for p in prompts.iter().filter_map(Value::as_mapping) {
                let Some(name) = p.get("name").and_then(Value::as_str) else { continue };
                if book.prompts.iter().any(|x| x.name == name) {
                    continue;
                }
                book.prompts.push(PromptVar {
                    name: name.to_string(),
                    prompt: p.get("prompt").and_then(Value::as_str).unwrap_or(name).to_string(),
                    default: p.get("default").and_then(scalar_to_string),
                    private: p.get("private").map(truthy).unwrap_or(true),
                    confirm: p.get("confirm").map(truthy).unwrap_or(false),
                });
            }
        }
        if let Some(vars) = play.get("vars").and_then(Value::as_mapping) {
            for (k, v) in vars {
                let Some(name) = k.as_str() else { continue };
                if book.vars.iter().any(|x| x.name == name) || book.prompts.iter().any(|x| x.name == name) {
                    continue;
                }
                let kind = match v {
                    Value::Bool(_) => "bool",
                    Value::Number(_) => "number",
                    Value::String(_) | Value::Null => "string",
                    _ => continue, // lists/maps: use the free-form extra vars box
                };
                let default = scalar_to_string(v).unwrap_or_default();
                book.vars.push(PlayVar {
                    templated: default.contains("{{") || default.contains("{%"),
                    name: name.to_string(),
                    default,
                    kind: kind.into(),
                });
            }
        }
    }
    // Prompt names shadow play vars (Ansible uses the prompt answer).
    let prompt_names: Vec<String> = book.prompts.iter().map(|p| p.name.clone()).collect();
    book.vars.retain(|v| !prompt_names.contains(&v.name));
    book
}

fn scalar_or_list(v: &Value) -> Vec<String> {
    match v {
        Value::Sequence(items) => items.iter().filter_map(scalar_to_string).collect(),
        other => scalar_to_string(other)
            .map(|s| s.split(',').map(|x| x.trim().to_string()).filter(|x| !x.is_empty()).collect())
            .unwrap_or_default(),
    }
}

fn scalar_to_string(v: &Value) -> Option<String> {
    match v {
        Value::String(s) => Some(s.clone()),
        Value::Bool(b) => Some(b.to_string()),
        Value::Number(n) => Some(n.to_string()),
        Value::Null => Some(String::new()),
        _ => None,
    }
}

fn truthy(v: &Value) -> bool {
    match v {
        Value::Bool(b) => *b,
        Value::String(s) => matches!(s.to_ascii_lowercase().as_str(), "yes" | "true" | "on" | "1"),
        Value::Number(n) => n.as_i64().unwrap_or(0) != 0,
        _ => false,
    }
}

/// `become: true|yes` anywhere (play, block or task) means the run may need
/// the sudo password.
fn mentions_become(text: &str) -> bool {
    text.lines().any(|line| {
        let l = line.trim_start().trim_start_matches("- ").trim();
        if l.starts_with('#') {
            return false;
        }
        match l.strip_prefix("become:") {
            Some(rest) => {
                let val = rest.split('#').next().unwrap_or("").trim().to_ascii_lowercase();
                matches!(val.as_str(), "true" | "yes" | "on" | "1")
            }
            None => false,
        }
    })
}

/// The comment block at the top of the file, without banner lines.
fn leading_comment(text: &str) -> String {
    let mut out = Vec::new();
    for line in text.lines() {
        let t = line.trim();
        if t == "---" || t.is_empty() {
            if out.is_empty() {
                continue;
            }
            if t.is_empty() {
                break;
            }
            continue;
        }
        let Some(c) = t.strip_prefix('#') else { break };
        let c = c.trim();
        if c.is_empty() || c.chars().all(|ch| matches!(ch, '=' | '-' | '#' | '*' | '~')) {
            continue;
        }
        out.push(c.to_string());
    }
    out.join("\n")
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    const SAMPLE: &str = r#"---
# ==========
# Sample playbook
# does things
# ==========
- name: Do the thing
  hosts: localhost
  vars_prompt:
    - name: rclone_dir
      prompt: "Enter dir"
      default: "/tmp/x"
      private: false
    - name: secret
      prompt: "Secret?"
  vars:
    plain: hello
    count: 3
    flag: false
    computed: "{{ ansible_facts['env']['HOME'] }}"
    list_var: [a, b]
    rclone_dir: shadowed
  tasks:
    - name: install
      become: yes
      ansible.builtin.debug: msg=hi
"#;

    #[test]
    fn parses_prompts_vars_and_become() {
        let b = parse("desktop-sample.yml", SAMPLE);
        assert!(b.parse_error.is_none(), "{:?}", b.parse_error);
        assert_eq!(b.title, "Do the thing");
        assert_eq!(b.group, "desktop");
        assert_eq!(b.hosts, vec!["localhost"]);
        assert_eq!(b.description, "Sample playbook\ndoes things");
        assert!(b.needs_become);
        assert_eq!(b.prompts.len(), 2);
        assert_eq!(b.prompts[0].default.as_deref(), Some("/tmp/x"));
        assert!(!b.prompts[0].private);
        assert!(b.prompts[1].private, "vars_prompt is private by default");
        let names: Vec<_> = b.vars.iter().map(|v| v.name.as_str()).collect();
        assert_eq!(names, vec!["plain", "count", "flag", "computed"]);
        assert!(b.vars[3].templated);
        assert_eq!(b.vars[1].kind, "number");
    }

    #[test]
    fn become_in_comment_is_ignored() {
        assert!(!mentions_become("# become: true\n- hosts: all\n"));
        assert!(!mentions_become("- hosts: all\n  become: false\n"));
    }

    #[test]
    fn rejects_paths() {
        let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../playbooks");
        assert!(!is_known(&dir, "../ansible.cfg"));
        assert!(!is_known(&dir, "/etc/passwd"));
        assert!(!is_known(&dir, "missing.yml"));
        assert!(is_known(&dir, "desktop-rclone-gdrive-setup.yml"));
    }

    /// Every real playbook of the repository must be listed; parse errors are
    /// reported, not fatal.
    #[test]
    fn lists_repository_playbooks() {
        let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../playbooks");
        let books = list(&dir).expect("list");
        assert!(books.len() > 50, "found {}", books.len());
        let rclone = books.iter().find(|b| b.file == "desktop-rclone-gdrive-setup.yml").unwrap();
        assert_eq!(rclone.prompts.len(), 2);
        for b in books.iter().filter(|b| b.parse_error.is_some()) {
            eprintln!("parse error in {}: {}", b.file, b.parse_error.as_ref().unwrap());
        }
        let mut groups: Vec<_> = books.iter().map(|b| b.group.as_str()).collect();
        groups.dedup();
        eprintln!("groups: {groups:?}");
    }
}
