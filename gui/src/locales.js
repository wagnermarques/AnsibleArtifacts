import { t } from 'fzl-fund-appshell--lit'

export const supportedLocales = [
  { code: 'pt-BR', label: 'Português (Brasil)', dir: 'ltr' },
  { code: 'en-US', label: 'English (US)', dir: 'ltr' },
]

const groupsPt = {
  all: 'Todos os playbooks',
  cloud: 'Nuvem',
  desktop: 'Desktop',
  devmachine: 'Máquina de desenvolvimento',
  'ia-harness': 'IA Harness',
  install: 'Instaladores',
  modelling: 'Modelagem / UML',
  virtualization: 'Virtualização',
  other: 'Outros',
}
const groupsEn = {
  all: 'All playbooks',
  cloud: 'Cloud',
  desktop: 'Desktop',
  devmachine: 'Development machine',
  'ia-harness': 'AI Harness',
  install: 'Installers',
  modelling: 'Modelling / UML',
  virtualization: 'Virtualization',
  other: 'Other',
}

export const catalogs = {
  'pt-BR': {
    gui: {
      groups: groupsPt,
      drawer: { playbooks: 'Playbooks' },
      catalog: {
        search: 'Buscar playbook',
        count: '{count} playbooks',
        empty: 'Nenhum playbook encontrado.',
        notTauri: 'Esta interface precisa rodar dentro do app Tauri (npm run app:dev) para ler os playbooks.',
        loadError: 'Não foi possível ler os playbooks: {error}',
        repo: 'Repositório: {root}',
        noAnsible: 'ansible-playbook não encontrado no PATH.',
      },
      badge: { sudo: 'sudo', prompts: '{count} perguntas', imports: 'importa playbooks', parseError: 'YAML não lido' },
      playbook: {
        notFound: 'Playbook não encontrado: {stem}',
        hosts: 'Hosts',
        imports: 'Importa',
        prompts: 'Perguntas do playbook (vars_prompt)',
        confirm: 'Confirme: {prompt}',
        confirmMismatch: 'Os valores de "{name}" não conferem.',
        vars: 'Variáveis da play ({count}) — só as alteradas são enviadas',
        computed: 'Calculado pelo Ansible: {expr}',
        extra: 'Variáveis extras (uma por linha: chave=valor, ou um objeto JSON)',
        extraInvalid: 'Variáveis extras inválidas: {error}',
        sudo: 'Senha do sudo (become)',
        sudoHelp: 'Deixe vazio se o sudo não pede senha. É entregue ao Ansible por um arquivo 0600 temporário.',
        verbosity: 'Verbosidade',
        syntax: 'Verificar sintaxe',
        check: 'Simular (--check)',
        run: 'Executar',
        cancel: 'Cancelar',
        clear: 'Limpar saída',
        source: 'Ver código YAML',
        parseError: 'O YAML não pôde ser analisado ({error}); você ainda pode executar o playbook.',
      },
      console: {
        title: 'Saída',
        idle: 'Nenhuma execução ainda.',
        running: 'Executando…',
        ok: 'Concluído com sucesso',
        failed: 'Falhou (código {code})',
        cancelled: 'Cancelado',
      },
    },
  },
  'en-US': {
    gui: {
      groups: groupsEn,
      drawer: { playbooks: 'Playbooks' },
      catalog: {
        search: 'Search playbooks',
        count: '{count} playbooks',
        empty: 'No playbook found.',
        notTauri: 'This interface must run inside the Tauri app (npm run app:dev) to read the playbooks.',
        loadError: 'Could not read the playbooks: {error}',
        repo: 'Repository: {root}',
        noAnsible: 'ansible-playbook was not found in PATH.',
      },
      badge: { sudo: 'sudo', prompts: '{count} prompts', imports: 'imports playbooks', parseError: 'YAML not parsed' },
      playbook: {
        notFound: 'Playbook not found: {stem}',
        hosts: 'Hosts',
        imports: 'Imports',
        prompts: 'Playbook prompts (vars_prompt)',
        confirm: 'Confirm: {prompt}',
        confirmMismatch: 'The values of "{name}" do not match.',
        vars: 'Play variables ({count}) — only changed ones are sent',
        computed: 'Computed by Ansible: {expr}',
        extra: 'Extra vars (one per line: key=value, or a JSON object)',
        extraInvalid: 'Invalid extra vars: {error}',
        sudo: 'sudo password (become)',
        sudoHelp: 'Leave empty if sudo needs no password. Handed to Ansible through a temporary 0600 file.',
        verbosity: 'Verbosity',
        syntax: 'Syntax check',
        check: 'Dry run (--check)',
        run: 'Run',
        cancel: 'Cancel',
        clear: 'Clear output',
        source: 'View YAML source',
        parseError: 'The YAML could not be parsed ({error}); you can still run the playbook.',
      },
      console: {
        title: 'Output',
        idle: 'No run yet.',
        running: 'Running…',
        ok: 'Finished successfully',
        failed: 'Failed (exit code {code})',
        cancelled: 'Cancelled',
      },
    },
  },
}

const icons = {
  cloud: 'cloud',
  desktop: 'desktop_windows',
  devmachine: 'code',
  'ia-harness': 'smart_toy',
  install: 'download',
  modelling: 'schema',
  virtualization: 'dns',
  other: 'more_horiz',
}

export const groupLabel = (g) => {
  const key = `gui.groups.${g}`
  const label = t(key)
  return label === key ? g : label
}
export const groupIcon = (g) => icons[g] ?? 'folder'
