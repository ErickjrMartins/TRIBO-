# TRIBO · Auditoria final do Prompt 22/22

## Versão e escopo

A candidata para testes fechados é a **1.0.0-rc.1**. A base revisada foi `ad396bb93cac1e76a39f23ee335610db0078f893`, a integração do Prompt 21 em `main`. O mapa 2.5D, o combate por turnos, os seis campeões e o multiplayer opcional foram reaproveitados. Os testes usaram bancos independentes. A publicação em lojas e a implantação de produção ficam pendentes dos ambientes de homologação.

## Achados e correções

| Prioridade | Achado | Correção ou situação |
| --- | --- | --- |
| P0 | Integridade de saves e autorização precisam permanecer válidas durante avanço, reconexão e transações concorrentes. | Revisões e verificações de dono reaproveitadas. A chegada confirmada agora grava a posição e o avanço pelo servidor. Respostas privadas receberam `Cache-Control: no-store`. As operações SQLite foram exercitadas com contas distintas. A validação de políticas e privilégios com o Supabase de homologação está pendente. |
| P1 | O ator em ataque usava 96% do limite de sprite, enquanto a espera horizontal usava 115%. Armas erguidas e margens também variavam entre quadros. | Calibração de comprimento e de ponto de apoio por classe e aparência. A arte de ataque acompanha o tamanho efetivo da espera, com armas e efeitos fora da medida. |
| P1 | O mapa dependia do mouse ou do toque. | WASD e setas passam pela mesma grade e velocidade da navegação por clique. Blocos de até três tiles limitam a distância pendente. Soltar a tecla, abrir um diálogo, perder foco e trocar de rota interrompem os comandos apropriados. |
| P1 | Uma interrupção podia deixar o jogador sem indicação de qual ação havia chegado ao servidor. | Aviso de conexão e consulta ao save ao reconectar. Revisão do save continua protegendo pagamentos, uso de poções e recompensas contra envios repetidos. |
| P2 | O recorte da hospedaria tinha um fragmento de telhado abaixo da base física, causando um vão no terreno. | O render usa as primeiras 204 linhas da arte original. Portal, terreno e colisão foram preservados. Fachadas usam contato no bordo da última linha de colisão e uma sombra alinhada à construção. A janela de descanso abre após chegar ao tile da porta. |
| P2 | O afastamento de toda a área de grama podia criar centenas de setores de mapa. O motor também era carregado no login. | A câmera enquadra áreas criadas, libera setores ao entrar na visão mundial e reduz animações de inimigos distantes. O cliente carrega Phaser ao abrir o mapa. |
| P2 | Em um celular com teclado aberto, a posição do diálogo podia seguir o tamanho anterior da tela. | A janela usa a altura e o centro do viewport visual quando o teclado reduz a área disponível. |
| P3 | Derivação síncrona de senha podia ocupar a fila principal durante cadastro ou login. | Derivação assíncrona e eliminação do segundo cálculo no cadastro. Erros internos são apresentados com mensagem genérica. |

## Arquivos e funcionalidade verificada

| Área | Arquivos e recursos |
| --- | --- |
| Teclado, toque e câmera | `client/movement-keys.ts`, `client/main.ts`, `client/world.ts`, `shared/movement.ts`, `server/walking.ts` e `shared/tutorial.ts`. |
| Cenário | `shared/map-scenery.ts` e `client/map-scenery.ts`. Arte, serviços e posições originais preservados. |
| Combate | `client/battle-scale.ts`, `client/physical-attacks.ts`, `client/battle-art.ts` e `client/style.css`. Atores, espera física e efeitos permanecem independentes. |
| Carregamento | `client/world-art.ts`, `client/champion.ts`, `client/world.ts` e `client/main.ts`. |
| Contas, dados e versão | `server/index.ts`, `server/schema.sql`, `package.json`, `package-lock.json` e `packaging/windows/launcher_windows.go`. |
| Android no navegador | `index.html`, `public/tribo.webmanifest` e os ícones instaláveis. |
| Evidências | `tests/final-audit-browser.test.ts`, `tests/movement-portals.test.ts`, `scripts/audit-browser.mjs` e `docs/prompt-22/`. |

A suíte consolidada cobre progressão, fórmulas de combate, missões, inventário, equipamentos dos três arquétipos, recuperação, livros, poções de vida em três intensidades, mana e experiência, forja, ferreiros, portais, recompensas de chefões, masmorras, tutorial, Jornada e sincronização. A matriz do Prompt 21 foi reproduzida com 297 cenários e não teve alteração de resultados.

## Verificações

A tabela registra a superfície exercitada. Os cenários com posição, nível ou estado avançado preparado no SQLite foram reservados para testes. Nenhuma conta real recebeu itens ou alterações.

| Verificação | Evidência |
| --- | --- |
| Verificação estática e build | `npm run check`, `git diff --check` e `npm run build`. O Vite mantém um aviso de tamanho para o chunk diferido de Phaser. |
| Suíte padrão | 144 aprovados, zero falhas e 37 cenários opcionais de navegador ignorados sem URLs de teste. Os cenários acionados separadamente estão listados abaixo. |
| Jornada no navegador | Aprovado em Chromium com cadastro, WASD, setas, troca para clique, chat com teclado, câmera, chegada, recuperação nas oito hospedarias, desconexão e retomada, logout e login. |
| Batalhas dos seis campeões | Aprovado em Chromium com ataque e habilidade nas seis aparências, comparação da altura corporal e do ponto de apoio nos quadros físicos e pose preservada nas magias. |
| Fúria e formação | Aprovado em Chromium nas seis aparências. Os cenários de formação dos três especiais verificaram um único dano visual por alvo elegível e a queimadura do mago. |
| Jornada avançada | API com conta nova cobre inventário, compras concorrentes, poções, forja, chefe, masmorra, missões, recompensas e restauração ao reiniciar. A cobertura da jornada combina navegador, API e cenários de regras com estado avançado. |
| Multiplayer | Três contas SQLite cobrem amizade, bloqueio, chat restrito, equipe, cooperação, masmorra, duelo, Arena, ranking e reconexão na API. Duas sessões Chromium independentes verificaram presença, amizade, mensagem privada e alternância de vez em duelo. |
| Responsividade | Aprovado no Chromium com janelas de PC em 1280 × 720, 1366 × 768, 1600 × 900, 1920 × 1080 e 1130 × 680, emulação mobile em 640 × 360, 800 × 360, 844 × 390 e 915 × 412 e tablets em 1024 × 768 e 1280 × 800. A rodada verificou mapa, mochila, chat e arena, inclusive a posição do escudo abaixo da mana. |
| Dependências de produção | `npm audit --omit=dev` informou zero vulnerabilidades conhecidas na execução. |
| Áudio | Aprovado em Chromium no PC e em formato mobile. O teste observou a troca de trilhas, a volta ao ponto anterior após a batalha, o efeito de fogo e seu impacto, vitória, derrota, reconexão, volume salvo e fallback MP3. A interação do teste foi atualizada para a projeção 2.5D atual. |
| Windows | ZIP de 121.344.045 bytes, `unzip -tq` aprovado, executável Windows x64 confirmado e 801 arquivos do cliente comparados por SHA-256. O servidor do pacote passou em Linux por migração de save v2, exploração, combate e duelo. Execução do EXE no Windows físico ainda pendente. |
| Android | Manifesto servido como `application/manifest+json`. Execução Android física, instalação real, assinatura e builds APK/AAB ainda pendentes. |

## Desempenho registrado

Medições em Chromium headless no Linux Cloud, com renderização por software. Cada amostra de FPS durou 3,5 segundos. O carregamento frio vai da navegação com uma sessão nova até o mapa pronto. A praça foi medida no zoom padrão e a região com a câmera afastada. O heap JavaScript foi coletado antes e depois de alternar entre mapa-múndi, centralização e mochila. A execução da base teve outros testes rodando e fez cinco ciclos. A candidata fez quinze ciclos. A diferença de carga impede atribuir a variação de FPS somente às mudanças.

| Cenário | Build | Mapa pronto | FPS na praça | FPS na região | Heap JS antes → depois |
| --- | --- | ---: | ---: | ---: | ---: |
| PC, 1280 × 720 | Base | 4,96 s | 18,2 | 23,4 | 16,5 → 17,2 MiB |
| PC, 1280 × 720 | RC1 | 3,85 s | 25,0 | 14,2 | 16,6 → 17,7 MiB |
| Mobile emulado, 800 × 360 | Base | 3,91 s | 30,9 | 13,0 | 16,6 → 17,6 MiB |
| Mobile emulado, 800 × 360 | RC1 | 3,18 s | 23,2 | 14,2 | 16,7 → 18,0 MiB |

Na RC1, o percentil 95 do tempo por quadro foi 50,1 ms na praça de PC, 66,6 ms na praça mobile e 83,4 ms na região nos dois formatos. O JavaScript inicial passou de 1.542,74 kB para 325,41 kB, ou de 440,49 kB para 113,81 kB com gzip. Phaser carrega ao entrar no mapa como um chunk de 1.227,15 kB, ou 331,35 kB com gzip. O `dist` ocupa cerca de 80 MiB. Os valores de heap representam só o JavaScript e amostras curtas. As metas de 60 FPS no PC e 30 FPS estáveis no Android seguem pendentes de validação em hardware, assim como a memória em sessões prolongadas.

## Evidências do navegador

- [Hospedaria do Freixo](docs/prompt-22/hospedaria-freixo.jpg)
- [Vila com zoom próximo](docs/prompt-22/vila-zoom-proximo.jpg) e [vista distante do Vale](docs/prompt-22/vale-zoom-distante.jpg)
- [Guerreira em espera](docs/prompt-22/guerreira-espera.jpg) e [Guerreira em ataque](docs/prompt-22/guerreira-ataque.jpg)
- [Janela de computador](docs/prompt-22/computador-janela.jpg), [tablet emulado](docs/prompt-22/tablet-horizontal.jpg) e [arena no Android emulado](docs/prompt-22/combate-mobile.jpg)
- [Duelo entre duas sessões Chromium](docs/prompt-22/duelo-multiplayer.jpg)

## Instalação, builds e testes fechados

Execute com Node.js 24. Use `npm ci` e `npm run dev` para desenvolvimento. Use `npm run build` e `npm start` para servir o build web. Para gerar o ZIP Windows em Linux ou WSL, use `packaging/windows/build.sh /caminho/TRIBO-Windows-RC1-x64.zip` com Go, curl, zip e Node.js 24. No Windows 10/11 x64, entre no GitHub, use **Download raw file**, extraia o ZIP e abra **Jogar TRIBO.exe**. A interface será aberta no navegador padrão. [ZIP da versão 1.0.0-rc.1](https://github.com/ErickjrMartins/TRIBO-/blob/96ac58c497d5e504bd49ac2e98bb3baab37be643/TRIBO-Windows-RC1-x64.zip)

Mantenha o build e a API na mesma origem HTTPS em homologação. Configure `SUPABASE_URL`, `SUPABASE_PUBLIC_KEY` e `DATABASE_URL` para multiplayer remoto. A validação local usa `TRIBO_MULTIPLAYER=1` e um banco SQLite de teste. O Android pelo navegador usa o manifesto, o mesmo backend e os controles de toque. A preparação de APK/AAB requer SDK e assinatura ou uma Trusted Web Activity com origem HTTPS verificada.

Antes do teste fechado, fotografe ou anote o dispositivo, navegador, versão, missão e ação ao relatar um problema. Use duas ou três contas diferentes para cooperação e uma conta antiga para conferir a atualização. Separe o banco de homologação. Faça o backup do save antes de atualizar o Windows. A rodada com jogadores deve medir FPS e estabilidade em aparelhos reais, explorar a reconexão durante compras e resgates e verificar as políticas do Supabase. Os procedimentos completos estão no [README](README.md).
