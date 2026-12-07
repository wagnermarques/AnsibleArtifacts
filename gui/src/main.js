import { html } from 'lit'
import 'fzl-fund-appshell--lit/styles/theme.css'
import { createAppShell, pattern, t } from 'fzl-fund-appshell--lit'
import { findPlaybook, inTauri, playbooks, repoInfo } from './api.js'
import { catalogs, groupIcon, groupLabel, supportedLocales } from './locales.js'
import './views/catalog-view.js'
import './views/playbook-view.js'

async function main() {
  let books = []
  let repo = null
  let error = null
  if (inTauri()) {
    try {
      ;[books, repo] = await Promise.all([playbooks(), repoInfo()])
    } catch (e) {
      error = { key: 'gui.catalog.loadError', params: { error: String(e) } }
    }
  } else {
    error = { key: 'gui.catalog.notTauri' }
  }
  const groups = [...new Set(books.map((b) => b.group))]
  const errorText = () => (error ? t(error.key, error.params) : null)
  const catalog = (group = null) =>
    html`<catalog-view .playbooks=${books} .group=${group} .repo=${repo} .error=${errorText()}></catalog-view>`

  createAppShell({
    mount: '#app',
    i18n: { catalogs, supportedLocales, defaultLocale: 'pt-BR', fallbackLocale: 'pt-BR' },
    home: () => catalog(),
    routes: [
      {
        name: 'group',
        match: pattern('grupo/:group'),
        title: ({ params }) => groupLabel(params.group),
        crumb: ({ params }) => [{ label: groupLabel(params.group) }],
        render: ({ params }) => catalog(params.group),
      },
      {
        name: 'playbook',
        match: pattern('playbook/:stem'),
        title: ({ params }) => findPlaybook(params.stem)?.title ?? params.stem,
        crumb: ({ params }) => {
          const b = findPlaybook(params.stem)
          return b
            ? [{ label: groupLabel(b.group), href: `#/grupo/${b.group}` }, { label: b.stem }]
            : [{ label: params.stem }]
        },
        render: ({ params }) =>
          html`<playbook-view .playbook=${findPlaybook(params.stem)} .stem=${params.stem}></playbook-view>`,
      },
    ],
    drawer: {
      sections: [
        {
          id: 'playbooks',
          labelKey: 'gui.drawer.playbooks',
          items: [
            { labelKey: 'gui.groups.all', icon: 'list', href: '#/' },
            ...groups.map((g) => ({ label: () => groupLabel(g), icon: groupIcon(g), href: `#/grupo/${g}` })),
          ],
        },
      ],
      shellSections: { conta: false, config: true },
    },
  })
}

main()
