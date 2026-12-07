# TRIBO · Relatório do Prompt 17/24

## Login

O formulário mantém e-mail, senha, cadastro, validações e autenticação da versão anterior. A versão anterior oferece login e cadastro. A recuperação de senha permanece fora do fluxo atual.

| Arquivo | Uso |
| --- | --- |
| `client/login-art/TRIBO_Login_6_Campeoes_Abertura.mp4` | Abertura reproduzida uma vez, por 12 segundos |
| `client/login-art/TRIBO_Login_6_Campeoes_Loop.mp4` | Trecho de quatro segundos em repetição |
| `client/login-art/TRIBO_Login_6_Campeoes_Preview.png` | Composição oficial estática para carregamento, movimento reduzido ou erro |
| `client/login-art/TRIBO_Login_6_Campeoes_Ultimo_Quadro.png` | Último quadro da abertura, extraído para manter a imagem enquanto o loop se prepara |

Os vídeos de 720 × 1280 são exibidos sem filtros, áudio ou controles. O segundo é pré-carregado e fica visível depois de apresentar seu primeiro quadro. Ao autenticar, os dois são pausados e seus recursos e ouvintes liberados. A trilha do TRIBO respeita as preferências do jogador e começa após interação quando a política do navegador exige. A composição se adapta à altura e às áreas seguras, e o formulário rola no espaço que sobra com o teclado virtual. No PC, o vídeo fica centralizado com laterais escuras. Em paisagem de pouca altura, a arte e o formulário ficam lado a lado.

## Tutorial e ajuda

| Etapa | O que o jogador faz |
| --- | --- |
| 1 · Movimentação | Caminha no mapa. |
| 2 · NPCs | Conversa com Aldren. |
| 3 · Primeira batalha | Enfrenta um Slime comum de nível até 4 no Vale. |
| 4 · Ataque básico | Usa o comando existente de ataque. |
| 5 · Habilidades | Usa uma habilidade ativa e consulta seu custo em mana. |
| 6 · Atributos | Confere o significado de vida, mana, escudo e Fúria. |
| 7 · Recompensas | Vence um encontro inicial e examina a função dos ganhos. |
| 8 · Mochila | Abre a mochila e confere itens e filtros. |
| 9 · Equipamentos | Equipa uma peça compatível usando a comparação existente. |
| 10 · Poções | Usa uma poção de vida quando falta HP e consulta os três tamanhos. |
| 11 · Hospedaria | Descansa para recuperar HP e MP. |
| 12 · Ferreiro | Confere o orçamento de uma peça ou conclui um aprimoramento. |
| 13 · Missões | Aceita, acompanha e resgata uma missão existente. |
| 14 · Dificuldade | Consulta a ficha de um monstro ao alcance. |
| 15 · Coleta | Conclui uma coleta real. |
| 16 · Conclusão | Confirma o fim e recebe 30 ouro uma vez. |

As dicas permitem pular etapas e destacam os botões e alvos relevantes. Livros compatíveis, elites, minibosses e chefões têm cartões contextuais. A primeira entrada em masmorra explica salas, baús, chaves, recursos, chefe e saída. A Central de Ajuda oferece 13 assuntos de consulta e repetição mediante confirmação. O salvamento registra etapa atual, conclusões, etapas ignoradas, conclusão final, ajudas registradas e recompensa única. A repetição reinicia apenas a sequência de aprendizado. O histórico de contextos e o registro do pagamento são preservados.

## Balanceamento e testes

Os combates do guia usam os níveis, atributos e regras globais do Prompt 16. A bateria do Prompt 16 cobre as três classes contra o Crocodilo do Musgo de nível 15 e a Barata Gigante de nível 8, compara a escala de monstros comuns e elites de masmorra e testa minibosses, chefões regionais e finais. Consulte o [relatório anterior e suas matrizes de combate](PROMPT_16_RELATORIO.md).

## Arquivos

- Abordagem do login em `client/login-video.ts`, mídias em `client/login-art/` e integração visual em `client/main.ts`, `client/style.css` e `index.html`.
- Interface do tutorial em `client/tutorial.ts`, guias no mapa em `client/world.ts` e conteúdo comum em `shared/tutorial.ts`.
- Estado em `shared/game.ts`, criação em `server/index.ts` e ações em `server/tutorial.ts` e `server/rules.ts`.
- Testes em `tests/tutorial.test.ts`, `tests/login-tutorial-mobile.test.ts` e `tests/server.test.ts`.
- Documentação em `GAME_DESIGN.md`, `ROADMAP.md`, `ARCHITECTURE.md`, `ASSETS.md` e neste relatório. O identificador do pacote fica em `packaging/windows/launcher_windows.go`.
