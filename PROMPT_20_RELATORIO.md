# TRIBO · Relatório do Prompt 20/22

## Entrega

O Multiplayer permite que contas independentes se encontrem no mapa 2.5D, abram perfis, aceitem amizades e usem chat regional, de equipe e privado. O servidor guarda bloqueios, denúncias, mensagens recentes e solicitações. As equipes têm até três campeões e podem enfrentar criaturas do mapa e concluir masmorras. Duelos amistosos, Arena PvP e quatro rankings usam os campeões já cadastrados.

O servidor controla ações, participantes, proximidade, tempo, custos e recompensas. Cada turno possui identificador e sequência. O fim do combate grava todos os resultados e recompensas elegíveis em uma transação. O modo individual e as rotas de jogo existentes continuam disponíveis. As seis expedições mantêm salas, portas, baús e chefes.

## Arquivos e assets

| Área | Arquivos |
| --- | --- |
| Cliente | `client/main.ts`, `client/world.ts`, `client/style.css` e `client/social.ts` |
| API e combate | `server/index.ts`, `server/rules.ts`, `server/social.ts`, `server/social-combat.ts`, `server/social-clock.ts` |
| Persistência | `server/social-store.ts`, `server/migrations/020-multiplayer.sql` |
| Regras compartilhadas | `shared/social.ts`, `shared/game.ts`, `shared/dungeons.ts` |
| Testes | `tests/multiplayer.test.ts`, `tests/multiplayer-mobile.test.ts` |
| Windows e configuração | `.env.example`, `packaging/windows/build.sh`, `packaging/windows/launcher_windows.go`, `packaging/windows/LEIA-ME.txt` |
| Documentação | `AGENTS.md` consultado, `ARCHITECTURE.md`, `ASSETS.md`, `GAME_DESIGN.md`, `ROADMAP.md`, `README.md` e `IMPLEMENTATION_CHECKLIST.md` |

Os 13 PNGs de `TRIBO_Prompt_20_Assets.zip` foram copiados para `client/social-art/` e conferidos byte a byte. Os ícones representam chat, troféu, masmorra, cooperativo, convite, ranking, presença, equipe, perfil feminino, perfil masculino, reconexão, bloqueio e duelo.

## Migração e configuração externa

A migração `020-multiplayer.sql` cria `tribo_multiplayer` com revisão própria. Ela é aplicada na inicialização do serviço multiplayer e pode ser repetida. O backend habilita RLS no PostgreSQL. As tabelas de conta e personagem mantêm sua estrutura. O save existente recebe campos de partida, instância e pontuação quando necessário.

Uma implantação online precisa de Node.js 24, uma origem HTTPS com cliente e API e as três variáveis do Supabase. Use `SUPABASE_URL`, `SUPABASE_PUBLIC_KEY` e `DATABASE_URL` no ambiente do servidor. O papel PostgreSQL deve ter acesso ao esquema e à migração. O fluxo atual usa uma instância Node por banco. Consulte o [README](README.md#configurar-supabase) para instalação e configuração.

## Verificação

| Verificação | Resultado |
| --- | --- |
| `npm run check` | Passou |
| `npm test` | 141 passaram, 32 testes opcionais de navegador foram pulados, zero falhas |
| `npm run build` | Passou, com aviso de tamanho de chunk do Vite |
| Matriz de combate PvE do Prompt 16 | 297 linhas idênticas ao arquivo de referência |
| Integração multiplayer na suíte | Três contas no servidor SQLite validaram escopo de chat, bloqueio, liderança, grupos de dois e três campeões, turnos, expedição, recompensa única, duelo, ranking e reconexão |
| Chromium multiplayer | Duas sessões independentes validaram presença e toque no sprite, amizade, chat com HTML exibido como texto, convite, duelo e ações habilitadas por turno em retrato e paisagem |
| Chromium individual | Três cenários passaram, cobrindo combate e retomada do save, chefão em duas orientações e exploração de masmorra |
| Pacote Windows | Arquivo ZIP íntegro, 773 arquivos do cliente conferidos, launcher PE32+ x64, Node conferido pelo SHA-256 oficial e servidor empacotado testado em Linux com save anterior e duas contas |

## Como testar com duas ou três contas

Execute `npm ci`, `npm run build` e `TRIBO_MULTIPLAYER=1 TRIBO_DB=./data/tribo-multiplayer.sqlite npm start`. Abra o mesmo endereço em dois ou três navegadores ou perfis independentes. Crie uma conta diferente em cada sessão. Deixe os campeões na mesma região, perto uns dos outros, e abra **Multiplayer** na barra inferior do mapa. O botão também fica em **Menu → Multiplayer**. Convide as contas pelos perfis ou use a busca em **Amigos**. Para lutar em equipe, cada pessoa caminha até o inimigo e confirma o encontro.

Para Windows, baixe e extraia o ZIP. **Jogar TRIBO.exe** abre o jogo com o servidor local. As instruções no `LEIA-ME.txt` permitem habilitar o teste multiplayer em perfis independentes no mesmo computador. [Baixar o pacote Windows](https://media.githubusercontent.com/media/ErickjrMartins/TRIBO-/476a101be3c6061e6dc1d4f57994508cb1d5fa49/TRIBO-Windows-Multiplayer-x64.zip)

## Limites da validação

O teste multiplayer usou SQLite e sessões autenticadas reais. A integração remota permanece pendente de uma instância Supabase/PostgreSQL configurada. O executável foi compilado e inspecionado em Linux. A abertura nativa em Windows, o uso em aparelhos Android e iOS físicos e o teste de carga de produção aguardam esses ambientes. A entrega segue a base do Prompt 19 do PR #54, ainda em revisão no GitHub.
