# TRIBO · Checklist do Prompt 20/22

A auditoria partiu do Prompt 19 no PR #54. O servidor autentica pelo Supabase ou por contas SQLite, usa revisão otimista nos saves e valida percurso e combate. A presença anterior já indicava posições de contas autenticadas. Grupos, chat, duelos, ranking e combate compartilhado foram acrescentados neste prompt.

| ID | Requisito | Estado | Arquivos | Resultado |
| --- | --- | --- | --- | --- |
| 01 | Auditoria da base | Implementado | AGENTS.md, GAME_DESIGN.md, ARCHITECTURE.md | Autenticação, saves, regras, mapas e testes revisados |
| 02 | Infraestrutura multiplayer | Testado | server/index.ts, server/social-store.ts | Sessões reais no SQLite; Supabase sem ambiente disponível para teste |
| 03 | Preservação de contas e saves | Testado | server/index.ts, server/migrations/020-multiplayer.sql | Conta retomada; save v2 migrou no pacote e conservou ouro e equipamentos |
| 04 | Jogadores na mesma região | Testado | client/world.ts, server/social.ts | Presença real entre sessões; outra região excluída na API |
| 05 | Posição, movimento e direção | Testado | client/world.ts, server/social.ts, server/walking.ts | Caminhada, posição e direção conferidas na API; sprite remoto acionável no Chromium |
| 06 | Interação contextual | Testado | client/main.ts, client/social.ts | Toque no sprite abriu perfil em vez de iniciar combate |
| 07 | Menu Multiplayer | Testado | client/social.ts, client/style.css | Atalho e painel testados em retrato e paisagem |
| 08 | Solicitações e lista de amigos | Testado | client/social.ts, server/social.ts | Aceitação e recusa com contas distintas |
| 09 | Chat, bloqueio e denúncia | Testado | client/social.ts, server/social.ts | Escopo regional, privado e de equipe; bloqueio, denúncia e HTML literal |
| 10 | Equipe e liderança | Testado | client/social.ts, server/social.ts | Convites, saída, liderança e equipe de três no servidor |
| 11 | Deslocamento independente | Testado | server/social-combat.ts, server/walking.ts | Distância e portal indisponível rejeitados |
| 12 | Preparação da batalha | Testado | client/social.ts, server/social.ts | Cancelamento, confirmação e validação de chegada |
| 13 | Turnos cooperativos | Testado | server/social-combat.ts, client/main.ts | Duas e três contas; rejeição de ação fora do turno e habilidade inválida |
| 14 | Limite de tempo | Testado | server/social-clock.ts, server/social-combat.ts | Expiração aplicou defesa e preservou poção |
| 15 | Dificuldade cooperativa | Testado | shared/social.ts, shared/game.ts | Vida calculada em 175% e 245%; matriz PvE individual preservada |
| 16 | Recompensas individuais | Testado | server/social-combat.ts, server/rules.ts | Vitória pagou os elegíveis; turno reenviado foi rejeitado |
| 17 | Masmorras cooperativas | Testado | server/social.ts, shared/dungeons.ts | Caverna dos Ancestrais com identificador de instância compartilhado |
| 18 | Elegibilidade e entrada | Testado | server/social.ts, server/expeditions.ts | Confirmação da equipe na entrada e combate solo rejeitado na instância |
| 19 | Saída e conclusão | Testado | server/social-combat.ts, server/social.ts | Um integrante saiu; os demais avançaram e registraram o chefe e o portal |
| 20 | Duelo amistoso | Testado | server/social.ts, client/social.ts | Duas contas aceitaram uma luta; apenas o botão do turno certo foi habilitado |
| 21 | Arena PvP | Testado | server/social.ts, server/social-combat.ts | A fila produziu partida ranqueada entre contas elegíveis |
| 22 | Limites PvP por nível e contexto | Testado | server/social-combat.ts, shared/social.ts | Partidas com classes distintas e recuperação dos recursos do PvE |
| 23 | Resultado e pontuação PvP | Testado | client/social.ts, server/social-combat.ts | Ranqueado transferiu 20 pontos; amistoso preservou o ranking |
| 24 | Ranking paginado | Testado | server/social-store.ts, client/social.ts | Pontuação e campos públicos conferidos; quatro categorias disponíveis |
| 25 | Autoridade e operações duplicadas | Testado | server/index.ts, server/social-store.ts | Cliente sem sessão rejeitado; repetição e ação indevida recusadas |
| 26 | Salvamento e revisões | Testado | server/social-store.ts, server/index.ts | Saves persistidos em SQLite; PostgreSQL aguarda instância de teste |
| 27 | Reconexão | Testado | server/social.ts, server/social-combat.ts | Logout e novo login retomaram a mesma luta sem repetir o turno |
| 28 | Desempenho e responsividade | Testado | client/world.ts, client/style.css, shared/social.ts | Fluxo Chromium em retrato e paisagem; teste de carga e aparelho físico pendentes |
| 29 | Sistemas anteriores | Testado | tests/, server/rules.ts | Suíte do projeto; três cenários principais de PvE reexecutados em Chromium |
| 30 | Checklist e pendências | Implementado | IMPLEMENTATION_CHECKLIST.md, PROMPT_20_RELATORIO.md | Cobertura e restrições registradas por requisito |
| 31 | Sessões independentes | Testado | tests/multiplayer.test.ts, tests/multiplayer-mobile.test.ts | Três contas no servidor; dois contextos isolados de Chromium |
| 32 | Documentação e build | Implementado | GAME_DESIGN.md, ROADMAP.md, README.md, PROMPT_20_RELATORIO.md | Regras, configuração, compatibilidade e validação documentadas |

A configuração do Supabase remoto, os dispositivos físicos e a carga de produção requerem ambientes próprios. Os resultados acima indicam onde a funcionalidade foi executada.
