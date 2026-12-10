# FalconOps — Especificação Funcional e Técnica

> **Nome:** FalconOps  
> **Tagline:** do recon ao relatório  
> **Versão:** 0.1  
> **Data:** 10/12/2026  
> **Status:** especificação para revisão  
> **Plataforma-alvo:** Linux desktop (AppImage e `.deb`), com arquitetura portável para Windows e macOS  
> **Uso:** individual, local-first, offline

---

## 1. Resumo executivo

O FalconOps é uma aplicação desktop local para organizar pentests. Cada engajamento é um documento vivo, composto por seções, checklists, notas, comandos, prints e achados. A aplicação acompanha a execução, calcula progresso, mantém as evidências vinculadas ao teste e gera o relatório final em Markdown e PDF.

Não há servidor, banco de dados gerenciado, nuvem ou telemetria. Os dados ficam em uma pasta de projeto com um `project.json` e arquivos de evidência. O formato é legível, portátil e fácil de copiar ou versionar.

### Decisões já fechadas

| Tema | Decisão |
|---|---|
| Execução | Desktop Tauri v2, Linux primeiro |
| Documento | Híbrido: seções + checklist + blocos Markdown |
| Persistência | Pasta por projeto com `project.json` e `evidence/` |
| CVSS | Score e vetor manuais no MVP |
| Criptografia | v1.1 |
| Importação nmap/Burp | v1.1; no MVP, registro manual + prints |
| Relatório | Layout limpo padrão, Markdown + PDF |
| Prints | Evidência de primeira classe, inline e em galeria |
| Anotação/tarja de prints | v1.1 |
| Stack | React 19 + TypeScript + Vite + Tailwind/shadcn |
| Testes | Vitest + Testing Library + Playwright |

---

## 2. Objetivos

1. Centralizar a execução do pentest em um único documento organizado.
2. Reduzir o retrabalho na confecção do relatório.
3. Manter cada evidência vinculada ao item de teste e/ou achado correspondente.
4. Funcionar 100% offline, com dados portáveis e inspecionáveis.
5. Ser rápido e confortável para uso individual durante um engajamento real.
6. Permitir que o template seja adaptado sem editar código.

### Não objetivos do MVP

- Colaboração multiusuário ou tempo real.
- Sincronização em nuvem.
- Scanner ou exploração automatizada.
- Gestão de contratos, financeiro ou CRM.
- Certificação/compliance completo (ISO 27001, PCI DSS etc.).
- Aplicativo mobile.
- Multi-tenant ou perfis de acesso.

---

## 3. Persona e fluxo principal

**Persona:** pentester individual que conduz o engajamento e escreve o relatório.

**Fluxo:**

1. Abrir o FalconOps e selecionar o vault.
2. Criar um engajamento com cliente, escopo e janela.
3. Escolher um template (Web, Infra, API, Mobile, AD, Cloud ou em branco).
4. Executar o checklist, registrando status, notas e comandos.
5. Colar prints e organizá-los como evidências.
6. Registrar achados e vinculá-los aos itens e prints.
7. Acompanhar progresso e severidades no dashboard.
8. Gerar o relatório em Markdown/PDF.
9. Exportar o projeto `.falconops` para backup ou arquivamento.

---

## 4. Escopo do MVP

### Entra no MVP

- Vault local e configurações.
- CRUD de engajamentos com metadados e escopo.
- Templates embutidos inspirados no DNGP, editáveis.
- Seções, itens de checklist, status, prioridade, tags e progresso.
- Notas e comandos em Markdown.
- Prints inline e galeria de evidências por item/achado.
- Achados com severidade, CVSS manual e vínculo com itens/evidências.
- Dashboard, busca global e filtros.
- Exportação/importação `.falconops`.
- Autosave, escrita atômica, backups e lock.
- Relatório Markdown + PDF.
- AppImage e `.deb`.

### Fica para v1.1

- Calculadora CVSS 3.1/4.0.
- Importação nmap XML e Burp XML.
- Anotação e tarja nos prints.
- Criptografia com senha.
- Reteste.
- Cronômetro por item.
- Inventário de ativos mais rico.
- Logo e templates visuais de relatório.
- Captura de tela integrada por atalho.
- Mapa de cobertura OWASP/PTES/MITRE.

---

## 5. Requisitos funcionais

Prioridades: **Must** (obrigatório), **Should** (importante), **Could** (desejável).  
Versões: **MVP** ou **v1.1**.

### 5.1 Vault e configuração

| ID | Requisito | Prioridade | Versão |
|---|---|---|---|
| RF-001 | Escolher ou criar a pasta vault que armazena os projetos. | Must | MVP |
| RF-002 | Lembrar o último vault e o último projeto aberto. | Must | MVP |
| RF-003 | Listar projetos lendo os `project.json` das subpastas. | Must | MVP |
| RF-004 | Configurar tema, tamanho de fonte, limite de evidência e retenção de backups. | Should | MVP |
| RF-005 | Detectar vault inacessível ou removido e oferecer troca. | Must | MVP |
| RF-006 | Exportar/importar configurações da aplicação. | Could | v1.1 |

### 5.2 Engajamentos

| ID | Requisito | Prioridade | Versão |
|---|---|---|---|
| RF-010 | Criar, editar, duplicar e excluir engajamentos. | Must | MVP |
| RF-011 | Registrar cliente, nome, tipo, datas, descrição e tags. | Must | MVP |
| RF-012 | Registrar escopo: domínios, IPs/CIDRs, URLs, apps, exclusões e credenciais. | Must | MVP |
| RF-013 | Controlar status: planejado, em andamento, pausado, concluído e reteste. | Must | MVP |
| RF-014 | Arquivar engajamentos concluídos sem apagar os dados. | Should | MVP |
| RF-015 | Exigir confirmação dupla para excluir um engajamento. | Must | MVP |
| RF-016 | Exportar o projeto como `.falconops` e importar em outro vault. | Must | MVP |
| RF-017 | Detectar e impedir dois processos editando o mesmo projeto. | Must | MVP |
| RF-018 | Exibir data de criação, última modificação e tamanho do projeto. | Should | MVP |

### 5.3 Templates e metodologia

| ID | Requisito | Prioridade | Versão |
|---|---|---|---|
| RF-020 | Oferecer templates embutidos para Web, Infra, API, Mobile, AD, Cloud e em branco. | Must | MVP |
| RF-021 | Aplicar um template na criação do engajamento. | Must | MVP |
| RF-022 | Criar, editar, duplicar e excluir templates do usuário. | Must | MVP |
| RF-023 | Salvar um engajamento existente como template. | Should | MVP |
| RF-024 | Importar e exportar templates em JSON. | Should | MVP |
| RF-025 | Adicionar, renomear, reordenar e remover seções e itens do template. | Must | MVP |
| RF-026 | Aplicar o template como snapshot: mudanças posteriores não alteram projetos existentes. | Must | MVP |
| RF-027 | Manter templates embutidos somente leitura, permitindo duplicar para editar. | Must | MVP |

### 5.4 Documento e checklist

| ID | Requisito | Prioridade | Versão |
|---|---|---|---|
| RF-030 | Criar, renomear, reordenar, colapsar e excluir seções. | Must | MVP |
| RF-031 | Criar, renomear, reordenar, duplicar e excluir itens de checklist. | Must | MVP |
| RF-032 | Alterar status do item: a fazer, em andamento, feito, bloqueado, não aplicável. | Must | MVP |
| RF-033 | Definir prioridade e tags por item. | Must | MVP |
| RF-034 | Editar notas em Markdown com preview. | Must | MVP |
| RF-035 | Registrar comandos com linguagem, código, saída e botão de copiar. | Must | MVP |
| RF-036 | Inserir blocos pelo menu `/` (item, nota, comando, tabela, callout, evidência, divisor). | Must | MVP |
| RF-037 | Inserir blocos livres no nível da seção. | Should | MVP |
| RF-038 | Calcular progresso por seção e global. | Must | MVP |
| RF-039 | Autosave com indicador de status e recuperação após fechamento inesperado. | Must | MVP |
| RF-040 | Undo/redo para edições de texto e estrutura. | Must | MVP |
| RF-041 | Atalhos de teclado para as ações mais usadas. | Should | MVP |
| RF-042 | Filtrar itens por status, prioridade, tag e texto. | Should | MVP |
| RF-043 | Duplicar seção ou item com seus vínculos opcionais. | Could | v1.1 |

### 5.5 Evidências e prints

| ID | Requisito | Prioridade | Versão |
|---|---|---|---|
| RF-050 | Colar imagem da área de transferência com `Ctrl+V`. | Must | MVP |
| RF-051 | Arrastar e soltar imagens/arquivos na área do item ou do achado. | Must | MVP |
| RF-052 | Selecionar arquivos pelo diálogo do sistema. | Must | MVP |
| RF-053 | Inserir evidência inline nas notas via menu `/` ou botão. | Must | MVP |
| RF-054 | Registrar legenda, ferramenta de origem, comando e data/hora. | Must | MVP |
| RF-055 | Exibir galeria de evidências por item e por achado. | Must | MVP |
| RF-056 | Abrir lightbox com zoom, navegação e opção de abrir no visualizador do sistema. | Should | MVP |
| RF-057 | Vincular evidência a um ou mais itens/achados. | Must | MVP |
| RF-058 | Marcar evidência para inclusão no relatório e definir ordem. | Must | MVP |
| RF-059 | Gerar miniatura, MIME, tamanho e SHA-256 no backend. | Must | MVP |
| RF-060 | Aplicar limite configurável de tamanho e lazy loading nas galerias. | Must | MVP |
| RF-061 | Remover EXIF das cópias usadas no relatório. | Should | MVP |
| RF-062 | Avisar quando uma evidência referenciada for excluída. | Must | MVP |
| RF-063 | Anotar prints com setas, caixas e texto. | Could | v1.1 |
| RF-064 | Tarjar dados sensíveis antes de salvar. | Could | v1.1 |
| RF-065 | Capturar tela por atalho integrado. | Could | v1.1 |

### 5.6 Achados

| ID | Requisito | Prioridade | Versão |
|---|---|---|---|
| RF-070 | Criar, editar, duplicar e excluir achados. | Must | MVP |
| RF-071 | Definir severidade: info, baixa, média, alta e crítica. | Must | MVP |
| RF-072 | Registrar CVSS manual: versão, score e vetor. | Must | MVP |
| RF-073 | Registrar ativo, URL e caminho afetado. | Must | MVP |
| RF-074 | Editar descrição, impacto, recomendação e referências. | Must | MVP |
| RF-075 | Registrar CWE e OWASP como tags opcionais. | Should | MVP |
| RF-076 | Vincular evidências ao achado. | Must | MVP |
| RF-077 | Criar achado a partir de um item do checklist, já vinculado. | Must | MVP |
| RF-078 | Exibir tabela global com filtros e ordenação. | Must | MVP |
| RF-079 | Exibir contadores por severidade e status. | Must | MVP |
| RF-080 | Controlar a ordem dos achados no relatório. | Must | MVP |
| RF-081 | Controlar status: aberto, confirmado, falso positivo, corrigido, risco aceito e reteste. | Must | MVP |
| RF-082 | Calculadora CVSS 3.1/4.0. | Could | v1.1 |

### 5.7 Dashboard e busca

| ID | Requisito | Prioridade | Versão |
|---|---|---|---|
| RF-090 | Exibir progresso global e por seção. | Must | MVP |
| RF-091 | Exibir contagem de achados por severidade. | Must | MVP |
| RF-092 | Exibir contagem de itens por status. | Should | MVP |
| RF-093 | Exibir atividade recente do engajamento. | Should | MVP |
| RF-094 | Busca global em itens, notas, comandos, achados, ativos e evidências. | Must | MVP |
| RF-095 | Filtrar resultados por seção, status, severidade e tag. | Should | MVP |
| RF-096 | Navegar direto para o item/achado a partir do resultado. | Must | MVP |

### 5.8 Relatório

| ID | Requisito | Prioridade | Versão |
|---|---|---|---|
| RF-100 | Configurar título, autor, classificação e resumo executivo. | Must | MVP |
| RF-101 | Exportar relatório em Markdown. | Must | MVP |
| RF-102 | Exportar relatório em PDF. | Must | MVP |
| RF-103 | Incluir/excluir seções do relatório. | Must | MVP |
| RF-104 | Ordenar os achados no relatório. | Must | MVP |
| RF-105 | Selecionar evidências e legendas incluídas. | Must | MVP |
| RF-106 | Gerar capa, sumário executivo, escopo, metodologia e detalhamento. | Must | MVP |
| RF-107 | Adicionar cabeçalho, rodapé, numeração e classificação de confidencialidade. | Should | MVP |
| RF-108 | Pré-visualizar o relatório antes de exportar. | Should | MVP |
| RF-109 | Salvar os artefatos em `report/` dentro do projeto. | Must | MVP |
| RF-110 | Permitir logo do cliente/consultoria. | Could | v1.1 |
| RF-111 | Permitir template visual próprio. | Could | v1.1 |

### 5.9 Backup, exportação e recuperação

| ID | Requisito | Prioridade | Versão |
|---|---|---|---|
| RF-120 | Autosave com debounce e flush ao fechar. | Must | MVP |
| RF-121 | Manter backups rotativos por projeto. | Must | MVP |
| RF-122 | Restaurar um backup pela interface. | Must | MVP |
| RF-123 | Exportar projeto completo em `.falconops`. | Must | MVP |
| RF-124 | Importar `.falconops` para um novo diretório. | Must | MVP |
| RF-125 | Validar integridade do JSON e dos arquivos de evidência na importação. | Must | MVP |
| RF-126 | Recuperar automaticamente o último estado válido após corrupção. | Must | MVP |

### 5.10 Experiência e acessibilidade

| ID | Requisito | Prioridade | Versão |
|---|---|---|---|
| RF-130 | Tema escuro padrão e tema claro opcional. | Should | MVP |
| RF-131 | Command palette com `Ctrl+K`. | Should | MVP |
| RF-132 | Estados vazios com ações sugeridas. | Should | MVP |
| RF-133 | Toasts para salvar, exportar, importar e erros. | Must | MVP |
| RF-134 | Confirmação para ações destrutivas. | Must | MVP |
| RF-135 | Projeto de exemplo e onboarding curto. | Could | v1.1 |
| RF-136 | Navegação por teclado e rótulos acessíveis. | Should | MVP |

---

## 6. Regras de negócio

| ID | Regra |
|---|---|
| RN-001 | Progresso: `feito = 1`, `em andamento = 0,5`, `bloqueado = 0`, `a fazer = 0`; `não aplicável` é excluído do denominador. |
| RN-002 | O progresso é calculado, nunca armazenado, para evitar inconsistência. |
| RN-003 | Um projeto é considerado concluído quando o usuário muda o status; não é automático pelo progresso. |
| RN-004 | O template é aplicado como snapshot; alterações no template não afetam projetos existentes. |
| RN-005 | Excluir um item não exclui achados ou evidências; apenas remove os vínculos. |
| RN-006 | Excluir uma evidência referenciada inline exige confirmação e substitui a referência por um placeholder. |
| RN-007 | Achados podem existir sem item vinculado; o vínculo é opcional. |
| RN-008 | Evidências podem ser vinculadas a vários itens/achados. |
| RN-009 | A ordem dos achados no relatório é independente da ordem na tabela. |
| RN-010 | Credenciais são mascaradas por padrão na interface; o JSON permanece em texto plano no MVP, com aviso. |
| RN-011 | Dois processos não podem editar o mesmo projeto simultaneamente. |
| RN-012 | Um backup só é sobrescrito após a gravação atômica bem-sucedida. |

---

## 7. Requisitos não funcionais

| ID | Requisito |
|---|---|
| RNF-001 | Funcionar 100% offline, sem chamadas de rede obrigatórias. |
| RNF-002 | Não coletar telemetria, analytics ou dados de uso. |
| RNF-003 | Abrir um projeto com 1.000 itens e 200 imagens em menos de 2 segundos em hardware comum. |
| RNF-004 | Busca global responder em menos de 100 ms para 1.000 itens. |
| RNF-005 | Autosave de metadados em menos de 200 ms após o debounce. |
| RNF-006 | Usar escrita atômica e backups para evitar corrupção. |
| RNF-007 | Suportar caminhos com acentos, espaços e Unicode. |
| RNF-008 | Aplicar CSP restritiva no Tauri. |
| RNF-009 | Sanitizar Markdown/HTML colado para evitar XSS. |
| RNF-010 | Validar caminhos e impedir path traversal. |
| RNF-011 | Proteger a importação de zip contra zip slip. |
| RNF-012 | Não carregar conteúdo remoto em notas ou relatórios. |
| RNF-013 | Ser navegável por teclado e ter contraste adequado. |
| RNF-014 | Centralizar strings em pt-BR para facilitar i18n futura. |
| RNF-015 | Usar TypeScript estrito, ESLint, Prettier e Zod. |
| RNF-016 | Ter testes unitários para schema, migrações, progresso e relatório. |
| RNF-017 | Ter testes de componente para os fluxos críticos. |
| RNF-018 | Registrar logs apenas localmente, com opção de desativar. |
| RNF-019 | Funcionar em AppImage e `.deb` nas principais distros Linux. |
| RNF-020 | Preparar o schema para criptografia AES-GCM na v1.1. |

---

## 8. Arquitetura técnica

### 8.1 Visão geral

```text
┌──────────────────────────────────────────────────────────┐
│ React 19 + TypeScript                                    │
│                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────┐  │
│  │ UI / Features│  │ Zustand      │  │ Report engine  │  │
│  │              │  │ + undo/redo  │  │ Markdown + PDF │  │
│  └──────┬───────┘  └──────┬───────┘  └───────┬────────┘  │
│         └─────────────────┼──────────────────┘           │
│                    StorageAdapter                        │
└─────────────────────────────┬────────────────────────────┘
                              │ invoke
┌─────────────────────────────▼────────────────────────────┐
│ Rust / Tauri v2                                          │
│                                                          │
│  Vault  │  Projetos  │  Evidências  │  Backups  │  Zip  │
│  Config │  Templates │  Clipboard   │  Lock     │  Logs │
└─────────────────────────────┬────────────────────────────┘
                              │
                    Pasta local do usuário
```

### 8.2 Stack

| Camada | Tecnologia | Motivo |
|---|---|---|
| UI | React 19 + TypeScript + Vite | Ecossistema maduro e tipagem forte |
| Estilo | Tailwind CSS + shadcn/ui + Radix | Consistência, acessibilidade e velocidade |
| Ícones | Lucide React | Leve e consistente |
| Documento | Outline próprio + blocos Markdown | Controle dos dados estruturados |
| Editor de texto | CodeMirror 6 | Markdown confiável e extensível |
| Preview | react-markdown + remark-gfm + rehype-sanitize | Renderização segura |
| Estado | Zustand + Immer | Simples e previsível |
| Undo/redo | zundo ou histórico próprio | Histórico por projeto |
| Validação | Zod | Schema em runtime e tipos |
| Busca | MiniSearch | Índice local em memória |
| Tabelas | TanStack Table | Filtros, ordenação e virtualização |
| Drag & drop | dnd-kit | Acessível e flexível |
| PDF | @react-pdf/renderer | Offline, determinístico e com imagens |
| Desktop | Tauri v2 | Leve, seguro e com acesso controlado ao FS |
| Testes | Vitest + Testing Library + Playwright | Cobertura de lógica, UI e fluxo |
| Empacotamento | AppImage + `.deb` | Distribuição Linux simples |

### 8.3 Estrutura do código

```text
falconops/
├─ src/
│  ├─ app/                    # shell, rotas, providers, temas
│  ├─ components/ui/          # componentes shadcn
│  ├─ features/
│  │  ├─ vault/
│  │  ├─ projects/
│  │  ├─ workspace/
│  │  ├─ checklist/
│  │  ├─ evidence/
│  │  ├─ findings/
│  │  ├─ dashboard/
│  │  ├─ search/
│  │  └─ report/
│  ├─ lib/
│  │  ├─ storage/             # StorageAdapter Tauri + mock web
│  │  ├─ schema/              # Zod, tipos e migrações
│  │  ├─ markdown/            # render, sanitize, evidence://
│  │  ├─ search/
│  │  ├─ report/
│  │  └─ utils/
│  ├─ stores/
│  └─ styles/
├─ src-tauri/
│  ├─ src/
│  │  ├─ commands/
│  │  ├─ vault.rs
│  │  ├─ project.rs
│  │  ├─ evidence.rs
│  │  ├─ archive.rs
│  │  └─ config.rs
│  ├─ capabilities/
│  └─ tauri.conf.json
├─ tests/
└─ package.json
```

### 8.4 StorageAdapter

A interface isola a UI do Tauri e permite testar no navegador com um adaptador em memória.

```ts
export interface StorageAdapter {
  listProjects(): Promise<ProjectSummary[]>;
  loadProject(projectId: string): Promise<Project>;
  saveProject(project: Project): Promise<SaveResult>;
  createProject(input: CreateProjectInput): Promise<Project>;
  deleteProject(projectId: string): Promise<void>;
  duplicateProject(projectId: string): Promise<Project>;

  importEvidence(projectId: string, source: EvidenceSource): Promise<Evidence>;
  deleteEvidence(projectId: string, evidenceId: string): Promise<void>;
  openEvidence(projectId: string, evidenceId: string): Promise<void>;

  exportProject(projectId: string, destination: string): Promise<void>;
  importProject(archivePath: string, destination: string): Promise<ProjectSummary>;

  listBackups(projectId: string): Promise<BackupInfo[]>;
  restoreBackup(projectId: string, backupId: string): Promise<Project>;
}
```

### 8.5 Comandos Tauri

| Comando | Entrada | Saída | Observação |
|---|---|---|---|
| `vault_pick` | — | caminho | Diálogo nativo |
| `vault_info` | caminho | metadados | Valida escrita/leitura |
| `projects_list` | — | resumos | Lê `*/project.json` |
| `project_create` | dados iniciais | projeto | Cria pasta e JSON |
| `project_load` | id | projeto | Valida e migra |
| `project_save` | projeto | resultado | Escrita atômica |
| `project_delete` | id | — | Move para lixeira ou apaga |
| `project_duplicate` | id | novo projeto | Copia JSON e evidências |
| `evidence_import_path` | id, caminho | evidência | Valida MIME e copia |
| `evidence_import_bytes` | id, bytes, nome | evidência | Usado no paste |
| `evidence_read_clipboard` | — | bytes/nome | Fallback com `arboard` |
| `evidence_open` | id, evidência | — | Abre no visualizador |
| `project_export` | id, destino | — | Gera `.falconops` |
| `project_import` | arquivo, destino | projeto | Proteção zip slip |
| `template_list` | — | templates | Embutidos + usuário |
| `template_save` | template | — | Grava JSON |
| `backup_list` | id | backups | Lista metadados |
| `backup_restore` | id, backup | projeto | Valida antes de restaurar |
| `config_get` / `config_set` | chave/valor | configuração | JSON local |
| `path_reveal` | caminho | — | Abre no gerenciador |

### 8.6 Fluxo de dados

**Carregar:**

```text
projects_list → project_load
  → JSON bruto
  → Zod
  → migrações
  → store Zustand
  → UI
```

**Salvar:**

```text
edição na UI
  → store
  → debounce 800 ms
  → serializa
  → grava .tmp
  → fsync
  → backup do arquivo anterior
  → rename atômico para project.json
  → indicador "salvo"
```

**Falha:** manter o estado em memória, exibir erro, oferecer “tentar novamente” e “exportar cópia”. Nunca apagar o último backup válido.

---

## 9. Modelo de dados

### 9.1 Tipos principais

```ts
export type ProjectStatus =
  | 'planned'
  | 'in_progress'
  | 'paused'
  | 'completed'
  | 'retest';

export type ItemStatus = 'todo' | 'doing' | 'done' | 'blocked' | 'na';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type Severity = 'info' | 'low' | 'medium' | 'high' | 'critical';

export type FindingStatus =
  | 'open'
  | 'confirmed'
  | 'false_positive'
  | 'fixed'
  | 'risk_accepted'
  | 'retest';

export interface Project {
  schemaVersion: number;
  id: string;
  meta: ProjectMeta;
  scope: Scope;
  templateId?: string;
  sections: Section[];
  findings: Finding[];
  evidence: Evidence[];
  assets: Asset[];
  activity: Activity[];
  report: ReportSettings;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMeta {
  name: string;
  client: string;
  type: 'web' | 'infra' | 'api' | 'mobile' | 'ad' | 'cloud' | 'other';
  status: ProjectStatus;
  startDate?: string;
  endDate?: string;
  description?: string;
  tags: string[];
}

export interface Scope {
  domains: string[];
  ips: string[];
  urls: string[];
  apps: string[];
  credentials: Credential[];
  exclusions: string[];
  notes: string;
}

export interface Credential {
  id: string;
  label: string;
  username?: string;
  password?: string;
  role?: string;
  notes?: string;
}

export interface Section {
  id: string;
  title: string;
  description?: string;
  kind: 'preparation' | 'recon' | 'testing' | 'exploitation' | 'reporting' | 'custom';
  collapsed: boolean;
  order: number;
  items: ChecklistItem[];
  blocks: Block[];
}

export interface ChecklistItem {
  id: string;
  title: string;
  description?: string;
  status: ItemStatus;
  priority: Priority;
  tags: string[];
  notes: string; // Markdown
  commands: Command[];
  evidenceIds: string[];
  findingIds: string[];
  timeSpentSec: number;
  order: number;
}

export interface Command {
  id: string;
  label: string;
  language: string;
  code: string;
  output?: string;
}

export type Block =
  | { id: string; type: 'markdown'; content: string }
  | { id: string; type: 'callout'; tone: 'info' | 'warn' | 'tip'; content: string }
  | { id: string; type: 'command'; command: Command }
  | { id: string; type: 'table'; columns: string[]; rows: string[][] }
  | { id: string; type: 'evidence'; evidenceId: string; caption?: string }
  | { id: string; type: 'divider' };

export interface Finding {
  id: string;
  title: string;
  severity: Severity;
  status: FindingStatus;
  cvss?: {
    version: '3.1' | '4.0';
    score?: number;
    vector?: string;
  };
  asset?: string;
  url?: string;
  description: string;
  impact: string;
  recommendation: string;
  references: string[];
  cwe: string[];
  owasp: string[];
  evidenceIds: string[];
  itemIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Evidence {
  id: string;
  file: string;       // relativo à raiz do projeto
  thumb: string;      // miniatura WebP
  mime: string;
  size: number;
  sha256: string;
  caption: string;
  source?: string;
  command?: string;
  width?: number;
  height?: number;
  includeInReport: boolean;
  order: number;
  createdAt: string;
}

export interface Asset {
  id: string;
  host: string;
  ip?: string;
  ports: Port[];
  technologies: string[];
  notes?: string;
}

export interface Port {
  port: number;
  protocol: 'tcp' | 'udp';
  state: 'open' | 'filtered' | 'closed';
  service?: string;
  version?: string;
}

export interface Activity {
  id: string;
  at: string;
  type: 'created' | 'updated' | 'status' | 'evidence' | 'finding' | 'report';
  message: string;
  refId?: string;
}

export interface ReportSettings {
  title?: string;
  author?: string;
  classification?: string;
  executiveSummary: string;
  methodology: string;
  includeSections: string[];
  findingOrder: string[];
  includeEvidence: boolean;
  includeAssets: boolean;
}

export interface ProjectTemplate {
  schemaVersion: number;
  id: string;
  name: string;
  description?: string;
  type: ProjectMeta['type'];
  sections: TemplateSection[];
}

export interface TemplateSection {
  id: string;
  title: string;
  description?: string;
  kind: Section['kind'];
  items: TemplateItem[];
}

export interface TemplateItem {
  id: string;
  title: string;
  description?: string;
  priority?: Priority;
  tags?: string[];
}
```

### 9.2 Exemplo de `project.json`

~~~json
{
  "schemaVersion": 1,
  "id": "fpt_01HX...",
  "meta": {
    "name": "Cliente X — Web",
    "client": "Cliente X",
    "type": "web",
    "status": "in_progress",
    "startDate": "2026-12-10",
    "endDate": "2026-12-20",
    "tags": ["web", "externo"]
  },
  "scope": {
    "domains": ["app.cliente.com"],
    "ips": ["10.0.0.0/24"],
    "urls": ["https://app.cliente.com"],
    "apps": [],
    "credentials": [],
    "exclusions": ["https://app.cliente.com/pagamentos"],
    "notes": "Teste em horário comercial, fora do pico."
  },
  "sections": [
    {
      "id": "sec_host",
      "title": "Mapear Host",
      "kind": "recon",
      "collapsed": false,
      "order": 1,
      "blocks": [],
      "items": [
        {
          "id": "itm_portas",
          "title": "Identificar portas abertas",
          "status": "done",
          "priority": "high",
          "tags": ["infra"],
          "notes": "```bash\nnmap -sV -p- 10.0.0.10\n```\n\n![Saída do nmap](evidence://evd_01)",
          "commands": [],
          "evidenceIds": ["evd_01"],
          "findingIds": [],
          "timeSpentSec": 0,
          "order": 1
        }
      ]
    }
  ],
  "findings": [],
  "evidence": [
    {
      "id": "evd_01",
      "file": "evidence/7f3c.png",
      "thumb": "evidence/7f3c_thumb.webp",
      "mime": "image/png",
      "size": 348212,
      "sha256": "...",
      "caption": "Saída do nmap -sV",
      "source": "nmap",
      "includeInReport": true,
      "order": 1,
      "createdAt": "2026-12-10T14:30:00Z"
    }
  ],
  "assets": [],
  "activity": [],
  "report": {
    "executiveSummary": "",
    "methodology": "",
    "includeSections": [],
    "findingOrder": [],
    "includeEvidence": true,
    "includeAssets": false
  },
  "createdAt": "2026-12-10T13:00:00Z",
  "updatedAt": "2026-12-10T14:30:00Z"
}
~~~

### 9.3 Migrações

- Toda carga passa por `migrateProject(raw)` antes do Zod.
- Cada migração é uma função pura `(data) => data`.
- Antes de migrar, o app cria um backup `project.pre-migration-<versao>.json`.
- Se a migração falhar, o projeto abre em modo somente leitura e oferece restaurar backup.
- Projetos com `schemaVersion` maior que o suportado são recusados com mensagem clara.

---

## 10. Persistência e integridade

### 10.1 Estrutura em disco

```text
~/FalconOps/
  Cliente X - Web - a1b2c3/
    project.json
    evidence/
      7f3c.png
      7f3c_thumb.webp
    backups/
      project-2026-12-10-143000.json
      project-2026-12-10-150000.json
    report/
      report.md
      report.pdf
    .lock
```

- A pasta pode ser renomeada; o vínculo é pelo `id` interno.
- O nome exibido vem do JSON, não do diretório.
- `evidence/` contém apenas arquivos referenciados pelo JSON.
- `report/` é derivado e pode ser regenerado.
- `backups/` mantém os últimos 20 por padrão.

### 10.2 Escrita atômica

1. Serializar o projeto.
2. Escrever `project.json.tmp` no mesmo diretório.
3. Aplicar `fsync`.
4. Copiar o `project.json` atual para `backups/` com timestamp.
5. Renomear `.tmp` para `project.json`.
6. Atualizar o estado de “salvo”.

Se qualquer etapa falhar, o arquivo original permanece intacto.

### 10.3 Lock e instância única

- Ao abrir, criar `.lock` com `instanceId`, PID, hostname e timestamp.
- Se o lock existir e estiver fresco, abrir em modo somente leitura com aviso.
- Lock obsoleto (processo morto ou mais de 12 h) pode ser removido com confirmação.
- O plugin de instância única do Tauri evita duas janelas do mesmo app.
- O lock é removido no fechamento normal; em crash, é considerado obsoleto.

### 10.4 Exportação `.falconops`

O arquivo é um zip com:

```text
project.json
evidence/
  ...
report/            (opcional)
manifest.json      (versão do formato, hashes, data)
```

- Exportar não inclui `backups/`.
- Importar valida `manifest.json`, hashes e caminhos.
- Proteção contra zip slip: rejeitar caminhos absolutos, `..` e links simbólicos.
- Se já existir projeto com o mesmo `id`, importar como cópia com novo `id` e nome sufixado.

### 10.5 Pastas sincronizadas

O FalconOps pode operar em pastas do Dropbox/OneDrive/Google Drive, mas:

- O lock e a escrita atômica reduzem conflitos, não os eliminam.
- A UI avisa quando o vault está em uma pasta sincronizada.
- Recomenda-se exportar `.falconops` para backup em vez de editar em dois computadores ao mesmo tempo.

---

## 11. Evidências e prints

### 11.1 Entrada

| Método | Implementação |
|---|---|
| `Ctrl+V` | Evento de paste no webview; fallback `arboard` no Rust |
| Arrastar e soltar | Evento de drop do Tauri com caminhos |
| Diálogo | `tauri-plugin-dialog` |
| Inline | Menu `/` ou botão “Inserir evidência” nas notas |
| Captura futura | Atalho global + Flameshot/GNOME Screenshot (v1.1) |

### 11.2 Processamento

1. Validar extensão e MIME real com o crate `infer`.
2. Calcular SHA-256 com `sha2`.
3. Ler dimensões com `image`.
4. Gerar miniatura WebP de, no máximo, 480 px no maior lado.
5. Preservar o original sem recompressão.
6. Gravar metadados no JSON.
7. Atualizar a galeria e o índice de busca.

### 11.3 Referência inline

Sintaxe:

```md
![Legenda da evidência](evidence://evd_01)
```

- O renderer intercepta `evidence://<id>` e resolve para o arquivo local.
- Na tela, usa a miniatura ou o original com lazy loading.
- No PDF, lê os bytes e incorpora a imagem com a legenda.
- Se a evidência não existir, renderiza um bloco de aviso e permite religar.

### 11.4 Galeria

- Grade de miniaturas com legenda curta.
- Filtros: todas, incluídas no relatório, por ferramenta, por data.
- Ações: abrir, renomear legenda, incluir/remover do relatório, reordenar, excluir.
- Arrastar para reordenar.
- Seleção múltipla para incluir no relatório ou excluir.

### 11.5 Relatório

- Apenas evidências com `includeInReport: true` entram no PDF.
- A ordem é definida por `order`.
- Cada imagem recebe uma legenda numerada: “Evidência 1 — Saída do nmap”.
- Imagens muito altas são redimensionadas para caber na página.
- O PDF usa cópias sem EXIF.
- Evidências inline nas notas também podem ser incluídas, desde que marcadas.

### 11.6 Limites e desempenho

- Limite padrão por arquivo: 25 MB (configurável).
- Miniaturas em WebP para reduzir memória.
- Lazy loading nas galerias e no editor.
- Aviso ao importar mais de 100 MB em um projeto.
- Nunca carregar todos os originais de uma vez na lista.

### 11.7 v1.1

- Editor de anotação: setas, retângulos, texto e blur.
- Tarja de dados sensíveis com histórico não destrutivo.
- Captura de tela integrada.
- OCR local opcional para buscar texto em prints (avaliar custo).

---

## 12. Relatório

### 12.1 Estrutura padrão

1. Capa: título, cliente, tipo, período, autor, classificação.
2. Sumário executivo: visão geral, risco, contagem por severidade.
3. Escopo e regras de engajamento.
4. Metodologia e ferramentas.
5. Resumo de achados em tabela.
6. Achados detalhados:
   - Título, severidade, CVSS, ativo/URL.
   - Descrição, impacto.
   - Evidências com legendas.
   - Recomendação.
   - Referências, CWE/OWASP.
7. Anexos: inventário, evidências adicionais, linhas de comando.
8. Considerações finais e classificação de confidencialidade.

### 12.2 Markdown

- Gerado a partir dos dados, não do HTML da tela.
- Inclui frontmatter com cliente, data e classificação.
- Links de evidência usam caminhos relativos para funcionar fora do app.
- Pode ser aberto no Obsidian ou versionado em Git.
- Salvo em `report/report.md`.

### 12.3 PDF

- Gerado com `@react-pdf/renderer`.
- Fontes embutidas com suporte a acentos (Inter ou Source Sans 3).
- Cores de severidade consistentes com a UI.
- Cabeçalho e rodapé com cliente, classificação e número da página.
- Blocos de código com quebra e fonte monoespaçada.
- Tabelas com cabeçalho repetido entre páginas.
- Imagens com legenda e respeito ao limite da página.
- Sumário com links internos, se suportado; caso contrário, sumário simples.
- Salvo em `report/report.pdf`.

### 12.4 Configurações

| Campo | Padrão |
|---|---|
| Título | Nome do projeto |
| Autor | Configuração do app |
| Classificação | “Confidencial” |
| Resumo executivo | Vazio, editável |
| Metodologia | Texto padrão do template |
| Incluir seções | Todas |
| Ordem dos achados | Severidade decrescente |
| Incluir evidências | Sim |
| Incluir ativos | Não no MVP |

### 12.5 Preview

- Renderizar o PDF em memória e exibir em um modal/painel.
- Botão “Exportar PDF” grava em `report/`.
- Botão “Exportar Markdown” grava em `report/`.
- Mostrar aviso se não houver achados ou evidências selecionadas.

### 12.6 v1.1

- Logo do cliente/consultoria.
- Template visual com capa, cores e tipografia.
- Múltiplos modelos (executivo, técnico, reteste).
- DOCX, se houver demanda real.

---

## 13. Segurança e privacidade

### 13.1 Modelo de ameaça

- Dados sensíveis de clientes em disco.
- Prints com credenciais, tokens e dados pessoais.
- Markdown colado de fontes externas.
- Arquivos maliciosos importados como evidência.
- ZIPs maliciosos na importação.
- Tentativa de path traversal.
- Execução de links externos.

### 13.2 Mitigações

| Risco | Mitigação |
|---|---|
| XSS em Markdown | `rehype-sanitize`, sem HTML bruto por padrão |
| Conteúdo remoto | CSP e bloqueio de imagens/scripts externos |
| Path traversal | Canonicalização e confinamento ao vault |
| Zip slip | Validação de cada entrada antes de extrair |
| Arquivo malicioso | Validação de MIME, limite de tamanho e cópia isolada |
| Links externos | Abrir no navegador do sistema com confirmação |
| Dados sensíveis em prints | Tarja na v1.1; aviso no MVP |
| Credenciais no JSON | Mascaramento na UI e aviso; criptografia na v1.1 |
| Logs com secrets | Redigir campos sensíveis |
| Telemetria | Nenhuma; sem updater e sem chamadas externas |

### 13.3 Criptografia v1.1

- AES-256-GCM por projeto.
- Derivação de chave com Argon2id.
- Senha nunca armazenada; apenas um verificador.
- Aviso claro: sem a senha, não há recuperação.
- Exportação `.falconops` pode ser protegida separadamente.
- Backups herdam a proteção do projeto.

### 13.4 Privacidade

- Nenhum dado sai da máquina.
- Logs locais, com rotação e opção de desativar.
- Nenhuma fonte remota, analytics ou crash reporting.
- O usuário controla o vault e os backups.

---

## 14. UX e interface

### 14.1 Layout

```text
┌─────────────────────────────────────────────────────────────┐
│ Topbar: projeto • autosave • busca • exportar • relatório   │
├───────────────┬─────────────────────────────┬───────────────┤
│ Seções        │ Documento                   │ Detalhes      │
│ e progresso   │                             │ do item       │
│               │  ▸ Preparação       100%    │               │
│  ▸ Preparação │  ▾ Reconhecimento    40%    │ Status        │
│  ▾ Recon      │    ☑ Hosts ativos           │ Prioridade    │
│    ☑ Hosts    │    ☐ Portas TCP             │ Tags          │
│    ☐ Portas   │    ☐ Serviços               │ Notas         │
│               │                             │ Comandos      │
│               │  [+ adicionar item]         │ Evidências    │
│               │                             │ Achados       │
└───────────────┴─────────────────────────────┴───────────────┘
```

### 14.2 Home

- Lista de engajamentos em cards.
- Cada card: cliente, nome, status, progresso, contagem de achados por severidade e última modificação.
- Ações: abrir, duplicar, exportar, arquivar, excluir.
- Botão “Novo engajamento” em destaque.
- Busca e filtros por status/cliente.

### 14.3 Workspace

- Árvore de seções à esquerda, com progresso e indicador de itens bloqueados.
- Documento no centro, com seções colapsáveis e itens.
- Painel direito contextual para o item selecionado.
- Topbar com status do autosave, busca, exportar e relatório.
- Botão “Inserir” com menu `/`.
- Estado vazio com sugestão de próximo item.

### 14.4 Item

Linha compacta:

```text
☑ Identificar portas abertas    [alta] [infra]  📎2  🐞1
```

- Checkbox/status à esquerda.
- Título editável inline.
- Badges de prioridade e tags.
- Ícones com contagem de evidências e achados.
- Menu de contexto: duplicar, mover, marcar N/A, excluir.

Painel direito:

- Status, prioridade e tags.
- Notas Markdown com toolbar e preview.
- Comandos com copiar.
- Galeria de evidências.
- Achados vinculados.
- Botão “Criar achado a partir deste item”.

### 14.5 Atalhos

| Atalho | Ação |
|---|---|
| `Ctrl+K` | Busca / command palette |
| `Ctrl+S` | Forçar salvamento |
| `Ctrl+N` | Novo item na seção atual |
| `Ctrl+Shift+N` | Nova seção |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / redo |
| `Ctrl+Enter` | Alternar status “feito” |
| `Ctrl+Shift+V` | Colar como evidência |
| `Ctrl+E` | Exportar projeto |
| `Ctrl+P` | Pré-visualizar relatório |
| `/` | Inserir bloco |
| `Esc` | Fechar painel/modal |
| `Alt+↑` / `Alt+↓` | Mover item |
| `Delete` | Excluir item selecionado (com confirmação) |

### 14.6 Cores e temas

- Tema escuro padrão, com fundo slate e destaque âmbar/vermelho.
- Tema claro opcional.
- Status: cinza (a fazer), azul (em andamento), verde (feito), vermelho (bloqueado), cinza claro (N/A).
- Severidade: slate (info), verde (baixa), amarelo (média), laranja (alta), vermelho (crítica).
- Contraste mínimo AA.
- Não depender só de cor: usar ícones e rótulos.

### 14.7 Feedback

- Toast de “salvo”, “exportado”, “importado”, “erro”.
- Indicador persistente de autosave na topbar.
- Diálogo de confirmação para exclusões e restaurações.
- Barra de progresso em importações grandes.
- Mensagens de erro com ação recomendada.

---

## 15. Template inicial inspirado no DNGP

Este é o conteúdo do template **Falcon Web v1**. Ele é um ponto de partida editável, inspirado na metodologia pública do DNGP e em padrões como OWASP WSTG e PTES. Não é uma cópia do material proprietário da Desec.

### 15.1 Preparação e Escopo

- [ ] Revisar contrato, autorização e limites legais
- [ ] Confirmar escopo (domínios, IPs, URLs, apps)
- [ ] Registrar exclusões e horários permitidos
- [ ] Definir contatos e canal de escalonamento
- [ ] Validar regras de engajamento
- [ ] Configurar acessos (VPN, credenciais, allowlist)
- [ ] Preparar ferramentas e wordlists
- [ ] Configurar captura de evidências e logs
- [ ] Definir critérios de parada
- [ ] Registrar linha de base do ambiente

### 15.2 Coleta — Negócio

- [ ] Mapear colaboradores
- [ ] Mapear vagas de emprego
- [ ] Mapear endereços de e-mail
- [ ] Mapear padrão de usuários
- [ ] Mapear vazamentos de dados
- [ ] Pesquisar credenciais em fontes públicas
- [ ] Pesquisar Pastebin
- [ ] Pesquisar Trello/Notion/Confluence públicos
- [ ] Mapear domínios similares
- [ ] Mapear cache de sites
- [ ] Realizar Google Hacking
- [ ] Realizar Bing Hacking
- [ ] Verificar Non Delivery Notification
- [ ] Mapear metadados em arquivos
- [ ] Registrar informações relevantes

### 15.3 Coleta — Infraestrutura

- [ ] Pesquisa Whois
- [ ] Pesquisa RDAP
- [ ] Pesquisa por IP
- [ ] Pesquisa BGP
- [ ] Pesquisa Shodan
- [ ] Pesquisa Censys
- [ ] Pesquisa em certificados (crt.sh)
- [ ] Pesquisa DNS direta
- [ ] Pesquisa DNS reversa
- [ ] Testar DNS zone transfer
- [ ] Pesquisa passiva no VirusTotal
- [ ] Pesquisa passiva no DNSDumpster
- [ ] Pesquisa passiva no SecurityTrails
- [ ] Verificar SPF, DKIM e DMARC
- [ ] Pesquisar subdomínios
- [ ] Verificar subdomain takeover
- [ ] Analisar Robots.txt
- [ ] Analisar Sitemap.xml
- [ ] Identificar directory listing
- [ ] Realizar mirror do site
- [ ] Identificar erros e códigos HTTP
- [ ] Identificar web server
- [ ] Identificar métodos HTTP aceitos
- [ ] Pesquisar diretórios e arquivos
- [ ] Identificar tecnologias com Wappalyzer
- [ ] Identificar WAF

### 15.4 Reconhecimento e Enumeração

- [ ] Mapear a rota
- [ ] Mapear hosts ativos
- [ ] Mapear portas TCP abertas
- [ ] Mapear portas UDP abertas
- [ ] Mapear serviços e versões
- [ ] Identificar o sistema operacional
- [ ] Identificar mecanismos de defesa
- [ ] Obter detalhes dos serviços
- [ ] Identificar interfaces administrativas
- [ ] Verificar possibilidade de brute force
- [ ] Verificar compartilhamentos expostos
- [ ] Enumerar usuários e grupos
- [ ] Verificar SNMP
- [ ] Verificar SMB/NFS
- [ ] Verificar LDAP/AD (se aplicável)
- [ ] Verificar bancos de dados expostos
- [ ] Verificar serviços de e-mail
- [ ] Verificar VPN/RDP/SSH expostos

### 15.5 Análise da Aplicação Web

- [ ] Mapear a aplicação
- [ ] Mapear endpoints e parâmetros
- [ ] Identificar mecanismos de autenticação
- [ ] Analisar sessão e cookies
- [ ] Testar controle de acesso horizontal
- [ ] Testar controle de acesso vertical
- [ ] Testar IDOR
- [ ] Testar injeção SQL
- [ ] Testar injeção NoSQL
- [ ] Testar XSS refletido
- [ ] Testar XSS armazenado
- [ ] Testar XSS DOM
- [ ] Testar SSRF
- [ ] Testar XXE
- [ ] Testar desserialização insegura
- [ ] Testar upload de arquivos
- [ ] Testar path traversal
- [ ] Testar CSRF
- [ ] Testar open redirect
- [ ] Testar CORS
- [ ] Verificar security headers
- [ ] Verificar rate limiting
- [ ] Testar lógica de negócio
- [ ] Testar APIs REST
- [ ] Testar GraphQL
- [ ] Testar JWT
- [ ] Identificar informações sensíveis
- [ ] Identificar configurações padrão
- [ ] Testar brute force/credential stuffing
- [ ] Pesquisar vulnerabilidades públicas
- [ ] Pesquisar exploits públicos

### 15.6 Análise de Ambiente e Configurações

- [ ] Identificar pontos de entrada
- [ ] Identificar más configurações
- [ ] Identificar dados sensíveis
- [ ] Verificar credenciais padrão
- [ ] Identificar serviços desnecessários
- [ ] Verificar permissões excessivas
- [ ] Avaliar hardening do sistema operacional
- [ ] Verificar patches e versões
- [ ] Verificar backups expostos
- [ ] Avaliar logs e monitoramento
- [ ] Avaliar segmentação de rede
- [ ] Verificar políticas de senha
- [ ] Verificar MFA
- [ ] Verificar acessos remotos

### 15.7 Exploração

- [ ] Validar vulnerabilidades encontradas
- [ ] Explorar achados críticos
- [ ] Obter acesso inicial
- [ ] Escalonar privilégios
- [ ] Realizar movimento lateral
- [ ] Coletar evidências
- [ ] Documentar comandos e payloads
- [ ] Avaliar impacto real
- [ ] Respeitar critérios de parada
- [ ] Limpar artefatos

### 15.8 Pós-Exploração

- [ ] Avaliar persistência (somente se autorizado)
- [ ] Coletar o mínimo de dados sensíveis necessário
- [ ] Verificar acesso a credenciais
- [ ] Realizar movimento lateral
- [ ] Verificar acesso administrativo
- [ ] Limpar artefatos
- [ ] Remover acessos e arquivos criados
- [ ] Validar a limpeza
- [ ] Registrar timeline

### 15.9 Encerramento

- [ ] Revisar evidências
- [ ] Validar achados e falsos positivos
- [ ] Classificar severidades
- [ ] Escrever recomendações
- [ ] Revisar cobertura do escopo
- [ ] Realizar reunião de encerramento
- [ ] Entregar relatório
- [ ] Arquivar projeto e evidências
- [ ] Registrar lições aprendidas

### 15.10 Relatório

- [ ] Escrever sumário executivo
- [ ] Descrever metodologia
- [ ] Descrever escopo
- [ ] Montar resumo de achados
- [ ] Detalhar cada achado
- [ ] Revisar evidências
- [ ] Revisar recomendações
- [ ] Preparar anexos
- [ ] Definir classificação de confidencialidade
- [ ] Fazer revisão final

### 15.11 Outros templates

- **Infra:** foco em rede, serviços, AD, segmentação e hardening.
- **API:** foco em autenticação, autorização, rate limiting, GraphQL e lógica.
- **Mobile:** foco em armazenamento local, transporte, autenticação e engenharia reversa.
- **AD:** foco em enumeração, Kerberos, ACLs, delegações e movimento lateral.
- **Cloud:** foco em IAM, storage, rede, logs e configurações.
- **Em branco:** documento vazio para testes sob medida.

---

## 16. Backlog e marcos

### M0 — Fundação

**Entrega:**

- Scaffold Tauri v2 + React 19 + TypeScript + Vite.
- Tailwind, shadcn/ui, tema escuro e layout base.
- ESLint, Prettier, TypeScript estrito.
- Comandos Rust de vault/config.
- StorageAdapter com implementação Tauri e mock web.
- CI: lint, typecheck, testes e build Linux.
- Ícone e identidade básica do FalconOps.

**Aceite:**

- `npm run tauri dev` abre a aplicação.
- É possível escolher um vault e a configuração persiste.
- `npm run tauri build` gera AppImage.
- Testes e lint passam.

### M1 — Engajamento e documento

**Entrega:**

- CRUD de projetos e metadados.
- Templates embutidos e aplicação do template.
- Outline de seções/itens, status, prioridade e tags.
- Notas e comandos em Markdown.
- Progresso por seção e global.
- Autosave, backups, lock e recuperação.
- Export/import `.falconops`.
- Dashboard inicial.

**Aceite:**

- Criar projeto a partir do template Web.
- Editar itens, notas e status.
- Fechar e reabrir sem perder dados.
- Exportar, importar em outro vault e comparar.
- Restaurar um backup.

### M2 — Evidências, achados e busca

**Entrega:**

- Colar print, arrastar/soltar e selecionar arquivo.
- Miniaturas, hash, MIME e metadados.
- Evidência inline e galeria por item/achado.
- CRUD de achados, severidade, CVSS manual e vínculos.
- Criar achado a partir do item.
- Busca global e filtros.
- Dashboard com contadores.

**Aceite:**

- Colar três prints e vinculá-los a itens.
- Criar dois achados com severidades diferentes.
- Buscar por texto e navegar até o resultado.
- Ver contadores corretos no dashboard.

### M3 — Relatório e distribuição

**Entrega:**

- Configurações de relatório.
- Exportação Markdown.
- Geração de PDF com capa, sumário, achados e evidências.
- Preview do relatório.
- Empacotamento AppImage e `.deb`, desktop file e README.
- Projeto de exemplo.

**Aceite:**

- Gerar PDF com acentos, imagens e quebra de página.
- PDF contém apenas evidências marcadas.
- Instalar o `.deb` ou AppImage em ambiente Linux limpo.
- Executar o fluxo completo offline.

### M4 — Polimento

**Entrega:**

- Command palette, atalhos e estados vazios.
- Onboarding curto.
- Tratamento de erros e mensagens.
- Testes de performance e acessibilidade.
- Documentação de uso.

**Aceite:**

- Fluxo completo apenas com teclado.
- Projeto com 1.000 itens abre em menos de 2 s.
- Nenhum erro no console em fluxo normal.

### v1.1

- Calculadora CVSS.
- Importação nmap/Burp.
- Anotação e tarja de prints.
- Criptografia.
- Reteste.
- Cronômetro.
- Inventário de ativos.
- Logo/templates de relatório.
- Captura de tela integrada.

---

## 17. Plano de testes

### Unitários

- Schema Zod e migrações.
- Cálculo de progresso.
- Ordenação e filtros.
- Geração de Markdown.
- Mapeamento de dados para PDF.
- Sanitização de Markdown.
- Resolução de `evidence://`.

### Rust

- Escrita atômica e recuperação.
- Path traversal.
- Zip slip.
- Importação de evidência.
- Hash e miniatura.
- Lock e instância única.

### Componentes

- Outline e drag & drop.
- Alteração de status e progresso.
- Editor de notas.
- Galeria de evidências.
- Formulário de achado.
- Dashboard e busca.

### E2E

- Criar projeto → template → checklist → print → achado → relatório.
- Exportar → importar → validar.
- Restaurar backup.
- Fluxo somente teclado.

### Manual

- Ubuntu LTS, Fedora e Arch (ou pelo menos duas).
- Wayland e X11.
- Clipboard com imagem.
- Drag & drop.
- PDF com imagens grandes.
- Caminhos com acentos e espaços.

### Segurança

- Payloads XSS em Markdown.
- ZIP malicioso.
- Caminhos `../`.
- Arquivo gigante.
- Link externo.
- JSON corrompido.

### Performance

- 1.000 itens e 200 imagens.
- Busca com 10.000 termos.
- Importação de 100 MB de evidências.

---

## 18. Riscos e mitigação

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Escopo do editor crescer demais | Alta | Alto | Blocos fechados, Markdown, outline primeiro |
| PDF com layout ruim | Média | Alto | Protótipo no M0/M3, testes com imagens e acentos |
| Diferenças do WebKitGTK | Média | Alto | Testar o app real desde o M0 |
| Perda de dados | Baixa | Crítico | Escrita atômica, backups, lock, exportação |
| Evidências pesadas | Média | Médio | Miniaturas, lazy loading e limite |
| Dados sensíveis | Média | Alto | Offline, CSP, tarja v1.1, criptografia v1.1 |
| Template proprietário | Baixa | Médio | Conteúdo próprio e editável |
| Complexidade do undo/redo | Média | Médio | Histórico por projeto e testes |
| Sincronização em nuvem | Média | Alto | Aviso, lock e recomendação de exportação |

---

## 19. Decisões e premissas

- Uso individual.
- Interface em pt-BR no MVP.
- Sem colaboração em tempo real.
- Sem nuvem e sem telemetria.
- Linux como plataforma principal.
- O nome do produto é **FalconOps**; a troca de branding não afeta a arquitetura.
- O template é inspirado no DNGP, mas o conteúdo é próprio e editável.
- CVSS manual no MVP.
- Importações de ferramentas na v1.1.
- Anotação/tarja de prints na v1.1.
- Relatório com layout limpo no MVP; logo/template na v1.1.
- Credenciais em texto plano no MVP, com aviso e mascaramento; criptografia na v1.1.

---

## 20. Próximos passos

1. Revisar esta especificação e ajustar o nome, se necessário.
2. Validar o template Web v1 e a estrutura de seções.
3. Criar o repositório e o scaffold do M0.
4. Implementar vault, configuração e escrita atômica.
5. Implementar o documento e o template.
6. Implementar evidências, achados e busca.
7. Implementar relatório e empacotamento.
8. Rodar um engajamento real de teste e iterar.

---

## Apêndice A — Branding

**Nome:** FalconOps  
**Tagline:** do recon ao relatório  
**Conceito visual:** silhueta de falcão em perfil, formada por linhas de circuito/terminal, com um checkmark sutil. Paleta slate escuro, âmbar e vermelho.  
**Identificadores:**

| Item | Valor |
|---|---|
| Pacote/binário | `falconops` |
| Bundle ID | `com.falconops.app` |
| Extensão | `.falconops` |
| Vault padrão | `~/FalconOps` |
| Configuração | `~/.config/falconops` |
| Prefixo de IDs | `fpt_` |

**Alternativas de nome:** FalconScope, FalconTrace, FalconDesk.  
**Evitar:** FalconStrike (semelhante ao Falcon da CrowdStrike).

---

## Apêndice B — Referências

- Desec Security — DNGP (SaaS): https://desecsecurity.com/saas
- Desec Security — Novo Pentest Profissional: https://desecsecurity.com/curso/novo-pentest-profissional
- Projeto open-source com checklist inspirado no DNGP: https://github.com/spinolaju/pentest-dashboard
- OWASP Web Security Testing Guide: https://owasp.org/www-project-web-security-testing-guide/
- PTES: http://www.pentest-standard.org/
- CVSS: https://www.first.org/cvss/
- Tauri v2: https://v2.tauri.app/
- React: https://react.dev/
- TipTap: https://tiptap.dev/
- CodeMirror: https://codemirror.net/
- react-pdf: https://react-pdf.org/

> Observação: o DNGP é um produto proprietário. Esta especificação usa apenas a estrutura pública da metodologia como inspiração e propõe um template próprio, editável e independente.
