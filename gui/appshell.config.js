// Values of the FZL Ansible GUI for the fzl-fund-ui appshell (read by
// vite.config.js at build time). Only plain values: this file runs in Node.
// Web-only features (login, analytics, push, WebRTC, invites, wake lock) are
// off: this is a local desktop tool running inside Tauri.
import { defineAppShellConfig } from 'fzl-fund-appshell--lit/config'

export default defineAppShellConfig({
  title: 'FZL Ansible GUI',
  storagePrefix: 'fzl-ansible-gui',
  accessibility: {
    fonts: ['atkinson', 'opendyslexic'],
    themes: ['light', 'dark', 'high-contrast-light', 'high-contrast-dark'],
    textScale: { min: 1, max: 2 },
    defaults: { font: 'system', theme: 'system', textScale: 1 },
  },
  wakeLock: { enabled: false },
  webrtc: { enabled: false },
  invites: { enabled: false },
  socialAuth: { enabled: false },
})
