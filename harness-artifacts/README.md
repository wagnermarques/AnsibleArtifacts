# Canonical Harness Artifacts Store (`harness-artifacts/`)

This directory stores canonical, harness-agnostic artifacts divided cleanly into **two scopes**:

1. **`machine/`** — Machine-scoped artifacts deployed globally into user/system directories by `ia-harness-<name>-configure.yml` playbooks and refreshed via `fzl-<name>--sync-machine`:
   - `rules/core-rules.md` — Universal engineering, security, and workflow rules (compiled to `GEMINI.md`, `CLAUDE.md`, `AGENTS.md`, `~/.hermes/memory/USER.md`, `~/.copilot/copilot-instructions.md`).
   - `permissions/policy.yml` — Canonical 3-tier command policy (`allow`, `ask`, `deny`) + protected path prefixes compiled natively per harness.
   - `mcp/servers.yml` — Canonical MCP server catalog (`github`, `ai-memory`, `fetch`, `sequential-thinking`, `brave-search`, `google-maps`).
   - `profiles/providers.yml` — Shared LLM provider endpoints and default models (`ollama`, `pitia`, `openrouter`, `anthropic`, `openai`, `gemini`).
   - `skills/` — Global machine-wide `SKILL.md` directories linked across harnesses (`feature-lifecycle`, `git-conventions`, `ansible-playbook-standards`, `scrcpy-mirroring`).

2. **`projects/`** — Project-scoped artifact packs materialized directly into any target project repository on demand via `fzl-<harness>--init-project [profile]`:
   - `_base/` — Baseline project pack (`AGENTS.md` / rules scaffold).
   - `fzlbpms/` — FZLBPMS project rules + `karaf-bundles` skill.
   - `ansible-artifacts/` — AnsibleArtifacts project rules + `ansible-playbook-standards` skill.

## Adding a New Project Pack
Create `harness-artifacts/projects/<project-name>/`:
- `rules.md` (optional; appended to `_base/rules.md` when generating project rules)
- `skills/<skill-name>/SKILL.md` (optional; linked/copied into the harness's project skills folder)

Then run inside any repository:
```bash
fzl-hermes--init-project <project-name>
fzl-claude--init-project <project-name>
```
