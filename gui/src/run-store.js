// Keeps run output outside the views, so a run keeps streaming (and is still
// there) when the user navigates to another page and comes back.
import { onRunFinished, onRunOutput, runPlaybook, cancelRun } from './api.js'

const MAX_LINES = 20000
const runs = new Map() // runId → { runId, stem, mode, lines, status, code }
const latestByStem = new Map() // stem → runId
const subscribers = new Set()
let listening = null

function entry(runId) {
  let r = runs.get(runId)
  if (!r) {
    // Output can arrive before invoke() resolves with the id: keep it.
    r = { runId, stem: null, mode: null, lines: [], status: 'running', code: null }
    runs.set(runId, r)
  }
  return r
}

function notify() {
  for (const fn of subscribers) fn()
}

async function ensureListening() {
  listening ??= Promise.all([
    onRunOutput(({ runId, stream, line }) => {
      const r = entry(runId)
      r.lines.push({ stream, line })
      if (r.lines.length > MAX_LINES) r.lines.splice(0, r.lines.length - MAX_LINES)
      notify()
    }),
    onRunFinished(({ runId, code, cancelled }) => {
      const r = entry(runId)
      r.code = code
      r.status = cancelled ? 'cancelled' : code === 0 ? 'ok' : 'failed'
      notify()
    }),
  ])
  return listening
}

export const runStore = {
  subscribe(fn) {
    subscribers.add(fn)
    ensureListening()
    return () => subscribers.delete(fn)
  },
  latest(stem) {
    const id = latestByStem.get(stem)
    return id === undefined ? null : runs.get(id) ?? null
  },
  isRunning(stem) {
    return this.latest(stem)?.status === 'running'
  },
  async start(stem, request) {
    await ensureListening()
    const runId = await runPlaybook(request)
    const r = entry(runId)
    r.stem = stem
    r.mode = request.mode
    latestByStem.set(stem, runId)
    notify()
    return runId
  },
  cancel(stem) {
    const r = this.latest(stem)
    return r && r.status === 'running' ? cancelRun(r.runId) : Promise.resolve()
  },
  clear(stem) {
    const id = latestByStem.get(stem)
    if (id !== undefined && runs.get(id)?.status !== 'running') {
      runs.delete(id)
      latestByStem.delete(stem)
      notify()
    }
  },
}
