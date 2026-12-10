# TRIBO · Relatório do Prompt 18/24

## Movimento e aproximação

| Medida | Antes | Agora |
| --- | ---: | ---: |
| Duração por tile | 65 ms nos caminhos curtos. Trajetos maiores podiam acelerar até 12 ms. | 105 ms, independente do comprimento do percurso. |
| Velocidade nominal | 15,38 tiles por segundo em trajetos curtos. | 9,52 tiles por segundo, uma redução de 38,1%. |
| Animação | Mudança entre vistas estáticas. | Seis fases a 8 quadros por segundo, com variação de braços, botas e tecido. |

Guerreiro, Guerreira, Arqueiro, Arqueira, Mago e Maga têm sequências nas quatro direções. São **24 sequências e 144 quadros direcionais em uso**. Destes, 108 quadros vêm de três vistas por campeão, e os 36 quadros do lado oposto usam o espelhamento do perfil. A geração aproveita a arte original e aplica deslocamentos localizados por fase. Ela mantém o tamanho de mapa, a ancoragem dos pés e as variações de cajado da versão anterior. Ao parar, o campeão mantém a última direção.

Os quadros são derivados por código das vistas aprovadas. Uma eventual revisão com passadas desenhadas à mão dependeria de uma folha oficial específica de caminhada, especialmente para os detalhes dos pés ocultos pelo manto dos magos.

A confirmação de combate aparece a **um tile ortogonal**, em um espaço livre da mesma região do alvo. O servidor confere o horário de chegada, a sala ou região e a disponibilidade antes de aceitar a batalha. O próprio mapa pode conduzir o campeão até inimigos de outro bioma pelas rotas terrestres. Trocar de destino, parar a caminhada ou iniciar outra atividade descarta a interação pendente.

## Viagem rápida

| Região do chefão | Vitória exigida | Destino liberado |
| --- | --- | --- |
| Vale do Freixo | Rei da Floresta | Floresta Esmeralda |
| Floresta Esmeralda | Guardião Ancestral | Pântano Sombrio |
| Pântano Sombrio | Hidra do Pântano | Floresta do Esquecimento |
| Floresta do Esquecimento | Faraó de Arenito | Montanhas do Gelo Eterno |
| Montanhas do Gelo Eterno | Dragão Glacial | Cemitério das Almas |
| Cemitério das Almas | Rei dos Mortos | Terras da Cinza |
| Terras da Cinza | Dragão de Magma | Reino das Sombras |

A sequência inclui a Floresta Esmeralda, que já existe entre o Vale e o Pântano na progressão. Vitórias fora da ordem permanecem registradas até que a cadeia seja completada. A versão anterior pode fornecer vitórias regionais identificadas como Guardião do Freixo, Imperador Escorpião e Titã das Chamas. A migração usa registros com identidade e contagem de vitória. O indicador regional antigo agregado também podia registrar uma masmorra e permanece como registro histórico. O portal informa o primeiro requisito pendente, e a viagem a pé continua disponível.

## Efeitos

- Cortes de espada, trajetória circular do flail e impacto pesado da Morning Star. O arco lança flecha e a besta lança um projétil mais curto. Quantidades seguem os acertos e tentativas do turno.
- Fogo, gelo, eletricidade, sombra, veneno e arcano para as técnicas existentes. Criaturas usam impacto físico, elemental ou tóxico conforme seus ataques. Golpes que erram recebem a indicação de esquiva.
- Dano normal, crítico e bloqueado, cura e mana têm indicações próprias. Fúria, escudo, subida de nível, raridade e portais recebem efeitos breves ou discretos. Os sons de lançamento e contato usam os eventos da animação.
- Folhas no Vale e na Esmeralda, névoa no Pântano e no Cemitério, areia no Deserto, neve no Gelo e cinzas nas Terras da Cinza. O mapa desenha até 12 partículas por vez. **Menu → Efeitos visuais** reduz efeitos extras e preserva os controles e números de combate.

## Assets

Os 18 PNGs transparentes do `TRIBO_Prompt_18_Assets.zip` foram incorporados em `client/effects-art/`, com resolução de 264 × 264 pixels. As vistas de caminhada reutilizam a arte dos campeões de `client/art/`. A arena continua usando as poses e os cenários da versão anterior.

## Verificação

| Verificação | Resultado |
| --- | --- |
| `npm run check` | TypeScript aprovado. |
| `npm run build` | Build de produção aprovado. O empacotador emitiu um aviso de tamanho acima de 500 kB em um chunk minificado. |
| `npm test` com Chromium e API local | 164 testes aprovados, sem falhas ou casos pulados. |
| Matriz de combate | Os 297 cenários reproduziram exatamente o CSV do Prompt 16, incluindo os parâmetros da Barata Gigante e do Crocodilo. |
| Pacote Windows | Integridade do ZIP, SHA-256 do download público e equivalência do frontend empacotado com o build conferidos. O servidor compilado foi testado em Linux com cadastro, criação de campeão e combate após a espera do percurso. |

O Chromium exercitou toque e mouse, retrato e paisagem, os seis campeões, a interrupção de caminhada, o combate em grupo, os portais, login, tutorial e áudio. Os testes de servidor cobriram migração, concorrência, rotas, chegada, desbloqueio fora de ordem e restauração após reiniciar. O executável nativo e o desempenho em um celular físico ainda precisam de teste nos aparelhos.

## Pacote Windows

Extraia todos os arquivos do ZIP para uma pasta e abra **Jogar TRIBO.exe**. O pacote inclui o Node.js 24.22.3 para Windows x64. O download público foi conferido pelo SHA-256 `4d87c723eb6441f938eb1738107659488c1d104c032b7bf333b865d43ae7ac5b`. [Baixar pacote Windows](https://media.githubusercontent.com/media/ErickjrMartins/TRIBO-/ad029395ab9390f615d1d05127255b82f652f6ef/TRIBO-Windows-Movimento-Portais-x64.zip) · [PR do pacote](https://github.com/ErickjrMartins/TRIBO-/pull/53)

## Arquivos

- Percurso e atlas em `shared/movement.ts`, `shared/world-map.ts`, `server/walking.ts`, `client/world.ts` e `client/walking-art.ts`.
- Viagem rápida e interação em `shared/portals.ts`, `shared/regions.ts`, `server/rules.ts`, `server/index.ts`, `server/expeditions.ts`, `server/exploration.ts`, `server/missions.ts`, `client/main.ts` e `client/region-scene.ts`. Estado de caminhada em `shared/game.ts`.
- Efeitos e artes em `client/visual-effects.ts`, `client/effects-art/`, `client/weather.ts`, `client/style.css`, `client/physical-attacks.ts`, `client/spell-effects.ts`, `client/rarity-badge.ts`, `shared/adventure.ts` e `server/consumables.ts`.
- Verificações em `tests/movement-portals.test.ts`, `tests/movement-portals-mobile.test.ts`, `tests/mobile.test.ts`, `tests/server.test.ts`, `tests/regions.test.ts` e `tests/expansion-regions.test.ts`.
- Documentação em `GAME_DESIGN.md`, `ARCHITECTURE.md`, `ASSETS.md`, `ROADMAP.md` e neste relatório. A identificação do executável fica em `packaging/windows/launcher_windows.go`.
