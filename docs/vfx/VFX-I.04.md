# TRIBO VFX-I.04 — Sincronização de impactos e efeitos do Arqueiro

## Correção prioritária

Em `animateTurn`, a aplicação do HP durante a animação dependia de `studioPresented`. O visual clássico exibia o número no impacto, mas o HP só mudava quando a interface era remontada após a resposta do inimigo. A Fúria clássica usava um cálculo visual separado que somava os resultados e distribuía o HP ao longo da animação.

A apresentação agora consome cada índice de feedback do servidor uma vez. O contato atualiza HP, MP ou escudo, mostra o número e aciona o som e a reação no mesmo quadro. Flechas clássicas aplicam o feedback na chegada de cada projétil. A Fúria clássica usa o contato definido na animação. A resposta dos inimigos começa após a conclusão dos visuais de ataque e dos efeitos confirmados. Ela respeita a lista do servidor e descarta visualmente um atacante que já chegou a zero HP. O fim do turno reconcilia os medidores com o estado confirmado.

O servidor também identifica a fase de resposta, os estados aplicados e o saldo de turnos de guarda quando há contato. As fórmulas de dano, absorção, custo, mana e chance permanecem as existentes. Em PvP, a guarda do adversário usa o resultado confirmado e os ataques e curas são direcionados ao campeão correto. Na cooperação, a apresentação encontra o medidor do aliado que recebeu o resultado.

- `client/main.ts`, `client/battle-vfx/turn-presentation.ts`, `client/physical-attacks.ts`, `client/spell-effects.ts` e `client/fury-effects.ts` organizam os contatos, os medidores e as animações.
- `server/rules.ts`, `server/social-combat.ts` e `shared/adventure.ts` expõem os eventos e estados calculados pelo servidor.
- `tests/battle-impact.test.ts` e `tests/battle-impact-browser.test.ts` cobrem idempotência, ordem dos disparos, vida antes do contra-ataque, inimigo derrotado, escudo, área e cancelamento.

Os testes direcionados da correção passaram no servidor e no Chromium, em tela de PC e emulação Android. A sequência no navegador foi exercitada com Chuva de Flechas clássica, Chuva de Meteoros do Studio e Espada da Justiça clássica.


## Efeitos do Arqueiro e da Arqueira

A integração seguiu os onze vínculos aprovados no manifesto. Os 33 arquivos originais de código, configuração e metadados conferem byte a byte com o snapshot `8469d5dab49ecfa78ac2f4b2144190cda62e5b5c` de `studio-effects`.

| Efeito | Versão | Commit de origem |
| --- | --- | --- |
| Ataque | V1 | `354f9fd798b1c27b5df2cac133bccaf60184567c` |
| Chuva de Flechas | V1 | `aa634d83635eca5f68f1ca7186c5e2668c531584` |
| Disparo Fatal | V1 | `1ceaa07b9e5692cca7a1863c7e5b27ebd9a0e2ac` |
| Flecha Congelante | V1 | `073596ebd06b7e88110b960e4e70d15bc5d495da` |
| Flecha Flamejante | V1 | `a9aae05bab2765ba0cfe847e2e10cd4411860d85` |
| Flecha Venenosa | V2 | `2928fb830c723313c13e6bd3977b36a1af164efc` |
| Chuva Mortal | V2 | `24f0c054bce6d5f04892a1c6685a88e14f0feedc` |
| Ativação da Fúria | V2 | `8469d5dab49ecfa78ac2f4b2144190cda62e5b5c` |
| Tiro Duplo | V2 | `9e2bed577ef9c15f2c6aad0a8bfb161071bf066b` |
| Tiro Perfurante | V2 | `f8f828d9077bf5e9db71e25d96ac3631bc6d002f` |
| Tiro Preciso | V2 | `d8369e7858f8fe3d8a376770bd9f29b23b5e1437` |

O adaptador `client/battle-vfx/studio-archer.ts` usa os tempos de voo dos disparos e as chegadas por alvo que os exports retornam. Tiro Duplo e Chuva de Flechas associam os resultados individuais ao disparo correspondente. Se um disparo derrota o alvo, os disparos visuais restantes do export preservam a coreografia sem gerar outro resultado de combate. Chuva Mortal associa cada inimigo ao primeiro contato autorizado da chuva, enquanto as flechas de preenchimento fazem parte da animação. A ativação de Fúria é uma cena anterior, sem contato com os inimigos.

O adaptador ancora os disparos na pose existente e escolhe o tratamento de arco ou besta pelo item equipado. As poses de arco atuais têm o equipamento incorporado à arte. A besta preserva o sprite disponível e usa a trajetória de virote do export. A mira para o alto na Chuva Mortal é reproduzida pelo efeito. Quadros corporais específicos para a mira elevada e as variantes de besta ficam para uma revisão de arte.

## Prévia local

Com Node.js 24 e npm, execute na pasta do jogo.

```powershell
npm ci
npm run preview:arqueiro
```

Abra [a arena local do Arqueiro](http://127.0.0.1:45327/laboratorio) e use **Cenários de teste** para alternar Arqueiro e Arqueira, selecionar arco ou besta, trocar o conjunto de habilidades e reiniciar a luta. O encontro com um alvo ferido ajuda a verificar a derrota no impacto. A opção **Visual anterior** compara a apresentação clássica. A prévia usa um banco temporário local.

## Verificação final

- `npm run check` e `npm run build` concluíram com sucesso. A build manteve o aviso de tamanho do pacote do mundo.
- A suíte `npm test` passou em **193 testes**, incluindo cooperação, duelo, chefes, guarda, habilidades de área e Fúria. Outros 55 cenários condicionais ficaram desativados nessa execução.
- Quatro testes de navegador passaram nas prévias locais. Eles verificaram os três impactos clássicos de Chuva de Flechas, o HP de cada alvo da Chuva de Meteoros, cancelamento com movimento reduzido, Espada da Justiça clássica e a integração dos onze exports do Arqueiro.
- Um teste de duelo passou com duas sessões de navegador ligadas ao mesmo servidor local. A barra no cliente que recebeu o golpe e a barra do adversário no cliente atacante refletiram o mesmo dano autorizado enquanto o número estava visível.
- Os testes de navegador usaram Chromium em perfil de PC e emulação de Pixel 7, em orientação vertical e horizontal. A validação em Android físico e a aprovação artística ficam para revisão.

A branch `fix/vfx-i04-impact-sync` inclui a VFX-I.03 do [PR #81](https://github.com/ErickjrMartins/TRIBO-/pull/81). A sincronização está no commit `a55efbb` e os onze efeitos do Arqueiro no commit `aa56dc6`. A revisão segue no [PR #82](https://github.com/ErickjrMartins/TRIBO-/pull/82).
