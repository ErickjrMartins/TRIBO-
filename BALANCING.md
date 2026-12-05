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
