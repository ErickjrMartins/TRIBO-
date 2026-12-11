# Roteiro

1. Fundação jogável, contas, mapa, PvE por turnos e persistência.
2. Conteúdo PvE, missões, ferreiro, masmorras e chefes.
3. Multiplayer em tempo real, grupos, chat e guildas.
4. Expansão das regiões e atividades.
5. Empacotamento e publicação mobile.

## Prompts de implementação

- [x] **01/24 · Mochila e inventário**. Grade, filtros, ordenação, fichas, favoritos, expansão em ouro e caixa de recuperação, com migração dos saves anteriores.
- [x] **02/24 · Equipamentos do Campeão**. Painel com 12 espaços, mochila filtrada, comparação de atributos, dois anéis e troca validada no servidor.
- [x] **03/24 · Armas das três classes**. Catálogo com 45 peças e ícones, compras com requisitos de classe e nível, recompensas de elites e chefões e compatibilidade com os cajados preexistentes.
- [x] **04/24 · Armaduras e vestimentas**. 80 peças em 15 conjuntos, atributos individuais, contagem de peças equipadas e obtenção pelo mercador, encontros e masmorras.
- [x] **05/24 · Acessórios, pedras preciosas e raridades**. 30 acessórios, dez materiais empilháveis, venda com proteção de favoritos e cinco símbolos de raridade. A primeira etapa reúne os Prompts 01 a 05.
- [x] **06/24 · Especiais de Fúria**. Escopo definido nesta entrega. Espada da Justiça, Chuva Mortal e Ira dos Deuses, com efeitos em área e queimadura para magos.
- [x] **07/24 · Livros de habilidades**. 15 livros empilháveis, aprendizado permanente, fontes garantidas e seleção de até quatro habilidades ativas. As técnicas avançadas vinculadas aos livros completam o catálogo de 24.
- [x] **08/24 · Poções e consumíveis**. 12 itens com arte individual, efeitos por turnos, antídoto, retorno seguro, compra em quantidade e fontes de recompensa, com preservação das pilhas existentes.
- [x] **09/24 · Ferreiro, aprimoramentos e jogabilidade**. Dorian, melhorias até +5, sete pedras com substituição, escudo sob a mana, hospedarias com caminhada automática, três poções de vida verificadas e Fúria persistente.
- [x] **10/24 · Expansão dos mapas e ferreiros**. Pântano Sombrio e Cemitério das Almas com conexões a pé, serviços e locais reservados. A Vila e os sete povoados regionais compartilham a arte da forja.
- [x] **11/24 · Monstros regionais e animações de combate**. 20 encontros em cinco biomas, categorias com recarga e recompensas, seis técnicas de inimigos e quatro poses de espera extraídas dos vídeos oficiais.
- [x] **12/24 · Chefões regionais, minibosses e reaparecimento**. Seis chefões e seis minibosses, fases, avisos de ataques fortes, recompensas e registro por personagem. A população de inimigos móveis dobrou e reaparece em outro ponto da própria área.
- [x] **13/24 · Masmorras e exploração**. Seis aventuras com 27 salas navegáveis, portões, alavancas, baús, chaves, santuários, chefões e progresso retomável. Janelas com fechamento no topo e saldo fixo nas lojas.
- [x] **14/24 · Missões principais, secundárias e diárias**. 30 missões permanentes em oito áreas, três diárias por período, entrega a NPCs, objetos protegidos, diário e acompanhamento persistente no mapa. As missões anteriores conservam seus registros.
- [x] **15/24 · NPCs, história e áudio**. Doze NPCs, seis capítulos de Eldrath vinculados às missões existentes, duas trilhas, efeitos por arma, habilidade e criatura, e ajustes de áudio persistentes.
- [x] **16/24 · Balanceamento, ícones e exploração**. Curva comum com perfis de categoria e masmorra, dificuldade na ficha, arte atualizada de itens, 28 recursos com recarga, nove baús, sete descobertas e receitas alternativas.
- [x] **17/24 · Login animado e tutorial interativo**. Abertura e loop oficiais com os seis campeões, 16 etapas retomáveis, quatro ajudas contextuais e Central de Ajuda com 13 assuntos.
- [x] **18/24 · Movimento, portais e polimento visual**. Caminhada com 24 sequências direcionais, chegada e proximidade validadas no servidor, sete destinos por vitória regional e efeitos gráficos configuráveis.

- **Prompt 19/24 · Exploração 2.5D e economia.** Regiões ampliadas, Vila do Freixo funcional, profundidade, câmera, minimapa, migração do mapa v3 e ajustes de preços e recompensas. [Relatório do Prompt 19](PROMPT_19_RELATORIO.md)
- [x] **20/22 · Multiplayer e funcionalidades sociais.** Presença 2.5D, amizades, chat, equipes de até três campeões, combate e masmorras cooperativas, duelos amistosos, arena ranqueada e reconexão. A validação usa contas independentes em SQLite. A configuração e a validação do ambiente Supabase seguem as instruções do README. [Relatório do Prompt 20](PROMPT_20_RELATORIO.md)

O planejamento passa a ter 22 prompts a partir desta entrega. A etapa 22 está reservada à auditoria final e à preparação para lançamento.

- [x] **21/22 · Experiência horizontal e expansão de conteúdo.** Câmera 2.5D com enquadramento por região, corrida e respiração, efeitos de Fúria extraídos dos vídeos, conquistas e títulos, metas semanais e evento demonstrável. [Relatório do Prompt 21](PROMPT_21_RELATORIO.md)

- [x] **22/22 · Auditoria e candidata a teste fechado.** Hospedarias aterradas, escala de combate corrigida e controle WASD integrado. A versão 1.0.0-rc.1 aguarda a validação física e externa descrita na [auditoria](TRIBO_FINAL_AUDIT.md).
