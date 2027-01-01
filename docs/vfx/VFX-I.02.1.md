# TRIBO VFX-I.02.1 — Habilidades de área do Mago

## Habilidades e balanceamento aprovado

O Mago e a Maga usam o mesmo catálogo. Erick aprovou os valores iniciais de nível, mana, dano e status abaixo para a VFX-I.02.1. A prévia utiliza esses mesmos valores. O multiplicador se aplica a cada alvo antes da resistência. Os bônus de grau, MAG e equipamento seguem a fórmula de dano mágico existente.

| Habilidade | ID no TRIBO | Índice | Nível | Mana | Dano base por alvo | Elemento | Efeito aos sobreviventes atingidos |
| --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| Chuva de Meteoros | `mago:chuva_meteoros` | 8 | 25 | 48 | 1,45× MAG | Fogo | 35% de queimadura por 3 turnos |
| Nevasca | `mago:nevasca` | 9 | 30 | 42 | 1,25× MAG | Gelo | 20% de congelamento por uma ação no PvE |
| Tempestade Elétrica | `mago:tempestade_eletrica` | 10 | 35 | 52 | 1,40× MAG | Eletricidade | 20% de atordoamento por uma ação no PvE |
| Tempestade de Gelo | `mago:tempestade_gelo` | 7 | 45 | 50 | 1,60× MAG | Gelo | 25% de congelamento por uma ação no PvE |
| Ira de Thor | `mago:ira_thor` | 11 | 50 | 70 | 1,85× MAG | Eletricidade | 15% de atordoamento por uma ação no PvE |

Meteoro individual continua como referência de 2,2× MAG por 35 MP, com queimadura. Raio Elétrico mantém 1,9× por 30 MP e Lança de Gelo, 1,8× por 18 MP. A Tempestade de Gelo custava 50 MP e tinha 2,5× MAG contra um alvo. O balanceamento aprovado mantém seu custo e nível com multiplicador menor por alvo para compensar a cobertura. Ira dos Deuses preserva a carga cheia de Fúria, sua regra de área e o multiplicador base de 3,8×. As outras cinco técnicas usam mana e seguem a regra de acúmulo da Fúria, com ganho de 25 pontos no máximo uma vez por utilização que acertar.

A resistência mágica de cada adversário continua sendo descontada na fórmula existente. A proposta acrescenta 30% à resistência usada contra gelo no Elemental de Gelo e no Dragão Glacial, e contra fogo na Gosma de Magma, no Morcego de Fogo e no Dragão de Magma. Esse bônus vale apenas para a magia de área do elemento correspondente. Os demais adversários, inclusive os do PvP, usam a resistência mágica e as proteções que já possuíam. A resistência adicional não impõe imunidade a status.

## Resolução no servidor e apresentação

O servidor valida nível, aprendizado, seleção ativa e mana antes de iniciar o lançamento. A habilidade usa a formação PvE real da batalha, incluindo chefes e encontros cooperativos. Campeões aliados fazem parte da equipe, fora da lista de inimigos. No PvP a formação é o único rival, com defesa, escudo, resistência mágica e teto de dano da Arena. Congelamento e atordoamento mantêm a restrição existente ao PvE. Chefes que perderem uma ação continuam protegidos contra controle consecutivo pela regra vigente.

Cada inimigo vivo recebe no máximo uma rolagem de ataque por uso. Precisão, crítico, resistência e status são resolvidos individualmente. Mana, turno, ganho de Fúria e encerramento da luta são tratados uma vez, pelo fluxo de combate já existente. A maior formação cadastrada tem quatro inimigos. Cinco não está disponível no conteúdo atual.

A ficha de habilidade mostra o ícone, o elemento, a descrição, o nível, o custo, o multiplicador e o status. Selecionar uma magia de área destaca os inimigos elegíveis e exibe o botão **Conjurar**. O jogador confirma a habilidade uma vez. A apresentação provisória marca os acertos confirmados com um flash simples e reaproveita os números e sons atuais. O campeão permanece em sua posição. A fase definitiva de Ira de Thor deverá usar o raio central e a onda radial da exportação aprovada.

A API envia `areaCast` com o ID da habilidade e os índices dos seus resultados diretos no vetor de feedback. O mesmo campo é encaminhado em duelos e cooperação. Isso permite mapear acertos e erros às posições reais dos sprites, inclusive quando a perspectiva do cliente muda no PvP, sem atribuir à habilidade os contra-ataques, a cura ou o dano periódico. O módulo central recebe esses resultados como eventos de apresentação. Nenhum visual calcula dano.

## Aprendizagem e economia

A Tempestade de Gelo conserva `mago:tempestade_gelo`, o índice 7 e o livro `book:mago:tempestade_gelo` já existente. Aprendizagens, graus, seleções e exemplares antigos continuam válidos. Os quatro livros novos usam o padrão `book:<id da habilidade>`. O servidor exige posse, classe, nível, ausência de batalha e técnica ainda desconhecida. O sucesso consome um exemplar e grava a habilidade no mesmo save do campeão.

Os livros novos reaproveitam ícones enquanto não houver arte própria. A prévia não define preço, revenda, drops, fontes ou taxas para eles. A obtenção comercial e por recompensas aguarda aprovação. Fontes e valores dos 15 livros anteriores foram preservados. A mudança não exige migração de schema ou alteração em saves de produção.

## Efeitos aprovados vinculados

O topo de `studio-effects` verificado é `8469d5dab49ecfa78ac2f4b2144190cda62e5b5c`, o mesmo auditado na VFX-I.01. As cinco versões solicitadas correspondem às aprovações mais recentes dessa revisão. A preparação modifica somente os vínculos de integração no manifesto, mantendo os identificadores do Studio, os commits, os arquivos, as dependências e as configurações de origem. A importação dos criadores de Canvas e âncoras está reservada à VFX-I.02.2.

| Habilidade | ID do Studio | Versão aprovada | Commit de origem |
| --- | --- | --- | --- |
| Chuva de Meteoros | `local-08d69d4c-425f-434e-a3a7-ecba11aa6a18` | 1 | `091541e55e00f2521e6a1db34ddec123d5edbf0d` |
| Nevasca | `local-mago-nevasca` | 1 | `12cea0efa7efa5192b6e9cb191a74b49eeba8016` |
| Tempestade Elétrica | `local-mago-tempestade-eletrica` | 1 | `ba2fffba2cf81e8865fa2b1fe9df95c6098ac9cf` |
| Tempestade de Gelo | `local-mago-tempestade-gelo` | 1 | `8238519e3a8f70321dc6290acc7c0b9f43ce3f4d` |
| Ira de Thor | `local-de13abb5-e8b1-4313-b635-91c481dbccdc` | 2 | `3e5d59988ce90c5cfd5858e7667ca0b67374e7ba` |

[Manifesto do TRIBO](../../client/battle-vfx/manifest.json) · [Auditoria VFX-I.01](VFX-I.01.md)

## Prévia local

Use Node.js 22.13 ou superior. Se precisar obter a versão em uma nova pasta, clone a branch com o comando abaixo. Quem já estiver na cópia da branch pode começar por `npm ci`.

```sh
git clone --depth 1 --branch feat/vfx-i02-1-mago-area https://github.com/ErickjrMartins/TRIBO-.git TRIBO-vfx-teste
cd TRIBO-vfx-teste
```

Execute os comandos abaixo na pasta do projeto e deixe o terminal aberto.

```sh
npm ci
npm run preview:mago
```

No computador que executou o comando, abra `http://127.0.0.1:45321/`. Entre com `mago@tribo.test` para testar a formação de quatro inimigos ou `maga@tribo.test` para enfrentar o Dragão Glacial e experimentar Ira de Thor. A senha demonstrativa das duas contas é `Tribo-area-local-2026`. Use **Habilidades**, selecione uma técnica de área e clique ou toque em **Conjurar**. Reiniciar o comando restaura os dois cenários em um novo banco SQLite temporário.

O comando completo passou na verificação da build, do servidor local e das duas contas. Em caso de porta ocupada, o script encerrou sem alterar a instância que já estava rodando. O jogo foi validado no Chromium. O Chrome compartilhado excedeu o tempo de espera ao abrir a aba. O ambiente não tinha encaminhamento HTTP ou SSH configurado. O comando acima usa apenas o servidor local e os dois campeões de demonstração.

## Arquivos e verificação

- `shared/skills.ts`, `shared/books.ts` e `shared/combat-balance.ts` contêm as técnicas, os livros e as resistências iniciais.
- `server/rules.ts`, `server/social-combat.ts`, `shared/adventure.ts` e `shared/social.ts` resolvem e transportam os resultados individuais.
- `client/main.ts`, `client/style.css`, `client/combat-audio.ts` e `client/battle-vfx/manifest.json` integram a seleção, o destaque, a apresentação provisória e os vínculos de VFX.
- `package.json` e `scripts/preview-mage-area.ts` disponibilizam a prévia isolada.
- `tests/mage-area.test.ts`, `tests/mage-area-browser.test.ts`, `tests/books.test.ts`, `tests/story-audio.test.ts`, `tests/multiplayer.test.ts` e `tests/battle-vfx.test.ts` verificam o combate, a aprendizagem, os sons provisórios e os vínculos.

`npm run check` e `npm run build` passaram. O Vite emitiu o aviso de tamanho de chunks. A suíte focalizada inclui 17 testes. As verificações cobrem formações de um a quatro, chefes, alvos derrotados, validação de mana, nível, aprendizado e seleção, acertos, erros, crítico, status, resistência, PvP, preservação da Fúria, recompensa única e compatibilidade com o manifesto. O navegador validou a aprendizagem por API e a persistência em SQLite, além de seleção de alvos vivos, acerto único e cobrança de mana com mouse e em Android emulado com toque, em retrato e paisagem. O teste de desktop também confirmou que cancelar a prévia da área não gasta mana. A verificação de Android foi por emulação. Os dois testes de regressão dos 15 livros originais e dos três especiais de Fúria também passaram na build servida localmente. Um ensaio adicional da API multiplayer confirmou o resultado de Ira de Thor em cooperação, com quatro inimigos e o aliado ileso, e em duelo, com um rival, um impacto e o teto de dano vigente.

`npm test` terminou com **182 aprovados**, zero falhas e 47 testes opcionais ignorados na execução padrão. A execução focalizada mais recente passou em 17 testes, incluindo o ensaio de navegador em três telas. O teste de integração da API multiplayer foi executado separadamente.

## Branch, revisão e continuidade

Branch de desenvolvimento `feat/vfx-i02-1-mago-area`. O trabalho parte da `main` em `94cd9f5e247f5ffa0ab56578c831f6dc9b599047` e inclui a preparação da VFX-I.01 em `a72a1e30636e63ec5d78485bc1968dfdb6967e8a`, ainda em revisão no PR #77.

Commit da implementação `7fcc0ef7cc5fb299939c4791f96b28445f93b3a8`.

As afinidades elementais usam a configuração inicial descrita acima. Os preços e as fontes dos livros novos ainda precisam de aprovação. A VFX-I.02.2 aguarda autorização de Erick para adaptar os efeitos aprovados aos pontos de ancoragem e aos resultados da arena.
