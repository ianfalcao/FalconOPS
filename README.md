# FalconOps

O FalconOps é um aplicativo desktop offline para organizar projetos de segurança. Cada projeto reúne o escopo, o checklist de testes, as notas, as evidências e os achados em uma pasta do computador. O dashboard mostra o progresso do checklist e a distribuição dos achados por severidade.

![Dashboard do FalconOps em tema escuro mostrando o progresso do checklist e os achados por severidade](docs/imagens/dashboard.png)

## Como rodar no Linux

Para executar o aplicativo a partir do código, instale Node.js 22.12 ou superior, npm, Rust estável e as dependências nativas do Tauri v2. No Fedora, isso inclui as ferramentas de compilação C/C++, pkg-config e os pacotes de desenvolvimento de GTK 3, OpenSSL, WebKitGTK 4.1 e librsvg.

Na pasta do repositório, execute:

```sh
npm ci
npm run tauri dev
```

Na primeira abertura, clique em **Escolher pasta** para definir o _vault_, a pasta que guardará seus projetos. Em seguida, clique em **Abrir engajamentos → Novo engajamento** para criar o primeiro projeto.

Para experimentar a interface no navegador, execute `npm run dev` após instalar as dependências e abra o endereço exibido no terminal. Essa prévia guarda os projetos em memória até a página ser recarregada.
