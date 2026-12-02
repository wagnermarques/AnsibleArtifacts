# Project-Scoped Harness Pack Conventions

Each subdirectory under `harness-artifacts/projects/<pack>/` can contain:
- `rules.md`: Project-specific engineering guidelines and conventions. When initialized via `fzl-<harness>--init-project <pack>`, `_base/rules.md` and `<pack>/rules.md` are merged into the harness's project rules file (e.g., `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`).
- `skills/<skill-name>/SKILL.md`: Project-specific skills materialized into the harness's project skills directory (e.g., `.claude/skills/`, `.agents/skills/`, `.github/skills/`, `.gemini/skills/`).
