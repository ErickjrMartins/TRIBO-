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

## Comparação visual e desempenho

A comparação mostra a fragmentação da lança, a descarga individual, a explosão do Meteoro e a transferência da Drenagem. Os quadros do Studio foram renderizados com o arquivo original e o mesmo tipo de encontro. O enquadramento e a interface das duas arenas têm pequenas diferenças. [Comparação lado a lado](VFX-I.05.2-comparacao.jpg)

| Efeito | Perfil | FPS aproximados | Buffers Canvas (RGBA) |
| --- | --- | ---: | ---: |
| Lança de Gelo | Pixel 7 vertical emulado | 26 | 20,8 MiB |
| Raio Elétrico | Pixel 7 horizontal emulado | 54 | 18,7 MiB |
| Meteoro | Chromium em PC | 36 | 22,2 MiB |
| Drenagem de Vida | Chromium em PC | 53 | 22,2 MiB |

A amostra usa o relógio de quadros do navegador durante cenas com quatro inimigos. A tabela conta as superfícies do efeito. O uso total de memória e o desempenho em Android físico dependem de uma medição no aparelho.

## Arquivos e verificação

- `client/battle-vfx/manifest.json` e `studio/mago-*/v001/` registram e armazenam as quatro versões.
- `client/battle-vfx/studio-mage.ts` e `client/main.ts` ligam os contatos originais ao fluxo confirmado da VFX-I.04.
- `scripts/preview-mage-area.ts` e `scripts/preview-mage-area.html` disponibilizam as técnicas restantes e a opção de começar ferido em um banco isolado.
- `tests/mage-remaining.test.ts`, `tests/mage-remaining-browser.test.ts`, `tests/battle-vfx.test.ts` e `tests/multiplayer.test.ts` exercitam a integridade dos 34 exports, o contato individual, a ausência de cura sem autorização, o cancelamento e a entrega de dano e cura na cooperação e no duelo.

A verificação TypeScript e a build passaram. A build mantém o aviso de tamanho do pacote do mapa. A primeira execução completa de `npm test` passou com 193 testes e 56 cenários condicionais ignorados. Na execução paralela seguinte, três cenários de multiplayer atingiram o limite de inicialização do servidor. A repetição direcionada passou nos 13 testes, incluindo os cenários de multiplayer antigos e o novo de Drenagem.

Os dois testes de navegador das novas magias passaram em Chromium. Os cenários cobriram PC, emulação de Pixel 7 nos dois formatos, quatro cajados, alvo único em grupo, dano antes da resposta, cura na chegada, movimento reduzido e cancelamento. Os nove efeitos anteriores do Mago, o redimensionamento e o fallback passaram na regressão. Os dez efeitos do Guerreiro e a coexistência das duas auras passaram na repetição dedicada. Os onze efeitos do Arqueiro passaram na verificação de contatos em arco, besta, disparos múltiplos e Fúria. As regressões de navegador cobriram os 30 efeitos anteriores.

As regras compartilhadas e o servidor permanecem byte a byte iguais à revisão da `main` usada como base. O escopo está aberto para revisão visual. [PR #83](https://github.com/ErickjrMartins/TRIBO-/pull/83) · [Commits da branch](https://github.com/ErickjrMartins/TRIBO-/commits/feat/vfx-i05-2-efeitos-restantes)
