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

Em **Abrir engajamentos**, escolha **Novo engajamento**, informe cliente e nome e selecione um template. Cada projeto recebe sua própria cópia das seções e dos itens. A aba **Engajamento** reúne os metadados e o escopo. No **Checklist**, selecione um item para editar seu status, prioridade, notas Markdown e comandos registrados.

O salvamento automático ocorre após 800 ms de pausa na edição. **Salvar** e `Ctrl+S` antecipam a gravação. Em **Arquivo**, você pode restaurar um dos 20 backups anteriores, duplicar, arquivar, excluir ou exportar o projeto. A exclusão move a pasta para `.falconops-trash/` no vault. Uma segunda instância abre o mesmo documento em modo de leitura. O sistema operacional libera o bloqueio ao encerrar o processo.

No desktop, use **Exportar .falconops** e, no vault de destino, **Importar .falconops**. O pacote inclui documento, evidências, relatórios e manifesto com hashes. Um ID já presente no destino gera uma cópia. O limite de importação é de 1 GiB de conteúdo descompactado, com até 128 MiB por anexo e 16 MiB de JSON. Credenciais ficam em texto plano nos arquivos, backups e exportações.

## Verificação

```sh
npm run lint
npm test
npm run build
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

## Distribuição

`npm run tauri build` compila os pacotes Linux em `src-tauri/target/release/bundle/`. O fluxo de CI em Ubuntu também executa os testes e disponibiliza os pacotes gerados como artefatos.

O escopo dos próximos marcos está na [especificação funcional e técnica](falconops-especificacao.md).
