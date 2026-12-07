# Feature: Modular AI Harness Architecture (`ia-harness-*` & `fzl-<harness>--<action>`)

- **Status**: Completed
- **Date**: 2026-12-02
- **Author/Agent**: Antigravity Assistant & wgn
- **Target Components**: `harness-artifacts/`, `roles/ia_harness_*`, `playbooks/ia-harness-*.yml`, `/usr/local/bin/fzl-<harness>--<action>`, `scripts/verify-ia-harnesses.sh`, `README.md`
- **Document Path**: `docs/features/ia-harness-architecture.md`

---

## 1. Goal & Overview

### 1.1 Objective
Reorganize all AI agent, IDE, CLI, local LLM, memory, and proxy automation in `AnsibleArtifacts` around a unified **AI Harness** architecture:
- **Uniform Playbooks**: `playbooks/ia-harness-<name>-<action>.yml` (`install`, `update`, `configure`, `doctor`) plus master orchestrator `playbooks/ia-harness-setup.yml` and utility playbooks (`ia-harness-mcp-install.yml`, `ia-harness-skills-sync.yml`, `ia-harness-backup-setup.yml`, `ia-harness-desktop-apps-install.yml`).
- **Double-Dash FZL Commands**: `/usr/local/bin/fzl-<harness>` hub dispatcher and `fzl-<harness>--{run,start,stop,status,doctor,update,sync-machine,init-project,skills,mcp,logs}` symlinks.
- **Canonical Dual-Scope Artifact Store (`harness-artifacts/`)**:
  - `harness-artifacts/machine/`: Global rules, 3-tier permission policies, MCP server catalog, LLM provider profiles, and machine-scoped `SKILL.md` skills compiled into each harness's native configuration format.
  - `harness-artifacts/projects/`: Project-scoped rule/skill packs (`_base`, `fzlbpms`, `ansible-artifacts`, ...) materialized on demand into any repository via `fzl-<harness>--init-project`.
- **Cross-Distro Portability**: Full portability across **Fedora (`RedHat`)**, **Debian / Ubuntu (`Debian`)**, and **Alpine (`Alpine`)** (handling `dnf`/`apt`/`apk`, `bash` and `gcompat` prerequisites, `systemd`/`openrc`/container init abstraction, and graceful skips for desktop/glibc-only apps on Alpine).

### 1.2 Motivation & Value
Previously, AI setup was scattered across a monolithic `devmachine_install_ai_tools` role and ad-hoc playbooks (`iamachine-setup.yml`, `setup-agent-skills.yml`, `devmachine-configure-ai-agents-mcp.yml`, etc.), making per-harness maintenance, onboarding new harnesses (`hermes`, `codex`, `copilot`), Alpine portability, and distinguishing machine-wide vs project-scoped artifacts difficult.

### 1.3 Scope & Acceptance Criteria
- [x] Phase 0: Document architecture, naming contract, dual-scope artifact model, and OS portability matrix.
- [x] Phase 1: Build `harness-artifacts/{machine,projects}/` and `roles/ia_harness_common/` (OS-family vars, package/service abstraction, `.env` loader, generic `fzl-harness-dispatcher.sh.j2`, bash completion).
- [x] Phase 2: Build and syntax/template-verify pilot harnesses **`hermes`** and **`claude`** (`install`, `update`, `configure`, `doctor`).
- [x] Phase 3: Roll out **`antigravity`**, **`copilot`**, **`codex`**, **`aider`**, **`gemini`**, **`opencode`**, **`ollama`**, **`ai-memory`**, **`pitia`**, plus utility playbooks (`mcp`, `skills`, `backup`, `desktop-apps`).
- [x] Phase 4: Build master `playbooks/ia-harness-setup.yml`, remove replaced legacy playbooks (no backwards compatibility needed), update `README.md`, and pass `scripts/verify-ia-harnesses.sh` across all playbooks, templates, and dispatcher integration tests.

---

## 2. Architecture Specification

### 2.1 Playbook Naming Contract
Every AI playbook uses the uniform `ia-harness-` prefix for effortless shell/CLI tab-completion:
- Per-harness lifecycle: `playbooks/ia-harness-<harness>-{install,update,configure,doctor}.yml`
- Shared providers/services: `playbooks/ia-harness-{ollama,ai-memory,pitia}-*.yml`
- Utilities: `playbooks/ia-harness-{mcp-install,skills-sync,backup-setup,desktop-apps-install}.yml`
- Master orchestrator: `playbooks/ia-harness-setup.yml`

### 2.2 Double-Dash CLI Contract (`fzl-<harness>--<action>`)
Each harness installs `/usr/local/bin/fzl-<harness>` plus symlinks:
- `fzl-<harness>` -> `run` (for CLIs) or `start` (for GUI/service harnesses)
- `fzl-<harness>--run`, `--start`, `--stop`, `--status`, `--doctor`, `--update`, `--sync-machine`, `--init-project`, `--skills`, `--mcp`, `--logs`

### 2.3 Dual-Scope Artifact Model (`harness-artifacts/`)
- **Machine scope (`harness-artifacts/machine/`)**: Applied globally by `ia-harness-<name>-configure.yml` and `fzl-<name>--sync-machine`.
- **Project scope (`harness-artifacts/projects/<pack>/`)**: Applied locally into `$PWD` by `fzl-<name>--init-project [profile|--list]`, mapping rules and skills directly into each harness's native project locations (e.g., `./CLAUDE.md` + `./.claude/skills/`, `./AGENTS.md` + `./.agents/skills/`, `./.github/copilot-instructions.md` + `./.github/skills/`, etc.).

### 2.4 OS Portability Matrix

| Aspect                      | Fedora (`RedHat`)              | Debian / Ubuntu (`Debian`)     | Alpine (`Alpine`)                                    |
|:----------------------------|:-------------------------------|:-------------------------------|:-----------------------------------------------------|
| Package Manager             | `dnf`                          | `apt` (`update_cache: yes`)    | `apk update` + `package` (`musl`, `gcompat`, `bash`) |
| Init / Services             | `systemd` (`systemctl --user`) | `systemd` (`systemctl --user`) | `openrc` / container `nohup` background fallback     |
| Node / Python CLIs          | Native/NPM/Venv                | Native/NPM/Venv                | NPM + Venv (`libstdc++`, `gcompat`)                  |
| Desktop GUIs / Native glibc | Full support                   | Full support                   | Graceful skip with notice / npm fallback (`claude`)  |

---

## 3. Task Breakdown & Justifications

### Task 1 (Phase 0): Write Architecture Spec and Feature Lifecycle Doc
- **Status**: [x] Completed
- **Justification**: Enforces `feature-lifecycle` discipline before structural refactoring across dozens of roles and playbooks.
- **Affected Components/Files**: `docs/features/ia-harness-architecture.md`
- **What Was Done**:
  - Documented naming contracts, dual-scope artifact design, OS portability matrix, and 5-phase breakdown.

### Task 2 (Phase 1): Build Shared Foundation (`harness-artifacts/` & `roles/ia_harness_common/`)
- **Status**: [x] Completed
- **Justification**: Centralizing OS portability, secret resolution, canonical artifacts, and the double-dash CLI dispatcher prevents code duplication across 11 harness/provider roles.
- **Affected Components/Files**: `harness-artifacts/`, `roles/ia_harness_common/`
- **What Was Done**:
  - Created dual-scope `harness-artifacts/{machine,projects}/` store (`core-rules.md`, `policy.yml`, `servers.yml`, `providers.yml`, machine skills, and `_base`/`fzlbpms`/`ansible-artifacts` project packs).
  - Created `roles/ia_harness_common` with `RedHat`/`Debian`/`Alpine` vars, `getent` home resolution, portable `package` prerequisites, `.env` secret extraction (`no_log: true`), reusable `install_dispatcher.yml`, double-dash `fzl-harness-dispatcher.sh.j2`, and `fzl-ia-harness-completion.bash.j2`.

### Task 3 (Phase 2): Build & Verify Pilot Harnesses (`hermes` + `claude`)
- **Status**: [x] Completed
- **Justification**: Validating one brand-new harness (`hermes`) and one existing native/npm harness (`claude`) end-to-end proves the role structure, artifact compiler, and dispatcher before scaling out.
- **Affected Components/Files**: `roles/ia_harness_hermes/`, `roles/ia_harness_claude/`, `playbooks/ia-harness-{hermes,claude}-*.yml`
- **What Was Done**:
  - Created `roles/ia_harness_hermes` and `playbooks/ia-harness-hermes-{install,update,configure,doctor}.yml` (official installer, `hermes update`, `~/.hermes/skills/`, `USER.md`, `config.yaml`, `fzl-hermes--*`).
  - Created `roles/ia_harness_claude` and `playbooks/ia-harness-claude-{install,update,configure,doctor}.yml` (native installer + Alpine npm fallback, `CLAUDE.md`, `~/.claude/skills/`, `settings.json` 3-tier permissions merge, `~/.claude.json` MCP merge, `fzl-claude--*`).
  - Verified all 8 pilot playbooks via `ansible-playbook --syntax-check`, dispatcher `bash -n`, Hermes YAML validation, and Claude JSON validation (`PILOT VERIFICATION PASSED`).

### Task 4 (Phase 3): Roll Out Remaining Harnesses, Providers & Utilities
- **Status**: [x] Completed
- **Justification**: Brings `antigravity`, `copilot`, `codex`, `aider`, `gemini`, `opencode`, `ollama`, `ai-memory`, `pitia`, `mcp`, `skills`, `backup`, and `desktop-apps` under the uniform architecture.
- **Affected Components/Files**: `roles/ia_harness_*/`, `playbooks/ia-harness-*.yml`, `templates/fzl-ai-backup.j2`
- **What Was Done**:
  - Created roles and `{install,update,configure,doctor}` playbooks for `antigravity`, `copilot`, `codex`, `aider`, `gemini`, `opencode`, `ollama`, `ai-memory`, and `pitia`.
  - Created utility playbooks `ia-harness-mcp-install.yml`, `ia-harness-skills-sync.yml`, `ia-harness-backup-setup.yml`, and `ia-harness-desktop-apps-install.yml` (with `fzl-claude-desktop` separation and Alpine skip guard).
  - Updated `templates/fzl-ai-backup.j2` to include `.hermes`, `.codex`, `.copilot`, `.agents`, `.config/agents`, `.config/ai-memory`, `.config/pitia`, and `.bashrc_ai_tools`.

### Task 5 (Phase 4): Master Orchestrator, Legacy Cleanup, Docs & Verification
- **Status**: [x] Completed
- **Justification**: Unifies the entire stack under `playbooks/ia-harness-setup.yml`, removes redundant legacy playbooks, updates `README.md`, and runs automated syntax, template, and dispatcher checks via `scripts/verify-ia-harnesses.sh`.
- **Affected Components/Files**: `playbooks/ia-harness-setup.yml`, `scripts/verify-ia-harnesses.sh`, `README.md`, removed legacy playbooks
- **What Was Done**:
  - Created `playbooks/ia-harness-setup.yml` orchestrating `ia_harness_common`, `common`, `devmachine_install_dev_langs`, all 8 agent harnesses, all 3 shared providers, and all 4 utility playbooks with selective tags.
  - Removed 9 replaced legacy playbooks (`iamachine-setup.yml`, `iamachine-ai-memory-setup.yml`, `setup-local-ai-models.yml`, `setup-agent-skills.yml`, `devmachine-configure-ai-agents-mcp.yml`, `ai-backup-setup.yml`, `install-ai-desktop-apps.yml`, `ia-harness-configure-antigravity-permissions.yml`, `ia-harness-install-claude-code.yml`).
  - Updated `README.md` (Section 2, Section 17, Section 19, AI Agents table, and FZL Commands table).
  - Created `scripts/verify-ia-harnesses.sh` and resolved `INVOCATION_NAME` initialization in `fzl-harness-dispatcher.sh.j2`.
  - Executed `./scripts/verify-ia-harnesses.sh` -> exit code `0`.

---

## 4. Verification & Validation

### 4.1 Automated Checks
- [x] Phase 2 pilot syntax & template checks -> Passed (`8` pilot playbooks + YAML/JSON/bash checks).
- [x] `./scripts/verify-ia-harnesses.sh` -> Exited with code `0`:
  - `ansible-playbook --syntax-check` passed for all `50` playbooks (`49` `playbooks/ia-harness-*.yml` + `playbooks/devmachine-setup-all-features.yml`).
  - All `harness-artifacts/**/*.yml` files parsed cleanly via `yaml.safe_load`.
  - All `27` role/utility Jinja2 templates rendered and validated (`json.loads`, `yaml.safe_load`, `tomllib.loads`, Python `compile`, `bash -n`).
  - Rendered `fzl-harness-dispatcher.sh.j2` for all `11` harnesses passed `bash -n`.
  - End-to-end smoke test of `fzl-hermes` and `fzl-claude` (`--harness-help`, `init-project --list`, `init-project fzlbpms`) passed.

---

## 5. Summary & Lessons Learned
- Modeling one thin role per harness on top of `roles/ia_harness_common` + `harness-artifacts/{machine,projects}/` provides 49 uniform `ia-harness-*` playbooks and 11 `fzl-<harness>--<action>` CLI families without duplicating OS portability, secret loading, or project initialization logic.
- Separating `fzl-claude` (Claude Code CLI) from `fzl-claude-desktop` (Claude Desktop GUI) eliminates the prior `/usr/local/bin/fzl-claude` overwrite conflict.
- Automated `jinja2` + `bash -n` verification in `scripts/verify-ia-harnesses.sh` validates every rendered config and dispatcher script safely without mutating the workstation.
