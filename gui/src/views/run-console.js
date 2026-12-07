import { LitElement, css, html, nothing } from 'lit'
import { I18nController } from 'fzl-fund-appshell--lit'

/** Live output of a run (from run-store), with status and auto-scroll. */
export class RunConsole extends LitElement {
  static properties = {
    run: { type: Object },
    tick: { type: Number },
  }

  static styles = css`
    :host {
      display: block;
      margin: 0 0 16px;
    }
    .head {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
      font-weight: 600;
    }
    .status {
      font-size: 0.8rem;
      font-weight: 500;
      padding: 2px 10px;
      border-radius: 999px;
      background: var(--md-sys-color-surface-container-high);
    }
    .status.ok {
      background: var(--md-sys-color-tertiary-container);
      color: var(--md-sys-color-on-tertiary-container);
    }
    .status.failed {
      background: var(--md-sys-color-error-container);
      color: var(--md-sys-color-on-error-container);
    }
    pre {
      margin: 0;
      min-height: 120px;
      max-height: 60vh;
      overflow: auto;
      padding: 12px;
      border-radius: 8px;
      background: var(--md-sys-color-inverse-surface);
      color: var(--md-sys-color-inverse-on-surface);
      font-size: 0.82rem;
      line-height: 1.4;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .stderr {
      color: var(--md-sys-color-inverse-primary);
    }
    .meta {
      opacity: 0.7;
    }
  `

  constructor() {
    super()
    this._i18n = new I18nController(this)
    this.run = null
  }

  _stickToBottom = true

  willUpdate() {
    const pre = this.renderRoot?.querySelector?.('pre')
    this._stickToBottom = !pre || pre.scrollHeight - pre.scrollTop - pre.clientHeight < 40
  }

  updated() {
    const pre = this.renderRoot.querySelector('pre')
    if (pre && this._stickToBottom) pre.scrollTop = pre.scrollHeight
  }

  render() {
    const t = this._i18n.t.bind(this._i18n)
    const r = this.run
    const status = r
      ? {
          running: t('gui.console.running'),
          ok: t('gui.console.ok'),
          failed: t('gui.console.failed', { code: r.code ?? '?' }),
          cancelled: t('gui.console.cancelled'),
        }[r.status]
      : null
    return html`
      <div class="head">
        ${t('gui.console.title')}
        ${status ? html`<span class="status ${r.status}" role="status">${status}</span>` : nothing}
      </div>
      <pre tabindex="0" aria-label=${t('gui.console.title')}>${r
          ? r.lines.map((l) => html`<span class=${l.stream}>${l.line}\n</span>`)
          : t('gui.console.idle')}</pre>
    `
  }
}

customElements.define('run-console', RunConsole)
