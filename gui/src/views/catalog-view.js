import { LitElement, css, html, nothing } from 'lit'
import { I18nController } from 'fzl-fund-appshell--lit'
import { groupIcon, groupLabel } from '../locales.js'

/** Playbook list, grouped by prefix, with search. */
export class CatalogView extends LitElement {
  static properties = {
    playbooks: { type: Array },
    group: { type: String },
    error: { type: String },
    repo: { type: Object },
    _query: { state: true },
  }

  static styles = css`
    :host {
      display: block;
      padding: 16px 24px 48px;
      max-width: 1100px;
      margin: 0 auto;
      color: var(--md-sys-color-on-surface);
    }
    .top {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    md-outlined-text-field {
      flex: 1 1 320px;
      max-width: 520px;
    }
    .meta {
      font-size: 0.85rem;
      color: var(--md-sys-color-on-surface-variant);
    }
    .notice {
      padding: 12px 16px;
      border-radius: 12px;
      background: var(--md-sys-color-error-container);
      color: var(--md-sys-color-on-error-container);
      margin: 12px 0;
    }
    h2 {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 1.05rem;
      font-weight: 600;
      margin: 24px 0 8px;
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 8px;
    }
    a {
      display: block;
      height: 100%;
      box-sizing: border-box;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid var(--md-sys-color-outline-variant);
      background: var(--md-sys-color-surface-container-low);
      color: inherit;
      text-decoration: none;
    }
    a:hover {
      background: var(--md-sys-color-surface-container-high);
    }
    a:focus-visible {
      outline: 3px solid var(--md-sys-color-primary);
      outline-offset: 2px;
    }
    .title {
      font-weight: 600;
      line-height: 1.3;
    }
    .file {
      font-family: ui-monospace, monospace;
      font-size: 0.8rem;
      color: var(--md-sys-color-on-surface-variant);
      margin-top: 2px;
      word-break: break-all;
    }
    .badges {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-top: 8px;
    }
    .badge {
      font-size: 0.72rem;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--md-sys-color-secondary-container);
      color: var(--md-sys-color-on-secondary-container);
    }
    .badge.warn {
      background: var(--md-sys-color-error-container);
      color: var(--md-sys-color-on-error-container);
    }
  `

  constructor() {
    super()
    this._i18n = new I18nController(this)
    this.playbooks = []
    this.group = null
    this.error = null
    this.repo = null
    this._query = ''
  }

  _filtered() {
    const q = this._query.trim().toLowerCase()
    return this.playbooks.filter(
      (b) =>
        (!this.group || b.group === this.group) &&
        (!q || b.file.toLowerCase().includes(q) || b.title.toLowerCase().includes(q) || b.description.toLowerCase().includes(q)),
    )
  }

  render() {
    const t = this._i18n.t.bind(this._i18n)
    const list = this._filtered()
    const groups = [...new Set(list.map((b) => b.group))]
    return html`
      <div class="top">
        <md-outlined-text-field
          type="search"
          label=${t('gui.catalog.search')}
          .value=${this._query}
          @input=${(e) => (this._query = e.target.value)}
        >
          <md-icon slot="leading-icon">search</md-icon>
        </md-outlined-text-field>
        <div class="meta" aria-live="polite">${t('gui.catalog.count', { count: list.length })}</div>
      </div>
      ${this.repo
        ? html`<div class="meta">
            ${t('gui.catalog.repo', { root: this.repo.root })} · ${this.repo.ansibleVersion ?? t('gui.catalog.noAnsible')}
          </div>`
        : nothing}
      ${this.error ? html`<div class="notice" role="alert">${this.error}</div>` : nothing}
      ${!this.error && list.length === 0 ? html`<p>${t('gui.catalog.empty')}</p>` : nothing}
      ${groups.map(
        (g) => html`
          <section aria-labelledby="g-${g}">
            <h2 id="g-${g}"><md-icon aria-hidden="true">${groupIcon(g)}</md-icon>${groupLabel(g)}</h2>
            <ul>
              ${list.filter((b) => b.group === g).map((b) => this._card(b, t))}
            </ul>
          </section>
        `,
      )}
    `
  }

  _card(b, t) {
    return html`
      <li>
        <a href="#/playbook/${encodeURIComponent(b.stem)}">
          <div class="title">${b.title}</div>
          <div class="file">${b.file}</div>
          <div class="badges">
            ${b.needsBecome ? html`<span class="badge">${t('gui.badge.sudo')}</span>` : nothing}
            ${b.prompts.length
              ? html`<span class="badge">${t('gui.badge.prompts', { count: b.prompts.length })}</span>`
              : nothing}
            ${b.imports.length ? html`<span class="badge">${t('gui.badge.imports')}</span>` : nothing}
            ${b.parseError ? html`<span class="badge warn">${t('gui.badge.parseError')}</span>` : nothing}
          </div>
        </a>
      </li>
    `
  }
}

customElements.define('catalog-view', CatalogView)
