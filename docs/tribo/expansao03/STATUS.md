# TRIBO · acompanhamento permanente da Expansão 03

**18/12/2026 · Design revisado pelo proprietário e equipamento unificado implementado para revisão.** A substituição permanente e a navegação da loja estão nesta atualização. A galeria, a fabricação de skins e o catálogo comercial seguem as etapas previstas. A Etapa 04 aguarda autorização.

[Relatório completo](AUDITORIA.md) · [Mapa dos 95 IDs](MAPA.csv) · [Simulação e retorno](MIGRACAO.md) · [Contratos v1](CONTRATOS.md) · [Capturas](BASELINE.jpg) · [Design recebido](GAME_DESIGN_EXPANSAO03.md) · [Continuidade](CONTRATO_CONTINUIDADE.md)

## Etapa 01 · auditoria e migração segura

| Referência | Registro |
|---|---|
| Projeto | `ErickjrMartins/TRIBO-` · 1.0.0-rc.4 · mapa v4 |
| Base verificada | `main` em `235aa1bdefa23526592e40c78c180646d6b59ce2`, integração da Expansão 02 |
| Branch isolada | `audit/exp03-etapa-01` |
| Commit técnico | `13d7b03994d45e04774cfcd88d21fa89405ba2d5`. Este registro é versionado no commit seguinte. |
| Escopo | Inspeção do código e dos seis documentos do ZIP, mapa, simulação offline, contratos, testes e evidência visual. Nenhum arquivo de jogo existente editado. |
| Dados | `exp03-vestuario-v1` reservado. Migrações aplicadas pela expansão: zero. Flags instaladas: zero. Créditos e débitos: zero. Nenhuma operação em produção. |
| Próxima etapa possível | 02, artefatos, atributos, inventário e drops. Aguardar instrução expressa e o pacote correspondente. Não há autorização implícita para converter acervos. |

### Entrega e decisões

1. [Auditoria](AUDITORIA.md) documenta schemas, autenticação, versões, caminhos de concessão e consumo, UI, sprites e divergências de design. [Mapa](MAPA.csv) cobre 80 peças de conjunto, 8 avulsas e 7 de saque. O inventário real está em `characters.state`, com referências de equipagem e recuperação. Proteger armas, escudos, grimórios, acessórios, consumíveis e demais pilhas.
2. [Plano](MIGRACAO.md) e [ferramenta](../../../tools/expansao03/auditoria.ts) permitem contar posses em um recorte sem gravação. A proposta C1 de reposição equivalente por instância está **pendente nas 95 linhas**. Conservar todas as cópias até aprovação de regras, contrapartidas, backup e ensaio de restauração. Não há artefato criado ou compensação emitida.
3. [Contratos v1](CONTRATOS.md) distinguem definição e instância, slots, atributos e raridade, carteira e ledger, variantes, receitas, drops, pedidos, concessões, arte, flags e logs. O saldo em ouro já existe. Cristais da forja são materiais. Não foi identificada carteira premium implementada. Manter o backend autoritativo e exigir transação durável para operações futuras.
4. Preservar dano físico do arqueiro, fórmula de XP, raridades ativas e sistema de 12 posições. O piloto anterior cobre uma projeção restrita. Manter os sprites originais. [Evidência visual](BASELINE.jpg) mostra ficha e mapa, espera e ataque, guerreira e combate em tela pequena.
5. Arquivos acrescentados nesta pasta: este registro, relatório, contratos, plano, CSV, captura e os dois documentos de referência recebidos. Fora dela, apenas a ferramenta offline e seus [testes](../../../tests/expansao03-auditoria.test.ts). Para voltar à base, fechar a revisão ou reverter os commits da etapa, sem restaurar dados. Sem alteração de pacote Windows ou deploy.

### Verificação em Linux, Node 24.22.3 e Chromium

| Comando ou cenário | Resultado observado |
|---|---|
| `unzip -t` no anexo | 6 de 6 arquivos íntegros e lidos. |
| `npm ci --cache /workspace/work/tribo/npm-cache --no-audit --no-fund` | 144 pacotes instalados. A tentativa inicial de usar o cache padrão falhou por acesso ao diretório. Usado cache de trabalho, lockfile intacto. |
| `npm run check` | Passou antes e depois da inclusão dos testes de auditoria. |
| `npm test` na base, antes dos testes novos | 193 cenários, 151 aprovados, 42 opcionais pulados, zero falhas. Inclui concorrência e restauração pela API, progressão, economia, inventário e multiplayer local. |
| `node --import tsx --test tests/expansao03-auditoria.test.ts` | 3 de 3 aprovados. Mapa, repetição, recuperação, limite da mochila, saves antigos, duplicatas e casos sem correspondência. |
| `npm run build` | Passou. Aviso do Vite para chunk acima de 500 kB. `world` com cerca de 1.230 kB minificado. |
| Chromium, comandos abaixo | 4 de 4 cenários opcionais executados separadamente. Outros 38 não executados. Laboratório com 243 composições, equipar/retirar/reequipar, concorrência, nova sessão, presença, mapa, ataque e Fúria. Escala e apoio dos seis campeões, mochila em 11 tamanhos, chat e arena. |
| Revisão visual | Conferidas capturas do laboratório, mapa, ficha, espera, ataque e arena móvel. A ficha e o combate mantêm a arte original. Sem sobreposição nova identificada nas cenas conferidas. Sem validação em aparelho físico. |
| CLI de auditoria | CSV regenerado sem diferenças. Save inicial válido retornou 0. Opção de escrita rejeitada com código 1. Snapshot com atividade retornou 2. Duas execuções do primeiro recorte produziram saída idêntica. |

Para reproduzir os testes de navegador, iniciar `TRIBO_DB="$PWD/data/exp03-teste.sqlite" TRIBO_MULTIPLAYER=1 npm run dev` na raiz **com arquivo novo e descartável**, sem variáveis de conexão remota. Em outro terminal na mesma raiz, usar o mesmo banco. Os testes de navegador gravam contas fictícias e preparam cenas nesse banco. O simulador não grava.

```sh
export CHROMIUM_PATH=/usr/bin/chromium
export TRIBO_PAPER_DOLL_URL=http://localhost:5173 TRIBO_FINAL_URL=http://localhost:5173
export TRIBO_PAPER_DOLL_DB="$PWD/data/exp03-teste.sqlite" TRIBO_FINAL_DB="$PWD/data/exp03-teste.sqlite"
node --import tsx --test tests/paper-doll-browser.test.ts
node --import tsx --test --test-name-pattern='escala e apoio|mapa, mochila' tests/final-audit-browser.test.ts
```

### Contagens e limites

O primeiro recorte SQLite descartável continha duas contas, uma com quatro peças raras de aço equipadas e outra sem roupas. Depois dos testes de resolução, a cópia local final tinha quatro contas. Aplicando o exemplo de [migração](MIGRACAO.md) por ordem de dono:

| Linha local | Revisão | Roupas equipadas | Na mochila / recuperação | Outros equipamentos protegidos | Alerta |
|---|---:|---|---|---:|---|
| 1 | 19 | 0 | 0 / 0 | 2 | Atividade em curso |
| 2 | 27 | 4 raras | 0 / 0 | 3 | Atividade em curso |
| 3 | 5 | 0 | 0 / 0 | 1 | Atividade em curso |
| 4 | 0 | 0 | 0 / 0 | 2 | Nenhum |

No teste sintético separado, o primeiro jogador tinha 1 peça rara equipada, 39 incomuns na mochila e 1 lendária em recuperação. A pilha de poções completou 40/40 espaços. O segundo tinha 1 incomum sem data. Total de 42 roupas preservadas. **Nenhum total é uma estimativa da produção.**

### Checklist de aceite e decisões abertas

- [x] Identificar a base e verificar escopo, schemas, referências, fórmulas, versões e funcionalidades atuais.
- [x] Entregar mapa de referência, contagem por personagem e raridade em dados de teste, simulação reproduzível, plano reversível e contratos v1.
- [x] Registrar testes, build, verificação visual, riscos e ausência de alterações destrutivas.
- [ ] Revisão do proprietário sobre equivalência por ID, proteção de melhorias e gemas, política de capacidade e convivência de anéis/amuletos com os oito slots propostos.
- [ ] Definir futuramente escopo de posse de variantes, limite de bônus de skins, relação entre moeda premium proposta e Cristais do design original e plataforma comercial. Nenhuma decisão comercial aplicada.
- [ ] Antes de qualquer migração autorizada, obter cópia segura, conferir contagens reais, homologar PostgreSQL/Supabase, provar backup e restauração e reconciliar pendências. Windows nativo e Android físico não verificados nesta etapa.
- [ ] Aprovação da Etapa 01 e autorização explícita para prosseguir.

## Etapa 02 · artefatos, inventário e atributos

| Referência | Registro |
|---|---|
| Base | `main` em `50d8d39`, integração da Etapa 01 pelo PR #73. |
| Revisão | `feat/expansao-03-etapa-02` · commit técnico `4704905` · [PR #74](https://github.com/ErickjrMartins/TRIBO-/pull/74) |
| Implementação | 14 famílias, 112 definições, oito encaixes, oito raridades, 16 PNGs, dois materiais empilháveis, comparação por atributos efetivos e reaproveitamento da ficha do campeão. Consulte o [relatório da etapa](ETAPA_02.md). |
| Contrato | IDs `exp03-artefato-<família>-<grau>` e `artifact-material:<chave>`. Snapshot `artifact.version=1` dentro de `characters.state`, com posse no registro autenticado. |
| Saques | `TRIBO_ARTIFACT_DROP_RATE` de 0 a 100. Troca equivalente em quantidade de novos saques de vestuário. A configuração padrão é 0. |
| Preservação e retorno | Zero alterações de schema ou de dados de produção. Os 95 IDs do mapa C1 estão preservados. Fixar taxa em 0 interrompe os novos saques de artefatos, preservando as instâncias recebidas. |
| Próxima decisão | Homologar a progressão dos oito encaixes em conjunto, especialmente em PvP, e a persistência em PostgreSQL/Supabase antes de habilitar os saques em produção. A próxima etapa exige nova autorização. |

### Verificação da Etapa 02

| Verificação | Resultado |
|---|---|
| `unzip -t` e revisão dos PNGs | 26 entradas íntegras. 16 PNGs de 264 × 264 com canal alfa e conteúdo conferido. |
| `npm run check` | Passou. |
| `npm run build` | Passou. Aviso conhecido do chunk `world` de 1.230,26 kB minificado. |
| `npm test` | 202 cenários. 160 passaram, 42 opcionais foram pulados e nenhum falhou. Os testes dirigidos foram repetidos após o ajuste das faixas de raridade. |
| `node --import tsx --test tests/artifacts.test.ts tests/expansao03-auditoria.test.ts` | 9 passaram. Inclui API com dois donos, concorrência, requisitos, restauração SQLite, mochila cheia, recompensas e os 95 IDs da auditoria. |
| Chromium com `tests/artifacts-browser.test.ts` | 1 cenário passou em PC 1280 × 720 e celular emulado 390 × 844 e 844 × 390. Seleção por mouse e toque, nível bloqueado, troca, comparação, filtro, materiais e recarga. |
| Chromium com `tests/final-audit-browser.test.ts` | 2 cenários de regressão passaram em execuções locais. Mapa, mochila, chat e arena em 11 tamanhos, além de escala e apoio dos seis campeões. |
| Saques de chefe | Amostragem no Dragão de Magma de nível 50 usando a tabela real de vitória confirmou acesso às variantes Muito raro, Épico, Lendário, Mítico e Divino quando habilitado. |

### Checklist da etapa

- [x] Catálogo, requisitos de nível, raridade, atributos e oito encaixes universais.
- [x] Posse, encaixe e nível validados pelo servidor. Troca na mesma revisão, rejeição de conflitos e persistência após reinício.
- [x] Vestimentas anteriores permanecem equipáveis. Recompensas excedentes são preservadas na recuperação.
- [x] Substituição progressiva de novos saques de vestuário, com XP, ouro e quantidade preservados.
- [ ] Aceite do proprietário e homologação em PostgreSQL/Supabase e aparelhos físicos.
- [ ] Decisão específica sobre conversão de acervos C1 e sobre o percentual de ativação em produção.

## Etapa 03 · fusão de artefatos

| Referência | Registro |
|---|---|
| Base | `main` em `50d8d39` com a Etapa 02 do [PR #74](https://github.com/ErickjrMartins/TRIBO-/pull/74) até `0adeb37`. |
| Revisão | `feat/expansao-03-etapa-03` · commit técnico `4101fbf` · [PR #75](https://github.com/ErickjrMartins/TRIBO-/pull/75). |
| Entrega | Elara, 70 evoluções de I a VI, dois híbridos, prévia, comparação, proteções, confirmação, animação e histórico. [Relatório da etapa](ETAPA_03.md) |
| Dados e versão | `fusionHistory`, `runeCoins` e `Item.fusionLocked` opcionais no estado autenticado. Receita v1, chave por operação e gravação condicional por dono e revisão. Zero alterações de schema. |
| Saques | Com a distribuição ativa, chefões de nível 20+ concedem Essência de Luz e os de nível 35+ também concedem Moeda Rúnica. |
| Retorno | `TRIBO_ARTIFACT_FUSION=0` desativa novas fusões e recompensas associadas. Manter a leitura de instâncias já concedidas, inclusive híbridos. |
| Próxima decisão | Revisar a entrega e homologar o uso em PostgreSQL/Supabase, em Android físico e a economia combinada. A Etapa 04 exige autorização separada. |

### Verificação da Etapa 03

| Verificação | Resultado |
|---|---|
| Integridade e arte do ZIP | 18 entradas íntegras. Nove PNGs transparentes inspecionados. Seis usados na oficina e três ícones ativos saneados de fragmentos de recortes vizinhos. |
| `npm run check` | Passou. |
| `npm run build` | Passou. O Vite manteve o aviso conhecido do chunk `world` acima de 500 kB. |
| `npm test` | 210 cenários. 166 aprovados, 44 opcionais pulados e zero falhas. A falha SQLite injetada no teste de fusão foi revertida conforme esperado. |
| `node --import tsx --test tests/artifact-fusion.test.ts tests/artifacts.test.ts` | 12 cenários aprovados. Prévia, mochila cheia, gastos, bloqueios, repetição, concorrência, falha SQL injetada, reinício, recompensas e regressão do catálogo. |
| Chromium com `tests/artifact-fusion-browser.test.ts` e `tests/artifacts-browser.test.ts` | 2 cenários aprovados. Evolução e fusão híbrida, comparação, mouse, toque, histórico após recarga e regressão da mochila da Etapa 02. PC em 1.280 × 720 e Android emulado em 390 × 844 e 844 × 390. |

### Checklist da etapa

- [x] Oficina com ingredientes, custo, prévia, comparação e confirmação. Animação com suporte a movimento reduzido.
- [x] Evolução I–VI, híbridos e sucesso garantido com requisitos satisfeitos.
- [x] Proteção de instâncias e validação de saldo, nível, posse, quantidade e capacidade.
- [x] Consumo, entrega e histórico na mesma gravação. Concorrência, repetição e falha SQL verificadas em SQLite.
- [ ] Aceite do proprietário e homologação externa antes da distribuição em produção.

## Atualização obrigatória · equipamento unificado e Forja das Lendas

| Área | Decisão e situação |
|---|---|
| Base | `main` em `cd42c49`, com o PR #75 integrado. Branch `feat/expansao-03-equipamento-unificado` e commit técnico `a03d5c7`. [PR #76](https://github.com/ErickjrMartins/TRIBO-/pull/76) |
| Equipamento ativo | Oito encaixes de artefatos e duas mãos. Substituição permanente dos 95 registros de roupas e 34 acessórios antigos em inventário, vínculos, loja, saques e recuperação. As fontes antigas mantêm o valor e os atributos de cada peça convertida. |
| Migração | `exp03-vestuario-v1`. O ID de cada instância, seu nível, raridade, valor, gema e forja são preservados. Colisões seguem para mochila ou caixa de recuperação. Pré-imagens por dono e revisão na tabela privada `tribo_equipment_backups`. SQLite cria arquivo externo de backup. PostgreSQL exige backup prévio e `TRIBO_EQUIPMENT_CUTOVER=1` durante manutenção. |
| Loja | Armas, Artefatos, Poções, Materiais, Skins, Kits e Moedas Rúnicas em abas. Cada aba contém somente os produtos daquela categoria. Livros de habilidades continuam em seção própria. |
| Forja das Lendas | Etapa 04 prevê galeria com skins bloqueadas visíveis e componentes virtuais por classe e coleção. A Etapa 05 cuida da renderização. A Etapa 06 usa reservas progressivas, ingredientes e custos por componente e desbloqueio ao concluir todos. |
| Aquisição | A fabricação prioriza drops de materiais. A Etapa 07 prepara ofertas com conteúdo conhecido, compra direta da skin e compra opcional de materiais. A política de compra direta devolve somente as reservas ainda abertas. Integração de pagamentos permanece na Etapa 08, em testes. |
| Comportamento de saques | `TRIBO_ARTIFACT_DROP_RATE` controla apenas um bônus adicional. Os equivalentes do Acervo substituem o resultado antigo em qualquer configuração. |
| Estado do ambiente | Migração ensaiada somente em SQLite descartável. Homologação de PostgreSQL/Supabase, Android físico e aplicação em produção estão pendentes. |

O [relatório de equipamento unificado](EQUIPAMENTO_UNIFICADO.md) registra o mapa de encaixes, a política de colisão, a continuidade da forja, o roteiro de backup e o planejamento das próximas etapas. As decisões desta seção prevalecem sobre as propostas históricas de convivência de equipamento e de drops completos de skins.

### Verificação desta atualização

| Verificação | Resultado |
|---|---|
| `npm run check` | Passou. |
| `npm run build` | Passou com o aviso conhecido de tamanho do chunk `world`. |
| `npm test` | 217 cenários. 172 passaram, 45 opcionais foram pulados e zero falharam. |
| `node --import tsx --test tests/equipment-cutover.test.ts` | 6 passaram. Inclui equivalência, inventário cheio, colisões, backup externo restaurável, repetição e reversão da escrita. |
| Chromium | 11 cenários passaram em execuções separadas. Oficina de fusão, mochila, loja e save antigo em PC e Android emulado. Regressões de consumíveis, comparação e recuperação, mais o piloto visual e a presença multiplayer. A loja também foi conferida na horizontal em 844 × 390. |
| Ferramentas de migração | O mapa histórico foi reproduzido sem diferenças e a simulação identificou a conversão de um save sintético. |

## Regra de continuidade

Ler este arquivo, o `AGENTS.md`, os designs, a [continuidade](CONTRATO_CONTINUIDADE.md) e o histórico de revisões antes de cada etapa autorizada. Acrescentar uma seção por etapa com data, base, branch, commit/PR, decisões e IDs, arquivos, alterações de schema e flags, comandos, resultados, evidências, retorno, pendências e autorização. Conservar o histórico e registrar a decisão de aceite separadamente.
