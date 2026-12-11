# FalconOps

O FalconOps é um aplicativo desktop offline para organizar projetos de segurança. Cada projeto reúne o escopo, o checklist de testes, as notas, as evidências e os achados em uma pasta do computador. O dashboard mostra o progresso do checklist e a distribuição dos achados por severidade.

![Dashboard do FalconOps em tema escuro mostrando o progresso do checklist e os achados por severidade](docs/imagens/dashboard.png)

Trabalhar em um engajamento
Em Abrir engajamentos, escolha Novo engajamento, informe cliente e nome e selecione um template. O nome informado na criação também dá nome à pasta dentro do vault. Se o nome já estiver em uso, a nova pasta recebe um sufixo como  (2). Para dar um nome legível a uma pasta antiga eng-..., feche o projeto e renomeie a pasta dentro do mesmo vault. O FalconOps usa o ID de project.json para identificar o projeto. Cada projeto recebe sua própria cópia das seções e dos itens. A aba Engajamento reúne os metadados e o escopo. No Checklist, selecione um item para editar seu status, prioridade, notas Markdown e comandos registrados.

O salvamento automático ocorre após 800 ms de pausa na edição. Salvar e Ctrl+S antecipam a gravação. Em Arquivo, você pode restaurar um dos 20 backups anteriores, duplicar, arquivar, excluir ou exportar o projeto. A exclusão move a pasta para .falconops-trash/ no vault. Uma segunda instância abre o mesmo documento em modo de leitura. O sistema operacional libera o bloqueio ao encerrar o processo.

No desktop, use Exportar .falconops e, no vault de destino, Importar .falconops. O pacote inclui documento, evidências, relatórios e manifesto com hashes. Um ID já presente no destino gera uma cópia. O limite de importação é de 1 GiB de conteúdo descompactado, com até 128 MiB por anexo e 16 MiB de JSON. Credenciais ficam em texto plano nos arquivos, backups e exportações.

Evidências, achados e busca
Selecione um item do checklist e cole um print, solte arquivos na galeria ou use Adicionar arquivos. No desktop, Colar print também lê a imagem da área de transferência. A aba Evidências reúne os anexos do projeto e permite ajustar o limite por arquivo, inicialmente 25 MiB. Cada imagem tem uma miniatura local e um hash SHA-256 do original.

Use Criar achado a partir deste item para aproveitar seus vínculos de evidência. Na aba Achados, registre severidade, CVSS manual, impacto e recomendação. Inserir nas notas inclui a evidência nas notas do item ou na descrição do achado. As marcações de inclusão e ordem ficam salvas para o relatório. Excluir uma evidência remove as referências do documento e das próximas exportações. Os arquivos locais podem permanecer no vault para restauração de backups.

Ctrl+K abre a busca por itens, notas, comandos, ativos, achados e evidências. O dashboard mostra os totais por severidade e por status.

## Baixar e abrir no Linux

1. Abra a [página de downloads do FalconOps](https://github.com/ianfalcao/FalconOPS/releases/latest) e baixe o arquivo que termina em `.AppImage` para Linux x86-64.
2. No gerenciador de arquivos, abra as propriedades da AppImage e marque **Permitir executar como programa** nas permissões.
3. Abra a AppImage com um duplo clique. Na primeira abertura, clique em **Escolher pasta** para definir onde guardar os projetos.

Em Debian ou Ubuntu, você também pode baixar o arquivo `.deb` da mesma versão, abri-lo com o instalador de pacotes e iniciar o **FalconOps** pelo menu de aplicativos.

## Executar a partir do código

Para executar o aplicativo a partir do código, instale Node.js 22.12 ou superior, npm, Rust estável e as dependências nativas do Tauri v2. No Fedora, isso inclui as ferramentas de compilação C/C++, pkg-config e os pacotes de desenvolvimento de GTK 3, OpenSSL, WebKitGTK 4.1 e librsvg.

Na pasta do repositório, execute:

```sh
npm ci
npm run tauri dev
```

Para experimentar a interface no navegador, execute `npm run dev` após instalar as dependências e abra o endereço exibido no terminal. Essa prévia guarda os projetos em memória até a página ser recarregada.
