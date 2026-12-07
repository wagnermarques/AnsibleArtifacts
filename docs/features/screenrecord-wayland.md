# Feature: fzl-screenrecord-wayland — working capture, sound, user options

## Objective
Make `fzl-screenrecord-wayland` (role `ffmpeg_screenrecord`, playbook
`playbooks/ffmpeg-screenrecord-commands-setup.yml`) record a usable screencast with
sound on a GNOME/Wayland Fedora machine, and let the user choose options when running it.

## Scope
**In:** DRM device detection, sudo handling, VAAPI/software encoding with fallback,
sound capture (system + mic) via the user's PipeWire, CLI flags and interactive prompts,
choosing which monitor to record, separate microphone / computer-sound volume.
**Out:** mouse-cursor capture (kmsgrab can't see GNOME's cursor plane), the X11 command,
installing RPM Fusion's `mesa-va-drivers-freeworld` from the role, recording
several monitors at once in one video.

## Acceptance Criteria
- Running `fzl-screenrecord-wayland` with no arguments in a terminal asks for sound,
  fps, encoder and output file; Enter keeps each default.
- Flags (`-a`, `-r`, `-m`, `-d`, `-y`, `-i`) skip/force the questions.
- The recording works without `card0` and without manual `sudo`; the file is owned by the user.
- Without H.264 VAAPI encode, the script falls back to libx264 automatically.
- The output has an AAC audio track (system sound, mic, or both mixed).
- With more than one monitor, the user picks one (prompt, `-M DP-3` or `-M 2`); `-l` lists them.
- Microphone and computer-sound volume can be raised (prompt, `--mic-vol`, `--sys-vol`) without clipping.

## Task Breakdown
| # | Task | Why | Status |
|---|------|-----|--------|
| 1 | Auto-detect `/dev/dri/card*`; re-exec with sudo; chown output | Fedora AMD exposes `card1` only; kmsgrab needs CAP_SYS_ADMIN; root-owned files annoy the user | ✅ |
| 2 | VAAPI encode via `hwmap`, fix `-framerate` as input option | `hwdownload` fails on AMD tiled framebuffers; the fps option was ignored as an output option | ✅ |
| 3 | Software fallback (VAAPI convert → `hwdownload` → libx264) | Fedora's stock Mesa has H.264/HEVC encode disabled ("No usable encoding profile found") | ✅ |
| 4 | Sound via `PULSE_SERVER=unix:/run/user/<uid>/pulse/native`, `amix` for both | ffmpeg runs as root and has no access to the user's audio session by default | ✅ |
| 5 | CLI flags + interactive prompts before the sudo re-exec | User asked to choose options at run time; prompts must run as the user, before sudo | ✅ |
| 6 | Monitor choice: sysfs `connector_id` → libdrm (ctypes) encoder → CRTC → `kmsgrab -crtc_id`; name from EDID | kmsgrab otherwise grabs whatever plane it finds first; Python is always present on Ansible hosts, so no extra package (e.g. `drm_info`) is needed | ✅ |
| 7 | Per-source `volume` filter, then `amix` and `alimiter` | User asked for louder audio; the mic is often much quieter than system sound, so they need separate controls, and boosting without a limiter distorts | ✅ |

## What Was Done
- File: `roles/ffmpeg_screenrecord/templates/fzl-screenrecord-wayland.j2`.
- Tasks 1–3: user confirmed recording works (2026-12-07).
- Task 4: as the user, captured 2 s of headset monitor + webcam mic with `amix`
  → AAC file of 1.99 s. A full recording as root with sound still needs the user's confirmation.
- Task 5: tested with a stub `sudo`. The prompts (mic / 60 fps / default encoder /
  custom path) and the flags (`-a system -r 24 -m sw`) are passed on correctly to the
  sudo step. An invalid `-a loud` exits with code 2.
- Fix: the bash `${#array[@]}` contains `{#`, which starts a Jinja2 comment, so the
  template failed to render ("Missing end of comment tag"). The script body is now
  inside `{% raw %}…{% endraw %}`. Checked by rendering it with Ansible's `template`
  module, then running `bash -n` and a stub-`sudo` run on the result.
- Task 6: `-l` lists `DP-2`/`DP-3` (DELL P2723QE, 3840x2160) → CRTC 381/387. A prompt
  answer of `2` passes `FZL_SR_MONITOR=DP-3` to the sudo step, and `-M 1` → `DP-2`.
  An unknown monitor exits with code 2 and prints the list.
- Tasks 4 and 5: user confirmed recording with sound works (2026-12-07). Task 6 still
  needs a real recording as root.
- Task 7: with the real devices (as the user, using a test video in place of kmsgrab), mic x1.0 →
  mean -39.1 dB / max -24.6 dB; mic x3.0 → mean -27.3 dB / max -12.5 dB. The flags
  `--mic-vol 2.5 --sys-vol 6dB` and the prompt answers reach the sudo step; `--mic-vol loud` exits with code 2.
- Checks: `bash -n` on the Ansible-rendered script OK;
  `ansible-playbook --syntax-check playbooks/ffmpeg-screenrecord-commands-setup.yml` OK.
