#!/usr/bin/env bash
# Verification suite for the modular AI Harness architecture (ia-harness-*)
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

export ANSIBLE_LOCAL_TEMP="/tmp/ansible-tmp-verify"
mkdir -p "$ANSIBLE_LOCAL_TEMP"

echo "=== 1. Ansible Syntax Check (all ia-harness-* + devmachine-setup-all-features) ==="
PLAYBOOKS=(playbooks/ia-harness-*.yml playbooks/devmachine-setup-all-features.yml)
ansible-playbook --syntax-check "${PLAYBOOKS[@]}"
echo "[OK] Syntax-check passed for ${#PLAYBOOKS[@]} playbooks."

echo "=== 2. Canonical Artifact YAML & Jinja2 Template Validation ==="
python3 - << 'PYEOF'
import glob
import json
import os
import subprocess
import tempfile
import tomllib
import jinja2
import yaml

repo_root = os.getcwd()

# 2a. Validate all YAML files in harness-artifacts/
for ypath in sorted(glob.glob("harness-artifacts/**/*.yml", recursive=True)):
    with open(ypath) as f:
        yaml.safe_load(f)
print("[OK] All harness-artifacts YAML files parsed cleanly.")

with open("harness-artifacts/machine/permissions/policy.yml") as f:
    policy = yaml.safe_load(f)["ia_policy"]
with open("harness-artifacts/machine/mcp/servers.yml") as f:
    mcp_catalog = yaml.safe_load(f)["ia_mcp_catalog"]
with open("harness-artifacts/machine/profiles/providers.yml") as f:
    providers = yaml.safe_load(f)["ia_providers"]
with open("harness-artifacts/machine/rules/core-rules.md") as f:
    core_rules = f.read()

env = jinja2.Environment()
env.filters["to_json"] = json.dumps
env.filters["bool"] = lambda v: v if isinstance(v, bool) else str(v).strip().lower() in ("true", "1", "yes", "on")
env.filters["basename"] = os.path.basename
env.filters["dirname"] = os.path.dirname

common_ctx = {
    "ia_harness_repo_dir": repo_root,
    "ia_policy": policy,
    "ia_mcp_catalog": mcp_catalog,
    "ia_providers": providers,
    "ia_core_rules": core_rules,
    "ia_machine_skill_dirs": [
        f"{repo_root}/harness-artifacts/machine/skills/feature-lifecycle",
        f"{repo_root}/harness-artifacts/machine/skills/git-conventions",
    ],
    "ia_effective_github_token": "ghp_test_token",
    "ia_effective_openrouter_key": "sk-or-test",
    "ia_effective_gemini_key": "gemini-test",
    "ia_effective_brave_key": "brave-test",
    "ia_effective_google_maps_key": "gmaps-test",
    "anthropic_api_key": "ant-test",
    "openai_api_key": "oai-test",
    "real_user": "wgn",
    "real_user_home": "/home/wgn",
    "hermes_home": "/home/wgn/.hermes",
    "hermes_default_model": "qwen3.6:latest",
    "hermes_ollama_base_url": "http://localhost:11434/v1",
    "hermes_pitia_base_url": "http://127.0.0.1:8787/v1",
    "claude_home": "/home/wgn/.claude",
    "claude_auto_updater_status": "enabled",
    "agy_skills_dir": "/home/wgn/.gemini/config/skills",
    "copilot_skills_dir": "/home/wgn/.copilot/skills",
    "codex_skills_dir": "/home/wgn/.agents/skills",
    "aider_venv_dir": "/home/wgn/.envs/aider",
    "aider_default_model": "ollama/qwen3.6:latest",
    "aider_auto_commits": False,
    "aider_dirty_commits": False,
    "aider_rules_file": "/home/wgn/.config/agents/AGENTS.md",
    "gemini_skills_dir": "/home/wgn/.gemini/skills",
    "opencode_skills_dir": "/home/wgn/.config/opencode/skills",
    "opencode_default_model": "openrouter/anthropic/claude-3.5-sonnet",
    "opencode_theme": "auto",
    "ollama_api_base": "http://localhost:11434",
    "ai_memory_provider": "gemini",
    "ai_memory_model": "gemini-2.5-flash",
    "ai_memory_port": 49374,
    "ai_memory_enable_web": True,
    "pitia_url": "https://pitia.unesp.br",
    "pitia_proxy_port": 8787,
    "pitia_default_model": "gpt-5.6-Luna",
}

# 2b. Validate role templates
template_files = sorted(
    glob.glob("roles/ia_harness_*/templates/*.j2") + ["templates/fzl-ai-backup.j2", "templates/fzl-ai-restore.j2"]
)

for tpath in template_files:
    if os.path.basename(tpath) == "fzl-harness-dispatcher.sh.j2":
        continue
    raw_src = open(tpath).read()
    rendered = env.from_string(raw_src).render(**common_ctx)
    if tpath.endswith(".json.j2"):
        json.loads(rendered)
    elif tpath.endswith((".yaml.j2", ".yml.j2")):
        yaml.safe_load(rendered)
    elif tpath.endswith(".toml.j2"):
        tomllib.loads(rendered)
    elif tpath.endswith((".sh.j2", ".bash.j2", "pitia.j2", "pitia-token.j2", "fzl-ai-backup.j2", "fzl-ai-restore.j2")):
        p = subprocess.run(["bash", "-n"], input=rendered.encode(), capture_output=True)
        assert p.returncode == 0, f"bash -n failed for {tpath}: {p.stderr.decode()}"
    elif tpath.endswith("pitia-proxy.j2"):
        compile(rendered, tpath, "exec")
print(f"[OK] Validated {len(template_files) - 1} role/utility templates cleanly.")

# 2c. Render dispatcher for ALL 11 harnesses & test bash syntax + smoke test hermes/claude
disp_tpl = env.from_string(open("roles/ia_harness_common/templates/fzl-harness-dispatcher.sh.j2").read())
harnesses = [
    ("hermes", "AGENTS.md", ".hermes/skills"),
    ("claude", "CLAUDE.md", ".claude/skills"),
    ("antigravity", "GEMINI.md", ".gemini/skills"),
    ("copilot", ".github/copilot-instructions.md", ".github/skills"),
    ("codex", "AGENTS.md", ".agents/skills"),
    ("aider", "CONVENTIONS.md", ".agents/skills"),
    ("gemini", "GEMINI.md", ".gemini/skills"),
    ("opencode", "AGENTS.md", ".opencode/skills"),
    ("ollama", "AGENTS.md", ".agents/skills"),
    ("ai-memory", "AGENTS.md", ".agents/skills"),
    ("pitia", "AGENTS.md", ".agents/skills"),
]

rendered_scripts = {}
for h_name, proj_rules, proj_skills in harnesses:
    spec = {
        "name": h_name,
        "display_name": h_name.title(),
        "binary": h_name,
        "alt_binaries": [],
        "run_mode": "service" if h_name in ("ollama", "ai-memory", "pitia") else ("gui" if h_name == "antigravity" else "cli"),
        "config_dir": f"/tmp/{h_name}",
        "config_file": f"/tmp/{h_name}/conf",
        "rules_file": f"/tmp/{h_name}/rules.md",
        "skills_dir": f"/tmp/{h_name}/skills",
        "mcp_file": "",
        "project_rules_rel": proj_rules,
        "project_skills_rel": proj_skills,
        "log_file": f"/tmp/{h_name}.log",
        "doctor_cmd": "",
        "extra_actions": ["models", "pull"] if h_name == "ollama" else [],
    }
    script = disp_tpl.render(ia_harness_repo_dir=repo_root, harness_spec=spec)
    p = subprocess.run(["bash", "-n"], input=script.encode(), capture_output=True)
    assert p.returncode == 0, f"Dispatcher bash -n failed for {h_name}: {p.stderr.decode()}"
    rendered_scripts[h_name] = script

print(f"[OK] Rendered and bash-checked dispatcher for all {len(harnesses)} harnesses.")

# 2d. Smoke test hermes and claude dispatchers in a temp project directory
with tempfile.TemporaryDirectory(prefix="verify-ia-harness-") as tmpdir:
    bin_dir = os.path.join(tmpdir, "bin")
    proj_dir = os.path.join(tmpdir, "sample_proj")
    os.makedirs(bin_dir)
    os.makedirs(proj_dir)

    for h in ("hermes", "claude"):
        h_path = os.path.join(bin_dir, f"fzl-{h}")
        with open(h_path, "w") as f:
            f.write(rendered_scripts[h])
        os.chmod(h_path, 0o755)
        for act in ("status", "init-project", "skills"):
            os.symlink(h_path, os.path.join(bin_dir, f"fzl-{h}--{act}"))

    res_help = subprocess.run([os.path.join(bin_dir, "fzl-hermes"), "--harness-help"], cwd=proj_dir, capture_output=True, text=True)
    assert res_help.returncode == 0 and "fzl-hermes--init-project" in res_help.stdout, res_help.stderr

    res_list = subprocess.run([os.path.join(bin_dir, "fzl-hermes--init-project"), "--list"], cwd=proj_dir, capture_output=True, text=True)
    assert res_list.returncode == 0 and "fzlbpms" in res_list.stdout and "ansible-artifacts" in res_list.stdout, res_list.stdout

    res_init_h = subprocess.run([os.path.join(bin_dir, "fzl-hermes--init-project"), "fzlbpms"], cwd=proj_dir, capture_output=True, text=True)
    assert res_init_h.returncode == 0, res_init_h.stderr
    assert os.path.isfile(os.path.join(proj_dir, "AGENTS.md"))
    assert os.path.isfile(os.path.join(proj_dir, ".hermes/skills/karaf-bundles/SKILL.md"))

    res_init_c = subprocess.run([os.path.join(bin_dir, "fzl-claude--init-project"), "fzlbpms"], cwd=proj_dir, capture_output=True, text=True)
    assert res_init_c.returncode == 0, res_init_c.stderr
    assert os.path.isfile(os.path.join(proj_dir, "CLAUDE.md"))
    assert os.path.isfile(os.path.join(proj_dir, ".claude/skills/karaf-bundles/SKILL.md"))

print("[OK] Dispatcher smoke test (--harness-help, init-project --list, init-project fzlbpms) passed for hermes & claude.")
PYEOF

echo "=== ALL VERIFICATION CHECKS PASSED ==="
