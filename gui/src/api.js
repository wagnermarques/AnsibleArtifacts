// Thin wrapper over the Tauri commands/events exposed by src-tauri/src/main.rs.
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'

export const inTauri = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

export const repoInfo = () => invoke('repo_info')
export const listPlaybooks = () => invoke('list_playbooks')
export const readPlaybook = (file) => invoke('read_playbook', { file })
/** mode: 'syntax' | 'check' | 'run'. Resolves to the run id. */
export const runPlaybook = (request) => invoke('run_playbook', { request })
export const cancelRun = (runId) => invoke('cancel_run', { runId })

/** handler({ runId, stream: 'stdout'|'stderr'|'meta', line }) → unlisten() */
export const onRunOutput = (handler) => listen('run-output', (e) => handler(e.payload))
/** handler({ runId, code, cancelled }) → unlisten() */
export const onRunFinished = (handler) => listen('run-finished', (e) => handler(e.payload))

let cache = null
/** Playbooks are read once per app start (reload the window to rescan). */
export async function playbooks() {
  cache ??= await listPlaybooks()
  return cache
}
export const findPlaybook = (stem) => (cache ?? []).find((b) => b.stem === stem)
