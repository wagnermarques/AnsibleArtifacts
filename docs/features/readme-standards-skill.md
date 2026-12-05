# Feature: Standardized Project README Structure Skill (`readme-standards`)

- **Status**: Completed
- **Date**: 2026-11-01
- **Author/Agent**: Antigravity Assistant & wgn
- **Target Components**: Centralized Agent Skills (`skills/global/readme-standards`), Playbook Automation (`playbooks/setup-agent-skills.yml`), Global Guidelines (`~/.gemini/config/GEMINI.md`, `~/.claude/CLAUDE.md`)
- **Document Path**: `docs/features/readme-standards-skill.md`

---

## 1. Goal & Overview

### 1.1 Objective
Create and deploy a global skill (`readme-standards`) for AI agents (Antigravity and Claude Code) that enforces and suggests standard, comprehensive sections whenever authoring, updating, or auditing `README.md` files across projects.

The standard sections to suggest and structure are:
1. **Name** (Self-explaining title)
2. **Description** (Scope, context, references, features, alternatives)
3. **Badges** (Shields.io, CI status, build, version)
4. **Visuals** (Screenshots, GIFs, Asciinema, diagrams)
5. **Installation** (Explicit step-by-step guidance, requirements, dependencies)
6. **Usage** (Practical examples, smallest inline runnable example, expected output)
7. **Support** (Issue tracker, contact channels, chat, email)
8. **Roadmap** (Upcoming releases, planned milestones)
9. **Contributing** (Setup instructions, tests, linting, requirements for contributions)
10. **Authors and acknowledgment** (Appreciation to contributors and upstream authors)
11. **License** (Open-source or proprietary licensing terms)
12. **Project status** (Maintenance state, requests for maintainers)

### 1.2 Motivation & Value
A repository's `README.md` is the primary entry point for users, contributors, and maintainers. Without a consistent guideline, README files frequently omit crucial setup steps, expected outputs, testing commands, or licensing information. By standardizing this structure into a centralized agent skill and integrating it with global agent instructions, agents will consistently provide high-quality, comprehensive README templates and improvements.

### 1.3 Scope & Acceptance Criteria
- [x] Skill definition created in `skills/global/readme-standards/SKILL.md` detailing section purposes, guidance, and rules.
- [x] Reusable template created in `skills/global/readme-standards/resources/readme-template.md`.
- [x] Real-world reference example created in `skills/global/readme-standards/examples/sample-readme.md`.
- [x] `playbooks/setup-agent-skills.yml` updated to include README guidelines in `GEMINI.md` and `CLAUDE.md`.
- [x] Ansible playbook syntax check passes without errors.
- [x] Playbook execution links the new skill into `~/.gemini/config/skills/readme-standards` and updates global agent guidelines.

---

## 2. Task Breakdown & Justifications

### Task 1: Create Skill Definition (`skills/global/readme-standards/SKILL.md`)
- **Status**: [x] Completed
- **Justification**: Agents need a formal skill specification with clear invocation triggers, description, and detailed breakdown of each required section so they know how and when to apply the standard to README files.
- **Affected Files/Components**:
  - `skills/global/readme-standards/SKILL.md`
- **What Was Done**:
  - Created `skills/global/readme-standards/SKILL.md` with YAML frontmatter specifying triggers for creating, auditing, and updating `README.md`.
  - Added Mermaid flowchart showing the complete 12-section document flow.
  - Authored explicit guidelines for each of the 12 sections: Name, Description, Badges, Visuals, Installation, Usage, Support, Roadmap, Contributing, Authors and acknowledgment, License, Project status.
  - Added adaptation guidelines for CLI tools, web/desktop applications, libraries, and infrastructure/Ansible repositories.

### Task 2: Create Reusable Markdown Template (`resources/readme-template.md`)
- **Status**: [x] Completed
- **Justification**: Providing a clean, copy-pasteable template ensures agents can scaffold complete, high-quality READMEs rapidly without missing any of the 12 standard sections.
- **Affected Files/Components**:
  - `skills/global/readme-standards/resources/readme-template.md`
- **What Was Done**:
  - Authored `skills/global/readme-standards/resources/readme-template.md` featuring standard headings, shields badges syntax, visual placeholder ASCII frame, prerequisite subsections, quickstart usage blocks, contribution workflows, and maintenance state indicators.

### Task 3: Create Real-World Reference Example (`examples/sample-readme.md`)
- **Status**: [x] Completed
- **Justification**: Few-shot learning examples demonstrate the concrete depth, styling, and markdown formatting expected for each section in a realistic project.
- **Affected Files/Components**:
  - `skills/global/readme-standards/examples/sample-readme.md`
- **What Was Done**:
  - Authored `skills/global/readme-standards/examples/sample-readme.md` based on `FZL-NVR` (FazLog Network Video Recorder & RTSP Stream Monitor), showcasing realistic zero-copy RTSP features, Mermaid architecture flow, build commands, CLI flags, roadmap, and MIT licensing.

### Task 4: Integrate README Guideline into `playbooks/setup-agent-skills.yml`
- **Status**: [x] Completed
- **Justification**: To ensure agents proactively suggest these sections, global agent configuration files (`GEMINI.md` and `CLAUDE.md`) must mandate invoking `readme-standards` whenever working on `README.md` files.
- **Affected Files/Components**:
  - `playbooks/setup-agent-skills.yml`
- **What Was Done**:
  - Added `README Documentation Standards` rule block to both `~/.claude/CLAUDE.md` and `~/.gemini/config/GEMINI.md` task definitions in `playbooks/setup-agent-skills.yml`.

### Task 5: Syntax Validation & Playbook Execution
- **Status**: [x] Completed
- **Justification**: Required by repository rule #3 to ensure no syntax errors exist and to verify that symlinks and configuration files are properly provisioned locally.
- **Affected Files/Components**:
  - `~/.gemini/config/skills/readme-standards`
  - `~/.gemini/config/GEMINI.md`
  - `~/.claude/CLAUDE.md`
  - `~/.claude/agent-skills-reference.md`
- **What Was Done**:
  - Ran `ansible-playbook --syntax-check playbooks/setup-agent-skills.yml` with exit code 0.
  - Executed `ansible-playbook -i "localhost," -c local playbooks/setup-agent-skills.yml`.
  - Confirmed symlink `~/.gemini/config/skills/readme-standards -> .../skills/global/readme-standards` created.
  - Confirmed updated rules in `~/.gemini/config/GEMINI.md` and `~/.claude/agent-skills-reference.md`.

---

## 3. Verification & Validation

### 3.1 Automated Syntax Check
```bash
ansible-playbook --syntax-check playbooks/setup-agent-skills.yml
# Exit code: 0
```

### 3.2 Symlink & Configuration Inspection
```bash
ls -l ~/.gemini/config/skills/readme-standards
# lrwxrwxrwx. 1 wgn wgn 101 nov  1 14:47 /home/wgn/.gemini/config/skills/readme-standards -> /home/wgn/WORKING/Projects-Srcs/Projects-Srcs-FzlSoft/AnsibleArtifacts/skills/global/readme-standards

cat ~/.gemini/config/GEMINI.md
# Verified presence of "## README Documentation Standards"
```

---

## 4. Summary & Lessons Learned
The `readme-standards` skill has been successfully established and globally deployed. Antigravity and Claude Code now automatically recognize when to suggest and structure the 12 standard sections for `README.md` files across all workspaces.
