# Balanceamento

XP por nível = floor(100 × nível ^ 1,5), com excedente e teto 50.
Dano = max(1, round(poder × multiplicador × 100 / (100 + mitigação) × variação)).
Poder físico usa ATK e mitigação DEF, magia usa MAG e RES. Variação de 0,90 a 1,10, crítico de 1,5× com chance máxima de 50%, defesa de 0,5×.
Valores editáveis em shared/game.ts. Ouro vem das batalhas. Compras pertencem a etapas futuras.

## Aprimoramento de habilidades

O personagem começa com um ponto e ganha mais um por bloco de cinco níveis. As habilidades continuam disponíveis nos níveis 1, 5 e 10. Os dois ramos avançados exigem pelo menos um grau na habilidade inicial. Cada grau custa um ponto e adiciona 10% ao multiplicador de dano da habilidade, até três graus. O custo de mana permanece igual.

## Especiais de Fúria

Espada da Justiça, Chuva Mortal e Ira dos Deuses gastam 100 pontos de Fúria e 0 MP. O multiplicador base é 4,5 e cada inimigo vivo recebe sua própria rolagem de acerto e crítico. Os graus existentes do especial do mago continuam aplicados.

Ira dos Deuses tem 35% de chance de incendiar cada alvo atingido que sobreviver. A queimadura causa 5% do poder mágico no momento da aplicação, arredondado para o inteiro mais próximo com mínimo de 1. O alvo sofre dano antes de reagir nos três turnos seguintes. Uma nova aplicação renova a duração. Os valores estão em `shared/game.ts`.

## Conteúdo da segunda etapa

Cada vitória rende um material ligado ao inimigo. Os valores de XP e ouro dos inimigos e as chances de equipamentos se mantêm. O mercador vende poções por 12 moedas. A primeira missão dá 150 XP, 100 de ouro e três poções. A Cripta do Freixo dá 120 XP e 100 de ouro adicionais na última etapa.
