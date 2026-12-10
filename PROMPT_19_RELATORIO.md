# TRIBO · Prompt 19/24

## Mapas jogáveis

| Área | Ampliação e ambientação |
| --- | --- |
| Vila do Freixo | 28 × 32 tiles na área nominal, com praça, freixo, fonte, comércio, hospedaria, salão, forja, alquimista, casas, cercas e portal. |
| Vale, Bosque Ocidental e Ruínas do Freixo | Limites ampliados. Caminhos, ponte, riacho, árvores, alvenaria e entrada da cripta com objetos separados. |
| Floresta Esmeralda, Floresta do Esquecimento, Montanhas do Gelo Eterno, Terras da Cinza e Reino das Sombras | Cada região passou de 52 × 52 para 104 × 104 tiles. Pisos, vegetação, água, nomes, caminhos e monstros distinguem os biomas. |
| Pântano Sombrio e Cemitério das Almas | Cada região passou de 40 × 36 para 80 × 72 tiles. Canais e pontes no Pântano, lápides e cercas no Cemitério. |
| Masmorras | Caverna dos Ancestrais, Gruta Venenosa, Tumba do Faraó, Caverna Glacial, Cripta dos Condenados e Fortaleza de Magma recebem paredes em relevo e objetos com ancoragem no chão. Cada percurso mantém suas salas, portões, desafios, recompensas e IDs. |

Câmera elevada, profundidade pelo ponto de apoio, transparência de telhados e copas, sombras, minimapa e limites de zoom funcionam na exploração. O modelo serve às duas orientações e ao PC. A colisão usa a base dos objetos, e o servidor encontra o caminho até o ponto de interação. A chegada e a disponibilidade ainda são verificadas antes de uma batalha ou viagem rápida.

A Vila usa os 18 sprites do ZIP, tratados e recortados em WebP. A imagem conceitual serviu como referência. O arquivo separado **estilo dos mapas.zip**, citado no prompt com cinco imagens, não estava nos anexos disponíveis.

## Economia e salvamento

A [tabela de balanceamento](BALANCING.md) registra os novos custos, as recompensas de inimigos, missões e masmorras e a distribuição de raridades. A fórmula de XP por nível continua a mesma. O nível do inimigo em relação ao campeão passa a modular o XP recebido.

O save v3 converte as coordenadas externas uma vez. A migração conserva a sala atual e a progressão e leva posições obstruídas a um tile livre da mesma região. Uma caminhada antiga pendente é interrompida na última posição salva.

## Arquivos

- Geometria e conteúdo em `shared/map-scale.ts`, `shared/map-scenery.ts`, `shared/world-map.ts`, `shared/regions.ts`, `shared/expansion-regions.ts`, `shared/game.ts`, `shared/adventure.ts`, `shared/challenges.ts`, `shared/npcs.ts`, `shared/missions.ts`, `shared/exploration.ts`, `shared/regional-monsters.ts` e `shared/spawn-locations.ts`.
- Exploração em `client/world.ts`, `client/map-scenery.ts`, `client/scenery-art/`, `client/region-scene.ts`, `client/dungeon-room.ts`, `client/creature-scale.ts`, `client/local-map.ts`, `client/map-forge.ts`, `client/walking-art.ts`, `client/main.ts` e `client/style.css`.
- Economia e migração em `shared/economy.ts`, `shared/consumables.ts`, `shared/enhancements.ts`, `shared/rarity.ts`, `shared/services.ts`, `shared/shop.ts`, `server/rules.ts` e `server/expeditions.ts`.
- Cobertura em `tests/map-economy.test.ts` e nos testes existentes de combate, mapa, serviços, inventário, economia, missões, integração e navegador.

## Verificação

| Área | Resultado |
| --- | --- |
| Build e tipos | `npm run build`, `npm run check` e `git diff --check` aprovados. O build mantém o aviso do empacotador sobre o tamanho do chunk principal. |
| Suíte automatizada | `npm test` com Chromium executou 169 casos. Na primeira passagem, 165 passaram. As quatro verificações restantes passaram em reexecuções direcionadas depois de atualizar preços, posições e o tempo limite usados pelos testes. |
| Mapa e serviços | Rotas até os serviços, NPCs e masmorras verificadas. Bases sólidas, travessias, escala por espécie e atendimento de ferreiro e hospedaria nas regiões foram testados. |
| Câmera e controles | Toque, mouse, inclinação, caminhada entre biomas, minimapa e as duas orientações exercitados em Chromium. Os seis campeões percorreram as quatro direções com seis quadros por direção. |
| Encontros e portais | A confirmação de chefão esperou a chegada, inclusive após cancelar e retomar. O portal mostrou requisitos para destinos bloqueados e a ordem foi validada no servidor. A progressão da masmorra, a arena de batalha e a Fúria passaram nos testes de regressão. |
| Economia e saves | Preços, revenda, hospedaria, pagamentos de vitória, 10.000 amostras por tabela de raridade, migração v2, concorrência e retorno após reiniciar foram exercitados. A matriz de 297 cenários de combate reproduziu os resultados do Prompt 16. |
| Pacote Windows | Os 760 arquivos do cliente empacotado corresponderam ao build. A integridade do ZIP e o SHA-256 do download público foram conferidos. O servidor incluído passou por cadastro, migração v2, caminhada e combate em Linux. |

A abertura do executável em Windows nativo e a medição de desempenho em celulares físicos ainda precisam ser verificadas nos respectivos aparelhos.

## Pacote Windows

Extraia todos os arquivos e dê dois cliques em **Jogar TRIBO.exe**. Use a mesma conta local para continuar com o progresso salvo no Windows. O pacote é de 64 bits e tem SHA-256 `e677713de2726f9e6c498abd376baa733838ddff53e2aa734055723f09c2974c`. [Baixar o ZIP](https://media.githubusercontent.com/media/ErickjrMartins/TRIBO-/155f77cd5b6d22d46e09ecad60281346db507d5c/TRIBO-Windows-Exploracao-25D-x64.zip) · [PR do pacote #55](https://github.com/ErickjrMartins/TRIBO-/pull/55)
