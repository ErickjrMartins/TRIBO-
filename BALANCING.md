# Balanceamento

XP por nível = floor(100 × nível ^ 1,5), com excedente e teto 50.
Dano = max(1, round(poder × multiplicador × 100 / (100 + mitigação) × variação)).
Poder físico usa ATK e mitigação DEF, magia usa MAG e RES. Variação de 0,90 a 1,10, crítico de 1,5× com chance máxima de 50%, defesa de 0,5×.
Valores editáveis em shared/game.ts. Ouro vem das batalhas. Compras pertencem a etapas futuras.

## Aprimoramento de habilidades

O personagem começa com um ponto e ganha mais um por bloco de cinco níveis. As habilidades continuam disponíveis nos níveis 1, 5 e 10. Os dois ramos avançados exigem pelo menos um grau na habilidade inicial. Cada grau custa um ponto e adiciona 10% ao multiplicador de dano da habilidade, até três graus. O custo de mana permanece igual.

## Livros e técnicas aprendidas

O catálogo em `shared/skills.ts` define custo, dano, nível e efeitos de 24 técnicas. O catálogo em `shared/books.ts` associa 15 livros a seus IDs de habilidade. Os livros de nível 15, 20 e 25 custam 240, 420 e 650 ouro. O valor de revenda fica na metade do preço de referência de cada livro. A chance inicial de livro elegível é 10% em monstros comuns, 22% em elites, 30% em chefões e 52% ao concluir uma masmorra com uma fonte compatível. Expedições regionais dão os livros de nível 20, 25, 35 e 45 da classe como recompensas garantidas. Os sorteios existentes mantêm suas regras.

As novas queimaduras e sangramentos causam 5% do atributo ofensivo por turno por três turnos, com mínimo de 1. Chefões têm uma ação entre incapacitações consecutivas. A Postura Defensiva e o Escudo Mágico contam duas reações inimigas, incluindo a do turno em que são usados. O bônus de ataque da Fúria do Guerreiro vale pelos três turnos seguintes. Graus aumentam a potência dessas técnicas de suporte em 10% por grau, com duração fixa e redução de dano limitada a 65%.

## Especiais de Fúria

Espada da Justiça, Chuva Mortal e Ira dos Deuses gastam 100 pontos de Fúria e 0 MP. O multiplicador base é 4,5 e cada inimigo vivo recebe sua própria rolagem de acerto e crítico. Os graus existentes do especial do mago continuam aplicados.

Ira dos Deuses tem 35% de chance de incendiar cada alvo atingido que sobreviver. A queimadura causa 5% do poder mágico no momento da aplicação, arredondado para o inteiro mais próximo com mínimo de 1. O alvo sofre dano antes de reagir nos três turnos seguintes. Uma nova aplicação renova a duração. Os valores estão em `shared/game.ts`.

## Conteúdo da segunda etapa

Cada vitória rende um material ligado ao inimigo. Os valores de XP e ouro dos inimigos e as chances de equipamentos se mantêm. O mercador vende a poção de vida pequena por 12 moedas. A primeira missão dá 150 XP, 100 de ouro e três poções. A Cripta do Freixo dá 120 XP e 100 de ouro adicionais na última etapa.


## Poções e consumíveis · Prompt 08/24

| Consumível | Nível | Raridade | Efeito | Compra | Venda |
| --- | ---: | --- | --- | ---: | ---: |
| Vida pequena | 1 | Comum | Até 40 HP | 12 | 4 |
| Vida média | 10 | Incomum | Até 120 HP | 35 | 14 |
| Vida grande | 25 | Raro | Até 300 HP | 85 | 34 |
| Mana pequena | 1 | Comum | Até 30 MP | 15 | 6 |
| Mana média | 10 | Incomum | Até 80 MP | 40 | 16 |
| Mana grande | 25 | Raro | Até 200 MP | 95 | 38 |
| Antídoto | 1 | Comum | Remove veneno | 20 | 8 |
| Poção de força | 15 | Incomum | +20% ATQ por três ações do campeão | 60 | 24 |
| Poção de defesa | 15 | Incomum | +20% DEF por três ações dos inimigos | 60 | 24 |
| Poção de poder mágico | 15 | Incomum | +20% MAG por três ações do campeão | 60 | 24 |
| Elixir completo | 30 | Épico | HP e MP máximos | 250 | 100 |
| Pergaminho de retorno | 1 | Incomum | Retorno ao Acampamento do Freixo | 50 | 20 |

A revenda arredonda para baixo 40% da compra. A chance adicional de um consumível elegível em `shared/consumables.ts` é de 12% em monstros comuns, 22% em elites, 35% em chefões e 50% na conclusão da masmorra. Expedições e baús com itens elegíveis garantem um consumível. O nível da fonte filtra a tabela antes do sorteio. A entrega da missão de Lia e o sorteio antigo de 12% da poção de vida pequena mantêm suas regras. O catálogo registra as fontes futuras do Alquimista.

A Cobra Monstro pode aplicar veneno em 25% das mordidas que acertam um campeão sem veneno. O efeito tira 5% do ATQ do inimigo por três turnos, com mínimo de 1 de dano por turno. A reação de um inimigo conta uma ação de defesa mesmo quando o golpe erra. Um inimigo incapacitado não gasta uma ação de defesa.


## Ferreiro · Prompt 09/24

| Nível final | Bônus total sobre o atributo principal original | Ouro | Materiais |
| ---: | ---: | ---: | --- |
| +1 | 10% | 100 | 2 fragmentos de ferro |
| +2 | 20% | 250 | 4 fragmentos de ferro |
| +3 | 30% | 500 | 6 fragmentos de ferro |
| +4 | 40% | 1.000 | 2 cristais de aprimoramento |
| +5 | 50% | 2.000 | 2 cristais dourados |

A forja arredonda o bônus ao inteiro mais próximo. O catálogo define o atributo principal e os demais atributos somam seus valores próprios. Peças da forja regional antiga mantêm como mínimo o ganho anterior de +2 por nível já adquirido. Para essas peças, a parte percentual só supera esse mínimo quando produzir um ganho maior. O encaixe é somado depois.

Cada encaixe custa 100 ouro. Rubi concede +5 ATQ, Safira +5 MAG, Esmeralda +3 AGI, Ametista +5 RES, Topázio +2 pontos percentuais de crítico, Diamante +5 DEF e Ônix +30 HP máximo. Os dados configuráveis ficam em `shared/enhancements.ts`. As fontes de fragmentos, pedras e cristais continuam nas tabelas existentes.

## Escudo, descanso e Fúria · Prompt 09/24

O escudo mostra a duração atual e máxima da proteção, em turnos. A Postura Defensiva reduz 30% do dano recebido e o Escudo Mágico reduz 50% durante duas reações, contando a reação da ativação. Cada grau aumenta a potência em 10% do valor da habilidade e a redução tem teto de 65%.

O descanso é gratuito e recupera 100% de HP e MP em uma ação. O saldo de Fúria persiste em todas as transições, inclusive derrota e fuga. O ganho continua em 25 por turno ofensivo com acerto, com consumo de 100 ao usar um especial.

## Monstros regionais · Prompt 11/24

| Categoria | Frequência | Multiplicador de atributos | Multiplicador de XP e ouro | Chance de arma | Reaparecimento |
| --- | ---: | ---: | ---: | ---: | ---: |
| Comum | 80% | 1,00 | 1,00 | 15% | 20 s |
| Raro | 15% | 1,22 | 1,50 | 24% | 30 s |
| Elite | 5% | 1,45 | 2,00 | 36% | 45 s |

A configuração está em `shared/regional-monsters.ts`. Raros têm um nível a mais e elites têm dois. Vida, dano, defesa, resistência e agilidade crescem com o nível. Guardiões, golems, trolls e o demônio têm 15% a mais de vida e defesa. O ataque básico usa defesa física. Bola de Fogo, Ataque Congelante e Ataque Espectral usam resistência mágica. As habilidades são usadas a cada quatro respostas dos comuns, três dos raros e duas dos elites, quando previstas para a criatura. O veneno causa dano nos dois turnos seguintes. O gelo reduz a agilidade em 35% por dois turnos e o Endurecimento aumenta a defesa física em 50% por dois turnos.

Armas vêm do catálogo da classe. Raros e elites podem usar as tabelas de armaduras, acessórios, gemas, livros e consumíveis para elites, respeitando o nível. Os materiais da região ou da família da criatura entram pelo sistema de mochila e recuperação. Os valores desta tabela aplicam-se aos 20 encontros acrescentados nesta etapa.

## Desafios e recompensas · Prompt 12/24

A tabela apresenta os valores base antes de efeitos, mitigação, acerto crítico e bônus da primeira vitória. Cada ataque segue as fórmulas de defesa ou resistência existentes. O Dragão Glacial mantém os atributos e a mitigação adicional do encontro regional anterior.

| Criatura | Nível | HP | ATQ | MAG | DEF / RES | AGI | XP | Ouro |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Rei da Floresta | 8 | 301 | 36 | 34 | 14 | 10 | 328 | 124 |
| Javali Blindado | 5 | 136 | 23 | 23 | 10 | 8 | 116 | 44 |
| Hidra do Pântano | 19 | 532 | 70 | 66 | 25 | 18 | 1.516 | 256 |
| Cogumelo Venenoso Gigante | 16 | 268 | 54 | 51 | 19 | 16 | 644 | 110 |
| Faraó de Arenito | 27 | 700 | 95 | 89 | 33 | 23 | 2.124 | 352 |
| Escaravelho Imperial | 23 | 352 | 73 | 69 | 26 | 21 | 910 | 152 |
| Dragão Glacial | 39 | 823 | 610 | 610 | 47 | 32 | 1.872 | 468 |
| Yeti Glacial | 34 | 484 | 103 | 97 | 36 | 28 | 1.328 | 218 |
| Rei dos Mortos | 36 | 889 | 123 | 115 | 42 | 30 | 2.808 | 460 |
| Cavaleiro Sem Cabeça | 33 | 472 | 100 | 94 | 35 | 28 | 1.290 | 212 |
| Dragão de Magma | 50 | 1.183 | 166 | 156 | 56 | 40 | 3.872 | 628 |
| Minotauro de Obsidiana | 43 | 592 | 128 | 120 | 44 | 35 | 1.670 | 272 |

- Minibosses voltam após **15 minutos**, com chance de equipamento especial de **40%** na faixa rara. Os chefões voltam após **30 minutos**. A rolagem de equipamento especial dos seis chefões tem **41% raro**, **20% épico** e **4% lendário**, totalizando **65%**. Quando o catálogo carece de uma peça válida na faixa sorteada, usa a melhor raridade compatível com o nível e a classe. O equipamento garantido dos chefões legados permanece conforme a tabela anterior.
- Cada vitória sobre um dos seis chefões da tabela concede seu material especial. A primeira vitória registrada por chefão no mundo inclui **50% de XP e ouro adicionais**. Existe rolagem independente pelas tabelas existentes para armadura, acessórios, gemas, livros de poder e consumíveis. Para minibosses e chefões, respectivamente, as chances adicionais são 16% e 22% de armadura, 14% e 20% de acessório, 32% e 55% de gema, 22% e 30% de livro e 22% e 35% de consumível. A poção de vida pequena tem 12% de chance em ambos. Essas rolagens dependem da disponibilidade de itens da fonte, do nível e da classe. Matar um chefe dentro da masmorra continua usando as regras da etapa da masmorra.
- Os chefões ganham **15% de ataque** ao atingir **30% de vida**. Seus especiais deixam um intervalo de dois turnos básicos, e os dos minibosses deixam três. Os golpes anunciados são executados na resposta seguinte disponível. Veneno, frio, maldição e proteção duram dois turnos. Frio reduz agilidade. A maldição reduz ataque físico e mágico em **18%**. Proteção de chefe multiplica defesa e resistência por **1,5**. A Hidra restaura até **10% de HP** por regeneração. A drenagem do Rei dos Mortos restaura até **7% de HP**, limitada ao dano causado. Cada um pode se curar até duas vezes por batalha.
- Inimigos móveis conservam as recargas já definidas. A escolha de um novo ponto é feita pelo servidor no momento da vitória. O personagem continua decidindo quando abrir a ficha e quando iniciar o combate.

## Exploração de masmorras · Prompt 13/24

| Masmorra | Espera após concluir | Bônus base de XP | Bônus base em ouro | Chave do baú especial |
| --- | --- | ---: | ---: | --- |
| Caverna dos Ancestrais | 15 min | 160 | 65 | Bronze |
| Gruta Venenosa | 30 min | 390 | 150 | Bronze |
| Tumba do Faraó | 30 min | 550 | 220 | Prata |
| Caverna Glacial | 45 min | 880 | 350 | Prata |
| Cripta dos Condenados | 45 min | 940 | 370 | Prata |
| Fortaleza de Magma | 60 min | 1.500 | 580 | Dourada |

A primeira conclusão acrescenta 50% ao bônus de XP e ouro. A espera usa a hora do servidor e é calculada por masmorra, separadamente da recarga de chefões de mundo. Desistência e derrota aplicam cinco minutos. A experiência de cada luta usa a tabela do monstro e a fórmula de progressão existente. Cada chefe de masmorra usa o material especial e a tabela de equipamento do Prompt 12.

O baú comum concede `8 + 2 × nível recomendado` em ouro, uma poção de vida pequena em 55% dos casos ou uma poção de mana pequena em 45%, e um fragmento de ferro. As três masmorras de nível 30 ou superior entregam dois fragmentos. O baú especial tenta conceder equipamento compatível em 60% das aberturas, livro em 22% e pedra em 18%. Quando o catálogo ou a rolagem do livro não oferece um item válido, entrega uma pedra apropriada ao nível. A chance de chave após vitória é 24% para monstros comuns, 42% para elites e 100% para minibosses. Cada primeira sala também tem uma chave recolhível.

## Prompt 14/24 · Recompensas de missões

| Missão ou grupo | XP | Ouro | Itens |
| --- | ---: | ---: | --- |
| Primeiros passos | 85 | 45 | 1 Poção de Vida Menor |
| Preparando o campeão | 55 | 35 | |
| Recuperando as forças | 70 | 40 | 1 Poção de Mana |
| A arte do ferreiro | 125 | 70 | A caixa concede uma vez o custo de um aprimoramento +1 |
| Ervas medicinais | 100 | 30 | 3 Poções de Vida Menor |
| A mensagem perdida | 100 | 50 | |
| Mapa antigo | 320 | 120 | 1 livro da classe da faixa regional 20 |
| Cristais congelados | 490 | 210 | 2 Poções de Mana, mediante entrega de 3 cristais |
| O amuleto perdido | 470 | 195 | 2 Poções de Vida Menor |
| Caçadas regionais | Nível da região × 18 | Nível da região × 6 | 2 Poções de Vida Menor |
| Chefões e minibosses | Nível do desafio × 27 | Nível do desafio × 10 | 2 Poções de Mana para chefões e 2 de Vida Menor para minibosses |
| Conclusão de masmorra | 55% do bônus-base, arredondado para cima | 60% do bônus-base, arredondado para cima | 1 chave do tipo da masmorra |

As diárias do Vale variam de 42 a 130 XP e de 20 a 60 ouro. Visitas regionais concedem nível da área × 8 em XP e × 3 em ouro. Cada missão de coleta regional exige três coletas no ponto da região e concede nível da área × 12 em XP e × 4 em ouro. A rotação é diária às 00h UTC. A fórmula de nível do campeão permanece a do documento de design.

## Prompt 16/24 · Curvas em uso

Os números dos Prompts 11 e 12 neste documento registram o estado daquelas etapas. Os valores vigentes estão em `shared/combat-balance.ts` e no [relatório com a comparação ponto a ponto](PROMPT_16_RELATORIO.md).

| Categoria | Vida | Ataque | Defesa |
| --- | ---: | ---: | ---: |
| Comum | 1,00× | 1,00× | 1,00× |
| Raro | 1,25× | 1,10× | 1,05× |
| Elite | 1,80× | 1,20× | 1,15× |
| Miniboss | 2,50× | 1,35× | 1,25× |
| Chefão regional | 4,00× | 1,60× | 1,35× |
| Chefão final de masmorra avançada | 5,00× | 1,70× | 1,40× |

No Vale, miniboss e chefão usam o perfil introdutório. Raros ganham um nível e elites dois, com a categoria aplicada uma vez. Os limites de acerto são 65% a 99%, crítico de 50%, e a Fúria usa 3,8× antes dos graus. Os tempos de reaparecimento de ervas, madeira, minérios comuns e cristais são, respectivamente, dois, três, cinco e oito minutos.

## Prompt 19/24 · Economia e experiência recebida

Os parâmetros compartilhados de economia ficam em `shared/economy.ts`. A fórmula de nível, o teto 50 e os atributos e ações da matriz do Prompt 16 permanecem válidos.

| Ajuste | Regra |
| --- | --- |
| Suprimentos | Poção de vida pequena 10, mana pequena 12 e antídoto 16 ouro. A revenda paga 40% do preço de compra, arredondado para baixo. |
| Equipamento | Desconto de 15% para compras de peças até o nível 3. Revenda limitada a 50% do preço atual de compra e ao valor da instância. |
| Forja | +1 a +5 custam 60, 180, 420, 900 e 1.800 ouro. Encaixar uma pedra custa 85 ouro. Os requisitos de materiais permanecem. |
| Hospedaria | Vale gratuito. Outras regiões cobram 3 ouro por faixa de 10 níveis recomendados até 15, limitados ao saldo. Uma ação recupera HP e MP completos. |
| Ouro de vitórias | Bônus de 20% nas vitórias de iniciantes contra inimigos comuns até nível 5. Inimigos muito abaixo rendem gradualmente menos, com piso de 50% da base. |
| XP por inimigo | Diferença de até três níveis mantém a base. Abaixo disso, desconto de 8,5 pontos percentuais por nível de diferença excedente, com piso de 12% da base. Acima da faixa, bônus de 12% limitado a 38% do XP do próximo nível por inimigo. |
| Missões e masmorras | A primeira missão principal rende 50 ouro. A conclusão de masmorras exploráveis rende 10% mais ouro, com o bônus original da primeira conclusão. |
| Raridades | Comum 60%, incomum 25%, raro 10%, épico 4% e lendário 1% no sorteio básico. O sorteio regional de chefão usa 74% raro, 22% épico e 4% lendário. Tabelas especiais continuam ligadas às suas fontes. |
