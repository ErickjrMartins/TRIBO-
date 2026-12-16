# Expansão 02 · Paper Doll do guerreiro

O piloto da Expansão 02 valida a troca independente de peças. A ficha, o mapa e a arena do jogo continuam exibindo a arte original do guerreiro enquanto são produzidas as camadas vestíveis da arte real. O catálogo e os requisitos dos itens vêm do equipamento já validado no servidor.

## Demonstração

Extraia a pasta `TRIBO` do ZIP e abra `Jogar TRIBO.exe`. O menu abre o laboratório direto no navegador. A opção **Jogar TRIBO** usa uma conta local e salva o progresso deste teste em `%LOCALAPPDATA%\TRIBO\paper-doll-piloto.sqlite`. [Baixar ZIP de teste para Windows](https://github.com/ErickjrMartins/TRIBO-/raw/abc07f8949023850eb46fba7c83e202b6fc12fc5/TRIBO-Expansao-02-Piloto-Windows-x64.zip)

- [Ficha com equipamento de aço do catálogo](jogo-ficha.jpg)
- [Guerreiro no mapa](jogo-mapa.jpg)
- [Espera na arena original](jogo-combate.jpg)
- [Quadro original durante o ataque](jogo-ataque.jpg)
- [Laboratório estático com aço e dragão](piloto-aco-dragao.jpg)

Execute `npm run dev` para abrir o jogo em `http://localhost:5173/?paper-doll=1`. Na ficha, no mapa e na arena, os atributos `data-paper-doll` e `data-paper-doll-equipment` no inspetor do navegador mostram respectivamente a arte original e os IDs recebidos do salvamento. Em `http://localhost:5173/tools/paper-doll/`, é possível trocar separadamente capacete, peitoral, luvas, botas e espada no quadro de estudo. O laboratório existe no servidor de desenvolvimento.

## Auditoria da arte existente

| Uso | Arte realmente carregada | Cobertura original | Camadas vestíveis finais |
| --- | --- | --- | --- |
| Ficha | `client/art/guerreiro.webp` | 1 retrato | 0 |
| Respiração no mapa | `client/champion-motion/guerreiro-idle.png` | 6 quadros por direção, com perfil direito espelhado | 0 |
| Corrida no mapa | `client/champion-motion/guerreiro-run.png` | 6 quadros por direção, com perfil direito espelhado | 0 |
| Mapa com movimento reduzido | `client/art/guerreiro{,-side,-back}.webp` | 3 vistas para 4 direções | 0 |
| Respiração na batalha | `client/champion-idle/guerreiro-espera.webp` e `guerreiro-espera-quadro.webp` | 22 quadros e 1 pôster | 0 |
| Guarda, ataque e habilidades físicas | `client/attack-art/guerreiro-{preparo,mira,golpe,guarda}.webp` | 4 poses reutilizadas | 0 |
| Fúria | `client/champion-motion/fury-guerreiro.png` | 44 quadros de efeito com a postura de espera do corpo | 0 |
| Defesa, dano, vitória e derrota | Sprite ativo, efeitos e estados da arena | Estados com reuso da arte do corpo | 0 |

A [matriz de quadros](matriz-guerreiro.csv) expande os estados em 89 linhas. São 80 quadros lógicos originais, contando espelhamentos e alternativas de acessibilidade, e nove linhas de reuso. Os quadros de ficha, mapa e arena têm armadura e arma incorporadas. No quadro estático de estudo, 13 PNGs dão a base e as peças para cinco espaços em dois visuais. A máscara do braço reaproveita a base no primeiro plano. Os encaixes do estudo pertencem àquele quadro.

### IDs e lacunas

| Espaço | Item real de aço | Dragão |
| --- | --- | --- |
| Cabeça | `armaduras04-guerreiro-aco-capacete` | Arte conceitual |
| Peitoral | `armaduras04-guerreiro-aco-peitoral` | Arte conceitual |
| Luvas | `armaduras04-guerreiro-aco-luvas` | Arte conceitual |
| Botas | `armaduras04-guerreiro-aco-botas` | Arte conceitual |
| Arma principal | `armas03-espada-aco` | Arte conceitual |
| Pernas | `armaduras04-guerreiro-aco-calcas` | Arte pendente |
| Braços | `armaduras04-guerreiro-aco-bracadeiras` | Arte pendente |
| Capa | `armaduras04-guerreiro-aco-capa` | Arte pendente |
| Mão secundária | `armas03-escudo-aco` | Arte pendente |
| Anéis e amuleto | Itens definidos no catálogo de acessórios | Arte pendente |

O catálogo também contém `armas03-espada-dourada`, disponível como segunda espada real para testes futuros. O conjunto de dragão da referência fica no laboratório. A produção de um visual de dragão ligado a atributos depende de IDs aprovados no catálogo.

## Arquitetura e próxima etapa de arte

- `shared/paper-doll.ts` resolve IDs de definição a partir dos slots equipados pelo servidor. Presença e combate multiplayer publicam essa mesma projeção para o guerreiro masculino. A ficha continua usando os itens do salvamento como fonte de atributos.
- `client/champion-frame.ts` expõe o quadro ativo do mesmo relógio que o mapa já usa. A animação lê a direção, o espelhamento, o pivô e a escala do atlas original.
- `client/paper-doll.ts` compõe um quadro identificado por variante, pose, direção e índice. O quadro declara pivô, encaixes e ordem de profundidade. Cada camada pode usar uma região de atlas e uma máscara. O compositor retorna falha quando uma imagem ou um visual equipado não cobre o quadro inteiro. O fluxo atual mantém a arte original disponível para esse caso.
- Para liberar a aparência no jogo, produza primeiro os corpos-base do guerreiro masculino, com as silhuetas e origens dos quadros da matriz. Separe as mãos, braços, cabelo e capa nos limites de oclusão. Finalize Aço, dois visuais de espada e as peças secundárias, depois valide escala, encaixe e ausência da roupa original sobreposta. Passe para as outras variantes depois de aprovar o guerreiro.

## Reproduzir a verificação

Para gerar o ZIP em Linux, use `bash packaging/windows/build.sh /caminho/TRIBO-Expansao-02-Piloto-Windows-x64.zip --paper-doll`. O build requer Node.js, Go e os utilitários de compactação do pacote Windows.

Use um banco SQLite descartável. Os testes de navegador criam personagens de teste e preparam seus itens nesse banco.

```sh
TRIBO_DB=/tmp/tribo-paper-doll.sqlite TRIBO_MULTIPLAYER=1 npm run dev
```

Em outro terminal, execute o teste com o caminho do Chromium instalado e o mesmo banco descartável.

```sh
TRIBO_PAPER_DOLL_URL=http://localhost:5173 \
TRIBO_PAPER_DOLL_DB=/tmp/tribo-paper-doll.sqlite \
CHROMIUM_PATH=/usr/bin/chromium \
node --import tsx --test tests/paper-doll-browser.test.ts
```

## Resultados da verificação

- `npm run check` e `npm run build` passaram. A suíte padrão teve 149 testes aprovados e 42 cenários de navegador desativados por padrão.
- O HTML recebido foi exercitado offline no Chromium e produziu 243 imagens distintas. O laboratório do repositório também produziu as 243 combinações. O teste confirmou que cada troca altera apenas o slot escolhido e que as diferenças no raster ficam dentro dos retângulos declarados para a peça.
- O teste no jogo executou equipar, retirar e reequipar luvas, concorrência entre trocas, nova autenticação na mesma conta, leitura do equipamento pelo segundo cliente, ataque e Fúria. Também observou as seis fases de corrida e o repouso do guerreiro nos quatro sentidos com as setas. As capturas mostram o sprite original da ficha, do mapa e da arena.
- Os testes adicionais de zoom regional, apoio e escala em ataque e habilidade, e de mapa, mochila, chat e arena em resoluções de PC, tablet e Android emulado passaram. A medição de escala foi ajustada para ler a pose em uma única amostra durante a animação. O teste unitário do atlas conferiu as seis fases de respiração e corrida nos quatro sentidos. Na execução em navegador, os cenários antigos de aproximação ao chefão e do repouso após as quatro direções falharam nos mesmos pontos na `main` (`4c4dd86`) e nesta branch.
- Com a arte original, uma amostra de dois ciclos de mapa e mochila no Chromium emulado a 800 × 360 ficou em 60 FPS nas duas cenas medidas e o heap JavaScript passou de 27,4 MB a 27,9 MB. A build do jogo ficou sem os PNGs do laboratório. A validação em Android físico e o custo de carregar um atlas vestível completo seguem pendentes, assim como a inspeção dos quadros finais de dano, vitória e derrota.
