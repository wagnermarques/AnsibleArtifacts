
# Ansible Artifacts

Infrastructure as Code (IaC) for setting up development environments, math/science workstations, and application deployment.

## Key Playbooks

### 0. Setup FZL Desktop Commands for Ansible Artifacts
Installs ergonomic productivity commands (`fzl-ansible-artifacts--*` and `fzl-playbook-*`) for listing, running, checking, and managing Ansible playbooks with intelligent path resolution, auto-become detection, and Bash tab autocompletion.

```bash
ansible-playbook playbooks/desktop-fzl-commands-setup.yml -K
```

Guide: [docs/desktop-fzl-commands-usage.org](file:///home/wgn/WORKING/Projects-Srcs/Projects-Srcs-FzlSoft/AnsibleArtifacts/docs/desktop-fzl-commands-usage.org)

### 1. playbooks/devmachine-setup.yml
Installs development languages (Node.js, Python, Java), IDEs (VSCode,
JetBrains), and Docker.

```bash
ansible-playbook playbooks/devmachine-setup.yml --ask-become-pass
```

### 2. Setup AI Harness Suite (ia-harness-setup.yml)
Modular, portable AI harness architecture supporting **Fedora**, **Debian**, **Ubuntu**, and **Alpine**. Organizes harnesses, shared providers, MCP servers, permissions, and dual-scope artifacts (`harness-artifacts/machine/` vs `harness-artifacts/projects/`):

- **All-in-one orchestrator**: `playbooks/ia-harness-setup.yml` (supports `--tags hermes,claude`, `--tags ollama,aider`, `--tags mcp,skills`, etc.).
- **Per-harness lifecycle playbooks**: `playbooks/ia-harness-<name>-{install,update,configure,doctor}.yml` for `hermes`, `claude`, `antigravity`, `copilot`, `codex`, `aider`, `gemini`, `opencode`, `ollama`, `ai-memory`, and `pitia`.
- **Utility playbooks**: `ia-harness-mcp-install.yml`, `ia-harness-skills-sync.yml`, `ia-harness-backup-setup.yml`, `ia-harness-desktop-apps-install.yml`.

**Note:** Tokens can be stored in `.env` or encrypted `vars/vault.yml` (`GITHUB_PERSONAL_ACCESS_TOKEN`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, etc.).

```bash
ansible-playbook playbooks/ia-harness-setup.yml --ask-become-pass
```

### 3. Setup Infrastructure Network Machine (Install mitmproxy & tcpdump)
Installs `mitmproxy` (including `mitmproxy`, `mitmdump`, and `mitmweb`) and `tcpdump` portably across Debian/Debian-like (Ubuntu), Fedora, and Alpine Linux distributions.

```bash
ansible-playbook playbooks/infranetworkmachine-setup.yml --ask-become-pass
```

### 4. Install Gluon Scene Builder
Installs the official JavaFX UI design tool (Gluon Scene Builder 21.0.0) portably on Debian/Ubuntu (via `.deb`), Fedora/RedHat (via `.rpm`), and Alpine Linux (via Flatpak).

```bash
ansible-playbook playbooks/devmachine-java-install-scenebuilder.yml --ask-become-pass
```

### 5. Install Java Build Tools (Gradle, Maven, Ant)
Installs Java development build tools (**Gradle**, **Maven**, and **Ant**) portably across Linux distributions (Debian/Ubuntu, Fedora/RedHat, Alpine, Arch) with support for package managers and standalone binary fallback.

```bash
ansible-playbook playbooks/devmachine-java-install-buildtools.yml --ask-become-pass
```

### 6. Create a Windows 11 libvirt VM from ISO
Creates a local Windows 11 virtual machine on a Fedora workstation using libvirt, UEFI, Secure Boot, and TPM 2.0. The playbook defaults to the ISO path `/home/wgn/VIRT/pt-br_windows_11_consumer_editions_version_25h2_x64_dvd_d4d3cf4d.iso`, and you can override the VM name or ISO path with `-e`.

```bash
ansible-playbook playbooks/virtualization-vm-create-win11.yml -K
```

### 7. Create Fedora Minimal UI VM for Financial Apps & Web Banks (Warsaw)
Creates a lightweight Fedora virtual machine (LXQt / minimal UI) dedicated to Brazilian internet banking and financial applications requiring Warsaw (TOPAZ / Diebold Nixdorf), SmartCard token daemons (`pcscd`), Google Chrome, Brave, Firefox, and financial tools.

```bash
ansible-playbook playbooks/virtualization-vm-create-fedora-mingui--fin.yml -K
```

### 7. Configure Fedora Desktop Security Setup
Configures security settings on Fedora Desktop systems, including substituting `/etc/security/pwquality.conf` with custom settings from `conf-files/fedora/pwquality.conf`, enabling `firewalld`, setting SELinux to enforcing, and hardening SSH daemon policies.

```bash
ansible-playbook playbooks/desktop-fedora-security-setup.yml --ask-become-pass
```

### 8. Configure Xfce4 Touchpad (Tap-to-Click + Two-Finger Right-Click)
Enables tap-to-click on the laptop touchpad and maps a two-finger tap to right-click, via a permanent `/etc/X11/xorg.conf.d/90-touchpad.conf` libinput config plus an immediate `xfconf-query` live setting.

```bash
ansible-playbook playbooks/desktop-fedora-postinstall-xfce4-touchpad-setup.yml --ask-become-pass
```

### 9. Enable RPM Fusion & Install Multimedia Codecs
Enables the RPM Fusion Free and Nonfree repositories, swaps `ffmpeg-free` for full `ffmpeg`, updates the `multimedia` and `sound-and-video` groups, and installs GStreamer plugins plus Intel/AMD hardware video acceleration drivers.

```bash
ansible-playbook playbooks/desktop-fedora-postinstalation-multimedia-codecs-setup.yml --ask-become-pass
```

### 10. Centralized Language Servers Setup (LSP)
Installs `@github/copilot-language-server`, `rust-analyzer` (Rust LSP), `typescript-language-server`, `vscode-langservers-extracted`, `yaml-language-server`, `bash-language-server`, `pyright`, `pylsp`, `gopls`, `clangd`, and other common LSPs globally in system `$PATH` so Emacs, VS Code, Theia, Neovim, and IntelliJ can use shared executables.

```bash
ansible-playbook playbooks/devmachine-lsp-setup.yml --ask-become-pass
```

#### Configuring VS Code / Theia to use Centralized LSPs
Add the following options to your VS Code `settings.json` (`~/.config/Code/User/settings.json`):

```json
{
  "rust-analyzer.server.path": "/usr/bin/rust-analyzer",
  "clangd.path": "/usr/bin/clangd",
  "go.alternateTools": {
    "gopls": "/usr/local/bin/gopls"
  },
  "typescript.tsdk": "/usr/lib/node_modules/typescript/lib",
  "python.languageServer": "Pyright"
}
```

#### Configuring Emacs
Emacs (`eglot` or `lsp-mode`) automatically finds these executables on your system `$PATH`. For GitHub Copilot in Emacs, run `M-x copilot-login` after starting `copilot-mode`.

#### IDE & Language Server Documentation Links

| Editor / Tool | Category | Documentation / Configuration Link |
| :--- | :--- | :--- |
| **VS Code** | IDE | [Language Server Protocol in VS Code](https://code.visualstudio.com/api/language-extensions/language-server-extension-guide) |
| **Eclipse Theia** | IDE | [Theia Framework LSP Integration](https://theia-ide.org/docs/) |
| **Emacs (Eglot)** | IDE | [Emacs Eglot User Manual](https://www.gnu.org/software/emacs/manual/html_node/eglot/index.html) |
| **Emacs (lsp-mode)** | IDE | [Emacs lsp-mode Documentation](https://emacs-lsp.github.io/lsp-mode/) |
| **Neovim** | IDE | [Neovim nvim-lspconfig Documentation](https://neovim.io/doc/user/lsp.html) |
| **IntelliJ IDEA** | IDE | [JetBrains LSP Plugin Docs](https://plugins.jetbrains.com/docs/intellij/language-server-protocol.html) |
| **GitHub Copilot LS** | LSP | [Copilot Language Server Repo](https://github.com/github/copilot-language-server) |
| **rust-analyzer** | LSP | [rust-analyzer User Manual](https://rust-analyzer.github.io/manual.html) |
| **Pyright** | LSP | [Pyright Documentation](https://microsoft.github.io/pyright/#/) |
| **gopls** | LSP | [gopls Documentation](https://github.com/golang/tools/blob/master/gopls/README.md) |
| **clangd** | LSP | [clangd Documentation](https://clangd.llvm.org/) |

### 11. Setup Fonts & Nerd Fonts for Fedora Desktop and Emacs Treemacs
Installs common system fonts (`fira-code-fonts`, `jetbrains-mono-fonts`, `cascadia-fonts-all`, `liberation-fonts`, `google-noto-sans-fonts`, `google-noto-emoji-color-fonts`, `fontawesome-fonts`) and Nerd Fonts (`FiraCode`, `JetBrainsMono`, `CascadiaCode`, `NerdFontsSymbolsOnly`, `Hack`) plus `all-the-icons` for Emacs Treemacs.

```bash
ansible-playbook playbooks/desktop-fedora-postinstall-fonts-setup.yml --ask-become-pass
```

#### Configuring Emacs Treemacs with Nerd Icons
To use Nerd Font icons in Emacs Treemacs, add to your `init.el` or `.emacs`:

```elisp
(use-package treemacs-nerd-icons
  :ensure t
  :config
  (treemacs-load-theme "nerd-icons"))
```

### 12. Setup Docker & Docker Compose
Installs Docker Engine (`docker-ce`), Docker CLI, containerd, `docker-buildx-plugin`, and `docker-compose-plugin` (`docker compose`), and adds your user to the `docker` group.

```bash
ansible-playbook playbooks/devmachine-docker-setup.yml --ask-become-pass
```

### 13. Classroom Tutorial & Screenshot Automation Suite (Linux Alternative to Folge)
Installs `flameshot`, `ksnip`, `screenkey`, `gromit-mpx`, and an automated click-triggered screenshot capture utility (`fzl-auto-screenshot`) for generating step-by-step documentation.

```bash
ansible-playbook playbooks/classrooms-tools-folge-setup.yml --ask-become-pass
```

#### Guia de Uso: Captura Automática de Screenshots (`fzl-auto-screenshot`)

O `fzl-auto-screenshot` é um utilitário de código aberto que captura screenshots automaticamente a cada clique do mouse (botão esquerdo), ideal para criar tutoriais passo a passo (ex: criação de projetos no Android Studio).

##### Passo a passo para utilização:

1. **Iniciar a captura**:
   Abra o terminal e execute:
   ```bash
   fzl-auto-screenshot
   ```
   *(Você também pode iniciar pelo menu de aplicativos procurando por **"FZL Auto Screenshot Capture"**).*

2. **Executar as ações do tutorial**:
   - Abra a aplicação que deseja documentar (ex: Android Studio).
   - Clique normalmente nos botões e menus do processo. A cada clique, o script salvará uma imagem (`step_001_...png`, `step_002_...png`).
   - Todas as capturas são salvas na pasta: `~/Pictures/Tutorial_Screenshots/`.

3. **Encerrar a captura**:
   - No terminal onde o script foi iniciado, pressione `Ctrl + C`.

4. **Ferramentas complementares**:
   - **`flameshot gui`**: Para adicionar setas, textos, números e desfoque nas imagens.
   - **`screenkey`**: Para exibir atalhos de teclado e cliques em tempo real sobre a tela.
   - **`gromit-mpx`**: Pressione `F9` para desenhar diretamente sobre a tela durante apresentações ou videoaulas.

### 14. MetaTrader 5 (MT5) Trading Platform Setup for Fedora Linux
Installs MetaTrader 5 via Wine 64-bit with all required system dependencies, creates a desktop launcher, and provides full compatibility for algorithmic trading and BTG Pactual B3 broker integration.

```bash
ansible-playbook playbooks/fin-trader-metatrader5.yml --ask-become-pass
```

For detailed setup instructions, broker connection steps, and Python/EA automation guides, see [docs/fin-trader-metatrader5-usage.org](docs/fin-trader-metatrader5-usage.org).

### 15. Install AnyDesk Remote Desktop
Installs the official AnyDesk client across Fedora/RedHat and Debian/Ubuntu distributions via their official package repositories, sets up systemd service management, and registers `fzl-anydesk-start` background and `fzl-anydesk` foreground launcher commands.

```bash
ansible-playbook playbooks/install-anydesk.yml --ask-become-pass
```

### 16. Install scrcpy (Android Screen Mirroring & Control)
Installs `scrcpy` and `android-tools` (ADB) portably across Fedora/RedHat (via DNF) and Debian/Ubuntu (via APT). Sets up `fzl-scrcpy` (foreground), `fzl-scrcpy-start` (background with `nohup`), and `fzl-scrcpy-tcpip` (wireless over Wi-Fi helper).

```bash
ansible-playbook playbooks/install-scrcpy.yml --ask-become-pass
```

### 17. Sync Centralized Machine-Scoped AI Agent Skills
Distributes and links machine-scoped skills (`harness-artifacts/machine/skills/`) across all harness skill directories (`~/.hermes/skills/`, `~/.claude/skills/`, `~/.gemini/config/skills/`, `~/.gemini/skills/`, `~/.agents/skills/`, `~/.copilot/skills/`, `~/.config/opencode/skills/`):

```bash
ansible-playbook playbooks/ia-harness-skills-sync.yml -K
```

### 18. Update Eclipse IDEs (Eclipse Modeling & Eclipse Papyrus UML)
Dedicated, fault-tolerant update playbooks that verify the IDE is not running, download and validate the archive before replacing files, create a timestamped backup of the previous directory, configure WebKit/SWT flags, and update FZL launchers:

```bash
# Update Eclipse Modeling Tools (override version with -e eclipse_version=2026-06)
ansible-playbook playbooks/devmachine-eclipse-modeling-update.yml -K

# Update Eclipse Papyrus UML (override version with -e papyrus_version=2025-06 -e papyrus_release=7.1.0)
ansible-playbook playbooks/uml-papirus-update.yml -K
```

### 19. Update Antigravity IDE Harness
Dedicated, fault-tolerant update playbook that checks whether Antigravity IDE is currently running, downloads and validates the archive before touching the current directory, creates a timestamped backup, extracts the new release, and updates FZL launchers:

```bash
# Update Antigravity IDE (override version/channel with -e antigravity_version=<ver> -e antigravity_channel=stable)
ansible-playbook playbooks/ia-harness-antigravity-update.yml -K
```

### 20. Setup rclone & Google Drive Mount/Mirror
Installs `rclone` locally (`~/.local/bin/rclone`, no `sudo` required by default), prompts for your base `rclone_dir` and `rclone_remote` (default `gdrive`), creates `<rclone_dir>/<remote>/{mount,mirror}`, removes `root_folder_id = appDataFolder` from `rclone.conf` if present, persists paths in `~/.config/rclone/fzl-default.env`, and installs FZL commands (`fzl-rclone-montar-e-espelhar`, `fzl-rclone-mount-and-mirror`, `fzl-rclone-mount`, `fzl-rclone-umount`, `fzl-rclone-mirror`, `fzl-rclone-status`):

```bash
# 1. Rodar o playbook (aceitando os padrões com Enter)
ansible-playbook playbooks/desktop-rclone-gdrive-setup.yml

# 2. Simular montagem e espelhamento sem alterar nada no disco
fzl-rclone-montar-e-espelhar --dry-run

# 3. Montar e espelhar de fato (rclone mount + rclone sync)
fzl-rclone-montar-e-espelhar

# 4. Espelhar apenas adicionando/atualizando sem apagar arquivos locais extras
fzl-rclone-montar-e-espelhar --copy

# 5. Ver status ou desmontar
fzl-rclone-status
fzl-rclone-umount
```

### 18. Secure Fedora Desktop Disk Space Cleaner
Safely reclaims 20-30+ GB of disk space on Fedora workstations (especially Btrfs root/home partitions) by pruning disposable caches, Chrome on-device AI models (`OptGuideOnDeviceModel`), Brave Service Worker caches, Gradle and NPM caches, Docker build cache/containers, and systemd journal logs. Installs the standalone `fzl-desktop-disk-free-space-securelly` command.

```bash
ansible-playbook playbooks/desktop-fedora-disk-space-free-securelly.yml --ask-become-pass
```











## AI Agents & Documentation

The `ia-harness-setup.yml` playbook (and per-harness `ia-harness-<name>-*.yml` playbooks) installs and configures the unified AI harness suite. For architecture details, see [docs/features/ia-harness-architecture.md](docs/features/ia-harness-architecture.md) and [docs/iamachine-usage.org](docs/iamachine-usage.org).

Below are the links to official documentation and repositories:

| Harness / Tool | Category | Documentation / Link |
| :--- | :--- | :--- |
| **Hermes Agent** | Script / CLI | [Official Site](https://hermes-agent.nousresearch.com) |
| **Claude Code** | Native / NPM | [Official Docs](https://docs.anthropic.com/en/docs/agents-and-tools/claude-code) |
| **OpenAI Codex CLI** | NPM | [GitHub Repo](https://github.com/openai/codex) |
| **Gemini CLI** | NPM | [GitHub Repo](https://github.com/google/gemini-cli) |
| **GitHub Copilot** | NPM | [Official Docs](https://docs.github.com/en/copilot/using-github-copilot/using-github-copilot-in-the-command-line) |
| **OpenCode** | NPM | [Official Site](https://opencode.ai) |
| **Aider** | Python (venv) | [Official Site](https://aider.chat) |
| **Ollama** | Runtime | [Official Site](https://ollama.com) |
| **AI Memory (MCP)** | Binary / MCP | [GitHub Repo](https://github.com/akitaonrails/ai-memory) |


### 2. Deploy ProjCatracas VM
This provides a clean environment with only the essentials and Docker. 
1. Edit `inventory/hosts.ini` and add your VM IP under `[catracas_vms]`.
2. Run the playbook:
```bash
ansible-playbook playbooks/projcatracasvm-setup.yml -i inventory/hosts.ini -K
```



## Custom Start Commands (FZL Pattern)

This project implements a custom pattern for starting manually installed applications using `fzl-<app>-start` commands. These aliases run applications in the background using `nohup` to ensure they persist even after the terminal is closed.

### Available Commands

| Application | Provided by Playbook | Command |
| :--- | :--- | :--- |
| **Telegram Desktop** | `usermachine-setup.yml` | `fzl-telegram-start` |
| **IntelliJ IDEA** | `devmachine-setup.yml` | `fzl-intellij-start` |
| **PyCharm** | `devmachine-setup.yml` | `fzl-pycharm-start` |
| **WebStorm** | `devmachine-setup.yml` | `fzl-webstorm-start` |
| **VS Code** | `devmachine-setup.yml` | `fzl-vscode-start` |
| **DBeaver** | `devmachine-setup.yml` | `fzl-dbeaver-start` |
| **DataGrip** | `devmachine-setup.yml` | `fzl-datagrip-start` |
| **Hermes Agent** | `ia-harness-hermes-configure.yml` | `fzl-hermes`, `fzl-hermes--{run,status,doctor,update,sync-machine,init-project,skills,mcp,pitia}` |
| **Claude Code** | `ia-harness-claude-configure.yml` | `fzl-claude`, `fzl-claude--{run,status,doctor,update,sync-machine,init-project,skills,mcp}` |
| **Antigravity** | `ia-harness-antigravity-configure.yml` | `fzl-antigravity`, `fzl-antigravity--{start,stop,status,doctor,update,sync-machine,init-project,skills,mcp,logs}` |
| **GitHub Copilot CLI** | `ia-harness-copilot-configure.yml` | `fzl-copilot`, `fzl-copilot--{run,status,doctor,update,sync-machine,init-project,skills,mcp}` |
| **OpenAI Codex CLI** | `ia-harness-codex-configure.yml` | `fzl-codex`, `fzl-codex--{run,status,doctor,update,sync-machine,init-project,skills,mcp}` |
| **Aider** | `ia-harness-aider-configure.yml` | `fzl-aider`, `fzl-aider--{run,pitia,select,list-models,status,doctor,update,sync-machine,init-project,skills}` |
| **Gemini CLI** | `ia-harness-gemini-configure.yml` | `fzl-gemini`, `fzl-gemini--{run,status,doctor,update,sync-machine,init-project,skills,mcp}` |
| **OpenCode CLI** | `ia-harness-opencode-configure.yml` | `fzl-opencode`, `fzl-opencode--{run,status,doctor,update,sync-machine,init-project,skills,mcp}` |
| **Ollama** | `ia-harness-ollama-configure.yml` | `fzl-ollama`, `fzl-ollama--{start,stop,status,doctor,update,models,pull,logs}` |
| **AI Memory** | `ia-harness-ai-memory-configure.yml` | `fzl-ai-memory`, `fzl-ai-memory--{start,stop,status,doctor,update,web,logs}` |
| **Pitia UNESP** | `ia-harness-pitia-configure.yml` | `fzl-pitia`, `fzl-pitia--{run,start,stop,status,doctor,token,logs}` |
| **AI Desktop Apps** | `ia-harness-desktop-apps-install.yml` | `fzl-chatgpt`, `fzl-chatgpt--start`, `fzl-claude-desktop`, `fzl-claude-desktop--start` |
| **AI Config Backup** | `ia-harness-backup-setup.yml` | `fzl-ai-backup`, `fzl-ai-restore` |
| **Cursor** | `devmachine-setup.yml` | `fzl-cursor-start` |
| **Eclipse Modeling** | `devmachine-setup-ides.yml` / `devmachine-eclipse-modeling-update.yml` | `fzl-eclipse-modeling-start`, `fzl-eclipse-modeling`, `fzl-eclipse-modeling-logs` |
| **Eclipse Papyrus UML** | `uml-papirus-install.yml` / `uml-papirus-update.yml` | `fzl-papyrus-start`, `fzl-papyrus`, `fzl-papyrus-logs` (and `fzl-papirus-*`) |
| **AnyDesk** | `install-anydesk.yml` | `fzl-anydesk-start` |
| **scrcpy** | `install-scrcpy.yml` | `fzl-scrcpy-start`, `fzl-scrcpy`, `fzl-scrcpy-tcpip` |
<<<<<<< HEAD
| **rclone Google Drive** | `desktop-rclone-gdrive-setup.yml` | `fzl-rclone-montar-e-espelhar`, `fzl-rclone-mount-and-mirror`, `fzl-rclone-mount`, `fzl-rclone-umount`, `fzl-rclone-mirror`, `fzl-rclone-status` |
| **Ansible Playbook List** | `desktop-fzl-commands-setup.yml` | `fzl-ansible-artifacts--playbook-list` (or `fzl-playbook-list`) |
| **Ansible Playbook Run** | `desktop-fzl-commands-setup.yml` | `fzl-ansible-artifacts--playbook-run` (or `fzl-playbook-run`) |
| **Ansible Playbook Check** | `desktop-fzl-commands-setup.yml` | `fzl-ansible-artifacts--playbook-check` (or `fzl-playbook-check`) |
| **Ansible Vault Tool** | `desktop-fzl-commands-setup.yml` | `fzl-ansible-artifacts--vault-edit`, `vault-view`, `encrypt`, `decrypt` |
| **Ansible Inventory View** | `desktop-fzl-commands-setup.yml` | `fzl-ansible-artifacts--inventory-list` |
| **Ansible Doctor & Health** | `desktop-fzl-commands-setup.yml` | `fzl-ansible-artifacts--doctor` |
| **Ansible Docs Viewer** | `desktop-fzl-commands-setup.yml` | `fzl-ansible-artifacts--docs` |
| **Ansible Directory / Jump** | `desktop-fzl-commands-setup.yml` | `fzl-ansible-artifacts--dir`, `fzl-ansible-artifacts--cd` (`fzl-cd`) |
| **Ansible CLI Suite Hub** | `desktop-fzl-commands-setup.yml` | `fzl-ansible-artifacts` (or `fzl-ansible`) |
=======
| **Secure Disk Cleaner** | `desktop-fedora-disk-space-free-securelly.yml` | `fzl-desktop-disk-free-space-securelly` |
>>>>>>> 77ca613 (add fedora disk space playbook instructions in readme)


### How to use
After running the corresponding playbook, source your shell configuration to activate the new commands:
```bash
source ~/.bashrc
```
Then simply type the command (e.g., `fzl-telegram-start`) in your terminal to launch the application.
    
    
    
    
## TODO
### Mangage Browsers Plugins
IPvFoo, Zotero, FireShot, LibJsDetector

### OpenSource Fonts
sudo dnf install fira-code-fonts jetbrains-mono-fonts liberation-fonts google-noto-sans-fonts google-noto-emoji-color-fonts cascadia-fonts-all
### desktopmachine-sysadmintools
sudo dnf install kde-connect sudo dnf install timeshift
Timeshift creates snapshots of your root (and optionally home) directories. If an update or a bad config ever breaks your system, you can restore a snapshot and get back to a working desktop without reinstalling Fedora 44.
sudo dnf remove tlp tlp-rdw
Boost Performance with auto-cpufreq

If you run Fedora 44 on a laptop and want full CPU control, install auto-cpufreq. It automatically manages CPU frequency and power based on your workload. This is best suited for systems with powerful CPUs.

Important: Remove TLP first if it’s installed, to avoid conflicts:

sudo nano /etc/security/pwquality.conf
minlen = 3
minclass = 0

