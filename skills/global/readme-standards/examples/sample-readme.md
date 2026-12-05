# FZL-NVR: FazLog Network Video Recorder & RTSP Stream Monitor

[![CI](https://img.shields.io/badge/build-passing-brightgreen)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Linux%20%7C%20Fedora%20%7C%20Ubuntu-blue)](#)
[![Status](https://img.shields.io/badge/status-active-success)](#project-status)

> Lightweight, high-throughput Network Video Recorder (NVR) daemon for RTSP camera ingestion, automated motion clips, and local storage retention.

---

## Description

**FZL-NVR** is an efficient video surveillance ingest daemon engineered for multi-camera deployments in remote farm and industrial environments. It connects to ONVIF / RTSP camera feeds, records continuous H.264/H.265 streams with low CPU overhead via hardware-accelerated transcoding (VA-API / NVENC), and provides an HTTP/WebSocket API for live view streaming.

### Key Features
- **Zero-Copy RTSP Ingestion**: Direct containerization of RTSP camera streams without re-encoding unless requested.
- **Automated Retention Management**: Configurable FIFO disk quotas per channel with automatic rotation.
- **Hardware Acceleration**: Built-in support for Intel VA-API, AMD AMF, and NVIDIA NVENC decoding pipelines.
- **Health Check & Auto-Reconnect**: Automatic exponential backoff reconnection when camera feeds disconnect.
- **REST & WebSocket API**: Programmatic snapshot retrieval and live frame multiplexing.

### Background & Differentiators
Unlike heavier NVR suites such as Shinobi or ZoneMinder, FZL-NVR is distributed as a single lightweight binary or systemd service, requiring minimal RAM (< 120MB for 8 concurrent 1080p feeds) and no heavy relational database.

---

## Badges

The project uses badges from [Shields.io](https://shields.io/) to track:
- CI pipeline build status and unit test pass rates.
- Code coverage via Codecov.
- Release version on GitHub Releases.
- Target Linux distributions and hardware acceleration backend compatibility.

---

## Visuals

```mermaid
flowchart LR
    CAM1["IP Camera 1 (RTSP)"] -->|H.264/H.265| NVR["FZL-NVR Daemon"]
    CAM2["IP Camera 2 (RTSP)"] -->|H.264/H.265| NVR
    NVR --> DISK["Local Storage (/var/nvr/recordings)"]
    NVR --> API["HTTP / WebSocket Stream (port 8554)"]
    API --> WEB["Web Live Viewer / Mobile Client"]
```

*Interactive terminal logs with live feed stats:*
```text
[2026-11-01 14:30:12] [INFO] [cam01-gate] Connected to rtsp://192.168.1.100:554/live (1080p@25fps)
[2026-11-01 14:30:12] [INFO] [cam02-barn] Connected to rtsp://192.168.1.101:554/live (1080p@25fps)
[2026-11-01 14:30:15] [INFO] Segment cam01-gate_20261101_143000.mp4 written (15.2 MB)
```

---

## Installation

### Prerequisites & Requirements
- **Operating System**: Linux (Fedora 40+, Ubuntu 22.04+, Debian 12+)
- **System Tools**: `ffmpeg` (>= 6.0), `curl`, `systemd`
- **Hardware**: x86_64 or aarch64 CPU; Intel QuickSync or NVIDIA GPU recommended for multi-camera feeds.

### Step-by-Step Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/fzlsoft/fzlnvr.git
   cd fzlnvr
   ```

2. **Run the automated setup script:**
   ```bash
   ./scripts/install-dependencies.sh
   ```

3. **Build the binary:**
   ```bash
   make build
   ```

4. **Install systemd service:**
   ```bash
   sudo make install
   sudo systemctl daemon-reload
   ```

---

## Usage

### Quickstart (Smallest Runnable Example)
Start FZL-NVR with a single camera configuration:

```bash
./bin/fzlnvr --config configs/cameras.example.yaml
```

Expected output:
```text
[fzlnvr] Configuration loaded: 1 camera defined.
[fzlnvr] Ingesting channel [cam01] -> rtsp://192.168.1.50:554/stream1
[fzlnvr] Web dashboard listening at http://localhost:8554/
```

### Configuration Example
Create `configs/cameras.yaml`:
```yaml
storage:
  path: "/var/nvr/recordings"
  max_gb: 500
cameras:
  - id: "cam01"
    name: "Front Gate"
    url: "rtsp://admin:secret@192.168.1.50:554/stream1"
    segment_duration_seconds: 60
```

---

## Support

- **Issue Tracker**: File bug reports and feature suggestions on [GitHub Issues](https://github.com/fzlsoft/fzlnvr/issues).
- **Discussions**: Ask questions in [GitHub Discussions](https://github.com/fzlsoft/fzlnvr/discussions).
- **Direct Contact**: Reach the maintainers at `dev@fzlsoft.com`.

---

## Roadmap

- [x] Initial RTSP streaming and continuous segmenting engine
- [x] Hardware accelerated transcoding via VA-API
- [ ] ONVIF auto-discovery for local network IP cameras
- [ ] Motion detection alerts via webhook / Telegram notification
- [ ] Edge-AI object detection integration (YOLOv8 / TensorRT)

---

## Contributing

We welcome contributions to FZL-NVR!

1. Fork this repository and create a feature branch (`git checkout -b feat/camera-auto-discovery`).
2. Run code style check and tests before submitting:
   ```bash
   make lint
   make test
   ```
3. Commit using [Conventional Commits](https://www.conventionalcommits.org/) (e.g. `feat(ingest): add sub-stream recording fallback`).
4. Submit a Pull Request targeting the `main` branch.

---

## Authors and acknowledgment

- **Lead Developer**: Wagner / FzlSoft Team
- Special thanks to the FFmpeg and GStreamer open-source communities for foundational media handling libraries.

---

## License

This project is licensed under the [MIT License](LICENSE).

---

## Project status

**Active**: FZL-NVR is in active development. We actively review pull requests and issue submissions.
