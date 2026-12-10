# TRIBO · Relatório do Prompt 16/24

## Auditoria de combate

Na versão anterior, o Pântano usava uma curva quase linear de 38 + 6 × nível para vida. A Barata de nível 8 usava outra, com 28 + 7 × nível, e várias regiões originais somavam um ataque fixo por mapa. Contra essas últimas, o servidor acrescentava 12 × nível do campeão à mitigação. O resultado variava bastante entre inimigos equivalentes e parte da defesa efetiva ficava fora da ficha. Raridades e chefões usavam outras escalas, e as cópias das masmorras herdavam os atributos do mapa.

As armas equipadas e as melhorias legítimas já entravam na ficha uma vez. O cálculo passou também a ignorar IDs repetidos no carregamento dos atributos, protegendo saves inconsistentes. Crítico continua tendo uma só aplicação por impacto. Cada golpe ou acerto múltiplo é resolvido no servidor. O áudio e a animação apenas apresentam esses eventos.

Agora vida e ataque são interpolados por nível em `shared/combat-balance.ts`. DEF base é `3 + 2,1 × nível`, RES é `3 + 1,85 × nível`. Um perfil aplica o multiplicador da categoria ou da sala. Inimigos com carapaça têm um modificador próprio de espécie. Integrantes de grupos recebem menções individuais e frações de vida e ataque para equilibrar a formação. Nenhum perfil usa o nível do jogador para determinar os atributos do inimigo.

O dano usa `poder × multiplicador × 100 / (100 + mitigação)`, variação de 0,90 a 1,10 e mínimo de um. ATQ enfrenta DEF e MAG enfrenta RES. Crítico é de 1,5×, com chance limitada a 50%. Defender reduz o golpe pela metade. A Fúria começa em multiplicador 3,8× antes dos graus e continua sendo o maior ataque em área, com o mesmo custo de orbe e a mesma persistência. O custo de mana, os IDs, os graus, as habilidades aprendidas, a guarda mágica e as tabelas de atribuição de itens continuam sendo aplicados pelas suas regras existentes.

A ficha de dificuldade combina diferença de nível, dano estimado, defesa e vida do inimigo, volume dos ataques e vida e equipamento do campeão. Ela usa as sete classes pedidas, de Muito fácil a Muito perigoso.

### Alvos reproduzidos

Valores de encontro comum. O crocodilo citado aparecia no cadastro anterior com nível 16, ainda que a área recomendasse 15. A versão atual usa nível 15 e mantém os identificadores e os prêmios anteriores.

| Alvo | Nível antes → depois | Vida | ATQ | DEF | RES | AGI |
| --- | --- | --- | --- | --- | --- | --- |
| Barata Gigante do Freixo | 8 → 8 | 84 → 306 | 24 → 29 | 11 → 20 | 11 → 18 | 9 → 8 |
| Crocodilo do Musgo | 16 → 15 | 134 → 655 | 50 → 62 | 16 → 35 | 16 → 31 | 16 → 15 |

Recorte com campeão de nível 7 e equipamento de nível adequado, alternando a habilidade inicial e o ataque básico, com poções quando necessário. Dados no formato antes → depois.

| Alvo e classe | Ações ofensivas que acertaram | Dano médio do campeão | Dano médio recebido | Turnos | Poções | Resultado |
| --- | --- | --- | --- | --- | --- | --- |
| Barata · Guerreiro | 2 → 6 | 70 → 54,8 | 14 → 18 | 2 → 6 | 0 → 0 | Vitória → Vitória |
| Barata · Arqueiro | 2 → 5 | 85 → 71,4 | 17 → 22 | 2 → 5 | 0 → 0 | Vitória → Vitória |
| Barata · Mago | 1 → 4 | 102 → 83 | 0 → 24,7 | 1 → 4 | 0 → 0 | Vitória → Vitória |
| Crocodilo · Guerreiro | 3 → 6 | 64 → 48,7 | 30 → 46,6 | 3 → 9 | 0 → 3 | Vitória → Derrota |
| Crocodilo · Arqueiro | 2 → 3 | 81,5 → 67,3 | 36 → 50,8 | 2 → 6 | 0 → 3 | Vitória → Derrota |
| Crocodilo · Mago | 2 → 2 | 96,5 → 85 | 41 → 57,8 | 2 → 4 | 0 → 2 | Vitória → Derrota |

O mago atual sobreviveu a duas ações ofensivas efetivas contra o crocodilo antes de cair. O alvo ainda tinha mais da metade da vida após dois golpes em cada teste. A matriz parte do primeiro turno jogável, com ambos os combatentes inicialmente em vida cheia. Cada versão tem 297 cenários com semente repetível e combina três classes, três condições de equipamento, ataques básicos, habilidades e Fúria. Os CSVs guardam o HP inicial de ambos, o HP e a mana restantes do campeão, o dano médio de cada lado, os turnos, as ações ofensivas, as poções e o desfecho. Em derrotas, o HP e a mana restantes correspondem ao retorno ao mapa.

- [Matriz anterior](docs/balanceamento-p16/antes.csv)
- [Matriz atual](docs/balanceamento-p16/depois.csv)
- [Script de simulação](scripts/combat-matrix.ts)

### Masmorras e chefões

Salas comuns aplicam 1,35× de vida na entrada, com aumento progressivo nas demais salas, ATQ de 1,13× e DEF de 1,08×. Elites e minibosses usam seus próprios perfis de sala. Chefões regionais de progressão usam 4×/1,60×/1,35×. Finais avançados aplicam 5×/1,70×/1,40×, sem empilhar o perfil regional. O Vale usa um perfil introdutório. A Hidra recupera até 6,5% de vida por regeneração para equilibrar a nova reserva de HP.

Defender um golpe anunciado de um chefão abre duas respostas de recuperação. Isso cria oportunidade para uma ofensiva ou para usar consumíveis. Os testes com preparação venceram os doze desafios em todas as classes. O cenário da Hidra usou campeões no nível 21, dois níveis acima do chefe. As três classes também concluíram a Caverna dos Ancestrais com equipamento adequado no nível 8, administrando os recursos entre as salas.

| Masmorra | Vida do primeiro encontro | Vida / ataque do final |
| --- | ---: | ---: |
| Caverna dos Ancestrais | 149 | 811 / 34 |
| Gruta Venenosa | 937 | 4.055 / 129 |
| Tumba do Faraó | 1.210 | 5.055 / 169 |
| Caverna Glacial | 1.544 | 6.840 / 226 |
| Cripta dos Condenados | 1.588 | 6.520 / 217 |
| Fortaleza de Magma | 2.079 | 8.750 / 289 |

## Ícones

Foram auditadas 288 imagens em folhas de contato, incluindo todos os conjuntos, armas, famílias de cajados, consumíveis, acessórios, gemas, livros, chaves, itens de missão e ícones do ZIP. Foram encontrados e substituídos **66 usos da arte antiga gerada em canvas**. São 52 equipamentos antigos ou regionais, três consumíveis, nove materiais e os indicadores de ouro e XP. Outros seis ícones de materiais de chefão foram corrigidos para representar seu material específico. Portanto, **72 referências de ícone foram atualizadas**, incluindo os seis materiais de chefão.

A Poção de Experiência já cadastrada como Elixir de experiência usa a arte roxa e dourada enviada. O mesmo item usa a nova imagem nas interfaces que exibem o estoque, comércio e recompensas. O cadastro, os preços e os efeitos dos itens são preservados. Armas e armaduras recentes, livros específicos, chaves e poções modernas continuam usando as artes correspondentes. Exemplos de variações de ícones do ZIP que duplicavam uma arte recente permaneceram no anexo. **Nenhum item cadastrado ficou na lista de ícones pendentes.**

## Exploração

| Região | Recursos instalados |
| --- | --- |
| Vale do Freixo | 2 ervas, 2 flores de mana, 2 madeiras, 2 depósitos de ferro |
| Floresta Esmeralda | Madeira e cobre |
| Pântano Sombrio | Cogumelo do pântano, erva e madeira |
| Floresta do Esquecimento | Fruto de cacto, cobre e madeira seca |
| Montanhas do Gelo Eterno | 2 cristais glaciais, ferro e cristal mágico |
| Cemitério das Almas | Erva espectral e cristal mágico |
| Terras da Cinza | Obsidiana, 2 minérios de magma e cristal mágico |
| Reino das Sombras | Cristal mágico e obsidiana |

Há **28 pontos de coleta, nove baús e sete descobertas**. Seis baús únicos são registrados definitivamente e três renováveis possuem suas próprias recargas. Caminhar até um marco registra a primeira visita, apresenta sua descrição e credita XP uma vez. O progresso aparece em **Menu → Descobertas**.

Pontos se esgotam após o fim da coleta. A mochila empilha itens comuns e usa a caixa de recuperação quando necessário. O servidor controla distância, tempo, cancelamento e reaparecimento. Ferro, cristal glacial e obsidiana reaproveitam pilhas do jogo. Dorian oferece cinco receitas alternativas de aprimoramento com materiais coletados. Elara prepara cinco poções do catálogo. Materiais e compras anteriores continuam disponíveis pelas formas originais.

Lia e Aldren oferecem as missões de descoberta e de baú do Vale. Darius oferece a entrega de obsidiana. Coletas naturais de ervas no Vale e de cristais glaciais também alimentam os objetivos anteriores usando o diário existente.

## Arquivos modificados

- Cálculos e encontros em `shared/combat-balance.ts`, `shared/game.ts`, `shared/challenges.ts`, `shared/regional-monsters.ts`, `shared/regions.ts`, `shared/skills.ts`, `shared/spawn-locations.ts`, `server/challenge-combat.ts` e `server/rules.ts`.
- Coleta, receitas, inventário e diário em `shared/exploration.ts`, `shared/natural-materials.ts`, `shared/inventory.ts`, `shared/missions.ts`, `server/exploration.ts`, `server/inventory.ts` e `server/missions.ts`.
- Interface e arte em `client/main.ts`, `client/world.ts`, `client/style.css`, `client/backpack.ts`, `client/item-icon.ts`, `client/consumable-images.ts`, `client/exploration-art.ts` e `client/exploration-art/`.
- Simulação em `scripts/combat-matrix.ts` e `docs/balanceamento-p16/`. Verificações novas e atualizadas em `tests/`.
- Documentação em `GAME_DESIGN.md`, `ROADMAP.md`, `BALANCING.md`, `ASSETS.md`, `ARCHITECTURE.md` e neste relatório. Identificador do pacote em `packaging/windows/launcher_windows.go`.

## Verificações

- `npm run check` e `npm run build` passaram.
- `npm test` passou com **144 testes, sem falhas ou saltos**. A suíte inclui Chromium em desktop e em tela móvel, áudio, animações, escudo e Fúria, além dos testes de regras e persistência no SQLite.
- O ZIP do Windows passou em `unzip -tq` e o arquivo baixado do GitHub retornou o SHA-256 do pacote original. No servidor compilado do ZIP, o teste percorreu cadastro, criação de campeão, coleta, salvamento do material e carregamento do ícone de experiência.
- A execução nativa de `Jogar TRIBO.exe` no Windows e a verificação em um aparelho Android permanecem pendentes.
