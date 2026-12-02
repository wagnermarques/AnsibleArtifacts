# Feature: Auto-Configured rclone Directory & `fzl-rclone-mount-and-mirror` Command Suite

- **Status**: Completed
- **Date**: 2026-12-01
- **Author/Agent**: Antigravity Assistant & wgn
- **Target Components**: `playbooks/desktop-rclone-gdrive-setup.yml`, `templates/fzl-rclone-mount-and-mirror.j2`, `README.md`, `~/.local/bin/fzl-rclone-*`, `~/.config/rclone/fzl-*.env`
- **Document Path**: `docs/features/desktop-rclone-gdrive-setup.md`

---

## 1. Goal & Overview

### 1.1 Objective
Enhance `playbooks/desktop-rclone-gdrive-setup.yml` so that immediately after running the playbook, `rclone` and dedicated `fzl-rclone-*` commands automatically operate on the user's chosen `rclone_dir` and `rclone_remote` (`gdrive` by default), eliminating manual configuration steps.

### 1.2 Motivation & Value
Previously, `desktop-rclone-gdrive-setup.yml` installed `rclone` and created `rclone_dir`, but users still had to manually remove `root_folder_id = appDataFolder` from `rclone.conf`, create remote subfolders, and type long `rclone sync`/`rclone mount` commands with paths. Furthermore, running `rclone mount` and `rclone sync` on the exact same directory causes collisions (FUSE mount hides local files and sync loops back onto the remote). Separating `<rclone_dir>/<remote>/mount` and `<rclone_dir>/<remote>/mirror`, persisting the configuration in `~/.config/rclone/fzl-*.env`, and deploying `fzl-rclone-mount-and-mirror` (`fzl-rclone-montar-e-espelhar`) solves this cleanly without requiring `sudo`.

### 1.3 Scope & Acceptance Criteria
- [x] Create `docs/features/desktop-rclone-gdrive-setup.md` following the `feature-lifecycle` workflow.
- [x] Create `templates/fzl-rclone-mount-and-mirror.j2` implementing action dispatch (`mount`, `umount`, `mirror`, `status`, `both`), `--dry-run`, `--copy`, `--remote`, safety checks, and helpful diagnostics.
- [x] Update `playbooks/desktop-rclone-gdrive-setup.yml` to prompt for `rclone_dir` and `rclone_remote`, create `<rclone_dir>/<remote>/{mount,mirror}`, remove `root_folder_id = appDataFolder` safely if present, persist `~/.config/rclone/fzl-*.env`, resolve the active `rclone` binary, and install `~/.local/bin/fzl-rclone-*` launchers.
- [x] Update `README.md` with Section 20 and the Custom Start Commands table entry.
- [x] Verify syntax via `ansible-playbook --syntax-check` and `bash -n` on the rendered template.

---

## 2. Task Breakdown & Justifications

### Task 1: Initialize Feature Lifecycle Document
- **Status**: [x] Completed
- **Justification**: Required by `skills/global/feature-lifecycle/SKILL.md` to define scope, acceptance criteria, and explicit justifications before modifying playbook and template files.
- **Affected Components/Files**:
  - `docs/features/desktop-rclone-gdrive-setup.md`
- **What Was Done**:
  - Created `docs/features/desktop-rclone-gdrive-setup.md` with metadata, objective, acceptance criteria, and justified tasks.

### Task 2: Create `templates/fzl-rclone-mount-and-mirror.j2`
- **Status**: [x] Completed
- **Justification**: Provides an ergonomic, safe FZL CLI wrapper (`fzl-rclone-mount-and-mirror` / `fzl-rclone-montar-e-espelhar` and subcommand symlinks) that reads the user's persisted directory configuration and enforces FUSE/non-empty directory safety checks.
- **Affected Components/Files**:
  - `templates/fzl-rclone-mount-and-mirror.j2`
- **What Was Done**:
  - Created `templates/fzl-rclone-mount-and-mirror.j2` supporting invocation dispatch (`fzl-rclone-mount`, `fzl-rclone-umount`, `fzl-rclone-mirror`, `fzl-rclone-status`, `fzl-rclone-mount-and-mirror`, `fzl-rclone-montar-e-espelhar`), `--dry-run`, `--copy`, `--remote`, `--mount-only`, `--mirror-only`, FUSE availability check, non-empty mount directory protection, and `appDataFolder` warning.

### Task 3: Update `playbooks/desktop-rclone-gdrive-setup.yml`
- **Status**: [x] Completed
- **Justification**: Connects interactive prompts (`rclone_dir`, `rclone_remote`) to automated directory provisioning, `root_folder_id = appDataFolder` remediation, persistent `.env` state, and `~/.local/bin` command deployment while preserving `become: false`.
- **Affected Components/Files**:
  - `playbooks/desktop-rclone-gdrive-setup.yml`
- **What Was Done**:
  - Added interactive `rclone_remote` prompt (default `gdrive`) alongside `rclone_dir` (default `/run/media/wgn/wgn_arqs_ext4/WORKING/HOME/rclone_dirs`).
  - Provisioned `<rclone_dir>/<remote>/`, `<rclone_dir>/<remote>/mount`, `<rclone_dir>/<remote>/mirror`, and `~/.cache/rclone`.
  - Added `rclone_bin` resolution, safe `lineinfile` removal of `root_folder_id = appDataFolder` (with backup), `~/.config/rclone/fzl-*.env` persistence, and `~/.local/bin/fzl-rclone-*` deployment.

### Task 4: Update `README.md` Documentation & Command Table
- **Status**: [x] Completed
- **Justification**: Required by `skills/devops-infra/ansible-playbook-standards/SKILL.md` so users can discover the playbook and all `fzl-rclone-*` commands in the central repository documentation.
- **Affected Components/Files**:
  - `README.md`
- **What Was Done**:
  - Added Section `### 20. Setup rclone & Google Drive Mount/Mirror` under Key Playbooks.
  - Added the **rclone Google Drive** row to the Custom Start Commands (FZL Pattern) table.

### Task 5: Syntax Validation & Template Verification
- **Status**: [x] Completed
- **Justification**: Mandated by `AGENTS.md` rule #3 and ensures both the Ansible playbook and the rendered Jinja2 shell script parse cleanly with zero syntax errors.
- **Affected Components/Files**:
  - `playbooks/desktop-rclone-gdrive-setup.yml`
  - `templates/fzl-rclone-mount-and-mirror.j2`
- **What Was Done**:
  - Ran `jinja2` render + `bash -n` check on `templates/fzl-rclone-mount-and-mirror.j2` (caught and fixed `{#` Jinja2 comment syntax on `${#EXTRA_ARGS[@]}` using `{% raw %}...{% endraw %}`; final check exited with code 0).
  - Ran `ansible-playbook --syntax-check playbooks/desktop-rclone-gdrive-setup.yml` (exited with code 0).

---

## 3. Verification & Validation

### 3.1 Automated Checks
- [x] `ansible-playbook --syntax-check playbooks/desktop-rclone-gdrive-setup.yml` -> Command exited with code 0.
- [x] Rendered Jinja2 template (`templates/fzl-rclone-mount-and-mirror.j2`) passes `bash -n` -> Command exited with code 0.

---

## 4. Summary & Lessons Learned
- Running the Jinja2 + `bash -n` validation caught `${#EXTRA_ARGS[@]}` being parsed as a Jinja2 comment delimiter (`{#`), which was resolved cleanly with `{% raw %}${#EXTRA_ARGS[@]}{% endraw %}`.
- Separating `<rclone_dir>/<remote>/mount` and `<rclone_dir>/<remote>/mirror` prevents FUSE mount occlusion and `rclone sync` self-recursion while keeping everything automatically pre-configured via `~/.config/rclone/fzl-default.env`.
