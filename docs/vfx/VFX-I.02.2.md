# TRIBO VFX-I.02.2 — Efeitos do Mago e da Maga

## Origem e versões

O repositório TRIBO VFX Studio tinha em `studio-effects` a revisão `8469d5dab49ecfa78ac2f4b2144190cda62e5b5c`. As versões abaixo ainda eram as últimas aprovadas para os nove efeitos solicitados. Os 27 arquivos incorporados, três por efeito, têm os mesmos blobs de `effect.ts`, `config.json` e `metadata.json` dos commits de origem. O manifesto registra o local de cada cópia e seus três identificadores de blob. [Manifesto](../../client/battle-vfx/manifest.json)

| Efeito | Versão | Commit no Studio | Pasta em `client/battle-vfx/studio` |
| --- | ---: | --- | --- |
| Chuva de Meteoros | 1 | `091541e55e00f2521e6a1db34ddec123d5edbf0d` | `chuva-meteoros/v001` |
| Nevasca | 1 | `12cea0efa7efa5192b6e9cb191a74b49eeba8016` | `nevasca/v001` |
| Tempestade Elétrica | 1 | `ba2fffba2cf81e8865fa2b1fe9df95c6098ac9cf` | `tempestade-eletrica/v001` |
| Tempestade de Gelo | 1 | `8238519e3a8f70321dc6290acc7c0b9f43ce3f4d` | `tempestade-gelo/v001` |
| Ira de Thor | 2 | `3e5d59988ce90c5cfd5858e7667ca0b67374e7ba` | `ira-thor/v002` |
| Ira dos Deuses | 1 | `66f503a3918285c8c420bcc38fc062900da4421c` | `ira-dos-deuses/v001` |
| Bola de Fogo | 1 | `4716021530f3fa3497fbe47f81816d56eb119ba4` | `bola-fogo/v001` |
| Escudo Mágico | 1 | `c3195db11377463a769a1bbecbb0a113fcf6b177` | `escudo-magico/v001` |
| Ativação da Fúria | 2 | `64c5444cc0107cd519b0f99fd60e37bb7dcc44b6` | `ativacao-furia/v002` |

## Integração na arena

O build carrega cada módulo ao usar a habilidade correspondente. O adaptador passa aos módulos as caixas reais dos sprites, os aliados que devem ficar fora da formação inimiga e, na Bola de Fogo, o alvo selecionado. A integração usa o mesmo renderer, as curvas, as cores, as contagens de partículas e as durações aprovadas. A única adaptação do projétil ao resultado do servidor é desviar o fim de sua trajetória em uma esquiva. A animação de um aliado ou rival usa sua própria aparência e seu cajado, com o eixo horizontal espelhado quando o conjurador está à direita.

Para as magias de área, `areaCast` determina quais resultados diretos podem aparecer. O adaptador consulta o plano original de contatos do efeito quando existe, incluindo a onda de Thor e a queda dos meteoros ou cristais. Os números, o crítico, a reação e a redução de vida usam o resultado recebido. Inimigos derrotados são sinalizados à medida que a vida chega a zero. As quedas e partículas adicionais continuam visíveis, sem gerar novos resultados de combate. O próximo contra-ataque visual espera a conclusão do efeito. Mana, Fúria, queimadura, alvos e multiplicadores seguem as regras publicadas na VFX-I.02.1.

O Escudo Mágico usa uma cúpula translúcida, com superfícies separadas da aura da Fúria. A cúpula responde aos contatos e acompanha a proteção do servidor. Quando a proteção acaba, o adaptador usa a dissipação original. A ativação da Fúria dura 3,48 segundos e precede os sete segundos da Ira dos Deuses. O dano pertence somente à fase de ataque. Em caso de cancelamento, o Canvas, as animações registradas, os observadores e o tremor são limpos. Movimento reduzido, escolha de visual anterior e indisponibilidade de Canvas ou do módulo usam a apresentação clássica.

## Comparação visual

A coluna Studio foi renderizada offline com a arena de referência do próprio Studio e os exports aprovados. A coluna TRIBO foi capturada de ações reais na build, com o servidor local respondendo e os medidores atuais do jogo. O mesmo cajado, sexo e tipo de formação foram usados nas cenas correspondentes quando disponíveis no catálogo de referência. As caixas, o HUD, os níveis e o instante de cada captura variam entre os dois ambientes.

| Efeito | Comparação observada |
| --- | --- |
| Chuva de Meteoros | A formação do selo de fogo, as quedas em sequência e a explosão no solo aparecem nos dois ambientes. A geometria e os tempos de contato por inimigo vêm da formação real. |
| Nevasca | A nuvem azul, a queda de neve e o sigilo gelado aparecem em retrato. A largura do efeito acompanha o agrupamento do jogo. |
| Tempestade Elétrica | O círculo violeta e as descargas mantêm a sequência aprovada. O contraste varia com o fundo e a densidade dos sprites em paisagem. |
| Tempestade de Gelo | A nuvem azul-clara, as quedas dos cristais e o desenho radial mantêm sua aparência. Os efeitos de chão usam a base dos inimigos do TRIBO. |
| Ira de Thor | A sequência usa um raio no centro seguido de uma onda radial. A propagação chega aos pés dos alvos em tempos diferentes, sem mover o campeão para o centro. |
| Bola de Fogo | A formação, o disparo a partir da ponta do cajado e a explosão usam o export original. O ângulo do voo depende da distância e da altura real do inimigo selecionado. |
| Escudo Mágico | O perfil azul translúcido da cúpula e o contorno inferior acompanham os pés da Maga. A iluminação de fundo difere entre as arenas. |
| Ira dos Deuses | Os pilares verticais, o círculo roxo e a descarga final usam as fases aprovadas. A posição das colunas acompanha os inimigos vivos. |
| Ativação da Fúria | A aura violeta e dourada se forma em volta do campeão antes da ação ofensiva. A aura acompanha o corpo e pode coexistir com a cúpula. |

[Comparação dos nove efeitos, Studio e TRIBO lado a lado](VFX-I.02.2-comparacao.jpg)

### Pose e aparência dos campeões

Os exports fornecem âncoras de mãos, corpo, cabeça, pés e cajado, mas os sprites disponíveis trazem corpo, mãos e arma desenhados na mesma imagem. A adaptação mantém essa imagem única e usa uma rotação curta em torno dos pés, com o mesmo movimento aplicado à ponta do cajado. O cajado inicial usa a posição de ponta do sprite que o jogo exibe. Isso foi conferido no Mago com o Cajado do Gelo e na Maga com o Cajado de Cristal Gélido. Para reproduzir elevação e apontamento articulados de braço e arma, são necessários quadros de conjuração ou camadas separadas para Mago e Maga e suas variantes de cajado. A semelhança visual dos emissores não equivale à aprovação dessa animação corporal.

## Testes e desempenho

Os testes de TypeScript (`npm run check`) e a build (`npm run build`) passaram. A suíte padrão (`npm test`) teve 185 aprovações, zero falhas e 48 testes condicionais ignorados por padrão. Foram executados à parte os ensaios no Chromium que usam a prévia. Eles cobrem desktop, Android emulado em retrato e paisagem, os nove efeitos, a proteção simultânea à Fúria, o fim do escudo, a ordem antes da retaliação, o redimensionamento, o cancelamento, o fallback com movimento reduzido e a cobertura de alvos vivos.

| Perfil de ensaio | Efeitos medidos | FPS médio observado | Buffers Canvas por efeito |
| --- | --- | --- | --- |
| Desktop Chromium | Meteoros, Tempestade de Gelo, Bola de Fogo, Ira dos Deuses | 57 a 59 | 19,9 a 22,2 MiB |
| Pixel 7 emulado, retrato | Nevasca | 53 | 18,5 MiB |
| Pixel 7 emulado, paisagem | Tempestade Elétrica, Ira de Thor | 56 a 60 | 16,7 MiB |

Cada efeito medido chegou a sete Canvas visíveis. Os ensaios de Escudo Mágico e Ativação da Fúria confirmaram composição e limpeza com dois conjuntos independentes de Canvas. A regressão dos três especiais da apresentação clássica também passou. As medições da tabela são de efeitos isolados.

A resolução das camadas de partículas e detalhes acompanha o perfil gráfico. O céu usa a meia resolução no plano de névoa e halos, conforme o Studio. A contagem original de partículas, o tempo da animação e a cadência dos impactos são mantidos. As medidas são do Chromium headless neste ambiente. A memória é a estimativa dos buffers RGBA das camadas visuais, e não do consumo total do navegador. Desempenho e toque em um Android físico ficam para a aprovação visual.

## Prévia local

No Windows, extraia a pasta inteira do ZIP e execute `Abrir previa do Mago.cmd`. O atalho prepara o Node.js portátil e as dependências caso sejam necessários, compila a prévia e abre a arena no navegador padrão. A primeira execução exige internet. Deixe o terminal aberto enquanto joga.

Para iniciar pelo terminal, use Node.js 22.13 ou superior:

```sh
git clone --depth 1 --branch feat/vfx-i02-2-mago-studio https://github.com/ErickjrMartins/TRIBO-.git TRIBO-vfx-mago
cd TRIBO-vfx-mago
npm ci
npm run preview:mago
```

No computador em que o comando rodar, abra o endereço que o terminal exibir. O padrão é `http://127.0.0.1:45323/laboratorio`. Se a porta padrão estiver ocupada, a prévia escolhe outra porta local. Em **Cenários de teste** escolha Mago ou Maga, cajado, qualidade, conjunto de habilidades e encontro de um ou quatro inimigos ou com o Dragão Glacial. Use **Reiniciar batalha** para recuperar vida e mana e encher a Fúria. A ativação é exibida ao usar **Ira dos Deuses**. A prévia usa uma instância SQLite temporária separada e um painel servido pelo script local. O ambiente Cloud estava sem encaminhamento de portas configurado.

## Arquivos, revisão e continuidade

- `client/battle-vfx/studio/` contém os nove conjuntos de arquivos de origem.
- `client/battle-vfx/studio-mage.ts`, `registry.ts`, `runtime.ts`, `manifest.json`, `client/main.ts` e `client/style.css` ligam os efeitos aos resultados da batalha e gerenciam as superfícies visuais.
- `scripts/preview-mage-area.ts` e `scripts/preview-mage-area.html` fornecem os cenários e o reinício local.
- `tests/battle-vfx.test.ts` verifica as cópias de origem e a seleção de renderer. Os testes de navegador verificam o Studio ativo e identificam as verificações da apresentação clássica de forma explícita.

Branch `feat/vfx-i02-2-mago-studio`, baseada em `feat/vfx-i02-1-mago-area` no commit `55512b43325b28bf5f662d9142723a6a4d339b08` (PR #78). Commit da implementação `793b7c0870d6d8efc0ce4227c46ccec4dada3803`.

A aprovação visual de Erick é o próximo marco. A integração do Guerreiro pertence à VFX-I.03.
