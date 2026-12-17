# TRIBO · Expansão 03 · Etapa 02

## Catálogo e interface

| Posição | Famílias de artefatos |
|---|---|
| Pedra | Rubi da Força, Safira da Agilidade, Gema da Inteligência, Gema da Vitalidade, Cristal Ciano |
| Colar | Colar de Safira, Amuleto Sombrio |
| Anel | Anel de Ametista |
| Runa | Runa da Resistência |
| Orbe | Orbe Violeta, Relíquia Dourada |
| Tesseracto | Tesseracto Azul |
| Talismã | Talismã Verde |
| Tiara | Tiara Lunar |

As 14 famílias têm oito graus cada, totalizando 112 definições. IDs seguem `exp03-artefato-<família>-<grau>`. O catálogo mapeia IDs para imagens explicitamente. Foram conferidos a integridade dos 26 arquivos, os retângulos descritos no manifesto e os 16 ícones 264 × 264 RGBA. Os recortes fornecidos são usados para as 14 famílias, a Essência de Fogo e o Fragmento Celestial. Cada material tem ID de pilha `artifact-material:<chave>` e suporte à recuperação. Suas fontes de aquisição e receitas ficam para etapas autorizadas futuras. Ícones indisponíveis usam o ícone existente de acessórios.

O painel Campeão mostra os oito encaixes. A mochila oferece filtro Artefatos, ordenação pela escala nova de raridade, descrições, favorito, venda pelas mesmas regras do comerciante e seleção por encaixe. Equipar exige o nível da peça. A ficha mostra a razão do bloqueio e a comparação dos atributos impactados, inclusive o efeito da agilidade sobre precisão e esquiva. Os novos ícones aparecem em recompensas e na recuperação. Todos os gêneros e classes compartilham as peças.

## Atributos e balanceamento v1

| Atributo da referência | Aplicação |
|---|---|
| Vitalidade e mana | Pontos em HP e MP máximos. HP e MP atuais ficam limitados ao novo máximo após a troca. |
| Força e inteligência | Pontos em ataque físico e poder mágico. Guerreiro e arqueiro usam ataque físico, mago usa poder mágico. |
| Resistência física e mágica | Pontos em defesa e resistência no cálculo de mitigação existente. |
| Agilidade | Pontos de agilidade que entram nas fórmulas existentes de precisão e esquiva. |
| Precisão, crítico e esquiva | Pontos percentuais, com bônus arredondado a duas casas. Crítico efetivo limitado a 50%. A chance de acertar depende da esquiva do alvo e tem piso de 65% e teto de 99%. |
| Dano crítico, penetração física e mágica, regeneração e iniciativa | Identificadores reservados. O modelo atual de atributos de equipamento não oferece bônus para esses campos. |

A tabela central usa Comum, Incomum, Raro, Muito raro, Épico, Lendário, Mítico e Divino com as cores do ZIP. As probabilidades propostas para skins são independentes deste sistema. Os graus 0–7 exigem níveis 1/5/15/25/35/45/50/50. Os bônus de força do rubi são 2/5/12/18/24/30/33/36. O grau inicial permite recompensas utilizáveis nas primeiras batalhas. Os graus superiores foram calibrados como ponto de partida para a convivência com as roupas legadas e para o teto atual de nível. As outras famílias escalam com o grau, a unidade do atributo e o papel da peça. O impacto combinado dos oito artefatos em PvP de nível alto requer homologação de balanceamento.

## Distribuição e recuperação

`TRIBO_ARTIFACT_DROP_RATE` aceita inteiros de 0 a 100. Ausente, inválido ou 0 mantém os saques legados. A taxa se aplica somente a novos resultados de Cabeça, Peitoral, Braços, Luvas, Pernas, Botas e Capa. A 100% toda roupa sorteada nas fontes cobertas é substituída. O resultado recebe o mesmo ID de instância e origem. Armas, escudos, acessórios anteriores, materiais, XP, ouro e demais prêmios seguem o sorteio original. O rollout usa amostras independentes derivadas do UUID aleatório do saque, sem consumir a sequência de RNG do combate. A substituição cobre saques principais e extras de vitórias solo, cooperativas e de masmorras, além de equipamento em baús especiais das expedições.

O encaixe candidato vem de uma lista por posição legada. O grau disponível é limitado pelo nível do inimigo e pela raridade sorteada. Épico pode gerar Muito raro ou Épico. Entre substituições de roupas épicas em chefes a partir do nível 50, as faixas iniciais são 1% Divino, 4% Mítico, 15% Lendário, 16% Épico e 64% Muito raro. São probabilidades condicionadas à substituição desse saque, que podem mudar em revisão de balanceamento. A caixa de recuperação continua recebendo o equipamento quando falta espaço.

## Persistência, migração e retorno

- A instância salva contém ID, definição, encaixe, requisito, raridade, valor de venda, origem, bônus e `artifact: {version: 1, tier, rarityId}`. Posse, posição no inventário, equipagem e recuperação usam o estado autenticado de `characters.owner`. Os valores ficam no snapshot da instância. A fórmula de atributos deriva o total de cada ID equipado uma vez.
- A API usa o item da conta autenticada e valida nível, encaixe, disponibilidade, ações em batalha e a capacidade após a troca. A atualização de estado e a revisão são gravadas juntas, na mesma instrução condicional em SQLite ou PostgreSQL. Uma segunda ação na mesma revisão é recusada. Artefatos não entram nos fluxos de forja e gemas das peças antigas.
- O formato é aditivo. Os 95 IDs da Etapa 01, itens no estoque, equipamentos em uso, aprimoramentos, gemas e recuperação continuam válidos. A proposta C1 da Etapa 01 segue pendente. A convivência permite somar bônus de artefatos e de equipamentos antigos.
- Para interromper a distribuição, retornar a taxa a 0. As instâncias concedidas continuam disponíveis. Antes de voltar a uma versão de jogo que desconhece os novos slots, conferir se o banco tem artefatos emitidos. Se tiver, manter um servidor compatível com sua leitura e equipagem durante a reversão. Nenhuma migração de schema ou operação em produção foi executada.

## Arquivos

| Área | Arquivos |
|---|---|
| Catálogo e regras compartilhadas | `shared/artifacts.ts`, `shared/artifact-slots.ts`, `shared/equipment.ts`, `shared/game.ts`, `shared/inventory.ts`, `shared/enhancements.ts`, `shared/rarity.ts`, `shared/paper-doll.ts` |
| Operações do servidor | `server/artifact-drops.ts`, `server/rules.ts`, `server/expeditions.ts`, `server/inventory.ts` |
| Ficha, mochila e recompensas | `client/champion.ts`, `client/backpack.ts`, `client/main.ts`, `client/item-icon.ts`, `client/rarity-badge.ts`, `client/style.css`, `client/artifact-art/` |
| Testes | `tests/artifacts.test.ts`, `tests/artifacts-browser.test.ts`, `tests/equipment.test.ts` |
| Registro | `GAME_DESIGN.md`, `docs/tribo/expansao03/STATUS.md`, este relatório |

## Verificação

Resultados no [registro da expansão](STATUS.md). Para repetir o teste visual, iniciar o build local com `npm start`, `TRIBO_DB` apontando para um SQLite descartável e sem conexões remotas. O teste cria contas fictícias e prepara o inventário nesse arquivo. Usar o mesmo caminho em `TRIBO_ARTIFACTS_DB`, informar a URL local em `TRIBO_ARTIFACTS_URL` e, para Chromium instalado no sistema, informar `CHROMIUM_PATH`. Executar `node --import tsx --test tests/artifacts-browser.test.ts`. `TRIBO_ARTIFACTS_CAPTURES` é opcional para salvar as capturas.
