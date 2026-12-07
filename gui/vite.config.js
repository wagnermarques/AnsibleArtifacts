import { defineConfig, mergeConfig } from 'vite'
import { appshellConfig } from 'fzl-fund-appshell--lit/vite'
import appshell from './appshell.config.js'

// appshell preset (build constants, a11y fonts, single Lit copy) + the
// settings Tauri expects from its dev server.
export default defineConfig(
  mergeConfig(
    appshellConfig({
      ...appshell,
      manifest: {
        name: 'FZL Ansible GUI',
        short_name: 'Ansible GUI',
        description: 'Browse, check and run the AnsibleArtifacts playbooks',
      },
    }),
    {
      clearScreen: false,
      server: { port: 5174, strictPort: true, watch: { ignored: ['**/src-tauri/**', '**/vendor/**'] } },
      envPrefix: ['VITE_', 'TAURI_ENV_'],
      build: { target: 'es2022', outDir: 'dist', emptyOutDir: true },
    },
  ),
)
