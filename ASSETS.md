# Arte

Os arquivos em `client/art/` derivam dos ZIPs enviados pelo usuário. As folhas dos seis protagonistas foram recortadas em poses frontal, lateral e de costas. O mapa usa as três poses ao caminhar. A seleção usa a pose frontal. O Mago e a Maga têm chaves explícitas de imagem, a partir das folhas masculina e feminina respectivas.

Slime, Goblin e Guardião do Freixo usam a pose frontal das folhas do novo ZIP de inimigos. O Esqueleto da Cripta vem do ZIP separado. As Montanhas do Gelo Eterno usam o Lobo Branco de Duas Cabeças do ZIP anterior, e o Vale usa o Lobo Cinzento do ZIP de criaturas. As mesmas imagens são usadas tanto no mapa quanto na arena. Os recortes mantêm a transparência e são exportados em WebP.

A animação de espera da Maga foi extraída de `maga parada.mp4`, enviado pelo usuário. Os quadros foram recortados no mesmo enquadramento, com o fundo verde removido, e montados em WebP animado a 12 quadros por segundo. Para o Mago, o movimento do vídeo foi aplicado à arte lateral masculina. O primeiro quadro de cada animação é usado quando o navegador solicita movimento reduzido.

Os fundos de floresta e ruínas da segunda etapa são cenários originais, sem personagens ou elementos de interface embutidos. O cliente seleciona o cenário pelo terreno ou pela entrada da cripta.

O mapa usa novos sprites originais de freixo, acampamento, barraca e entrada da cripta, exportados em WebP com transparência. Os recortes são independentes das colisões e usam a posição dos pés ou da base para ordenação visual.

Na arena, Mago e Maga usam os sprites do ZIP de ataques para Bola de Fogo e Lança de Gelo. Os projéteis partem do cajado e a explosão é gerada sobre o alvo. Slime, Goblin e Guardião usam poses laterais dos ZIPs de inimigos. A animação lateral do Guardião movimenta os tentáculos e alterna piscadas dos quatro olhos menores e do olho central. O Lobo usa a orientação de sua arte original.

As poses da Arqueira e da Guerreira foram extraídas de `ARQUEIRA.mp4` e `GUERREIRA.mp4`, do ZIP de posição durante a batalha. A remoção do fundo azul e verde gerou WebPs transparentes de 264 × 264, com os pés alinhados nos quadros de guarda, preparo e golpe. As versões masculinas usam poses novas baseadas nos clipes e nos desenhos oficiais de cada personagem. As flechas e o arco de corte são efeitos renderizados na arena.

O Esqueleto usa na arena uma releitura de perfil baseada no sprite original enviado. A ficha da Cripta usa o sprite original.

## Cinco regiões

Os PNGs transparentes em `client/region-art` são peças individuais dos ZIPs regionais. Os recortes foram conferidos em folhas de contato. O mosaico da floresta foi recortado em peças únicas, os fragmentos desconectados foram removidos e a entrada do deserto foi isolada do pilar vizinho. Foram escolhidas peças específicas para solo, caminho, pedras, vegetação, recursos, baús, portais e construções. A folha original e os recortes restantes ficam como referência. Cada região recebeu um sprite de chefe complementar. Inimigos comuns e elites reaproveitam os sprites das famílias de criaturas existentes.

A loja, o menu do personagem e o inventário usam ícones em pixel art para os tipos de itens e consumíveis. As imagens de ícones exibidas no chat foram referências visuais. Os arquivos individuais desses ícones não estavam anexados ao workspace, então o jogo usa desenhos próprios por categoria. Os cinco cajados têm variantes das poses do Mago e da Maga no mapa, no painel e nas animações de batalha.

### Criaturas adicionais

Os 23 sprites de `inimigos novos.zip` foram recortados com transparência e convertidos para WebP em `client/creature-art`. A orientação dos sprites direcionais favorece o confronto com o herói à esquerda. Os mesmos arquivos são usados no mapa, na inspeção e na batalha. O vídeo de referência orientou a exibição dos números de dano.

### Cajados lendários

O ZIP enviado contém quatro cajados usados nos ícones em `client/staff-icons` e nos sprites de frente, lado, costas e batalha de Mago e Maga. Os modelos foram recortados e compostos com o encaixe da mão, mantendo a aura dos personagens.

### Prompt 01/24 · Mochila

Os nove PNGs transparentes do ZIP `TRIBO_Prompt_01_Assets.zip` foram integrados em `client/inventory-art`. A mochila usa os ícones de categorias e ouro. Os ícones individuais de equipamentos, consumíveis e materiais usam o desenho existente.

### Prompt 02/24 · Equipamentos do Campeão

Os 12 PNGs transparentes do ZIP `TRIBO_Prompt_02_Assets.zip` estão em `client/equipment-art` e indicam os espaços vazios do painel. As peças equipadas usam seus ícones existentes. O painel reutiliza os seis sprites originais de corpo inteiro.

### Prompt 03/24 · Armas das três classes

Os 45 PNGs RGBA de 264 × 264 do ZIP `TRIBO_Prompt_03_Assets.zip` estão em `client/weapon-art`, nas pastas `guerreiro`, `mago` e `arqueiro`. O catálogo associa os PNGs originais à mochila, às fichas de comparação, ao painel Campeão, à loja e às recompensas. As quatro artes do ZIP `cajados de mago.zip` já integradas em `client/staff-icons` e nas aparências de Mago e Maga continuam vinculadas às definições anteriores.

### Prompt 04/24 · Armaduras e vestimentas

Os 80 PNGs RGBA de 264 × 264 do ZIP `TRIBO_Prompt_04_Assets.zip` estão em `client/armor-art`, com os nomes e as pastas originais de classe e conjunto. Mochila, Campeão, comparações, loja e recompensas usam os mesmos arquivos para heróis e heroínas. As imagens dos espaços vazios continuam em `client/equipment-art`.

### Prompt 05/24 · Acessórios, pedras preciosas e raridades

Os 45 PNGs RGBA de 264 × 264 de `TRIBO_Prompt_05_Assets.zip` conservam seu conteúdo e sua organização em `client/accessory-art/aneis`, `amuletos`, `pedras` e `raridades`. Os 30 acessórios e dez materiais usam ícones próprios. Os cinco símbolos identificam raridades na interface e são independentes dos itens coletáveis.

### Prompt 06/24 · Especiais de Fúria

O painel de Fúria usa três ícones originais do ZIP em `client/fury-art`. A espada e as flechas que caem usam efeitos animados por código. A bola de fogo do especial reutiliza o sprite de projétil existente. Os efeitos são sobrepostos à arena.

### Prompt 07/24 · Livros de habilidades

Os 15 PNGs originais do ZIP de livros ficam em `client/book-art` por classe e aparecem na mochila, na loja, nas fichas e nas recompensas. Os 24 ícones do ZIP de habilidades anterior ficam em `client/skill-art` e identificam as técnicas na árvore e no menu de combate.


## Poções e consumíveis · Prompt 08/24

Os 12 PNGs transparentes de `TRIBO_Prompt_08_Assets.zip` estão em `client/consumable-art`, nas pastas `pocoes`, `elixires` e `pergaminhos`. A mochila, o mercador, as fichas, as recompensas e o seletor de combate usam esses arquivos originais com proporções preservadas.


## Ferreiro · Prompt 09/24

Os oito PNGs RGBA de 264 × 264 do ZIP `TRIBO_Prompt_09_Assets.zip` estão em `client/forge-art`. A Vila usa o sprite de Dorian e o estabelecimento. A interface da forja usa a bigorna, o martelo, o aprimoramento e o encaixe. Os PNGs de escudo e Fúria identificam seus indicadores de combate. Os ícones de pedras e poções usam os arquivos dos Prompts 05 e 08.


## Expansão dos mapas · Prompt 10/24

O ZIP `TRIBO_Prompt_10_Assets.zip` fornece os 16 PNGs transparentes preservados em `client/expansion-art/pantano_sombrio` e `client/expansion-art/cemiterio_almas`. O Pântano usa arcos em ruínas, árvores com musgo ou retorcidas, cabana, cogumelos, juncos, pontes e rochas com musgo. O Cemitério usa árvores mortas, cercas, cruzes, entradas de cripta, estátuas, lampiões, lápides e pilhas de crânios.

Deserto, Montanhas e Terras da Cinza conservam os assets de seus biomas anteriores. `client/map-forge.ts` reutiliza `client/forge-art/estabelecimento_ferreiro.png` e `client/forge-art/npc_ferreiro.png` na Vila do Freixo e em todos os ferreiros regionais.

## Monstros regionais e espera em combate · Prompt 11/24

Os 20 PNGs de 264 × 264 do ZIP foram conferidos individualmente. Os arquivos em `client/regional-monster-art/` têm somente a margem totalmente transparente recortada. São usados no mapa, na ficha e na batalha. O Cervo Zumbi e o Mago Esqueleto usam o mesmo cadastro das criaturas do Reino das Sombras. A arte do ZIP aparece nos encontros do Cemitério das Almas.

As quatro poses vêm dos vídeos correspondentes em `ANIMAÇÃO DE POSIÇÃO DE BATALHA.zip`. O FFmpeg amostrou cada vídeo a 12 fps. Foram selecionados trechos após a entrada na postura, com remoção do fundo verde, uma escala por sequência e alinhamento vertical dos pés. Nos atlas transparentes de `art-source/battle-idle/`, cada célula corresponde a um quadro em ordem de leitura, com seis colunas e células finais vazias. O jogo utiliza o WebP animado de `client/champion-idle/` e o primeiro quadro para movimento reduzido.

| Pose | Célula | Quadros | Taxa |
| --- | --- | ---: | ---: |
| Guerreiro | 287 × 300 | 22 | 12 fps |
| Arqueiro | 230 × 300 | 26 | 12 fps |
| Mago | 253 × 300 | 35 | 12 fps |
| Maga | 272 × 300 | 30 | 12 fps |

Os vídeos de Mago e Maga mostram o cajado padrão. Quando um dos cajados com arte de batalha própria está equipado, o jogo usa a animação correspondente ao equipamento.

## Chefões e minibosses · Prompt 12/24

Os 12 sprites oficiais vieram de `TRIBO_Prompt_12_Assets.zip`, em PNG transparente de 264 × 264. As imagens prontas para jogo em `client/challenge-art/` tiveram as margens transparentes recortadas. No Rei da Floresta, o recorte também retirou os fragmentos isolados na borda direita. O Dragão Glacial reaproveita seu cadastro e recebe o novo sprite.

Na arena, os seis chefões do ZIP usam WebPs suaves de 20 quadros, com 110 ms por quadro e movimento localizado, por exemplo nas asas ou nos chifres. O modo de movimento reduzido usa o PNG. No mapa e na confirmação, o retrato também vem do PNG. Os campeões preservam as sequências do Prompt 11.

Os seis materiais especiais reutilizam os ícones de fragmento de ferro, esmeralda, cristal dourado, safira, ônix e rubi do catálogo visual existente.

## Masmorras · Prompt 13/24

Os 18 PNGs transparentes de `TRIBO_Prompt_13_Assets.zip` ficam em `client/dungeon-art/`. São seis entradas, quatro aparências de baús, dois estados do portão, três chaves, alavanca, santuário e portal de saída. O recorte retira as margens transparentes. A arte da chave também é usada na ficha da mochila.

A cena Phaser reaproveita texturas de chão, rochas, vegetação, cogumelos, crânios e lamparinas dos mapas regionais. Cada interior usa uma paleta própria para piso, parede e obstáculos. Os monstros usam o mesmo catálogo de sprites e animações dos encontros externos. As arenas de batalha continuam usando seus cenários e posições originais.

## Prompt 14/24 · Diário, indicadores e objetos

`client/quest-art/` guarda os 12 PNGs RGBA de 264 × 264 enviados em `TRIBO_Prompt_14_Assets.zip`. `indicadores/` contém o diário, as exclamações principal e secundária, a interrogação de entrega, a confirmação de objetivo e a ampulheta. `objetos/` contém a carta, o mapa antigo, a erva, o fragmento glacial, o pingente e a caixa de suprimentos. O cristal continua usando a coleta existente. Os NPCs regionais reaproveitam a figura humana de patrulha.

## Prompt 15/24 · NPCs e áudio

- `client/npcs/` contém os 12 PNGs RGBA de 264 × 264 enviados no ZIP do Prompt 15. Cada sprite aparece no mapa e no diálogo do NPC correspondente.
- `client/audio/musicas/` contém `exploracao.ogg` (43,64 s) e `batalha.ogg` (27,43 s), ambas instrumentais e usadas em loop.
- `client/audio/sfx/` contém os 37 efeitos OGG fornecidos e quatro variantes derivadas do material original para os impactos de fogo, gelo, eletricidade e barreira mágica. As faixas e os efeitos têm equivalentes MP3 para navegadores sem suporte a OGG.

| Família | Movimento ou conjuração | Impacto ou reação |
| --- | --- | --- |
| Espada, machado | Corte metálico | Impacto de espada ou pancada pesada |
| Flail | Corrente | Impacto de Flail |
| Morning Star, martelo | Movimento pesado | Impacto abafado ou pedra |
| Arco e besta de mão | Corda ou disparo mecânico, com voo da flecha | Flecha atingindo o alvo |
| Flechas elementais | Disparo com fogo, gelo ou veneno | Impacto por acerto real |
| Bola de Fogo e Meteoro | Fogo | Explosão de fogo |
| Lança de Gelo e Tempestade de Gelo | Gelo | Impacto congelante |
| Raio Elétrico | Eletricidade | Impacto elétrico |
| Drenagem de Vida | Sombra | Ataque sombrio e som harmônico quando cura |
| Escudo Mágico | Formação da barreira | Versão grave quando bloqueia |
| Ataque básico de mago | Arcano | Arcano |
| Especiais | Fúria com espada, flechas ou fogo | Pedra, flecha ou fogo conforme a classe |
| Animais e feras | Rosnado | Mordida ou garras |
| Esqueletos, mortos-vivos e espectros | Ossos ou magia sombria | Golpe físico ou sombra |
| Golems, guardiões e criaturas de pedra | Movimento pesado | Choque de pedra |
| Aranhas, escorpiões e feras venenosas | Ataque rápido ou magia tóxica | Ferrão ou veneno |
| Dragões e chefões | Rugido, técnica elemental e sinal de fúria | Sopro, elemento ou golpe pesado |

Os demais efeitos são clique, baú, recompensa de missão, vitória, derrota, dano, crítico, esquiva, poção, cura e bloqueio físico. A lista compilada e as associações ficam em `client/audio.ts` e `client/combat-audio.ts`.

## Prompt 16/24 · Recursos naturais e ícones

`client/exploration-art/` contém os PNGs transparentes usados do ZIP em `recursos_mapa/`, `materiais/`, `icones_atualizados/` e `pocoes/`. As folhas de origem dos ícones novos de `originais/` foram geradas para o TRIBO. Os arquivos foram separados por sprite, centralizados e exportados em 264 × 264. Isso inclui os cinco cajados coloridos com os quais saves anteriores podem equipar o campeão.

Os PNGs de baús e descoberta reutilizam o conjunto de masmorras disponível. Os itens com imagens próprias recentes mantêm as referências anteriores. `client/item-icon.ts` e `client/consumable-images.ts` concentram os mapas de referência.

## Prompt 17 · Vídeos oficiais de login

`client/login-art/` contém os dois MP4 H.264 de 720 × 1280 e 24 fps, e o PNG de prévia enviados no ZIP. Os MP4 são utilizados byte a byte como recebidos. O PNG `TRIBO_Login_6_Campeoes_Ultimo_Quadro.png` foi extraído do fim da abertura para a troca de vídeo. A prévia é a alternativa para carregamento, movimento reduzido e falha do vídeo inicial.

## Prompt 18 · Caminhada e efeitos visuais

As sequências são montadas no navegador a partir das vistas oficiais em `client/art/`. Cada vista gera seis quadros transparentes de 104 × 96 no atlas do campeão em uso. Frente e costas possuem ciclos próprios. Direita e esquerda reaproveitam o perfil validado para a classe. Os cajados equipados continuam selecionando a arte correspondente. A vista parada permanece no tamanho original do mapa.

Os 18 PNGs do ZIP de efeitos, todos de 264 × 264 com transparência, ficam em `client/effects-art/`. `client/visual-effects.ts` seleciona efeitos por evento de turno e preferência visual. Fogo e gelo reaproveitam os projéteis de batalha existentes com efeitos de impacto adicionais.

### Prompt 19/24 · Cenário 2.5D

Os 18 sprites RGBA de `TRIBO_Prompt_19_Assets.zip` foram preparados como WebP sem perdas em `client/scenery-art/`. Na preparação foram removidos pixels soltos fora dos objetos, recortada a margem transparente e reduzida a dimensão para uso em tela, com a proporção original de cada peça. A imagem conceitual da Vila serviu como referência de escala e implantação. Pisos, água, trilhas, fachadas e obstáculos são elementos separados da cena. Os terrenos e as decorações específicas dos biomas, as artes dos campeões e dos monstros e o retrato do ferreiro vêm das etapas anteriores.

## Prompt 20/22 · Multiplayer

Os 13 PNGs transparentes de `TRIBO_Prompt_20_Assets.zip` estão em `client/social-art/`. A interface usa as imagens originais de chat, troféu, masmorra, cooperativo, convite, ranking, online, equipe, perfis feminino e masculino, reconexão, bloqueio e duelo. Campeões remotos usam os sprites e os ciclos direcionais dos seis campeões existentes.

## Prompt 21/22 · Movimento, Fúria e Jornada

Os atlas PNG transparentes de `client/champion-motion/` foram extraídos dos 15 vídeos oficiais. `manifest.json` indica origem, direção, repetição, duração, dimensões e ponto de apoio. `scripts/extract-champion-motion.py` usa FFmpeg, FFprobe, Pillow, NumPy e SciPy. As imagens da Jornada em `client/journey-art/` vieram do ZIP fornecido para a etapa 21. A praça da referência enviada na conversa orienta a altura da câmera e a proporção entre personagem e cenário.
