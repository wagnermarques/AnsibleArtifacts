# Project Rules: AnsibleArtifacts

## Repository Rules
1. Never commit raw credentials; store secrets in `vars/vault.yml` or local `.env`.
2. Standalone FZL tools must follow the `fzl-<app>` / `fzl-<harness>--<action>` pattern.
3. Always validate playbooks with `ansible-playbook --syntax-check playbooks/<playbook>.yml`.
4. Ensure all tasks are idempotent and portable across Fedora, Debian, Ubuntu, and Alpine.
