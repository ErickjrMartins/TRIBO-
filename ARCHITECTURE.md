# Arquitetura

Cliente Phaser 3 e Vite em TypeScript. O cliente envia destinos e ações por HTTP. O servidor Node valida ações e persiste o estado. O conteúdo TypeScript é compartilhado. O protótipo usa SQLite e autenticação local de desenvolvimento por padrão. Supabase Auth e PostgreSQL podem ser habilitados em conjunto. Toda mutação do personagem usa revisão otimista, incluindo a concessão de recompensas e a remoção do encontro em uma única gravação.

O mapa usa uma grade com obstáculos e busca em largura. A posição é validada pelo servidor. Colyseus e Capacitor são previstos para sincronização entre jogadores e distribuição Android.

Missão, materiais e avanço na cripta ficam no mesmo estado versionado do personagem. O servidor aplica recompensas e progresso na mesma mutação que encerra o turno. A presença usa dados de personagens autenticados na mesma instância do servidor e expira após 12 segundos sem atualização.

As regiões usam coordenadas globais. `shared/regions.ts` reúne o catálogo para navegação e mantém a ordem dos cinco mapas originais. `shared/expansion-regions.ts` descreve limites, pontos de interesse, terreno, decoração e colisões dos novos biomas. `shared/world-map.ts` aplica as mesmas regras de colisão e rotas para toda a grade. A caminhada é livre pelo caminho transitável. O servidor valida a proximidade do portal e a liberação do destino por nível ou descoberta.

A expansão é aditiva, sem mudança na versão das coordenadas. O progresso, as posições da versão atual, os IDs dos encontros e as viagens salvas continuam válidos. Pântano e Cemitério usam serviços já existentes e guardam espaços para chefões, missões e masmorras.

No cliente, os setores de terreno são montados em blocos de 8 × 8 e descartados fora da área próxima à câmera. As texturas de cenário e decoração são carregadas quando a região se aproxima da janela do mapa. Cada ferreiro usa a mesma referência de construção e NPC, carregada uma vez por cena. Os retratos dos chefões existentes continuam disponíveis aos marcadores de encontros.

`shared/regional-monsters.ts` define as criaturas do Prompt 11/24. Os novos pontos foram acrescentados após os índices gravados pelos saves anteriores. A categoria disponível é derivada do índice, do nome do campeão e do prazo de reaparecimento salvo. A batalha guarda uma cópia da categoria para que a vida, as técnicas e as recompensas usem os mesmos valores mesmo após recarregar a página.

O cliente carrega a pose de espera do campeão escolhido ao inspecionar o combate ou ao entrar nele e usa a mesma imagem durante os turnos. Os efeitos físicos e mágicos existentes são executados sobre essa pose. Os atlas PNG são arquivos-fonte e os WebPs são servidos em tempo de jogo.

O Prompt 12 concentra encontros especiais e balanceamento em `shared/challenges.ts` e a apresentação das cinco categorias em `shared/enemy-categories.ts`. A lógica de seleção de movimentos usa o estado da unidade na mesma batalha por turnos. O servidor salva a fase, o especial anunciado, os prazos e as vitórias na mesma revisão das recompensas. A interface estima a hora do servidor a partir das respostas de gravação e carregamento.

`shared/spawn-locations.ts` calcula pontos alcançáveis dentro das áreas e as posições iniciais dos reforços. A vitória move os inimigos móveis para outra posição, conservando os deslocamentos entre membros do grupo. O servidor guarda a âncora escolhida por grupo no save. O mesmo cálculo alimenta o mapa, a aproximação e a validação do início da luta. Cada grupo dispõe de dois pontos de reserva com espaço assegurado para reaparecer mesmo quando outros locais estão ocupados. Encontros anteriores mantêm seus índices. O cadastro do Dragão Glacial também conserva a referência usada na masmorra.

O catálogo de masmorras em `shared/dungeons.ts` contém as salas, referências de monstros, recargas e recompensas. Cada sala tem um índice de combate próprio, acrescentado após os índices anteriores. O mundo exterior e a sala usam a mesma busca de caminhos, parametrizada pelas colisões da sala. O Phaser usa os mesmos gestos e movimento do campeão para ambos. A instância conserva uma posição local por sala e guarda a coordenada externa da entrada para o retorno.

As regras de `server/expeditions.ts` validam proximidade e estado antes de iniciar uma ação. Vitória, abertura de baú, consumo de chave, recuperação, primeira conclusão e prazo de retorno persistem na revisão do personagem. A tentativa ativa guarda os objetos já usados, monstros vencidos, passagens, recompensas e totais. O arquivo de salvamento anterior continua compatível. As etapas das criptas antigas conservam os seus índices e o fluxo de combate.

As janelas usam um cabeçalho fixo com título e fechamento. As lojas reutilizam o cabeçalho para apresentar ouro disponível durante a rolagem e após transações.

## Prompt 14/24 · Diário e eventos de missão

`shared/missions.ts` contém dados e seletores de missões, objetos, indicadores e rotação. `server/missions.ts` consome eventos validados de combate, caminhadas, descanso, aprimoramento, coleta e exploração. Objetivos de estado consultam o inventário atual. O cliente usa a mesma projeção para produzir fichas, indicadores e acompanhamento.

O campo opcional `missions` do personagem salva aceitação, objetivos, objetos protegidos, acompanhamento, período diário e resgates. A leitura fornece registros iniciais para saves antigos, que mantêm os campos anteriores de missões. O período usa dia UTC do servidor. Após a renovação, registros incompletos expiram e recompensas concluídas ficam no diário. SQLite e PostgreSQL usam a revisão existente para gravar consumo, prêmio e resgate na mesma atualização. Prêmios de inventário usam a caixa de recuperação existente.

## Prompt 15/24 · NPCs, narrativa e som

`shared/npcs.ts` guarda os identificadores permanentes e os pontos de interação. O servidor valida proximidade em conversa, compra, venda e resgate. A lista opcional `npcsMet` registra introduções já apresentadas. `shared/story.ts` lê os registros resgatados do diário para projetar os seis capítulos. Nenhuma missão é duplicada para a história.

`client/audio.ts` usa Web Audio para separar os canais de música e efeitos, carregar recursos locais, respeitar bloqueio de reprodução automática e limitar a sobreposição. Salva o volume em `tribo.audio` no navegador. O contexto sonoro acompanha mapa, arena, visibilidade e conectividade. Os dois loops alternam com atenuação de aproximadamente 440 ms, sem sobreposição.

`shared/combat-feedback.ts` e os metadados opcionais de feedback informam o estilo de um ataque do inimigo e se o golpe foi bloqueado. O cliente usa as fases que já existem nas poses físicas, nos projéteis e nas animações de impacto para disparar os efeitos. O áudio roda de forma assíncrona e falhas de arquivo não afetam combate, dano, mana ou turnos.

## Prompt 16/24 · Exploração autoritativa

O save opcional `exploration` armazena pilhas naturais, coleta em curso, recargas e registros de baús e visitas. A coleta começa com o prazo calculado no servidor e só pode ser finalizada no raio do ponto e após o horário de término. Outra ação confirmada encerra o prazo. O fluxo de revisão do save protege coleta, preparação de poções, pagamentos e recompensas contra envios concorrentes.

A mesma definição de item atende mochila, lojas, combate, forja, diário e recompensas. As referências de arte estão no cliente, independentes dos atributos e dos IDs dos saves. O campo opcional de profundidade associa as criptas antigas ao perfil da sala e conserva a vida restante de combates já iniciados.

## Tutorial persistente

`shared/tutorial.ts` define as 16 etapas, a elegibilidade do encontro inicial e os textos de ajuda. `server/tutorial.ts` registra etapas após ações bem-sucedidas, valida consultas e habilita a conclusão única. A propriedade opcional `tutorial` faz parte do estado do campeão e usa o controle de revisões existente de `/api/player/action`. Campeões anteriores mantêm seu estado. A criação no servidor oferece o tutorial aos campeões novos.

`client/login-video.ts` controla o uso dos vídeos oficiais, o primeiro quadro do loop, a contingência estática e a liberação das duas mídias. Os vídeos ficam sem áudio e o mesmo gerenciador coordena a trilha de exploração e a de batalha.

## Movimento temporizado e viagem rápida

`shared/movement.ts` configura a duração por tile, direção e alcance. `server/walking.ts` guarda o caminho validado e seu horário de partida por personagem. As consultas e ações aplicam os tiles cujo tempo já passou, incluindo seus eventos de exploração e missão. Uma rota nova começa na última posição alcançada. As ações concorrentes seguem o controle de revisão do salvamento. O mapa interpola pelo tempo do Phaser e usa as vistas originais no atlas de caminhada.

`shared/portals.ts` deriva os destinos da cadeia de vitórias regionais e grava `world.fastTravel`. A migração considera o histórico identificável do chefão. A interface usa a mesma configuração do servidor. O portal do Vale recebe retornos e as regras das rotas terrestres permanecem separadas.

### Exploração 2.5D e mapa v3

`shared/map-scale.ts` define as dimensões e a versão das coordenadas externas. `shared/world-map.ts` resolve colisões e caminhos cardinais pelo custo de percurso e distância restante. `shared/map-scenery.ts` define bases de construções e árvores. O cliente renderiza o chão em setores de 8 × 8 tiles e separa o sprite de fachada da área que bloqueia a caminhada. Profundidade e oclusão usam o ponto de apoio. O minimapa lê a mesma geometria que restringe o movimento.

O carregamento de um save antigo converte coordenadas externas, inclusive o retorno da masmorra. A sala em andamento, o histórico e os IDs de combate e conteúdo são preservados. Um trajeto antigo pendente é interrompido ao migrar, com retorno à última posição salva. O fluxo temporizado do Prompt 18 continua validando a próxima interação no servidor. A geometria e as artes da arena usam os sistemas existentes.

`shared/economy.ts` fornece os valores e funções para cliente e servidor. O servidor calcula cobranças e recompensas no momento da ação e persiste os resultados pelo mecanismo de revisão do save.

## Multiplayer e persistência

`server/social.ts` identifica o jogador pela sessão da API. Cada consulta de presença informa a região ou sala e devolve perfis próximos com dados públicos. O cliente consulta a cada 1,5 segundo, interpola posições e reutiliza as animações do mapa. A presença e o relógio de atividade ficam no processo. O ambiente precisa de uma única instância Node por banco.

A migração `020-multiplayer.sql` cria uma linha versionada para relações, mensagens, equipes e partidas. No PostgreSQL, cada mutação usa transação com bloqueio de linha, RLS e verificação de revisão em cada personagem. No SQLite, as mutações sociais usam fila e gravam a revisão da sessão e a de cada participante em uma transação `BEGIN IMMEDIATE`. A revisão protege as mudanças concorrentes que chegam pelas rotas de jogo existentes. O encerramento remove a partida ativa e grava seus resultados e as recompensas dos participantes de forma atômica.

A partida guarda identificador, turno, ações, efeitos e prazo no servidor. O cliente envia a intenção e a revisão do turno. A busca e os rankings leem campos públicos de `characters`. Denúncias permanecem no estado persistente para análise administrativa.
