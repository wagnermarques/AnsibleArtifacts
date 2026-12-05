---
name: readme-standards
description: >-
  Use this skill whenever creating, updating, auditing, or reviewing README.md files in any project.
  Enforces a structured, complete, and consistent README format covering all standard sections
  (Name, Description, Badges, Visuals, Installation, Usage, Support, Roadmap, Contributing,
  Authors and acknowledgment, License, Project status).
---

# README Standards & Structure Guide

A project's `README.md` is the front door of any codebase. It informs users, developers, and maintainers what the project does, why it exists, how to install and run it, and how to contribute effectively.

Whenever an agent is tasked with writing, restructuring, or reviewing a `README.md` file, it must proactively suggest and ensure the presence of the 12 standard sections outlined below.

---

## 1. The 12 Standard README Sections

```mermaid
flowchart TD
    A["# Project Name"] --> B["Badges (Shields / CI / Version)"]
    B --> C["## Description (Scope, Context, Features)"]
    C --> D["## Visuals (Screenshots / GIFs / Asciinema)"]
    D --> E["## Installation (Prerequisites & Steps)"]
    E --> F["## Usage (Quickstart & Examples)"]
    F --> G["## Support (Help channels & Issues)"]
    G --> H["## Roadmap (Planned milestones)"]
    H --> I["## Contributing (Setup, Linting, Tests)"]
    I --> J["## Authors and acknowledgment"]
    J --> K["## License"]
    K --> L["## Project status (Maintenance state)"]
```

### 1. Name
* **Purpose**: Clearly identifies the project.
* **Guideline**: Choose a self-explaining, memorable name for your project. Keep the main header as `# <Project Name>`. If appropriate, include a concise one-line tagline directly below the header.

### 2. Description
* **Purpose**: Explains what the project does and why it matters.
* **Guideline**:
  - Let people know what your project can do specifically.
  - Provide background context and link to reference materials visitors might be unfamiliar with.
  - Include a **Features** subsection listing primary capabilities.
  - If alternatives exist, mention differentiating factors (e.g., faster, offline-first, lightweight).

### 3. Badges
* **Purpose**: Convey project metadata at a glance.
* **Guideline**:
  - Add small status badges (typically via [Shields.io](https://shields.io/)).
  - Common badges: Build / CI passing status, test coverage, package version (PyPI, NPM, Crates, Docker), license, documentation status, Go / Python / Node version support.

### 4. Visuals
* **Purpose**: Give immediate visual confirmation of how the project looks and operates.
* **Guideline**:
  - Include screenshots or interactive recordings (frequently animated GIFs or SVG recordings).
  - Recommended tools:
    - [Asciinema](https://asciinema.org/) for terminal CLI sessions.
    - [ttygif](https://github.com/icholy/ttygif) or `vhs` for terminal GIF generation.
    - Clean cropped screenshots or UI mockups for graphical/web apps.
    - Architecture / workflow diagrams (Mermaid or SVG).

### 5. Installation
* **Purpose**: Guide any reader from zero to a working installation.
* **Guideline**:
  - Even if standard ecosystem package managers exist (Yarn, NuGet, Homebrew, Pip, Cargo), assume the reader could be a novice or unfamiliar with specific nuances.
  - Provide explicit, copy-pasteable shell commands.
  - If the project requires specific environments (operating system, runtime versions, external daemons, hardware requirements), add a **Requirements / Prerequisites** subsection.

### 6. Usage
* **Purpose**: Show how to actually use the software.
* **Guideline**:
  - Use examples liberally and show expected command outputs.
  - Provide inline the **smallest runnable example** that demonstrates value quickly.
  - For complex workflows or extensive API references, provide links to deeper documentation or examples in the repository (e.g., `examples/` directory or `docs/`).

### 7. Support
* **Purpose**: Direct users to the appropriate help and issue channels.
* **Guideline**:
  - Tell people where they can go to for help.
  - Combine relevant channels: GitHub/GitLab issue tracker, discussions forum, community chat (Discord, Slack, Matrix), or designated email address.

### 8. Roadmap
* **Purpose**: Communicate future vision and planned milestones.
* **Guideline**:
  - List ideas and features targeted for future releases.
  - Use checklists (`- [ ] Planned feature`) so users and prospective contributors can see current priorities and what remains to be done.

### 9. Contributing
* **Purpose**: Provide a welcoming and clear on-ramp for contributors.
* **Guideline**:
  - State whether you are open to external contributions and the requirements for accepting them (PR process, branch naming conventions).
  - Make setup steps explicit: scripts to run, environment variables to define, or local dev containers to start. These instructions are equally valuable for your future self.
  - Document commands to lint the code and run tests.
  - Note external testing prerequisites (e.g., running database instances, mock servers, headless browsers).
  - Link to `CONTRIBUTING.md` if the contribution guide is extensive.

### 10. Authors and acknowledgment
* **Purpose**: Give credit and express gratitude.
* **Guideline**:
  - Show appreciation to everyone who has contributed to the project.
  - Acknowledge upstream libraries, inspiring projects, mentors, or funding organizations.

### 11. License
* **Purpose**: Clarify legal terms of use, modification, and redistribution.
* **Guideline**:
  - For open-source projects, specify the license (e.g., MIT, Apache 2.0, GPLv3) and link to the `LICENSE` file.
  - For proprietary or internal projects, explicitly state copyright and usage restrictions.

### 12. Project status
* **Purpose**: Signal the current maintenance health of the repository.
* **Guideline**:
  - Clearly state whether the project is actively maintained, in maintenance mode, or archived.
  - If development has slowed or stopped, place a prominent note at the top or in this section.
  - If seeking new co-maintainers or open to forks, state this explicitly.

---

## 2. Adaptation Guidelines for Agents

When generating or auditing a README:
1. **Never omit sections silently**: If a section is not immediately applicable (e.g., `Roadmap` for a mature micro-utility, or `Badges` before CI is configured), include the header with an appropriate placeholder or note rather than omitting it entirely, or suggest it to the user.
2. **Tailor to Project Type**:
   - **CLI Tools**: Emphasize Asciinema / terminal visuals, flags, and `Usage` output.
   - **Web / Desktop Apps**: Emphasize screenshots, UI visuals, and dev server launch steps.
   - **Libraries / Packages**: Emphasize quickstart code snippets and API links.
   - **Infrastructure / Ansible**: Emphasize inventory requirements, playbook syntax checks, and dry-run execution commands.
3. **Consistency**: Use standard markdown headings (`#` for project title, `##` for the 12 sections).
