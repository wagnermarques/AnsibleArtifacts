# Feature: Ansible GUI (Tauri + fzl-fund-ui appshell)

## Goal

A desktop GUI (`fzl-ansible-gui`) to browse, check and run the playbooks of this
repository without remembering file names or answering terminal prompts. Each
playbook's `vars_prompt` becomes a form, output is streamed live, and the look
follows the FZL family of apps by reusing the
[`fzl-fund-ui`](https://github.com/wagnermarques/fzl-fund-ui) Lit appshell.

## Scope

**In (MVP):**
- Tauri 2 app in `gui/`: Rust backend + Lit/Vite frontend.
- `fzl-fund-ui` consumed as a **git submodule** at `gui/vendor/fzl-fund-ui`,
  wired through **npm workspaces** + the appshell Vite preset (the consumption
  model documented in the appshell roadmap, item A1).
- Playbook catalogue grouped by filename prefix (`desktop-*`, `devmachine-*`,
  `ia-harness-*`, `virtualization-*`, …) with search.
- Form generated from `vars_prompt` (defaults, `private` → password field).
- Actions: **Syntax check** (`--syntax-check`) and **Run**, with live output and
  **Cancel**.
- sudo password for `become` playbooks, handed to Ansible through a 0600 file in
  `$XDG_RUNTIME_DIR` (never on the command line), deleted after the run.
- Answers to prompts passed as `-e @<0600 json file>` (not visible in `ps`).

**Out (later):**
- Vault password support, inventory/host selection (everything runs on localhost
  today), run history, structured per-task view (JSON callback), packaging
  (rpm/AppImage).

## Architecture

```
gui/
├── package.json            # npm workspaces → vendor/fzl-fund-ui/{appshell-lit,webcomponents-*,packages/*}
├── vite.config.js          # appshellConfig() preset + Tauri dev-server settings
├── appshell.config.js      # app values (title, a11y, features off)
├── index.html
├── src/                    # Lit views: catalogue, playbook page, run console
├── src-tauri/              # Rust: list_playbooks, run_playbook, cancel_run, repo_info
└── vendor/fzl-fund-ui/     # git submodule (never edited here)
```

Rust ⇄ UI: `invoke()` for commands, Tauri events `run-output` / `run-finished`
for streaming.

## Task Breakdown

| # | Task | Justification | Status |
|---|------|---------------|--------|
| 1 | Feature document | Required by the project workflow; records decisions (Tauri, submodule) | ✅ |
| 2 | Add `fzl-fund-ui` submodule at `gui/vendor/fzl-fund-ui` | User decision (option A): pinned, updatable appshell without copying code | ✅ |
| 3 | `gui/package.json` with npm workspaces + build of `@fzl/webcomponents-lit` | The appshell imports `@fzl/webcomponents-lit` from its `dist/`, and all packages must share one `node_modules` to avoid two copies of Lit | ✅ |
| 4 | Vite config with appshell preset; `appshell.config.js` with web-only features off | Preset provides required build constants and virtual modules; auth/analytics/push/WebRTC make no sense in a local desktop tool | ✅ |
| 5 | Rust backend: playbook discovery + `vars_prompt` parsing | The form must be generated from the playbooks themselves so no playbook needs changes | ✅ |
| 6 | Rust backend: run / syntax-check / cancel with streamed output, secrets via 0600 files | Core function; secrets must not leak through the process list | ✅ |
| 7 | Frontend views (catalogue, playbook form, console) | User-facing part of the MVP | ✅ |
| 8 | Build + smoke test (`cargo test`, `vite build`, `tauri build --no-bundle`) | Verify it compiles and parses all real playbooks | ✅ |
| 9 | Launcher `fzl-ansible-gui` + install playbook | Follows the FZL launch pattern (AGENTS.md) | ✅ |
| 10 | `.gitignore` entries (node_modules, target, dist, icon exception) | Keep build output out of git; repo ignores `*.png` but Tauri needs its icons | ✅ |

## What Was Done

### Tasks 2–7 — submodule, workspaces, Vite preset, Rust backend, frontend (2026-12-06)
- Submodule `gui/vendor/fzl-fund-ui` added (`.gitmodules`).
- `gui/package.json` (npm workspaces, `build:deps`, `app:dev`, `app:build`),
  `gui/vite.config.js`, `gui/appshell.config.js`, `gui/index.html`.
- Rust: `gui/src-tauri/src/main.rs` (commands `repo_info`, `list_playbooks`,
  `read_playbook`, `run_playbook`, `cancel_run`; repo root from
  `$FZL_ANSIBLE_REPO` or the build checkout), `playbooks.rs` (discovery,
  `vars_prompt`/`become` parsing, path validation), `runner.rs` (run /
  syntax-check / cancel, streamed events, secrets in 0600 files).
- Frontend: `gui/src/{main,api,run-store,locales}.js`,
  `gui/src/views/{catalog-view,playbook-view,run-console}.js`.

### Task 8 — build + smoke test (2026-12-07)
- `cargo test` (in `gui/src-tauri`): **7 passed, 0 failed** (playbook parsing,
  path rejection, listing of the real `playbooks/`, args per mode, secret files
  0600 + exclusive, secrets passed as files not values).
- `npm run app:build`: `@fzl/webcomponents-lit` + `vite build` + `tauri build
  --no-bundle` OK → `gui/src-tauri/target/release/fzl-ansible-gui` (8.7 MB).
- Startup smoke test: `FZL_ANSIBLE_REPO=$PWD timeout 8 …/fzl-ansible-gui` →
  exit 124 (still running after 8 s, no panic).
- Note: Vite warns the main chunk is ~600 kB, and the appshell's
  invites/WebRTC views are still bundled even with those features off. Harmless
  for a desktop app; possible later cleanup.

### Task 9 — launcher + install playbook (2026-12-07)
- New role `roles/fzl_ansible_gui/`: dnf build deps (Fedora), submodule init,
  `npm ci` + `npm run app:build` (only when not installed or
  `fzl_ansible_gui_force_rebuild=true`, so re-runs are idempotent), binary
  copied to `/usr/local/libexec/fzl-ansible-gui/`, icon, wrappers
  `/usr/local/bin/fzl-ansible-gui` (exports `FZL_ANSIBLE_REPO`) and
  `fzl-ansible-gui-start` (detached), `/usr/share/applications/fzl-ansible-gui.desktop`.
- New playbook `playbooks/fzl-ansible-gui-setup.yml`.
- `ansible-playbook --syntax-check playbooks/fzl-ansible-gui-setup.yml` → OK.
- Not yet run for real (needs `-K` / sudo password).

### Task 10 — .gitignore (2026-12-07)
- Ignored `gui/node_modules/`, `gui/dist/`, `gui/src-tauri/target/`,
  `gui/src-tauri/gen/schemas/`; exception `!gui/src-tauri/icons/*.png`
  because the repo ignores `*.png`.
