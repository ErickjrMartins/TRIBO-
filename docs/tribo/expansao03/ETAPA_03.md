# TRIBO · Expansão 03 · Etapa 03

## Oficina de Elara

A Alquimista Elara oferece fusões no ponto onde já prepara poções, no Vale do Freixo. Pelo **Menu do mapa → Ir à Alquimista Elara**, o campeão caminha até ela. A conversa oferece **Fusão de artefatos**. A própria tela divide as receitas em Evolução e Receitas especiais e mantém uma aba para o histórico.

A evolução filtra as receitas pelo grau de saída. A seleção identifica cada cópia, marca as protegidas e exibe quantos ingredientes faltam. A ficha mostra saldo, ingredientes, custo, nível, raridade, encaixe, atributos previstos e comparação com a peça em uso. A confirmação informa o consumo. A entrega exibe o artefato e um efeito de brilho que respeita a preferência de movimento reduzido.

Favoritos e peças marcadas com **Proteger da fusão** na mochila ficam bloqueados. O servidor também protege peças em uso, de outras contas ou guardadas na recuperação. As pilhas de materiais favoritados recebem a mesma proteção. A revisão do projeto encontrou comércio com NPCs, sem um sistema de anúncios de jogadores.

## Catálogo v1 e balanceamento

A versão 1 oferece 70 evoluções nas 14 famílias da Etapa 02. Cada evolução consome três cópias distintas da definição anterior. Todas usam o mesmo modelo de equipamentos, com IDs e atributos da Etapa 02. Os graus 0 e VII continuam como peças do catálogo anterior. A tabela de passos permite prototipar novos graus sem alterar as instâncias atuais.

| Passo | Nível exigido | Ouro | Moedas Rúnicas | Material |
|---|---:|---:|---:|---|
| I → II | 15 | 150 | 0 | — |
| II → III | 25 | 280 | 0 | — |
| III → IV | 35 | 520 | 0 | 1 Cristal de aprimoramento |
| IV → V | 45 | 850 | 1 | 1 Essência de Luz |
| V → VI | 50 | 1.250 | 3 | 2 Essências de Luz e 1 Cristal dourado |

O Rubi da Força progride de +5 a +33 em seis graus. A referência do ZIP começava com 1.500 ouro e alcançava nível 55. Foram usados a escala de atributos da Etapa 02, o teto real de nível 50 e custos iniciais proporcionais à economia do jogo. O saldo rúnico começa em zero nos saves antigos. Esse saldo pertence ao personagem e é concedido pelo próprio jogo.

| Especial | Requisitos e custo | Resultado |
|---|---|---|
| Tesseracto do Guardião | Nível 25. Rubi da Força II, Gema da Vitalidade II, Runa da Resistência II e 500 ouro. | +18 defesa física, +12 força e +60 vida. Encaixe Tesseracto. |
| Orbe do Alvorecer | Nível 35. Gema da Inteligência III, Tiara Lunar III, Orbe Violeta III, uma Essência de Luz, uma Moeda Rúnica e 850 ouro. | +21 poder mágico, +14 resistência mágica e +35 mana. Encaixe Orbe. |

Quando a fusão está habilitada e `TRIBO_ARTIFACT_DROP_RATE` é maior que zero, vitórias contra chefões do mundo de nível 20 ou mais concedem uma Essência de Luz. A partir do nível 35 também concedem uma Moeda Rúnica. A recompensa respeita o ciclo normal de vitória e reaparecimento. A essência pode ir à recuperação e a moeda entra diretamente no saldo. O percentual da Etapa 02 continua em 0 por padrão.

## Validação e persistência

- A confirmação usa `fuseArtifacts` em `/api/player/action`, com chave de operação, versão, receita e IDs das instâncias. O servidor resolve o catálogo e valida a conta, a proximidade de Elara, o estado do campeão, o nível, o custo, as quantidades e a capacidade após o consumo. Receita ausente ou desativada é recusada.
- O servidor registra os débitos, remove as instâncias, cria o resultado e grava o comprovante na mesma atualização condicional por dono e revisão. O SQLite usa o campo JSON de estado e o PostgreSQL usa o mesmo contrato de atualização. A chave de operação é deduplicada por dono. A repetição com a mesma seleção retorna o comprovante, inclusive após reinício. Alterar os ingredientes ou a versão mantendo a mesma chave retorna conflito.
- `characters.state` ganha campos opcionais `runeCoins`, `fusionHistory` e `Item.fusionLocked`. O histórico guarda data, receita, versão, ingredientes, custo e o snapshot do resultado. Os IDs híbridos são `exp03-artefato-tesseracto-guardiao` e `exp03-artefato-orbe-alvorecer`. Nenhuma migração SQL ou conversão de vestuário foi necessária.
- `TRIBO_ARTIFACT_FUSION=0` oculta a oficina e impede novas fusões e novos prêmios relacionados. Instâncias e histórico preservam suas referências. Após emitir resultados híbridos, manter o catálogo Stage 03 disponível ao desligar o serviço para que os ícones continuem resolvendo.

## Assets

O ZIP passou na verificação de integridade. Foram lidos os seis documentos, amostrados os retângulos do atlas de 1.254 × 1.254 e conferidos os nove PNGs de 264 × 264 com transparência. Entraram no jogo Rubi da Força II, Tesseracto do Guardião, Essência de Luz, Cristal dourado, ouro e Moedas Rúnicas. Os recortes de tesseracto, ouro e moedas continham fragmentos de escudos abaixo do ícone. Esses fragmentos foram removidos preservando a proporção e a tela de 264 × 264. As três ilustrações de escudos serviram de referência visual. Os demais ícones reaproveitam a Etapa 02.

## Arquivos e reprodução

| Área | Arquivos |
|---|---|
| Catálogo, receitas e estado | `shared/artifact-fusion.ts`, `shared/artifacts.ts`, `shared/game.ts`, `shared/adventure.ts` |
| API, validação e recompensas | `server/artifact-fusion.ts`, `server/index.ts`, `server/rules.ts`, `server/walking.ts`, `.env.example` |
| Elara, mochila e oficina | `client/artifact-fusion.ts`, `client/main.ts`, `client/item-icon.ts`, `client/style.css`, seis PNGs em `client/artifact-art/` |
| Testes e registro | `tests/artifact-fusion.test.ts`, `tests/artifact-fusion-browser.test.ts`, `tests/artifacts.test.ts`, `GAME_DESIGN.md`, `docs/tribo/expansao03/STATUS.md` |

Os resultados dos testes estão no [registro da expansão](STATUS.md). Para repetir a verificação visual, iniciar com `npm run build` e `npm start` usando um SQLite descartável em `TRIBO_DB`. O teste registra contas locais e insere ingredientes de teste nesse banco. Definir `TRIBO_FUSION_URL` e `TRIBO_FUSION_DB` com a URL e o banco da instância local. Se usar Chromium instalado no sistema, informar `CHROMIUM_PATH`. Executar `node --import tsx --test tests/artifact-fusion-browser.test.ts`.

A homologação de Supabase/PostgreSQL e em Android físico segue pendente. A verificação em SQLite incluiu duas operações com a mesma chave, duas com chaves distintas na mesma revisão, reinício e uma falha SQL injetada na gravação. A distribuição em produção depende de habilitação deliberada e de revisão de balanceamento.
