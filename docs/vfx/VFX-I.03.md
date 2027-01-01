# TRIBO VFX-I.03 — Guerreiro e Guerreira

A branch `feat/vfx-i03-guerreiro-studio` parte da `main` em `c9cde29d3db0a3f57f7772515eb76f00eba6d2ac`, que contém as três etapas anteriores. Os 30 arquivos `effect.ts`, `config.json` e `metadata.json` correspondem byte a byte ao snapshot `8469d5dab49ecfa78ac2f4b2144190cda62e5b5c` da branch `studio-effects`. O snapshot consultado mantém as dez versões indicadas.

| Efeito | Versão aprovada | Commit de origem |
| --- | --- | --- |
| Ataque básico | V1 | `1b3a21608999daf908c484a29d50887c8d375dfd` |
| Ataque Sangrento | V2 | `4dc62a7d9803ac9be1e4f0cccf9ace81a9ca7a7a` |
| Golpe Poderoso | V1 | `9947fad72cd8c65ff88b37238ee6d84b2f81dabf` |
| Golpe Devastador | V2 | `fcf142ba07b978b8253dfb23c821cec6fee186d1` |
| Impacto de Escudo | V2 | `5be85bda0d872ba8433e667c2b34b52b93504dbc` |
| Postura Defensiva | V1 | `c8056e236b604f6f10dd04b62aec77e52123039c` |
| Fúria do Guerreiro | V1 | `e26b43c73e066d5f8804ff731f10bcf45347f711` |
| Golpe Giratório | V2 | `1ae68e522005ca7c2af05752f43ded56307b4ee6` |
| Espada da Justiça | V2 | `089eba7f3b0c38395f4f25ad28685d11f54878e5` |
| Ativação da Fúria | V1 | `0b5dd8b8e14ecac9abbb9c2f7716044c657bb23b` |

## Combate e coreografia

Golpe Giratório passa de 1,80× ATQ em um alvo a **1,15× ATQ por inimigo vivo**, valor aprovado por Erick. O nível 15, o custo de 20 MP, o índice 3, o livro e os graus existentes foram preservados. A resolução de área calcula defesa, acerto e crítico por inimigo. Em PvP, a formação contém apenas o rival. Os golpes visuais não geram transações de combate. O corpo usa a rotação articulada da V2, que usa a formação real como referência, desenha a volta e devolve o campeão à guarda. A linha do tempo salva na V2 já começa com um avanço curto antes da fase explícita de preparação.

Ataques individuais usam a trajetória, o ponto de contato e a câmera dos exports. O cliente exibe o resultado confirmado pelo servidor, incluindo erro, crítico e HP. A Espada da Justiça reproduz a Ativação da Fúria V1, a queda e a onda de choque V2. Cada inimigo recebe seu resultado na chegada da onda. A Fúria do Guerreiro e a Postura Defensiva têm superfícies independentes e acompanham os turnos confirmados. Em movimento reduzido ou com `?battle-vfx=legacy`, o combate usa a apresentação clássica. O Corte Duplo continua com o visual clássico e aguarda exportação aprovada.

O ID da arma real define a família do rastro nos ataques compatíveis, e o Impacto de Escudo continua condicionado ao escudo equipado. Os quadros tradicionais usam a espada inicial incorporada ao desenho. Para as demais armas, a aproximação usa o sprite existente do campeão. O rig V2 do giro tem espada e peças procedurais próprias, com variações por gênero. A aparência exata de cada arma, escudo e skin durante a rotação depende de quadros ou camadas articuladas adicionais, que ficam para uma revisão visual com Erick. As poses articuladas futuras de mãos, cajado e corpo do Mago, apontadas na VFX-I.02.2, continuam no planejamento.

## Prévia local

Execute na pasta do jogo com Node.js 24 e npm. O laboratório usa SQLite temporário no computador e remove esse banco ao encerrar normalmente.

```powershell
npm ci
npm run preview:guerreiro
```

Abra [a arena local](http://127.0.0.1:45326/laboratorio) no mesmo computador e clique em **Cenários de teste**. O painel oferece Guerreiro e Guerreira, dois conjuntos que cobrem as oito habilidades, arma e escudo, um inimigo, quatro inimigos ou o Dragão Glacial. **Reiniciar batalha** recupera HP e mana e deixa a Espada da Justiça disponível. Os perfis são automático, alto, padrão e clássico. Uma arma de duas mãos ocupa também o espaço do escudo.

## Verificação e aprovação visual

[Comparação dos dez efeitos no Studio e na arena do TRIBO](VFX-I.03-comparacao.jpg). As capturas usam o export original em uma arena de referência do Studio e a implementação em jogo. Mostram o giro do corpo, o rastro de corte, as auras e a espada celestial. Cada arena tem escala e disposição próprias. A aprovação visual depende da revisão de Erick.

- `npm run check` e `npm run build` concluídos. A build emite o aviso de tamanho do pacote de mundo.
- `npm test` concluiu com 189 testes aprovados e 51 verificações condicionais ignoradas. Os testes de navegador desta entrega foram executados à parte com as arenas locais.
- Os 20 testes direcionados passaram. A cobertura inclui integridade dos exports, seleção do renderer, golpes por alvo, consumo único de mana e turno, chefes, Espada da Justiça, cooperação e duelo.
- Os dois testes de navegador do Guerreiro passaram no Chromium. A verificação inclui os dez efeitos, corpo e retorno à guarda no Golpe Giratório, ausência de contra-ataque durante os efeitos e duas auras simultâneas. Também verificou o redimensionamento do Canvas, a limpeza ao reiniciar e o Corte Duplo clássico.
- A regressão do Mago passou para os nove exports. O cenário de redimensionamento e movimento reduzido atingiu o limite de tempo na primeira execução em paralelo e passou ao rodar isoladamente.
- O navegador de PC e a emulação do Pixel 7 foram usados para as verificações visuais, incluindo orientação vertical e horizontal. O teste em aparelho Android físico fica para a aprovação visual.

A última amostragem de `requestAnimationFrame` durante golpes e especiais ficou entre **46 e 60 FPS**. Os buffers RGBA do Canvas em cada golpe medido ocuparam aproximadamente **13,3 a 15,9 MiB**, segundo suas dimensões. O consumo total de memória do processo e da GPU fica para uma medição em aparelho físico.

| Cenário | Perfil | FPS aproximado | Buffers Canvas |
| --- | --- | --- | --- |
| Ataque básico | PC | 55 | 15,9 MiB |
| Ataque Sangrento | Pixel 7 vertical | 60 | 14,8 MiB |
| Golpe Poderoso | Pixel 7 horizontal | 46 | 13,3 MiB |
| Golpe Devastador | PC | 58 | 15,9 MiB |
| Impacto de Escudo | Pixel 7 vertical | 60 | 14,8 MiB |
| Golpe Giratório | Pixel 7 vertical | 57 | 14,8 MiB |
| Espada da Justiça | PC | 59 | 15,9 MiB |
| Espada da Justiça | Pixel 7 horizontal | 60 | 13,3 MiB |

## Arquivos e revisão

- `client/battle-vfx/studio/guerreiro-*/` contém os arquivos de origem. O manifesto identifica a versão de cada efeito, e `studio-warrior.ts` liga as fases e contatos à arena.
- `client/main.ts`, `physical-attacks.ts`, `combat-audio.ts` e `battle-vfx/runtime.ts` tratam poses, áudio, HP visual e ciclo de vida. `studio-mage.ts` usa o mesmo relógio de quadros e limita seu carregador aos próprios exports.
- `shared/skills.ts`, `shared/adventure.ts`, `shared/social.ts`, `server/rules.ts` e `server/social-combat.ts` mantêm regras, estados e resultados autoritativos. `scripts/preview-mage-area.*` compartilha a arena de demonstração entre as classes.
- `tests/battle-vfx.test.ts`, `warrior-area.test.ts`, `warrior-studio-browser.test.ts` e `multiplayer.test.ts` cobrem os cenários novos.

A implementação foi registrada no commit `6a086148d19d098b90bb2e0cbdf5ebd70df0b5af` e segue aberta para revisão visual no [PR #81](https://github.com/ErickjrMartins/TRIBO-/pull/81).
