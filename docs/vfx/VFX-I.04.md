# TRIBO VFX-I.04 — Sincronização de impactos e efeitos do Arqueiro

## Correção prioritária

Em `animateTurn`, a aplicação do HP durante a animação dependia de `studioPresented`. O visual clássico exibia o número no impacto, mas o HP só mudava quando a interface era remontada após a resposta do inimigo. A Fúria clássica usava um cálculo visual separado que somava os resultados e distribuía o HP ao longo da animação.

A apresentação agora consome cada índice de feedback do servidor uma vez. O contato atualiza HP, MP ou escudo, mostra o número e aciona o som e a reação no mesmo quadro. Flechas clássicas aplicam o feedback na chegada de cada projétil. A Fúria clássica usa o contato definido na animação. A resposta dos inimigos começa após a conclusão dos visuais de ataque e dos efeitos confirmados. Ela respeita a lista do servidor e descarta visualmente um atacante que já chegou a zero HP. O fim do turno reconcilia os medidores com o estado confirmado.

O servidor também identifica a fase de resposta, os estados aplicados e o saldo de turnos de guarda quando há contato. As fórmulas de dano, absorção, custo, mana e chance permanecem as existentes. Em PvP, a guarda do adversário usa o resultado confirmado e os ataques e curas são direcionados ao campeão correto. Na cooperação, a apresentação encontra o medidor do aliado que recebeu o resultado.

- `client/main.ts`, `client/battle-vfx/turn-presentation.ts`, `client/physical-attacks.ts`, `client/spell-effects.ts` e `client/fury-effects.ts` organizam os contatos, os medidores e as animações.
- `server/rules.ts`, `server/social-combat.ts` e `shared/adventure.ts` expõem os eventos e estados calculados pelo servidor.
- `tests/battle-impact.test.ts` e `tests/battle-impact-browser.test.ts` cobrem idempotência, ordem dos disparos, vida antes do contra-ataque, inimigo derrotado, escudo, área e cancelamento.

Os testes direcionados da correção passaram no servidor e no Chromium, em tela de PC e emulação Android. A sequência no navegador foi exercitada com Chuva de Flechas clássica, Chuva de Meteoros do Studio e Espada da Justiça clássica.
