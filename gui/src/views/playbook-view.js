import { LitElement, css, html, nothing } from 'lit'
import { I18nController } from 'fzl-fund-appshell--lit'
import { readPlaybook } from '../api.js'
import { runStore } from '../run-store.js'
import './run-console.js'

/** Parses the free-form extra vars box: a JSON object or key=value lines. */
export function parseExtraVars(text) {
  const src = text.trim()
  if (!src) return {}
  if (src.startsWith('{')) {
    const obj = JSON.parse(src)
    if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('JSON must be an object')
    return obj
  }
  const out = {}
  for (const [i, raw] of src.split('\n').entries()) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq < 1) throw new Error(`line ${i + 1}: expected key=value`)
    out[line.slice(0, eq).trim()] = line.slice(eq + 1).trim()
  }
  return out
}

/** One playbook: description, form built from vars_prompt / play vars, actions and output. */
export class PlaybookView extends LitElement {
  static properties = {
    playbook: { type: Object },
    stem: { type: String },
    _answers: { state: true },
    _confirms: { state: true },
    _vars: { state: true },
    _extra: { state: true },
    _sudo: { state: true },
    _verbosity: { state: true },
    _error: { state: true },
    _source: { state: true },
    _tick: { state: true },
  }

  static styles = css`
    :host {
      display: block;
      padding: 16px 24px 48px;
      max-width: 1100px;
      margin: 0 auto;
      color: var(--md-sys-color-on-surface);
    }
    h1 {
      font-size: 1.4rem;
      margin: 0 0 4px;
    }
    .file {
      font-family: ui-monospace, monospace;
      color: var(--md-sys-color-on-surface-variant);
      font-size: 0.85rem;
    }
    .desc {
      white-space: pre-wrap;
      margin: 12px 0;
      color: var(--md-sys-color-on-surface-variant);
    }
    dl {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 4px 12px;
      margin: 8px 0 16px;
      font-size: 0.9rem;
    }
    dt {
      font-weight: 600;
    }
    dd {
      margin: 0;
      font-family: ui-monospace, monospace;
    }
    fieldset {
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px;
      padding: 12px 16px 16px;
      margin: 0 0 16px;
      display: grid;
      gap: 12px;
    }
    legend {
      padding: 0 6px;
      font-weight: 600;
    }
    details {
      border: 1px solid var(--md-sys-color-outline-variant);
      border-radius: 12px;
      padding: 8px 16px;
      margin: 0 0 16px;
    }
    details[open] {
      padding-bottom: 16px;
    }
    summary {
      cursor: pointer;
      font-weight: 600;
      padding: 4px 0;
    }
    summary:focus-visible {
      outline: 3px solid var(--md-sys-color-primary);
      outline-offset: 2px;
    }
    .vars {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 12px;
      margin-top: 12px;
    }
    .switch {
      display: flex;
      align-items: center;
      gap: 12px;
      font-family: ui-monospace, monospace;
    }
    textarea {
      width: 100%;
      box-sizing: border-box;
      min-height: 72px;
      font-family: ui-monospace, monospace;
      font-size: 0.9rem;
      padding: 8px;
      border-radius: 8px;
      border: 1px solid var(--md-sys-color-outline);
      background: var(--md-sys-color-surface);
      color: var(--md-sys-color-on-surface);
    }
    label.block {
      display: grid;
      gap: 6px;
      font-size: 0.9rem;
    }
    select {
      font: inherit;
      padding: 6px 8px;
      border-radius: 8px;
      border: 1px solid var(--md-sys-color-outline);
      background: var(--md-sys-color-surface);
      color: var(--md-sys-color-on-surface);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      margin: 8px 0 16px;
    }
    .actions .spacer {
      flex: 1;
    }
    .notice {
      padding: 10px 14px;
      border-radius: 12px;
      background: var(--md-sys-color-error-container);
      color: var(--md-sys-color-on-error-container);
      margin: 8px 0;
    }
    pre.source {
      max-height: 420px;
      overflow: auto;
      font-size: 0.82rem;
      background: var(--md-sys-color-surface-container);
      padding: 12px;
      border-radius: 8px;
    }
  `

  constructor() {
    super()
    this._i18n = new I18nController(this)
    this.playbook = null
    this.stem = ''
    this._verbosity = 0
    this._reset()
  }

  _reset() {
    this._answers = {}
    this._confirms = {}
    this._vars = {}
    this._extra = ''
    this._sudo = ''
    this._error = null
    this._source = null
  }

  connectedCallback() {
    super.connectedCallback()
    this._unsub = runStore.subscribe(() => (this._tick = (this._tick ?? 0) + 1))
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this._unsub?.()
  }

  willUpdate(changed) {
    if (changed.has('playbook') && changed.get('playbook')?.file !== this.playbook?.file) {
      this._reset()
      for (const p of this.playbook?.prompts ?? []) this._answers[p.name] = p.default ?? ''
    }
  }

  /** Values sent as `-e @file`: prompts always; play vars only when changed. */
  _collectVars() {
    const t = this._i18n.t.bind(this._i18n)
    const b = this.playbook
    const vars = {}
    for (const p of b.prompts) {
      const v = this._answers[p.name] ?? ''
      if (p.confirm && v !== (this._confirms[p.name] ?? '')) {
        throw new Error(t('gui.playbook.confirmMismatch', { name: p.name }))
      }
      vars[p.name] = v
    }
    for (const v of b.vars) {
      if (!(v.name in this._vars)) continue
      const val = this._vars[v.name]
      if (v.kind === 'bool') {
        if (String(val) !== v.default) vars[v.name] = val
      } else if (val !== '' && val !== v.default) {
        vars[v.name] = v.kind === 'number' && val.trim() !== '' && !Number.isNaN(Number(val)) ? Number(val) : val
      }
    }
    try {
      Object.assign(vars, parseExtraVars(this._extra))
    } catch (e) {
      throw new Error(t('gui.playbook.extraInvalid', { error: e.message }))
    }
    return vars
  }

  async _start(mode) {
    this._error = null
    try {
      const request = {
        file: this.playbook.file,
        mode,
        vars: mode === 'syntax' ? {} : this._collectVars(),
        becomePassword: mode === 'syntax' ? null : this._sudo || null,
        verbosity: Number(this._verbosity) || 0,
      }
      await runStore.start(this.stem, request)
    } catch (e) {
      this._error = e?.message ?? String(e)
    }
  }

  async _toggleSource(e) {
    if (e.target.open && this._source === null) {
      try {
        this._source = await readPlaybook(this.playbook.file)
      } catch (err) {
        this._source = String(err)
      }
    }
  }

  render() {
    const t = this._i18n.t.bind(this._i18n)
    const b = this.playbook
    if (!b) return html`<p class="notice" role="alert">${t('gui.playbook.notFound', { stem: this.stem })}</p>`
    const run = runStore.latest(this.stem)
    const running = run?.status === 'running'

    return html`
      <h1>${b.title}</h1>
      <div class="file">playbooks/${b.file}</div>
      ${b.description ? html`<p class="desc">${b.description}</p>` : nothing}
      ${b.parseError ? html`<p class="notice">${t('gui.playbook.parseError', { error: b.parseError })}</p>` : nothing}
      <dl>
        ${b.hosts.length ? html`<dt>${t('gui.playbook.hosts')}</dt><dd>${b.hosts.join(', ')}</dd>` : nothing}
        ${b.imports.length ? html`<dt>${t('gui.playbook.imports')}</dt><dd>${b.imports.join(', ')}</dd>` : nothing}
      </dl>

      ${b.prompts.length ? this._renderPrompts(b, t) : nothing}
      ${b.vars.length ? this._renderVars(b, t) : nothing}

      <details>
        <summary>${t('gui.playbook.extra')}</summary>
        <textarea
          aria-label=${t('gui.playbook.extra')}
          spellcheck="false"
          placeholder="use_system_pkg=true"
          .value=${this._extra}
          @input=${(e) => (this._extra = e.target.value)}
        ></textarea>
      </details>

      ${b.needsBecome
        ? html`<fieldset>
            <legend>${t('gui.playbook.sudo')}</legend>
            <md-outlined-text-field
              type="password"
              autocomplete="off"
              label=${t('gui.playbook.sudo')}
              supporting-text=${t('gui.playbook.sudoHelp')}
              .value=${this._sudo}
              @input=${(e) => (this._sudo = e.target.value)}
            ></md-outlined-text-field>
          </fieldset>`
        : nothing}

      <div class="actions">
        <md-outlined-button ?disabled=${running} @click=${() => this._start('syntax')}>
          <md-icon slot="icon">rule</md-icon>${t('gui.playbook.syntax')}
        </md-outlined-button>
        <md-outlined-button ?disabled=${running} @click=${() => this._start('check')}>
          <md-icon slot="icon">science</md-icon>${t('gui.playbook.check')}
        </md-outlined-button>
        <md-filled-button ?disabled=${running} @click=${() => this._start('run')}>
          <md-icon slot="icon">play_arrow</md-icon>${t('gui.playbook.run')}
        </md-filled-button>
        ${running
          ? html`<md-text-button @click=${() => runStore.cancel(this.stem)}>
              <md-icon slot="icon">stop</md-icon>${t('gui.playbook.cancel')}
            </md-text-button>`
          : nothing}
        <span class="spacer"></span>
        <label class="switch">
          ${t('gui.playbook.verbosity')}
          <select .value=${String(this._verbosity)} @change=${(e) => (this._verbosity = e.target.value)}>
            ${[0, 1, 2, 3, 4].map((n) => html`<option value=${n}>${n ? '-' + 'v'.repeat(n) : '—'}</option>`)}
          </select>
        </label>
        ${run && !running
          ? html`<md-text-button @click=${() => runStore.clear(this.stem)}>${t('gui.playbook.clear')}</md-text-button>`
          : nothing}
      </div>
      ${this._error ? html`<p class="notice" role="alert">${this._error}</p>` : nothing}

      <run-console .run=${run} .tick=${this._tick}></run-console>

      <details @toggle=${this._toggleSource}>
        <summary>${t('gui.playbook.source')}</summary>
        <pre class="source">${this._source ?? '…'}</pre>
      </details>
    `
  }

  _renderPrompts(b, t) {
    return html`
      <fieldset>
        <legend>${t('gui.playbook.prompts')}</legend>
        ${b.prompts.map(
          (p) => html`
            <md-outlined-text-field
              label=${p.prompt}
              supporting-text=${p.name}
              type=${p.private ? 'password' : 'text'}
              autocomplete="off"
              .value=${this._answers[p.name] ?? ''}
              @input=${(e) => (this._answers = { ...this._answers, [p.name]: e.target.value })}
            ></md-outlined-text-field>
            ${p.confirm
              ? html`<md-outlined-text-field
                  label=${t('gui.playbook.confirm', { prompt: p.prompt })}
                  type=${p.private ? 'password' : 'text'}
                  autocomplete="off"
                  .value=${this._confirms[p.name] ?? ''}
                  @input=${(e) => (this._confirms = { ...this._confirms, [p.name]: e.target.value })}
                ></md-outlined-text-field>`
              : nothing}
          `,
        )}
      </fieldset>
    `
  }

  _renderVars(b, t) {
    return html`
      <details>
        <summary>${t('gui.playbook.vars', { count: b.vars.length })}</summary>
        <div class="vars">
          ${b.vars.map((v) =>
            v.kind === 'bool'
              ? html`<label class="switch">
                  <md-switch
                    ?selected=${(this._vars[v.name] ?? v.default === 'true') === true}
                    @change=${(e) => (this._vars = { ...this._vars, [v.name]: e.target.selected })}
                  ></md-switch>
                  ${v.name}
                </label>`
              : html`<md-outlined-text-field
                  label=${v.name}
                  type=${v.kind === 'number' ? 'number' : 'text'}
                  supporting-text=${v.templated ? t('gui.playbook.computed', { expr: v.default }) : ''}
                  .value=${this._vars[v.name] ?? (v.templated ? '' : v.default)}
                  @input=${(e) => (this._vars = { ...this._vars, [v.name]: e.target.value })}
                ></md-outlined-text-field>`,
          )}
        </div>
      </details>
    `
  }
}

customElements.define('playbook-view', PlaybookView)
