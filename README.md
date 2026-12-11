# FalconOps

Aplicativo desktop offline para organizar engajamentos de segurança. O vault guarda os projetos, seus checklists, escopos e notas em arquivos locais.

## Executar no Linux

Use Node.js 22.12 ou superior, npm, Rust estável e as bibliotecas de desenvolvimento do Tauri v2. No Fedora, instale o conjunto de compilação C/C++, pkg-config, GTK 3, OpenSSL, WebKitGTK 4.1 e librsvg, incluindo seus pacotes de desenvolvimento.

```sh
npm ci
npm run tauri dev
```

Escolha uma pasta no diálogo do sistema. O FalconOps verifica se consegue ler e gravar nela e salva o caminho em `$XDG_CONFIG_HOME/falconops/config.json` (normalmente `~/.config/falconops/config.json`). Ao reabrir, o aplicativo verifica a pasta novamente. Se a unidade estiver desconectada, é possível reconectá-la e usar **Verificar acesso**, ou escolher outro vault.

Para experimentar a interface no navegador, execute `npm run dev` e abra o endereço informado pelo Vite. A prévia usa um vault simulado em memória e reinicia ao recarregar a página.

## Trabalhar em um engajamento

Em **Abrir engajamentos**, escolha **Novo engajamento**, informe cliente e nome e selecione um template. O nome informado na criação também dá nome à pasta dentro do vault. Se o nome já estiver em uso, a nova pasta recebe um sufixo como ` (2)`. Para dar um nome legível a uma pasta antiga `eng-...`, feche o projeto e renomeie a pasta dentro do mesmo vault. O FalconOps usa o ID de `project.json` para identificar o projeto. Cada projeto recebe sua própria cópia das seções e dos itens. A aba **Engajamento** reúne os metadados e o escopo. No **Checklist**, selecione um item para editar seu status, prioridade, notas Markdown e comandos registrados.

O salvamento automático ocorre após 800 ms de pausa na edição. **Salvar** e `Ctrl+S` antecipam a gravação. Em **Arquivo**, você pode restaurar um dos 20 backups anteriores, duplicar, arquivar, excluir ou exportar o projeto. A exclusão move a pasta para `.falconops-trash/` no vault. Uma segunda instância abre o mesmo documento em modo de leitura. O sistema operacional libera o bloqueio ao encerrar o processo.

No desktop, use **Exportar .falconops** e, no vault de destino, **Importar .falconops**. O pacote inclui documento, evidências, relatórios e manifesto com hashes. Um ID já presente no destino gera uma cópia. O limite de importação é de 1 GiB de conteúdo descompactado, com até 128 MiB por anexo e 16 MiB de JSON. Credenciais ficam em texto plano nos arquivos, backups e exportações.

## Evidências, achados e busca

Selecione um item do checklist e cole um print, solte arquivos na galeria ou use **Adicionar arquivos**. No desktop, **Colar print** também lê a imagem da área de transferência. A aba **Evidências** reúne os anexos do projeto e permite ajustar o limite por arquivo, inicialmente 25 MiB. Cada imagem tem uma miniatura local e um hash SHA-256 do original.

Use **Criar achado a partir deste item** para aproveitar seus vínculos de evidência. Na aba **Achados**, registre severidade, CVSS manual, impacto e recomendação. **Inserir nas notas** inclui a evidência nas notas do item ou na descrição do achado. As marcações de inclusão e ordem ficam salvas para o relatório. Excluir uma evidência remove as referências do documento e das próximas exportações. Os arquivos locais podem permanecer no vault para restauração de backups.

**Ctrl+K** abre a busca por itens, notas, comandos, ativos, achados e evidências. O dashboard mostra os totais por severidade e por status.

## Verificação

```sh
npm run lint
npm test
npm run build
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

Com uma sessão gráfica Linux e o WebKitWebDriver instalado, execute o teste de aceite contra o binário compilado. O teste usa arquivos temporários e simula a colagem de três imagens.

```sh
python tests/m2_desktop.py src-tauri/target/debug/falconops
```

## Distribuição

`npm run tauri build` compila os pacotes Linux em `src-tauri/target/release/bundle/`. O fluxo de CI em Ubuntu também executa os testes e disponibiliza os pacotes gerados como artefatos.

O escopo dos próximos marcos está na [especificação funcional e técnica](falconops-especificacao.md).
