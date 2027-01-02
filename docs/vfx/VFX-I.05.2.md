# TRIBO VFX-I.05.2 — Técnicas restantes do Mago

A branch `feat/vfx-i05-2-efeitos-restantes` parte da `main` no commit `a25445f990c699fc8d77ddd2efa9db3eef2948a3`, que incorporou o PR #82 e a sincronização de HP da VFX-I.04. O primeiro commit de implementação é `ff4472c`.

## Auditoria do Studio

O manifesto, a árvore de arquivos e o histórico de `studio-effects` foram conferidos no snapshot `61149c97e2f1bd77b0b7c4489407a5ba8d134ba5`. O manifesto marcou quatro versões V1 como aprovadas e aptas para integração. Os 12 arquivos originais conferem com os objetos da árvore e com os quatro commits de publicação. Cada entrada registra os IDs, os caminhos originais, os identificadores dos arquivos e a lista vazia de dependências.

| Habilidade | Versão | Commit de origem |
| --- | --- | --- |
| Lança de Gelo | V1 | `eca4425f58f043078386716cdd42e4f0ffa057b3` |
| Raio Elétrico | V1 | `2fabcb3524a636b0744a631adc042cbf88d1ee28` |
| Meteoro | V1 | `a0c127c8c028b1ca211e730ec0d4b9256b7796a7` |
| Drenagem de Vida | V1 | `95fd002676ce84f5791ca9777988db7d2f1806ff` |

**Pendências.** O Ataque básico do Mago (`mago:attack`) e o Corte Duplo (`guerreiro:corte_duplo`) seguem com o visual clássico. O manifesto e o histórico dos caminhos de exportação não têm versão aprovada para esses IDs. O Studio também publicou versões posteriores de efeitos que já estavam integrados. Esta etapa preserva as versões dos 30 efeitos anteriores.

## Integração e sincronização

`client/battle-vfx/studio-mage.ts` usa os mesmos pontos de ancoragem, o mesmo relógio e a mesma camada de apresentação dos efeitos anteriores. A Lança de Gelo usa o disparo e a fragmentação originais. O Raio Elétrico e o Meteoro recebem o alvo único autorizado pelo servidor. Chuva de Meteoros continua com seu vínculo e plano de impactos próprios.

Para a Drenagem de Vida, `client/main.ts` busca o índice da recuperação real no feedback do turno. O export usa os contatos da sua configuração, com dano em **735 ms** e recuperação em **1.655 ms** no relógio do efeito. O número e a barra do inimigo mudam no primeiro contato. Quando o servidor autoriza recuperação, a energia retorna ao conjurador e a barra dele sobe na chegada. A apresentação da VFX-I.04 deduplica os dois índices. Na saída antecipada da animação, o fluxo geral entrega os eventos pendentes e reconcilia os medidores. O caminho clássico continua disponível em movimento reduzido.

## Prévia local

Use Node.js 24 e execute `npm ci` na pasta do jogo. Inicie um dos ambientes locais abaixo.

| Campeões | Comando | Arena |
| --- | --- | --- |
| Mago e Maga | `npm run preview:mago` | [Abrir no mesmo computador](http://127.0.0.1:45323/laboratorio) |
| Guerreiro e Guerreira | `npm run preview:guerreiro` | [Abrir no mesmo computador](http://127.0.0.1:45326/laboratorio) |
| Arqueiro e Arqueira | `npm run preview:arqueiro` | [Abrir no mesmo computador](http://127.0.0.1:45327/laboratorio) |

Em **Cenários de teste**, os conjuntos de habilidades cobrem o catálogo das três classes, dentro do limite normal de quatro habilidades ativas. Escolha o campeão, a arma e o encontro. **Reiniciar batalha** recupera mana e preenche a Fúria. Para testar Drenagem de Vida, selecione o conjunto com as quatro novas técnicas e marque **Iniciar com metade da vida**. O servidor de teste usa SQLite temporário, separado da produção.
