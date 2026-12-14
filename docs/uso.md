# Usar o FalconOps

## Primeiro projeto

1. Em **Vault local**, escolha a pasta onde deseja guardar seus projetos.
2. Abra **Engajamentos** e selecione **Novo engajamento**. Preencha o nome e o cliente, escolha o modelo e clique em **Criar e abrir**.
3. No **Checklist**, selecione uma seção e um item. Atualize o status e registre suas notas. O indicador **Salvo** confirma a gravação no vault.

## Navegar pelo teclado

Use **Tab** e **Shift+Tab** para percorrer os controles. Com **Ctrl+K**, digite o nome de uma ação ou uma palavra do projeto, navegue com as setas e pressione **Enter**. **Esc** fecha a paleta ou cancela a confirmação do editor.

| Atalho                 | Ação                                                                |
| ---------------------- | ------------------------------------------------------------------- |
| /                      | Abrir o menu de blocos na seção ou no início de uma linha das notas |
| Ctrl+S                 | Salvar o projeto                                                    |
| Ctrl+N                 | Criar um item na seção atual do checklist                           |
| Ctrl+Shift+N           | Criar uma seção no checklist                                        |
| Ctrl+Enter             | Alternar o item selecionado entre Feito e A fazer                   |
| Alt+↑ ou Alt+↓         | Mover o item selecionado                                            |
| Delete                 | Pedir confirmação para excluir o item selecionado                   |
| Ctrl+Z ou Ctrl+Shift+Z | Desfazer ou refazer alterações no checklist                         |
| Ctrl+Shift+V           | Colar uma imagem na galeria aberta no desktop                       |
| Ctrl+P                 | Gerar a prévia do relatório                                         |
| Ctrl+E                 | Exportar o pacote do projeto no desktop                             |

Dentro de campos de edição, os atalhos de exclusão, movimentação e histórico continuam disponíveis para editar o texto. Para aplicá-los ao item, use **Tab** até sair do campo.

## Inserir blocos

No checklist, use **Inserir bloco** ou pressione `/` fora dos campos de edição. Digite o nome da opção e pressione **Enter**. Uma seção aceita itens, notas, destaques, comandos, tabelas, evidências e divisores. Para remover um bloco, escolha **Excluir bloco** e confirme.

Nas notas de um item, digite `/` no início de uma linha. **Tabela**, **Destaque**, **Nota** e **Divisor** inserem Markdown na posição do cursor. **Comando** cria um registro no item. **Evidência** permite escolher um anexo do projeto e vinculá-lo ao item. Use **Barra literal** para começar uma linha com `/`.

## Evidências e relatório

Na galeria de um item, use **Adicionar arquivos** ou cole um print. Se a importação parar, confira a quantidade concluída antes de selecionar os arquivos restantes. Ajuste as legendas e marque as evidências que devem aparecer no relatório.

Em **Relatório**, escolha as seções e abra a prévia. Confira as páginas e use **Exportar Markdown** ou **Exportar PDF**. O aplicativo grava os arquivos em `report/report.md` e `report/report.pdf` dentro da pasta do projeto. Ao mover o Markdown, leve também a pasta `evidence/` ao lado de `report/` para preservar as imagens.

Se a gravação falhar, confira o acesso ao vault e use **Tentar salvar novamente**. Para recuperar uma versão anterior, abra **Arquivo**, selecione um backup e confirme a restauração.
