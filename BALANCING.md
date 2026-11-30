# Balanceamento

XP por nível = floor(100 × nível ^ 1,5), com excedente e teto 50.
Dano = max(1, round(poder × multiplicador × 100 / (100 + mitigação) × variação)).
Poder físico usa ATK e mitigação DEF, magia usa MAG e RES. Variação de 0,90 a 1,10, crítico de 1,5× com chance máxima de 50%, defesa de 0,5×.
Valores editáveis em shared/game.ts. Ouro vem das batalhas. Compras pertencem a etapas futuras.
