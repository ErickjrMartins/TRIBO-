# Arquitetura

Cliente Phaser 3 e Vite em TypeScript. O cliente envia destinos e ações por HTTP. O servidor Node valida ações e persiste o estado. O conteúdo TypeScript é compartilhado. O protótipo usa SQLite e autenticação local de desenvolvimento por padrão. Supabase Auth e PostgreSQL podem ser habilitados em conjunto. Toda mutação do personagem usa revisão otimista, incluindo a concessão de recompensas e a remoção do encontro em uma única gravação.

O mapa usa uma grade com obstáculos e busca em largura. A posição é validada pelo servidor. Colyseus e Capacitor são previstos para sincronização entre jogadores e distribuição Android.

Missão, materiais e avanço na cripta ficam no mesmo estado versionado do personagem. O servidor aplica recompensas e progresso na mesma mutação que encerra o turno. A presença online se restringe à instância ativa do servidor e usa dados de personagens autenticados. Ela expira após 15 segundos sem atualização.

As regiões usam coordenadas globais. `shared/regions.ts` reúne o catálogo para navegação e mantém a ordem dos cinco mapas originais. `shared/expansion-regions.ts` descreve limites, pontos de interesse, terreno, decoração e colisões dos novos biomas. `shared/world-map.ts` aplica as mesmas regras de colisão e rotas para toda a grade. A caminhada é livre pelo caminho transitável. O servidor valida a proximidade do portal e a liberação do destino por nível ou descoberta.

A expansão é aditiva, sem mudança na versão das coordenadas. O progresso, as posições da versão atual, os IDs dos encontros e as viagens salvas continuam válidos. Pântano e Cemitério usam serviços já existentes e guardam espaços para chefões, missões e masmorras.

No cliente, os setores de terreno são montados em blocos de 8 × 8 e descartados fora da área próxima à câmera. As texturas de cenário e decoração são carregadas quando a região se aproxima da janela do mapa. Cada ferreiro usa a mesma referência de construção e NPC, carregada uma vez por cena. Os retratos dos chefões existentes continuam disponíveis aos marcadores de encontros.

`shared/regional-monsters.ts` define as criaturas do Prompt 11/24. Os novos pontos foram acrescentados após os índices gravados pelos saves anteriores. A categoria disponível é derivada do índice, do nome do campeão e do prazo de reaparecimento salvo. A batalha guarda uma cópia da categoria para que a vida, as técnicas e as recompensas usem os mesmos valores mesmo após recarregar a página.

O cliente carrega a pose de espera do campeão escolhido ao inspecionar o combate ou ao entrar nele e usa a mesma imagem durante os turnos. Os efeitos físicos e mágicos existentes são executados sobre essa pose. Os atlas PNG são arquivos-fonte e os WebPs são servidos em tempo de jogo.

O Prompt 12 concentra encontros especiais e balanceamento em `shared/challenges.ts` e a apresentação das cinco categorias em `shared/enemy-categories.ts`. A lógica de seleção de movimentos usa o estado da unidade na mesma batalha por turnos. O servidor salva a fase, o especial anunciado, os prazos e as vitórias na mesma revisão das recompensas. A interface estima a hora do servidor a partir das respostas de gravação e carregamento.

`shared/spawn-locations.ts` calcula pontos alcançáveis dentro das áreas e as posições iniciais dos reforços. A vitória move os inimigos móveis para outra posição, conservando os deslocamentos entre membros do grupo. O servidor guarda a âncora escolhida por grupo no save. O mesmo cálculo alimenta o mapa, a aproximação e a validação do início da luta. Cada grupo dispõe de dois pontos de reserva com espaço assegurado para reaparecer mesmo quando outros locais estão ocupados. Encontros anteriores mantêm seus índices. O cadastro do Dragão Glacial também conserva a referência usada na masmorra.
