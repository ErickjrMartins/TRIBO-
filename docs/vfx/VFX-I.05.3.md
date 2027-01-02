# TRIBO VFX-I.05.3 — Sincronização das versões aprovadas

## Base e auditoria

A branch `feat/vfx-i05-3-sincronizacao-studio` parte da `main` em `00022feccb97acd4dcb889a3730dab9d0683b07d`, commit que incorporou o PR #83. A base contém a sincronização de HP do PR #82 e as demais integrações.

A comparação de `client/battle-vfx/manifest.json` com `effects/manifest.json` da branch `studio-effects`, no snapshot `30fe4592ee80b10d394f19c8cea1ee81c276c4b8`, encontrou **três versões substituídas e dois efeitos novos**. As 31 integrações restantes já correspondiam à versão aprovada do Studio. Os 15 arquivos importados têm os mesmos hashes Git da árvore do snapshot e dos respectivos commits de origem. As dependências dos cinco exports estão vazias.

| Habilidade e fase | Export | Versão anterior | Versão integrada | Commit de origem |
| --- | --- | --- | --- | --- |
| `mago:bola_fogo` · execução | Bola de Fogo | V1 | V3 | `5533d0a48d895bc90e0445d4ae75944fe95928b7` |
| `mago:explosao_arcana` · execução | Ira dos Deuses | V1 | V2 | `61149c97e2f1bd77b0b7c4489407a5ba8d134ba5` |
| `arqueiro:special` · ativação | `arqueiro:special@activation` | V2 | V3 | `0f498dc94830f63853d0b397b9f58acead4e7074` |
| `mago:attack` · execução | Ataque básico do Mago | Clássica | V1 | `a10a0e532c140f2d451fe0e6d03a0cb9c93d466c` |
| `guerreiro:corte_duplo` · execução | Corte Duplo | Clássica | V1 | `30fe4592ee80b10d394f19c8cea1ee81c276c4b8` |

O jogo tem **36 efeitos ativos**, com 14 do Mago, 11 do Guerreiro e 11 do Arqueiro. As três versões substituídas continuam no repositório, com status `historical` e os arquivos originais preservados. **Pendências de integração entre os 36 efeitos aprovados: nenhuma.**

## Combate e adaptação

- **Bola de Fogo V3 e Ataque básico do Mago V1** entregam o resultado autorizado na chegada do projétil, coeso com a animação e o retorno à pose.
- **Ira dos Deuses V2** entrega um resultado por alvo no primeiro contato do plano original `wrathPlan`. O impacto global e as quedas adicionais da animação ficam como efeitos visuais. A ativação de Fúria do Mago mantém seu próprio vínculo.
- **Ativação da Fúria do Arqueiro V3** troca somente a animação que precede Chuva Mortal. O dano de Chuva Mortal continua vindo do contato correspondente a cada resultado autorizado.
- **Corte Duplo V1** usa os contatos do export em 835 e 1.090 ms, a aproximação e o retorno. Um segundo movimento pode aparecer mesmo quando a derrota do inimigo deixa apenas um resultado autorizado. O adaptador usa os quadros corporais disponíveis com a espada inicial. Para outros equipamentos, usa a aproximação do efeito com o sprite existente e a família visual da arma equipada.

Os adaptadores passam os índices de feedback à apresentação da VFX-I.04. Ela atualiza HP e número no mesmo contato, deduplica os índices e inicia a resposta após o ataque. Os cálculos de dano, Fúria, estatísticas, progressão e economia continuam no servidor com o mesmo código da base.

## Procedimento de sincronização individual

1. Fixe o SHA de `studio-effects`. Confira a habilidade, a fase, o ID do export, o estado **Aprovado**, a versão mais recente aprovada e as dependências no manifesto. Verifique o commit que publicou essa versão.
2. Importe `effect.ts`, `config.json` e `metadata.json` para `client/battle-vfx/studio/<efeito>/vNNN/`. Use os arquivos brutos do SHA fixado. Confira o resultado de `git hash-object` com o identificador na árvore do Studio. Inclua dependências legítimas localmente quando o manifesto exigir.
3. Adicione uma entrada `integrated` ao manifesto do jogo com habilidade, fase, ID, versão, commit, snapshot, caminhos, hashes e dependências. Em uma substituição, grave `previousVersion` e troque o status anterior para `historical`, conservando a pasta e os arquivos. Mantenha um único vínculo ativo por habilidade e fase.
4. Reaproveite o adaptador da classe e confirme a origem dos contatos do export. Para projéteis e sequências, valide cada índice de feedback. Para área, valide as coordenadas e os instantes por alvo. Para ativações, confira que a fase visual não entrega impactos. Rode TypeScript, build e testes de registro, sincronização, cancelamento e regressão.
5. Para restaurar individualmente, faça a troca inversa do status no manifesto, atualize a expectativa de versão nos testes e gere uma nova build. Preserve os arquivos e hashes das duas versões. Os adaptadores carregam módulos do próprio build durante a batalha.

## Prévia local

Use Node.js 24. Extraia o ZIP ou abra a pasta do repositório e rode `npm ci`. Em seguida, use um comando por terminal.

| Campeão | Comando | Arena local |
| --- | --- | --- |
| Mago e Maga | `npm run preview:mago` | [Abrir no mesmo computador](http://127.0.0.1:45323/laboratorio) |
| Guerreiro e Guerreira | `npm run preview:guerreiro` | [Abrir no mesmo computador](http://127.0.0.1:45326/laboratorio) |
| Arqueiro e Arqueira | `npm run preview:arqueiro` | [Abrir no mesmo computador](http://127.0.0.1:45327/laboratorio) |

Use **Cenários de teste** para escolher o campeão, o equipamento e a formação. Reiniciar a arena repõe mana e deixa a Fúria cheia. Para Corte Duplo, selecione o conjunto que inclui a habilidade. O cenário com um alvo ferido permite verificar a interrupção após um golpe letal. **Visual anterior** seleciona os efeitos clássicos. O laboratório usa SQLite temporário local.

## Verificação

- TypeScript e build passaram no Node.js 24. O aviso de tamanho do pacote do mapa continua na build.
- Os 12 testes direcionados passaram. Eles conferem os bytes das 39 versões locais, a seleção das versões ativas, o histórico restaurável, os dois contatos do Corte Duplo, o caso com um único resultado letal e as chegadas por alvo da Ira.
- O cenário de navegador da VFX-I.05.3 confirmou os cinco exports em Chromium para PC e Pixel 7 emulado, em orientação vertical e horizontal. As verificações leram os medidores no quadro do número, conferiram o resultado do servidor por alvo e verificaram que a resposta só começa após os contatos.
- A validação em Android físico fica pendente da revisão em aparelho real.

Implementação `85b4064b9106f2302131ebf3378cd5b7fe566669`. [Commits da branch](https://github.com/ErickjrMartins/TRIBO-/commits/feat/vfx-i05-3-sincronizacao-studio)
