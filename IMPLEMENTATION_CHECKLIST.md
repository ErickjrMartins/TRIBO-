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

## Prompt 21/22

| ID | Requisito | Situação e evidência |
| --- | --- | --- |
| 01 | Anexos | Analisados os quatro ZIPs, os 15 vídeos e a imagem de referência reenviada na conversa. |
| 02 | Paisagem após login | Implementada no shell compartilhado por mapa, escolha, combate e menus. |
| 03 | Transição e saída | Login vertical preservado, solicitação de orientação no navegador e aviso em retrato. O Android nativo aguarda um empacotamento próprio. |
| 04 | Responsividade | Teste de viewport em 16:9, 19,5:9, 20:9, tablet, 1280 × 720 e 1920 × 1080. |
| 05 | Escala do campeão | Câmera dimensionada em relação à altura útil. Captura horizontal da praça. |
| 06 | Câmera elevada | Phaser mantém suavização de seguimento e profundidade pelo ponto de apoio. |
| 07 | Zoom | Roda, pinça e botões usam o enquadramento calculado. Capturas próxima e distante. |
| 08 | Mapa-múndi | Visão geral com rótulos, destinos a pé e estados dos portais. |
| 09 | Qualidade visual | Atlas transparente com contorno e apoio dos pés, renderização de pixel art. |
| 10 | Extração e manifesto | 12 atlas de movimento e repouso e três atlas de Fúria. Manifesto e roteiro de extração registrados. |
| 11 | Corrida | Frente, perfil e costas para os seis campeões. O perfil oposto é espelhado. |
| 12 | Velocidade | O ciclo acompanha a marcha de 105 ms por tile. O tempo e a colisão são compartilhados com o servidor. |
| 13 | Respiração | Cada campeão mantém o último sentido. As variantes de cajado usam poses oficiais com respiração discreta. |
| 14 | Estados | Repouso, corrida, espera, ataque, habilidade, Fúria, impacto e desfecho usam o coordenador de animações. |
| 15 | Movimento remoto | Atlas de repouso e corrida usam direção e presença validadas no Prompt 20. |
| 16 | Escala de combate | Campeão ampliado aproximadamente 20% em paisagem, com âncora nos pés. |
| 17 | Batalha horizontal | Ações no rodapé, aliados à esquerda e status existentes. |
| 18 | Fúrias | Espada, flechas e bola de fogo derivadas dos vídeos fornecidos. |
| 19 | Dano e som | O quadro de impacto dispara a apresentação dos eventos do servidor. |
| 20 | Otimização | Atlas carregado sob demanda e efeito antecipado para a classe ativa. |
| 21 | Conquistas | Doze marcos persistentes com contadores e notificações. |
| 22 | Títulos | Equipar e remover título, com exibição no perfil social. |
| 23 | Diárias | Mantida a rotação de três missões, com baú após duas entregas. |
| 24 | Semanais | Quatro objetivos e teste de virada UTC, com resgate tardio. |
| 25 | Eventos | Festival configurável de sete dias e teste da vigência. |
| 26 | Baús | Recompensa conhecida e validação do resgate único. |
| 27 | Tutorial | Tutorial retomável ganhou instruções de corrida, câmera, portais e multiplayer. |
| 28 | Guia | Guia do iniciante com temas de raridade, status, portais e multiplayer. |
| 29 | Interface | Navegação em paisagem e indicador de recompensas da Jornada. |
| 30 | Classes | Revisadas as três classes nos casos de combate e conclusão individual de masmorra. |
| 31 | Monstros | Crocodilo e Barata revisados, com teste das três classes em nível 7. |
| 32 | Chefes e masmorras | Dificuldade de sala reforçada e diferença até o chefe final verificada. |
| 33 | Equipamento e consumíveis | Mantidos requisitos, raridades, habilidades e três intensidades de cura. |
| 34 | Preservação | Regressões do servidor, progressão, combate, mapas e multiplayer na suíte. |
| 35 | Checklist | Requisitos, resultados e limites registrados nesta tabela e no relatório. |
| 36 | Testes | Suítes de regras e de navegador, registradas no relatório do Prompt 21. |
| 37 | Entrega | Manifesto, capturas, documentação e prévia solicitada no navegador Cloud. |

## Prompt 22/22 · Auditoria da candidata 1.0.0-rc.1

Base registrada em `ad396bb`, a integração do Prompt 21 em `main`. A branch da auditoria preserva a base de retorno. Os testes usam bancos locais separados.

| ID | Requisito | Verificação ou situação |
| --- | --- | --- |
| 01 | Auditoria e prioridades | Inventário da base, riscos P0 a P3 e evidências em `TRIBO_FINAL_AUDIT.md`. |
| 02 | Preservação | Branch separada. Coordenadas, dados e saves mantidos. |
| 03 | Hospedarias | Enquadramento pela base física, recorte de resíduo, contato e sombra comuns. |
| 04 | Escala de combate | Medidas de cabeça a sola por campeão e por quadro físico, separadas dos efeitos. |
| 05 | WASD e setas | Movimento cardinal com blocos curtos validados no servidor. |
| 06 | Teclado, clique e Esc | A troca conserva só os tiles já percorridos. |
| 07 | Bloqueios contextuais | Campos, modal, arena, perda de foco e aba oculta. |
| 08 | Toque | Gestos e abordagem mantidos. Chromium com emulação. |
| 09 | Orientação | Login vertical e jogo em paisagem. Alternância manual e aviso disponíveis. |
| 10 | Resoluções | Matriz Chromium registrada no relatório. |
| 11 | Interface | Cabeçalhos fixos e janela adaptada ao teclado virtual pela área efetiva. |
| 12 | Redimensionamento | Estado, modal e arena preservados no navegador. Teclado real ainda por validar. |
| 13 | Regiões | Rotas, serviços e colisões cobertos pelos testes dos mapas. |
| 14 | Vila | Arte original e serviços preservados. Capturas registradas. |
| 15 | Profundidade e colisão | Sola para campeões, base para construções e colisão compartilhada. |
| 16 | Câmera | Aproximação e visão regional verificadas. Enquadramento limitado às áreas criadas. |
| 17 | Portais | Requisitos por chefão e deslocamento terrestre cobertos. |
| 18 | Proximidade | Caminhada, cancelamento e entrada solo e cooperativa validados. |
| 19 | Arena | Cenários reaproveitados; alteração restrita aos atores e apresentação. |
| 20 | Barras | Escudo abaixo da mana, dano e Fúria entre combates exercitados. |
| 21 | Seis campeões | Atlas oficiais preservados. Resultado por classe e aparência no relatório. |
| 22 | Fúria | Três especiais, impacto, alvos, custo e transição exercitados. |
| 23 | Monstros | Casos Barata e Crocodilo e matriz de 297 cenários. |
| 24 | Chefes e masmorras | Ordem, conclusão e prêmio singular presentes na suíte. |
| 25 | Classes | Equipamentos representativos e testes com as três classes. |
| 26 | Mochila | Venda, equipagem, recuperação e pilhas cobertas. |
| 27 | Equipamentos | Catálogos de classe, raridade e slots testados. |
| 28 | Ícones | Verificação dos catálogos e do elixir de XP. |
| 29 | Poções | Três doses de cura, mana, XP e limites exercitados. |
| 30 | Livros | Classe, nível, habilidade aprendida e persistência testados. |
| 31 | Serviços | Ferreiros e hospedarias mantêm preços e verificações no servidor. |
| 32 | Economia | Ganhos, XP, venda, recompensas e raridades conferidos na suíte. |
| 33 | Missões e NPCs | Diário, objetos, diálogos e resgate no servidor. |
| 34 | Jornada | Títulos, conquistas, festival, data e duplicação exercitados. |
| 35 | Tutorial | Instruções de WASD e toque. Fluxo anterior, pulo e retorno preservados. |
| 36 | Multiplayer | SQLite com três contas; Supabase remoto pendente. |
| 37 | Segurança | Validação, autoria e revisão do save. Respostas privadas sem cache. RLS mantida. |
| 38 | Chat | Escopos, HTML como texto, bloqueio, denúncia e limite na suíte. |
| 39 | Reconexão | Testes de sessão e combate compartilhado. Interrupções em todas as telas ainda por validar. |
| 40 | Salvamento | Revisão otimista e retomada testadas com banco independente. |
| 41 | Saves antigos | Migração de mapa, Fúria, itens e habilidades testada. |
| 42 | Sessão | Login, cadastro, saída, vídeo original e erros cobertos. |
| 43 | Sons de combate | Catálogo e pontos de disparo auditados. Aparelho físico pendente. |
| 44 | Música | Transição, mute e preferência do navegador cobertos pelo sistema existente e testes. |
| 45 | Efeitos | Separados da escala e com opção de movimento reduzido. |
| 46 | Mapa | Menos atualizações de clima, menos texturas na visão mundial e cenas carregadas sob demanda. |
| 47 | Memória | Medição curta de heap em ciclos; sessão prolongada de jogador fora da emulação permanece pendente. |
| 48 | FPS | Resultados e condições registrados. Metas em hardware ainda por validar. |
| 49 | Arquivos | Tamanho e distribuição medidos; ZIP e build conferidos. |
| 50 | Web e PC | Node 24, build Vite e executável Windows x64 com servidor local. |
| 51 | Android | Manifesto e modo instalado no navegador preparados. APK/AAB e Android físico pendentes. |
| 52 | Produção | Variáveis, HTTPS, chaves, acesso ao banco e limites documentados. |
| 53 | Pré-lançamento | Identificação 1.0.0-rc.1 para teste fechado. |
| 54 | Prioridades | P0, P1 e problemas de interface listados no relatório. |
| 55 | Funcionalidades gerais | Suíte consolidada e tabela de evidências, com pendências explícitas. |
| 56 | Online | API e Chromium em SQLite, sem provisionamento externo. |
| 57 | Lançamento | Verificação, builds, matriz e limitações registrados. |
| 58 | Jornada integrada | Conta nova e progressão avançada por casos do navegador e servidor. |
| 59 | Campeões | Comparação do apoio e tamanho em combate, além das animações anteriores. |
| 60 | Evidências | Capturas e medições produzidas no Chromium, sem atribuição a hardware Android. |
| 61 | Documentação | Design, README, roteiro, checklist e relatório atualizados. |
| 62 | Conclusão | Candidata para testes fechados. Publicação depende dos ambientes listados. |
