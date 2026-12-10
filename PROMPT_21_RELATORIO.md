# TRIBO · Relatório do Prompt 21/22

## O que mudou

O login preserva o vídeo dos seis campeões e o formato vertical. O jogo abre em paisagem após entrar, com aviso de rotação para celulares que permanecem em retrato. A câmera 2.5D segue o campeão, permite ver detalhes e enquadra cada região pelas suas dimensões. A visão geral do mundo mostra os destinos e os portais fechados. A referência enviada na conversa orientou a altura da câmera e a proporção entre o campeão e os edifícios.

A corrida e a respiração usam atlas PNG. Cada campeão tem frente, costas e perfil extraídos dos vídeos. O lado oposto é espelhado. Os efeitos de Fúria usam espada, flechas e bola de fogo dos anexos com fundo removido. A sequência visual acompanha dano e som no impacto. A regra de turnos, o custo de Fúria e a posição de apoio do campeão foram preservados.

A Jornada reúne 12 conquistas, títulos cosméticos, um baú diário, quatro metas semanais e o Festival da Vila do Freixo. O servidor preserva recompensas concluídas que aguardam resgate após a troca de período. O festival fica inativo por padrão. Para testar, configure `TRIBO_FREIXO_FESTIVAL_START` com uma data UTC válida. O tutorial e o guia explicam câmera, portais e multiplayer.

O Crocodilo do Musgo ganhou 10% de vida e a Barata Gigante de nível 8 ganhou 6%. A vida de inimigos comuns e de elite aumentou nas masmorras. As duas espécies mantêm seu dano, e as regras de XP, chefes, equipamentos e consumíveis foram preservadas.

## Arquivos

| Área | Principais alterações |
| --- | --- |
| Câmera e interface | `client/world.ts`, `client/main.ts`, `client/style.css`, `client/tutorial.ts` |
| Animações | `client/champion-animation.ts`, `client/champion-motion/`, `client/fury-effects.ts`, `scripts/extract-champion-motion.py` |
| Jornada | `client/journey.ts`, `client/journey-art/`, `shared/journey.ts`, `server/journey.ts`, `server/missions.ts` |
| Regras e perfis | `server/rules.ts`, `server/index.ts`, `server/social-combat.ts`, `server/social.ts`, `client/social.ts`, `shared/game.ts`, `shared/social.ts`, `shared/tutorial.ts`, `shared/combat-balance.ts` |
| Instalação e docs | `.env.example`, `README.md`, `GAME_DESIGN.md`, `ROADMAP.md`, `ASSETS.md`, `IMPLEMENTATION_CHECKLIST.md`, `packaging/windows/launcher_windows.go` |
| Testes | `tests/journey.test.ts`, `tests/prompt21-mobile.test.ts`, `tests/multiplayer-mobile.test.ts`, `tests/mobile.test.ts` |

O [manifesto dos sprites](client/champion-motion/manifest.json) lista os 15 arquivos de origem, direções, quadros, duração, escala, âncora e marca de impacto. O jogo carrega 12 atlas de repouso e corrida quando necessário e antecipa a Fúria da classe ativa. As versões de cajados equipados mantêm o visual com os sprites de equipamento existentes. Os nove PNGs da Jornada foram copiados do ZIP fornecido.

## Capturas no Chromium

- [Praça e exploração em paisagem](docs/prompt-21/exploracao-horizontal.jpg)
- [Aproximação do campeão](docs/prompt-21/zoom-proximo.jpg)
- [Região enquadrada de longe](docs/prompt-21/zoom-regiao.jpg)
- [Mapa-múndi](docs/prompt-21/mapa-mundi.jpg)
- [Batalha horizontal e Fúria](docs/prompt-21/batalha-horizontal.jpg)

## Verificação e limites

- `npm run check`, `npm run build` e `git diff --check` passaram. O Vite emitiu o aviso de tamanho do bundle.
- `npm test` registrou 143 aprovações, zero falhas e 34 cenários opcionais de navegador pulados. A suíte cobre as três classes, o combate individual, PvE cooperativo, masmorra cooperativa e PvP com contas independentes em SQLite.
- No Chromium, foram verificados o login vertical, o jogo em paisagem nas proporções solicitadas, o enquadramento das sete regiões, os baús e títulos, a corrida nos quatro sentidos, a respiração e as três Fúrias com as seis aparências.
- Em testes de regras, foram verificados a promoção de conquistas antigas, o resgate pendente após a virada de período e a rejeição do segundo resgate.
- O duelo com duas sessões autenticadas passou no Chromium. A regressão da Fúria em grupo conferiu que a barra de vida baixou durante o impacto e que alvos já derrotados ficaram fora do efeito. A matriz de combate gerou 297 casos.
- O ZIP portátil passou na descompactação. Foram conferidos 797 arquivos do cliente e o servidor empacotado rodou em Linux com duas contas e um save anterior. [Pacote Windows](https://media.githubusercontent.com/media/ErickjrMartins/TRIBO-/c632daeed4cb5b2ac2bc9b22b884e7d4649d9221/TRIBO-Windows-Experiencia-x64.zip)
- O bloqueio físico de orientação depende da plataforma. A verificação usou emulação no Chromium. O Android nativo, aparelhos físicos e Supabase remoto aguardam esses ambientes.
- A entrega parte do Prompt 20 no PR #57, ainda em revisão, sobre o Prompt 19. O escopo do Prompt 22 está fora desta etapa.
