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
