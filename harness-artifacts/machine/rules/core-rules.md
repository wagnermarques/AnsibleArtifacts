# Global AI Harness Rules (Machine Scope)

## 1. Feature Implementation Workflow (Document-First)
Whenever the user requests a new feature, enhancement, or capability in any project:
1. **Activate Skill**: Activate `feature-lifecycle` (if available).
2. **Feature Document**: Create a dedicated document (`docs/features/<feature-name>.md`) containing Objective, Scope, Acceptance Criteria, and Task Breakdown.
3. **Explicit Task Justifications**: Every task must state *why* it is required, not only what it changes.
4. **Live Progress Tracking**: Update the document incrementally with "What Was Done" (files modified, commands executed, verification results) as each task completes.

## 2. Security & Secrets Hygiene
- Never commit raw API keys, tokens, passwords, or private keys to version control.
- Store secrets in `.env` (git-ignored) or encrypted `vars/vault.yml` (`ansible-vault`).
- Respect 3-tier command policies: never run destructive filesystem/disk/power/history-rewriting commands (`rm -rf /`, `mkfs`, `dd`, `git push --force`) without explicit user confirmation.

## 3. Repository & Engineering Discipline
- Follow Conventional Commits (`feat`, `fix`, `refactor`, `docs`, `chore`, `ci`) and atomic commits.
- Keep automation idempotent and portable across Linux distributions (`Fedora`, `Debian`, `Ubuntu`, `Alpine`).
- Always verify changes (syntax checks, unit/integration tests, linters) before reporting completion.
