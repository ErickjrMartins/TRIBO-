# DESENVOLVIMENTO DE RPG MEDIEVAL MULTIPLAYER ONLINE MOBILE

## 1. OBJETIVO DO PROJETO

Atue como Lead Game Developer, Game Designer, Technical Director, especialista em MMORPG, arquitetura multiplayer, segurança, economia virtual, pixel art e desenvolvimento de jogos mobile.

Desenvolva do zero um RPG medieval de fantasia multiplayer online, com combate por turnos, inspirado nas mecânicas de Orna RPG e Hero of Aethric.

Referência de jogabilidade:
https://www.youtube.com/watch?v=LZI0K6JQSKY

O projeto deverá ter identidade própria. Não copiar personagens, mapas, códigos, interfaces, nomes exclusivos ou assets dos jogos de referência.

O público-alvo são jogadores iniciantes e casuais que desejam jogar um RPG online sem precisar aprender sistemas extremamente complexos.

O jogo deve ser fácil de aprender, divertido, visualmente atraente e oferecer progressão contínua.

Nome do jogo: provisório, a ser definido posteriormente.

Desenvolvedora: EK Developers.

## 2. DOCUMENTAÇÃO OBRIGATÓRIA

Antes de implementar as funcionalidades, criar os seguintes arquivos na raiz do repositório:

- `AGENTS.md`: instruções permanentes para os agentes responsáveis pelo desenvolvimento.
- `GAME_DESIGN.md`: documento completo de mecânicas e regras.
- `ARCHITECTURE.md`: arquitetura técnica do projeto.
- `BALANCING.md`: fórmulas de combate, progressão e economia.
- `ROADMAP.md`: etapas de desenvolvimento e funcionalidades futuras.
- `ASSETS.md`: organização e especificações dos recursos gráficos.
- `README.md`: instruções para instalação, configuração, execução e testes.
- `.env.example`: exemplo das variáveis de ambiente, sem credenciais reais.

Manter esses documentos atualizados durante todo o desenvolvimento.

## 3. TECNOLOGIAS

Utilizar preferencialmente:

- TypeScript.
- Phaser 3 como engine 2D.
- Vite para desenvolvimento e build.
- Node.js para o servidor multiplayer.
- API HTTP do servidor do TRIBO para presença, equipes e turnos sincronizados.
- Supabase Auth para autenticação.
- Supabase PostgreSQL para persistência de dados.
- Capacitor para empacotamento Android.
- Google Play Billing para compras internas no Android.
- Tiled ou sistema equivalente para criação dos mapas.

Organizar o código em módulos independentes.

Separar cliente, servidor, dados compartilhados, configurações de conteúdo e assets.

O projeto deve funcionar no navegador para facilitar os testes e ser preparado para publicação como aplicativo Android.

Priorizar Android. Preparar a arquitetura para uma futura versão iOS.

Não depender exclusivamente de localStorage para armazenar o progresso.

## 4. PLATAFORMA E ORIENTAÇÃO

O jogo será desenvolvido prioritariamente para celulares.

Utilizar orientação vertical, portrait, como padrão inicial.

A interface deverá ser responsiva e adaptável a diferentes resoluções, proporções de tela e densidades de pixels.

Respeitar as áreas seguras dos celulares.

Todos os botões principais deverão ser facilmente acessíveis por toque.

Priorizar estabilidade, carregamento rápido, baixo consumo de memória e desempenho em celulares intermediários.

## 5. DIREÇÃO ARTÍSTICA

Utilizar pixel art medieval de fantasia de alta definição.

Os personagens anexados são a referência visual oficial do projeto.

Cada personagem deverá ser preparado em uma célula de sprite de referência de 264 × 264 pixels, preservando suas proporções e utilizando fundo transparente.

Características visuais:

- Pixel art detalhada.
- Armaduras medievais.
- Proporções humanas estilizadas.
- Espadas, arcos e cajados.
- Capas e vestimentas detalhadas.
- Efeitos mágicos luminosos.
- Sombras consistentes.
- Ambientes ricos em detalhes.

Os mapas, objetos, monstros, NPCs e chefes devem possuir qualidade visual compatível com os personagens.

Não utilizar cenários excessivamente simples ou pixel art de baixa resolução que contraste com os personagens.

Utilizar perspectiva top-down levemente inclinada para exploração.

Utilizar perspectiva lateral para as batalhas.

A resolução dos tiles deverá ser definida por testes visuais, inicialmente utilizando 64 × 64 ou 128 × 128 pixels.

Preservar a nitidez da pixel art durante o redimensionamento.

Não deformar, esticar ou alterar arbitrariamente os personagens anexados.

## 6. PERSONAGENS INICIAIS

Disponibilizar três classes:

### Guerreiro

- Masculino.
- Feminino.
- Especialista em combate físico.
- Maior quantidade de vida.
- Maior defesa física.
- Utiliza espadas, machados e escudos.

### Arqueiro

- Masculino.
- Feminino.
- Especialista em ataques à distância.
- Maior agilidade.
- Maior chance de ataques críticos.
- Utiliza arcos e bestas.

### Mago

- Masculino.
- Feminino.
- Especialista em ataques mágicos.
- Maior quantidade de mana.
- Maior resistência mágica.
- Utiliza cajados, varinhas e grimórios.

Utilizar as imagens anexadas como personagens iniciais.

Separar os sprites masculinos e femininos nas respectivas direções:

- Frente.
- Costas.
- Lateral direita.
- Lateral esquerda.

A lateral oposta poderá ser espelhada quando isso não comprometer a aparência das armas ou acessórios.

Não considerar as imagens estáticas como animações completas.

Preparar um sistema para receber futuramente spritesheets de caminhada, corrida, ataques, defesa, conjuração, dano, vitória e morte.

## 7. CADASTRO E LOGIN

Implementar:

- Cadastro de conta.
- Login por e-mail e senha.
- Recuperação de senha.
- Sessão persistente.
- Logout.
- Escolha do personagem.
- Nome exclusivo para cada personagem.
- Escolha da classe.
- Escolha da aparência masculina ou feminina.
- Salvamento automático no servidor.

Posteriormente permitir login com Google.

Cada jogador deverá iniciar com nível 1.

O servidor deverá associar o personagem à conta autenticada.

## 8. ATRIBUTOS INICIAIS

Guerreiro:

- HP: 150.
- MP: 40.
- ATK: 20.
- MAG: 5.
- DEF: 15.
- RES: 8.
- AGI: 8.
- CRIT: 5%.

Arqueiro:

- HP: 110.
- MP: 60.
- ATK: 24.
- MAG: 8.
- DEF: 9.
- RES: 10.
- AGI: 18.
- CRIT: 10%.

Mago:

- HP: 90.
- MP: 120.
- ATK: 8.
- MAG: 28.
- DEF: 6.
- RES: 18.
- AGI: 10.
- CRIT: 5%.

A escolha masculina ou feminina não deverá alterar os atributos.

Os valores devem ser armazenados em arquivos de configuração compartilhados e facilmente ajustáveis.

## 9. SISTEMA DE NÍVEL E EXPERIÊNCIA

Implementar níveis de 1 a 50 inicialmente.

Preparar o sistema para futuras expansões.

Utilizar inicialmente a seguinte fórmula:

```ts
xpRequired = Math.floor(100 * Math.pow(level, 1.5));
```

Essa fórmula representa a experiência necessária para avançar do nível atual para o próximo.

O jogador deverá receber experiência ao:

- Derrotar monstros.
- Derrotar chefes.
- Completar missões.
- Completar masmorras.
- Participar de eventos.
- Completar atividades cooperativas.

Quando atingir a quantidade necessária de experiência, aumentar automaticamente o nível.

Transportar a experiência excedente para o próximo nível.

Permitir múltiplos level-ups quando a recompensa for suficiente.

A cada nível, aumentar automaticamente os atributos conforme a classe.

### Crescimento do guerreiro

- HP: +18.
- MP: +4.
- ATK: +3.
- MAG: +1.
- DEF: +3.
- RES: +2.
- AGI: +1.

### Crescimento do arqueiro

- HP: +12.
- MP: +6.
- ATK: +4.
- MAG: +1.
- DEF: +2.
- RES: +2.
- AGI: +3.

### Crescimento do mago

- HP: +9.
- MP: +15.
- ATK: +1.
- MAG: +5.
- DEF: +1.
- RES: +3.
- AGI: +1.

Apresentar animação e efeito sonoro quando subir de nível.

Restaurar HP e MP completamente ao subir de nível.

Desbloquear novas habilidades progressivamente.

Não exigir distribuição manual de pontos de atributos na primeira versão, para manter o sistema simples.

## 10. SISTEMA DE COMBATE POR TURNOS

Ao tocar em um monstro no mapa, abrir uma janela mostrando:

- Nome.
- Sprite.
- Nível.
- Dificuldade.
- Possíveis recompensas.
- Botão Enfrentar.
- Botão Fechar.

Ao confirmar, carregar a interface de batalha.

Exibir o personagem à esquerda e o inimigo à direita.

Ambos devem possuir:

- Barra de vida.
- Nome.
- Nível.
- Efeitos de status.
- Animações de batalha.

Na parte inferior, disponibilizar cinco ações:

- Atacar.
- Habilidades.
- Defender.
- Itens.
- Fugir.

A agilidade define quem inicia o combate. Em caso de empate, favorecer o jogador em batalhas PvE.

Após uma ação válida, o adversário executa seu turno caso ainda esteja vivo.

Não permitir múltiplas ações simultâneas ou cliques duplicados.

Criar um gerenciador de estados de batalha para impedir ações fora do turno.

O servidor deverá calcular todos os resultados.

## 11. FÓRMULAS DE DANO

Utilizar fórmulas simples, previsíveis e ajustáveis.

### Dano físico

```ts
damage = Math.max(
  1,
  Math.round(
    ATK * skillMultiplier *
    (100 / (100 + DEF)) *
    randomFactor
  )
);
```

### Dano mágico

```ts
damage = Math.max(
  1,
  Math.round(
    MAG * skillMultiplier *
    (100 / (100 + RES)) *
    randomFactor
  )
);
```

Utilizar uma variação aleatória entre 0,90 e 1,10.

O valor aleatório deverá ser gerado pelo servidor.

### Ataque crítico

Quando ocorrer um ataque crítico:

```ts
criticalDamage = Math.round(damage * 1.5);
```

A chance de crítico deverá ser limitada inicialmente a 50%, incluindo bônus de equipamentos.

### Defesa

A ação Defender reduz em 50% o dano recebido durante a próxima ação ofensiva inimiga.

Defender consome um turno.

### Ordem dos cálculos

1. Validar ação.
2. Verificar custo de mana.
3. Calcular atributos efetivos.
4. Aplicar multiplicador da habilidade.
5. Aplicar defesa ou resistência.
6. Aplicar variação aleatória.
7. Verificar crítico.
8. Aplicar modificadores defensivos.
9. Aplicar dano.
10. Verificar morte ou continuidade da batalha.
11. Atualizar interface.

Nenhum cálculo poderá resultar em valores negativos, infinitos ou inválidos.

Adicionar testes automatizados para as fórmulas.

## 12. HABILIDADES INICIAIS

### Guerreiro

Golpe Poderoso:

- Nível 1.
- Multiplicador: 1,5.
- Custo: 8 MP.

Corte Duplo:

- Nível 5.
- Dois golpes de multiplicador 0,9.
- Custo: 14 MP.

Impacto de Escudo:

- Nível 10.
- Multiplicador: 1,3.
- Chance de atordoamento: 20%.
- Custo: 18 MP.
- Exige escudo equipado.

### Arqueiro

Tiro Preciso:

- Nível 1.
- Multiplicador: 1,5.
- Custo: 8 MP.

Tiro Duplo:

- Nível 5.
- Dois disparos de multiplicador 0,9.
- Custo: 14 MP.

Flecha Venenosa:

- Nível 10.
- Multiplicador: 1,2.
- Aplica veneno por três turnos.
- Custo: 18 MP.

### Mago

Bola de Fogo:

- Nível 1.
- Multiplicador: 1,6.
- Custo: 12 MP.

Lança de Gelo:

- Nível 5.
- Multiplicador: 1,8.
- Custo: 18 MP.

Ira dos Deuses é o especial de Fúria de Mago e Maga. A árvore permite aprimorar esse especial a partir do nível 10. Para usá-lo em batalha, basta ter 100% de Fúria.

### Prompt 07/24 · Livros de habilidades

Cada classe tem oito técnicas no catálogo. As três iniciais são disponibilizadas nos níveis 1, 5 e 10. O orbe de Fúria continua como comando próprio. As outras cinco técnicas de cada classe exigem o livro correspondente e nível 15, 20, 25, 35 ou 45. Os livros aparecem empilhados na categoria Livros de habilidades. Grimórios equipáveis continuam na mão secundária.

A ficha do livro informa classe, nível, poder, custo de mana, raridade e fontes. Após confirmação fora do combate, o servidor grava o aprendizado e consome uma unidade na mesma atualização. Livros repetidos podem ser guardados ou vendidos. O aprendizado libera a seleção e o aprimoramento por pontos. A seleção aceita até quatro habilidades e é salva após cada alteração. Habilidades recém-aprendidas ficam disponíveis para seleção manual.

O mercador vende os livros dos níveis 15, 20 e 25 da classe. Monstros compatíveis podem deixar livros em batalha. As expedições nas regiões recomendadas para os níveis 20, 30, 40 e 50 garantem, respectivamente, os livros que ensinam as técnicas de nível 20, 25, 35 e 45. Recompensas sem espaço na mochila ficam na caixa de recuperação. O Mestre das Habilidades fica indisponível até sua implementação.

## 13. EFEITOS DE STATUS

Implementar inicialmente:

- Veneno: dano de 3% da vida máxima por turno, com limite configurável contra chefes.
- Queimadura: dano de 4% da vida máxima por turno, com limite configurável contra chefes.
- Atordoamento: impede uma ação.
- Defesa aumentada: aumenta temporariamente a defesa.
- Ataque aumentado: aumenta temporariamente o ataque.

Apresentar ícones indicando o efeito e os turnos restantes.

O servidor deverá controlar duração, resistência, remoção e aplicação dos efeitos.

Evitar combinações que permitam manter inimigos permanentemente atordoados.

## 14. ANIMAÇÕES E EFEITOS DE BATALHA

A apresentação das batalhas deverá ser mais dinâmica que a referência Orna.

Implementar:

- Movimento de aproximação do guerreiro.
- Arcos de energia durante golpes de espada.
- Projéteis visíveis para flechas.
- Bolas de fogo.
- Partículas mágicas.
- Explosões.
- Efeitos de gelo.
- Flash de impacto.
- Pequeno deslocamento ao receber dano.
- Tremor de câmera moderado.
- Números de dano flutuantes.
- Indicador de ataque crítico.
- Números verdes para cura.
- Animações de vitória e derrota.
- Efeitos sonoros específicos por habilidade.

Preparar configurações para reduzir partículas e desativar tremores de câmera.

Enquanto não houver spritesheets completas, utilizar movimentos, partículas e efeitos programáticos que não deformem os sprites fornecidos.

Separar as animações dos cálculos de combate.

Na arena, Arqueiro e Arqueira levantam o arco, fazem a mira e soltam a flecha na direção do alvo escolhido. Guerreiro e Guerreira passam da guarda ao preparo e ao golpe de espada, com os pés alinhados à arena. Cada personagem volta à guarda ao terminar a ação. Os ataques físicos de vários golpes repetem a soltura ou o movimento de ataque de acordo com os resultados recebidos. O modo de movimento reduzido usa o quadro de guarda e a indicação de dano.

## 15. MAPA E EXPLORAÇÃO

O mundo deverá ser virtual, sem necessidade de GPS.

Permitir movimentação por toque no destino e, opcionalmente, joystick virtual.

Utilizar colisões e pathfinding.

A câmera deverá acompanhar suavemente o personagem.

Exibir no mapa:

- Jogadores online.
- Monstros.
- NPCs de missões.
- Chefes.
- Comerciantes.
- Ferreiros.
- Entradas de masmorras.
- Baús.
- Portais.
- Vilas.
- Pontos de interesse.

Monstros devem ser visíveis no cenário antes do combate.

O jogador escolhe quais inimigos enfrentar.

Não iniciar automaticamente batalhas ao passar próximo de monstros na primeira versão.

Mostrar nome e nível do inimigo.

Restringir interações a uma distância válida, conferida pelo servidor.

## 16. REGIÕES INICIAIS

Criar conteúdo progressivo:

### Vila dos Aventureiros — Níveis 1 a 5

Área segura, tutorial, comerciantes, ferreiro e missões iniciais.

### Floresta Verde — Níveis 1 a 10

Slimes, lobos, goblins e aranhas.

### Ruínas Abandonadas — Níveis 10 a 20

Esqueletos, mortos-vivos e cavaleiros corrompidos.

### Montanhas Sombrias — Níveis 20 a 30

Orcs, trolls e criaturas de pedra.

### Pântano Amaldiçoado — Níveis 30 a 40

Criaturas venenosas, bruxas e monstros mágicos.

### Reino das Cinzas — Níveis 40 a 50

Demônios, dragões e chefes avançados.

Inicialmente implementar apenas a vila e a floresta com conteúdo funcional.

As demais regiões deverão permanecer documentadas para implementação posterior.

## 17. SISTEMA DE MONSTROS E SPAWN

Cada monstro deverá possuir:

- ID exclusivo de definição.
- ID da instância no mapa.
- Nome.
- Sprite.
- Nível.
- Atributos.
- Habilidades.
- Experiência concedida.
- Ouro concedido.
- Tabela de loot.
- Região de spawn.
- Tempo de reaparecimento.
- Comportamento em batalha.

Criar um gerenciador de spawn controlado pelo servidor.

Distribuir monstros por pontos válidos do mapa.

Tempos iniciais:

- Monstros comuns: 20 a 40 segundos.
- Monstros de elite: 2 minutos.
- Chefes de mundo: 15 minutos.

Esses valores deverão ser configuráveis.

Reservar a instância do monstro durante o combate para evitar recompensas duplicadas.

Não permitir que monstros apareçam dentro de obstáculos, casas ou áreas inválidas.

## 18. MONSTROS INICIAIS

Slime:

- Nível 1.
- HP: 40.
- ATK: 8.
- DEF: 2.
- RES: 2.
- XP: 25.
- Ouro: 10.

Goblin:

- Nível 3.
- HP: 80.
- ATK: 14.
- DEF: 5.
- RES: 3.
- XP: 50.
- Ouro: 20.

Lobo:

- Nível 5.
- HP: 120.
- ATK: 22.
- DEF: 8.
- RES: 5.
- XP: 85.
- Ouro: 35.

Esqueleto:

- Nível 8.
- HP: 180.
- ATK: 30.
- DEF: 14.
- RES: 8.
- XP: 130.
- Ouro: 50.

Criar também versões de elite, com atributos e recompensas superiores.

Definir os atributos restantes em configuração de conteúdo.

## 19. INTELIGÊNCIA ARTIFICIAL DOS INIMIGOS

Criar IA simples para combates por turnos.

Monstros comuns:

- Priorizar ataques básicos.
- Utilizar habilidades ocasionalmente.

Monstros de elite:

- Utilizar habilidades especiais.
- Alternar ataques físicos e mágicos quando disponíveis.

Chefes:

- Possuir habilidades exclusivas.
- Apresentar avisos antes de ataques especiais.
- Alterar comportamento conforme a vida restante.
- Possuir fases de combate.

Evitar inteligência artificial desnecessariamente complexa na primeira versão.

## 20. SISTEMA DE LOOT

Ao derrotar um monstro, o jogador deverá receber:

- Experiência.
- Ouro.
- Possibilidade de equipamentos.
- Possibilidade de consumíveis.
- Possibilidade de materiais.

Apresentar os itens obtidos em uma janela de recompensas.

Mostrar visualmente itens surgindo após a derrota do inimigo.

As recompensas deverão ser vinculadas ao jogador vencedor e enviadas automaticamente ao inventário.

Criar tabelas de loot específicas para cada inimigo.

Chance inicial de um equipamento cair:

- Monstro comum: 15%.
- Elite: 40%.
- Chefe: pelo menos um equipamento garantido.

A raridade de um equipamento comum obtido seguirá inicialmente:

- Comum: 60%.
- Incomum: 25%.
- Raro: 10%.
- Épico: 4%.
- Lendário: 1%.

Chefes deverão possuir tabelas próprias, com chances maiores de itens raros.

Todo sorteio deverá acontecer no servidor.

## 21. SISTEMA DE EQUIPAMENTOS

O painel **Campeão** mostra nome, classe, nível, experiência, sprite original de corpo inteiro e atributos com equipamento.

Os encaixes ativos são Arma principal, Mão secundária, Pedra, Colar, Anel, Runa, Orbe, Tesseracto, Talismã e Tiara. A mão secundária continua acomodando escudos e grimórios nos casos já previstos pelo combate.

O vestuário individual e os acessórios do inventário antigo dão lugar a artefatos do Acervo. A conversão preserva uma instância por peça, com mesmo ID de instância, nível, raridade, atributos efetivos, valor de revenda, aprimoramento e gema. Os artefatos existentes têm prioridade nos encaixes em caso de conflito. A outra instância convertida permanece na mochila ou vai para a recuperação quando estiver cheia. O servidor bloqueia o uso dos espaços aposentados e preserva os extras da mão secundária e as armas.

Tipos de armas:

- Espadas.
- Espadas de duas mãos.
- Machados.
- Martelos.
- Adagas.
- Arcos.
- Bestas.
- Cajados.
- Varinhas.
- Grimórios.

Cada item deverá possuir:

- ID de definição.
- ID individual da instância, quando necessário.
- Nome.
- Descrição.
- Ícone.
- Raridade.
- Nível necessário.
- Classe permitida, quando aplicável.
- Bônus de atributos.
- Valor de venda.
- Possibilidade de aprimoramento.
- Origem do item.

Impedir equipamentos incompatíveis com a classe.

Armas de duas mãos deverão ocupar os espaços correspondentes.

Os bônus dos equipamentos são somados aos atributos naturais do personagem. Cada peça pode combinar o bônus principal com modificadores adicionais. O painel compara os valores totais antes e depois da troca, destacando ganhos, perdas e valores iguais.

Cada instância de equipamento tem um único vínculo de equipagem. A seleção de um espaço abre a mochila filtrada. O servidor valida nível, compatibilidade, capacidade e arma de duas mãos. Durante a batalha, a equipagem fica travada.

As entregas e ofertas que antes concediam vestuário ou acessórios usam os equivalentes do Acervo. Os personagens iniciais já recebem arma e, conforme a classe, escudo. O fluxo de migração cria cópias anteriores das revisões e só grava a conversão depois de reconciliar a posse. O catálogo de referência dos prompts anteriores serve para auditoria, testes e arte do laboratório existente.

### Prompt 03/24 · Armas das três classes

O catálogo em `shared/weapons.ts` contém 45 definições, 15 por classe. IDs de definição e ícones são comuns a todas as cópias da mesma arma. Cada cópia recebe um ID de instância próprio e mantém seus atributos, raridade, origem e aprimoramentos no salvamento. Os cajados e as demais peças anteriores conservam seus IDs e atributos.

| Classe | Equipamentos | Atributos e encaixes |
| --- | --- | --- |
| Guerreiro | 5 espadas, 3 flails, 2 Morning Stars, 1 machado, 1 martelo, 3 escudos | Espadas equilibram força e defesa. Flails usam corrente e favorecem a força. Morning Stars têm cabo rígido e bônus de crítico. Martelos ocupam as duas mãos. Escudos usam a mão secundária. |
| Mago | 10 cajados, 5 grimórios | Cajados acrescentam poder mágico na mão principal. Grimórios equipáveis usam a mão secundária e acrescentam poder mágico, mana e resistência. As afinidades elementais ficam registradas para uso futuro. |
| Arqueiro | 10 arcos, 5 bestas de mão | Arcos ocupam as duas mãos e acrescentam força, agilidade ou crítico. Bestas ocupam a mão principal e usam o bônus de precisão existente. O ataque básico dispensa munição. |

O mercador vende as opções básicas e intermediárias do catálogo. É possível consultar o nível exigido antes de comprar. As opções avançadas vêm de elites e chefões existentes, com nível do inimigo igual ou superior ao da peça. Há uma faixa de até dez níveis acima da exigência, com exceção das peças de nível 50, disponíveis no chefão de nível 75. Nas fontes compatíveis, 25% dos equipamentos sorteados vêm do catálogo novo. Uma em cada dez dessas peças pode subir uma raridade e ganhar +2 no atributo principal, usando o mesmo ícone. A chance de 3% dos cajados lendários anteriores tem prioridade no chefão de nível 75.

As fichas de compra mostram preço, nível, atributos e comparação com a peça em uso quando compatível. Preços de venda do novo catálogo equivalem à metade do valor de compra de referência, arredondada para baixo. A tela de vitória indica o requisito se uma peça ainda estiver acima do nível do jogador. Se faltar espaço, a caixa de recuperação recebe a peça.

### Prompt 04/24 · Armaduras e vestimentas

Registro histórico. Para os encaixes e saques ativos, vale a revisão de equipamento unificado acima.

O catálogo compartilhado inclui 80 peças de vestimenta em 15 conjuntos. Os níveis mínimos são 1, 5, 10, 20 e 40. Cada peça concede dois atributos e ocupa Cabeça, Peitoral, Braços, Luvas, Pernas, Botas ou Capa. Os ornamentos de cabeça usam o mesmo espaço do capacete, chapéu ou capuz.

| Classe | Conjuntos | Atributos |
| --- | --- | --- |
| Guerreiro · 28 peças | Couro, Bronze, Ferro, Aço e Dourado | Defesa física, vida máxima e força |
| Mago · 28 peças | Aprendiz, Floresta, Fogo, Gelo e Arcano | Resistência mágica, mana máxima e poder mágico |
| Arqueiro · 24 peças | Aprendiz, Caçador, Patrulheiro, Sombras e Real | Agilidade, força, chance de crítico e defesa leve |

O identificador do conjunto fica na definição da peça. A ficha indica quantas peças desse conjunto estão equipadas. Cada peça aplica seus bônus individuais, inclusive quando combinada com outros conjuntos. Bônus por quantidade de peças ficam para uma etapa futura. Equipamentos anteriores preservam seus atributos, vínculos e IDs.

O mercador vende todas as peças de nível 1 e 5 e parte das de nível 10 e 20. As outras peças vêm de monstros comuns, elites, chefões ou da conclusão da masmorra, conforme a fonte cadastrada. A fonte exige inimigo do nível da peça até dez níveis acima. As chances iniciais de armadura são 8% em encontros comuns, 16% em elites, 22% em chefões e 40% ao concluir uma masmorra que tenha peças elegíveis. Em grupo, a vitória concede até uma armadura do novo catálogo. O sorteio ocorre depois das recompensas anteriores e usa a mesma caixa de recuperação quando falta espaço. Fontes futuras de nível 40+ ficam marcadas como indisponíveis.

### Prompt 05/24 · Acessórios, pedras preciosas e raridades

Registro histórico. Para os encaixes e saques ativos, vale a revisão de equipamento unificado acima.

O catálogo acrescenta 15 anéis, 15 colares e amuletos e seus níveis mínimos de 1 a 50. Todas as classes podem usar essas peças. Dois anéis de instâncias distintas podem ocupar Anel 1 e Anel 2, e os acessórios de pescoço ocupam Amuleto. Os bônus individuais usam o cálculo de atributos do campeão. O mercador vende as opções básicas e parte das intermediárias. As outras peças vêm dos encontros comuns, elites, chefões e masmorras existentes.

Os dez materiais de aprimoramento são Rubi, Safira, Esmeralda, Ametista, Topázio, Diamante, Ônix, Fragmento de ferro, Cristal de aprimoramento e Cristal dourado. As pedras e os cristais são recompensas de batalha associadas ao nível e à categoria do inimigo. O fragmento conserva o registro anterior dos goblins. Cada material ocupa uma pilha. O mercador compra uma unidade ou a pilha inteira e protege os favoritos. O ferreiro usa cristais em aprimoramentos e as sete pedras nos encaixes.

Os símbolos fornecidos acompanham as cores de raridade na mochila, no Campeão, na loja, na comparação e nas recompensas. O sorteio padrão continua com 60% Comum, 25% Incomum, 10% Raro, 4% Épico e 1% Lendário, condicionado à obtenção de equipamento. As tabelas regionais, chances dos chefões e recompensas anteriores mantêm suas regras. Acessórios, pedras e cristais têm sorteios adicionais e vão para a caixa de recuperação quando falta espaço.

### Expansão 03 · Etapa 02 · Artefatos equipáveis

Registro histórico. Para os encaixes e saques ativos, vale a revisão de equipamento unificado acima.

Pedra, Colar, Anel, Runa, Orbe, Tesseracto, Talismã e Tiara têm posições próprias na ficha do campeão. Qualquer classe pode usar os artefatos a partir do nível da peça. Cristais ocupam Pedra, relíquias ocupam Orbe e amuletos arcanos ocupam Colar. Essência de Fogo e Fragmento Celestial são materiais empilháveis. O filtro Artefatos da mochila reúne as peças e a ficha compara os valores do campeão antes e depois da troca.

Força física aumenta o ataque físico de guerreiros e arqueiros, poder mágico aumenta o ataque dos magos e agilidade entra no cálculo de precisão e esquiva. Os demais bônus ativos usam o vetor de atributos existente. A progressão das peças respeita o nível máximo 50. Cada artefato usa um encaixe próprio com uma instância resgatável na caixa de recuperação.

Ao configurar `TRIBO_ARTIFACT_DROP_RATE`, parte dos novos saques de vestimentas passa a conceder um artefato correspondente. O percentual se aplica depois do sorteio que concedeu uma peça, mantendo a quantidade de itens, o XP e o ouro da recompensa. O padrão é 0. Inventários e equipamentos anteriores continuam sendo lidos pelo mesmo salvamento. Consulte o [relatório da Etapa 02](docs/tribo/expansao03/ETAPA_02.md).

### Expansão 03 · Etapa 03 · Fusão de artefatos

A Alquimista Elara, no Vale do Freixo, oferece Evolução, Receitas especiais e Histórico. Cada fusão comum consome três instâncias distintas da mesma família e grau para produzir uma do próximo grau, de I a VI. Tesseracto do Guardião e Orbe do Alvorecer combinam famílias diferentes e concedem três atributos. A ficha informa os ingredientes, as moedas, os requisitos e os valores previstos. O jogador confirma o consumo. A entrega é garantida.

Peças equipadas, favoritas, protegidas contra fusão ou na caixa de recuperação ficam indisponíveis como ingredientes. Ouro e Moedas Rúnicas têm saldos distintos. Com a oficina de fusão ativa, chefões do mundo de nível 20 ou mais concedem Essência de Luz e os de nível 35 ou mais também concedem uma Moeda Rúnica.

O servidor grava o consumo, o débito, a entrega e o histórico juntos. Reenviar a mesma confirmação retorna o mesmo comprovante. Os dados ficam no salvamento do personagem, com a versão da receita e as instâncias consumidas e produzidas. Consulte o [relatório da Etapa 03](docs/tribo/expansao03/ETAPA_03.md).

## 22. INVENTÁRIO

A mochila começa com 40 espaços. As expansões para 60, 80 e 100 custam, respectivamente, 500, 1.000 e 2.000 moedas de ouro. O servidor valida a próxima etapa e desconta o valor na mesma gravação do progresso.

Cada equipamento na mochila ocupa um espaço. Equipamentos em uso ficam no painel Campeão. Cada tipo de consumível ou material ocupa um espaço, independentemente da quantidade empilhada. O contador exibe os espaços ocupados e disponíveis.

A grade oferece filtros Todos, Armas, Artefatos, Poções e consumíveis, Livros de habilidades, Materiais e Favoritos. A ordenação aceita nome, raridade, nível e data de aquisição. A ficha do item mostra atributos e comparação com o equipamento em uso. A venda requer proximidade do mercador e bloqueia peças equipadas e favoritas.

Recompensas que excedem a capacidade vão para uma caixa de recuperação persistente, acessível pela mochila e pela tela de vitória quando aplicável. A caixa não expira. O jogador recolhe uma entrada quando há espaço ou uma pilha compatível. Saves anteriores mantêm equipamentos, vínculos de equipagem, poções, materiais e progresso.

## 23. FERREIRO E APRIMORAMENTO

Dorian atende na Vila do Freixo. O campeão caminha até a forja e abre o atendimento ao chegar. Dorian e os ferreiros regionais oferecem aprimoramento, encaixe de pedra e comércio de equipamentos pelo catálogo existente.

Armas, escudos, grimórios, armaduras e vestimentas podem ser aprimorados de +1 a +5 com ouro e materiais. O nível acrescenta de 10% a 50% ao valor original do atributo principal registrado na peça. Os bônus dos antigos aprimoramentos regionais são preservados como mínimo para as peças que já os receberam. A mochila e o painel Campeão exibem o nível e abrem uma ficha com o atributo original, a melhoria, a pedra e o total.

Armas principais, peitorais, anéis e amuletos aceitam uma pedra cada. O encaixe custa 100 ouro. A troca exige confirmação e devolve a pedra anterior à mochila. A operação fica indisponível quando a mochila não pode receber a pedra anterior, considerando o espaço que o consumo da nova pedra pode liberar.

As melhorias têm sucesso garantido. O servidor grava os custos e o resultado em uma única revisão do personagem. A forja usa os fragmentos dos goblins e os cristais já encontrados em batalha.

## 24. FORJA DAS LENDAS E SISTEMA DE SKINS

### Galeria e componentes

A Forja das Lendas será a galeria de exposição e fabricação de skins. A galeria apresentará todas as skins publicadas do catálogo, inclusive as bloqueadas, com prévia do visual completo e detalhes de fabricação. Cada coleção definirá, por classe, as variantes, o conjunto obrigatório de componentes e uma receita versionada por componente. Capacete, peitoral, luvas, braçadeiras, calça e botas são a configuração inicial. Coleções podem usar combinações diferentes.

Cada componente é um registro virtual da fabricação. Ele fica escurecido enquanto incompleto e iluminado, com indicação de conclusão, após ser fabricado. Componentes virtuais só existem na galeria. A skin completa, ao ser equipada no futuro guarda-roupa, substitui a aparência do campeão e aplica seu pacote de atributos uma vez.

### Receitas e reservas

Cada receita pode pedir artefatos individuais de determinados tipos e graus, materiais empilháveis e um custo do jogo. Exemplo de referência para as luvas da Guardião Celestial. A receita usa 15 Pedras da Luz, 18 Colares de Safira, 25 Olhos do Dragão e 15 Diamantes.

A ficha mostra exigência, quantidade livre, quantidade depositada, quantidade faltante e eventual custo para cada componente. O jogador pode depositar em várias sessões. O servidor reserva tanto os IDs de artefatos quanto as quantidades de materiais. O estoque livre exclui tudo que estiver reservado para venda, fusão, outras receitas ou gasto. Equipamentos em uso e itens protegidos continuam indisponíveis. A fabricação consome a reserva e o custo, marca o componente como concluído e grava o histórico em uma transação com chave de operação.

A skin completa é desbloqueada quando todos os componentes obrigatórios foram concluídos ou quando uma compra direta é confirmada. Atributos e alteração visual se aplicam apenas à skin completa equipada. Seu pacote de atributos é o mesmo quando obtida por fabricação ou compra direta.

### Aquisição, compras e devolução

As skins especiais terão três caminhos compatíveis. A pessoa pode fabricar todos os componentes com coleta e fusão, comprar diretamente a skin completa ou comprar lotes fixos e opcionais de materiais. A aquisição jogando prioriza os drops dos materiais necessários. Cada oferta tem preço fixo, conteúdo e quantidade conhecidos antes de confirmar. O projeto pode entregar materiais por monstros, chefões, masmorras, missões e eventos quando o catálogo indicar a fonte.

Se a compra direta concluir uma skin com fabricação iniciada, a mesma transação que desbloqueia a skin libera as instâncias e quantidades ainda reservadas para ela. Valores e itens já consumidos em componentes concluídos permanecem no histórico. A entrega devolvida vai à mochila ou à caixa de recuperação conforme a capacidade. Se compra e fabricação disputarem a mesma skin, o servidor resolve uma operação por vez pela revisão do personagem e devolve o resultado persistido em repetição da mesma chave.

O servidor será a fonte de verdade para catálogos, quantidades livres e depositadas, reservas, fusões, custos, compras, desbloqueios e inventário. A galeria e o guarda-roupa entram na Etapa 04, a renderização na 05, o processo de materiais e fabricação na 06, as ofertas na 07 e a integração de pagamentos em ambiente de testes na 08.

## 25. SISTEMA DE MISSÕES

Criar NPCs responsáveis por oferecer missões.

Tipos iniciais:

- Derrotar determinada quantidade de monstros.
- Derrotar um chefe.
- Coletar determinada quantidade de materiais.
- Completar uma masmorra.
- Entregar itens a outro NPC.
- Visitar uma região.

Mostrar ícone de exclamação sobre NPCs com missões disponíveis.

Mostrar indicador diferente para missões concluídas.

Cada missão deverá possuir:

- ID.
- Nome.
- Descrição.
- NPC responsável.
- Nível necessário.
- Objetivos.
- Progresso.
- Recompensas.
- Estado.

Implementar missões principais, secundárias e, posteriormente, diárias.

O progresso deverá ser atualizado automaticamente pelo servidor.

Exemplo:

Missão: A infestação de slimes.

Objetivo: derrotar 5 slimes.

Recompensa:

- 150 XP.
- 100 moedas de ouro.
- 3 poções de vida.

Impedir resgate duplicado.

## 26. MASMORRAS

Criar masmorras acessíveis por entradas físicas no mapa.

Cada masmorra deverá possuir etapas sequenciais de combate.

Exemplo:

- Etapa 1: Slime.
- Etapa 2: Goblin.
- Etapa 3: Esqueleto.
- Etapa 4: Orc de Elite.
- Etapa 5: Chefe final.

Não permitir acesso direto ao chefe sem derrotar os inimigos anteriores.

Manter HP e MP entre os combates.

Permitir utilização de consumíveis entre as etapas.

Se o jogador morrer, encerrar a tentativa e retornar à entrada.

Conceder as recompensas individuais dos inimigos derrotados uma única vez.

Conceder recompensa especial ao concluir a masmorra.

A primeira masmorra deverá possuir cinco etapas.

Preparar suporte a masmorras cooperativas futuramente.

## 27. CHEFES

Criar chefes visíveis no mapa e chefes exclusivos de masmorras.

Cada chefe deverá possuir:

- Sprite maior ou visual diferenciado.
- Nome destacado.
- Vida superior.
- Habilidades exclusivas.
- Animações especiais.
- Tabela de recompensas exclusiva.
- Possibilidade de equipamentos raros.
- Tempo de respawn configurável.

Chefes de mundo inicialmente poderão ser enfrentados individualmente.

Preparar sistema futuro de chefes cooperativos, com registro de contribuição dos participantes e recompensas individuais.

## 28. ECONOMIA

Utilizar apenas duas moedas inicialmente.

### Ouro

Moeda comum obtida ao:

- Derrotar inimigos.
- Completar missões.
- Vender itens.
- Derrotar chefes.
- Completar masmorras.

Utilizada para:

- Comprar poções.
- Comprar equipamentos.
- Aprimorar equipamentos.
- Criar guildas.
- Adquirir serviços de NPCs.

### Cristais

Moeda premium utilizada para:

- Comprar skins.
- Comprar efeitos cosméticos.
- Adquirir personalizações.

Permitir obtenção limitada de cristais em eventos e conquistas.

Evitar uma economia excessivamente complexa.

O jogador deverá iniciar com 100 moedas de ouro e 0 cristais.

## 29. COMPRAS COM DINHEIRO REAL

Preparar integração com Google Play Billing.

Pacotes iniciais propostos:

- 100 cristais: R$ 4,99.
- 300 cristais: R$ 12,99.
- 700 cristais: R$ 24,99.
- 1.500 cristais: R$ 49,99.

Os valores são referências de balanceamento. Os preços efetivamente exibidos deverão ser retornados pela loja da plataforma.

Implementar futuramente:

- Validação de compras no servidor.
- Verificação de tokens com a API do Google Play.
- Registro de transações.
- Proteção contra recompensas duplicadas.
- Reconhecimento ou consumo adequado das compras.
- Tratamento de compras pendentes e canceladas.
- Tratamento de reembolsos.

Não creditar cristais apenas porque o cliente informou que a compra foi realizada.

Durante o desenvolvimento, utilizar um ambiente de testes identificado claramente.

Não ativar cobranças reais antes da configuração e validação oficial da loja.

## 30. SISTEMA DE GUILDAS

Desbloquear guildas no nível 10.

Permitir:

- Criar guilda.
- Escolher nome.
- Escolher emblema.
- Pesquisar guildas.
- Solicitar entrada.
- Aceitar ou recusar solicitações.
- Convidar jogadores.
- Sair da guilda.
- Remover membros conforme permissões.
- Visualizar membros online.
- Chat da guilda.
- Missões coletivas.
- Progressão da guilda.

Cargos:

- Líder.
- Vice-líder.
- Oficial.
- Membro.

Custo inicial para criar guilda: 10.000 moedas de ouro.

Limite inicial: 20 membros.

As guildas deverão ganhar experiência por atividades coletivas.

Preparar futuras expansões:

- Chefes exclusivos de guilda.
- Raids cooperativas.
- Ranking de guildas.
- Guerras entre guildas.
- Recompensas coletivas.

Implementar permissões de cargos no servidor.

## 31. MULTIPLAYER ONLINE

As regras de presença, equipes de até três jogadores, chat e arena voluntária estão no [Prompt 20/22](#prompt-2022--multiplayer-e-funcionalidades-sociais).

## 32. SEGURANÇA E ANTICHEAT

Utilizar arquitetura server-authoritative.

O servidor deverá ser responsável por:

- Atributos.
- Cálculo de dano.
- Validação dos turnos.
- Experiência.
- Ouro.
- Cristais.
- Sorteios de loot.
- Inventário.
- Equipamentos.
- Missões.
- Estado das batalhas.
- Compras.
- Guildas.
- Movimentação válida.

Nunca confiar em valores de recompensas enviados pelo cliente.

Validar velocidade de movimento, distância de interação e frequência de ações.

Utilizar controle de concorrência e transações atômicas.

Impedir:

- Duplicação de itens.
- Duplicação de recompensas.
- Alteração indevida de saldo.
- Ataques fora do turno.
- Consumo duplicado de itens.
- Resgate duplicado de missões.
- Exploração de requisições repetidas.
- Acesso aos personagens de outros jogadores.

Utilizar RLS no Supabase.

Nunca expor chaves administrativas, credenciais ou service role keys no cliente.

## 33. BANCO DE DADOS

Criar migrations versionadas para as entidades necessárias:

- Profiles.
- Characters.
- Character Progress.
- Classes.
- Skills.
- Character Skills.
- Item Definitions.
- Item Instances.
- Inventory.
- Equipment.
- Skins.
- Character Skins.
- Monster Definitions.
- World Zones.
- Spawn Points.
- Quests.
- Character Quests.
- Battles.
- Battle Actions.
- Dungeon Runs.
- Currency Ledger.
- Purchases.
- Guilds.
- Guild Members.
- Guild Requests.
- Guild Quests.
- Friends.
- Parties.
- Chat Messages.
- Reward Claims.
- Audit Logs.

Utilizar IDs únicos, relacionamentos, índices, restrições de integridade e políticas de acesso.

Criar dados iniciais de desenvolvimento através de seeds.

Não armazenar senhas diretamente.

## 34. INTERFACE DO JOGO

### Tela inicial

- Logo provisório.
- Jogar.
- Configurações.
- Créditos.

### Seleção de personagem

- Escolha da classe.
- Masculino ou feminino.
- Prévia do personagem.
- Descrição da classe.
- Atributos.
- Campo para nome.
- Botão Criar Personagem.

### Interface do mapa

Parte superior:

- Avatar.
- Nível.
- Barra de vida.
- Barra de mana.
- Barra de experiência.
- Ouro.
- Cristais.

Parte inferior:

- Personagem.
- Inventário.
- Habilidades.
- Missões.
- Guilda.
- Loja.

Adicionar minimapa em posição apropriada, sem comprometer a visibilidade.

### Interface de batalha

- Cenário temático.
- Jogador à esquerda.
- Inimigo à direita.
- Barras de vida.
- Informações de status.
- Registro resumido das ações.
- Botões de combate.

Utilizar identidade visual medieval, com elementos de pedra, couro, metal, pergaminho e detalhes dourados.

Priorizar legibilidade e facilidade de uso.

Não criar interfaces sobrecarregadas.

## 35. SISTEMA DE DERROTA

Ao perder uma batalha:

- Não remover equipamentos.
- Não remover experiência acumulada.
- Não aplicar penalidades severas.
- Não remover ouro.
- Retornar à vila ou ponto seguro.
- Restaurar parte da vida e da mana.

Valor inicial de recuperação: 50% de HP e MP máximos.

Permitir recuperação completa gratuitamente em um NPC da vila.

A derrota deverá ser uma oportunidade de melhorar o personagem, não um motivo para abandonar o jogo.

## 36. TUTORIAL INICIAL

Ao criar o personagem:

1. Apresentar a movimentação.
2. Orientar o jogador a conversar com o NPC inicial.
3. Entregar a primeira missão.
4. Ensinar a selecionar um monstro.
5. Ensinar a atacar.
6. Ensinar a usar uma habilidade.
7. Ensinar a utilizar uma poção.
8. Entregar as recompensas.
9. Ensinar a equipar um item.
10. Apresentar o inventário.
11. Apresentar o comerciante.
12. Liberar a exploração livre.

O jogador deverá iniciar com:

- Arma básica da classe.
- Vestimenta básica.
- 5 poções de vida.
- 5 poções de mana.
- 100 moedas de ouro.

A primeira missão deverá conduzir naturalmente o jogador até o nível 2.

Permitir ignorar o tutorial.

## 37. ÁUDIO

Preparar suporte para:

- Música da vila.
- Música da floresta.
- Música de batalha.
- Música de chefe.
- Efeitos de espada.
- Disparos de flechas.
- Magias.
- Dano.
- Cura.
- Level-up.
- Recompensas.
- Cliques de interface.

Utilizar apenas arquivos próprios, fornecidos ou com licenças compatíveis.

Incluir controles independentes de volume.

## 38. ORGANIZAÇÃO DO DESENVOLVIMENTO

### Fase 1 — Fundação e protótipo jogável

- Documentação.
- Estrutura do projeto.
- Cliente e servidor.
- Configuração inicial do banco.
- Tela inicial.
- Cadastro e login.
- Seleção dos seis personagens.
- Mapa inicial.
- Movimentação.
- Spawn de monstros.
- Combate por turnos.
- Experiência.
- Level-up.
- Ouro.
- Loot básico.
- Inventário.
- Equipamento inicial.
- Salvamento no servidor.

### Fase 2 — Conteúdo PvE

- NPCs.
- Missões.
- Novos monstros.
- Habilidades.
- Poções.
- Comerciantes.
- Ferreiro.
- Masmorra.
- Chefe.
- Novos equipamentos.
- Efeitos de batalha aprimorados.

### Fase 3 — Sistemas sociais

- Jogadores visíveis em tempo real.
- Chat.
- Amigos.
- Grupos.
- Guildas.
- Missões coletivas.
- Primeiros combates cooperativos.

### Fase 4 — Expansão

- Novos mapas.
- Progressão até nível 50.
- Novos chefes.
- Equipamentos raros.
- Skins.
- Eventos.
- Balanceamento.

### Fase 5 — Publicação

- Integração Android.
- Google Play Billing.
- Testes em celulares reais.
- Otimização.
- Segurança.
- Testes de carga.
- Correções.
- Preparação para Google Play Store.

## 39. TESTES OBRIGATÓRIOS

Criar testes automatizados para:

- Cálculo de dano físico.
- Cálculo de dano mágico.
- Ataque crítico.
- Defesa.
- Consumo de mana.
- Level-up.
- Experiência excedente.
- Equipamentos.
- Sorteio de loot.
- Inventário cheio.
- Recompensas duplicadas.
- Compra duplicada.
- Permissões de guilda.
- Reconexão.
- Salvamento e restauração de progresso.

Testar também o jogo em resoluções mobile.

Ao implementar funcionalidades, executar build, verificação de tipos e testes.

Não declarar funcionalidades concluídas se elas ainda forem placeholders, simulações ou não estiverem integradas.

## 40. ORDEM DE EXECUÇÃO IMEDIATA

Inicie exclusivamente pela Fase 1.

Não tente implementar todas as funcionalidades do MMORPG de uma única vez.

Primeiro, criar os arquivos obrigatórios de documentação.

Depois, implementar a estrutura técnica e uma versão jogável do ciclo principal.

O primeiro protótipo deverá permitir:

1. Criar uma conta de desenvolvimento.
2. Escolher um dos seis personagens fornecidos.
3. Entrar no mapa inicial.
4. Movimentar o personagem por toque.
5. Visualizar monstros no mapa.
6. Selecionar um slime.
7. Iniciar uma batalha por turnos.
8. Atacar e utilizar habilidades.
9. Derrotar o inimigo.
10. Receber ouro e experiência.
11. Receber possíveis itens.
12. Equipar itens obtidos.
13. Subir de nível.
14. Salvar o progresso.
15. Sair e retornar ao jogo mantendo o progresso.

Caso as credenciais do Supabase ainda não estejam configuradas, criar um modo de desenvolvimento claramente identificado e documentar como configurar o ambiente online real.

Não inventar credenciais ou endpoints de produção.

Não desenvolver apenas telas estáticas.

O jogo deverá possuir mecânicas funcionais e integradas.

Ao finalizar a primeira etapa, informar:

- O que foi implementado.
- O que ainda não foi implementado.
- Quais arquivos foram criados.
- Quais configurações são necessárias.
- Como executar o jogo localmente.
- Como acessar a versão de teste no navegador.
- Quais testes foram realizados.
- Quais problemas foram encontrados.

Preservar o objetivo de um RPG mobile multiplayer acessível para iniciantes durante todas as futuras etapas de desenvolvimento.

INICIE O DESENVOLVIMENTO.
## Expansão do mapa-múndi

O Vale do Freixo e as cinco regiões formam um mapa contínuo, ligado por uma estrada. A Floresta Esmeralda, a Floresta do Esquecimento, as Montanhas do Gelo Eterno, as Terras da Cinza e o Reino das Sombras têm níveis recomendados de 10, 20, 30, 40 e 50. A exploração a pé começa no nível 1. A viagem rápida exige proximidade de um portal e segue a cadeia de chefões regionais descrita no Prompt 18.

Cada região tem mais de cinco vezes a área caminhável do mapa inicial. Toda região tem povoado, loja, ferreiro, hospedaria, expedição, recurso renovável, baú, santuário, masmorra de cinco etapas e chefe no mundo. Os inimigos comuns começam com poder de ataque de 110, 300, 500, 680 e 850 conforme a região. O dano sofrido passa pela defesa do herói, com mitigação adicional de 12 pontos por nível em encontros regionais. A vida e o poder de ataque aumentam para elites e chefões. Cada monstro pode deixar equipamento. Chefões sempre geram equipamento. Quando a mochila está cheia, a peça vai para a caixa de recuperação. O chefe do Reino das Sombras tem nível 75. O nível máximo do herói segue em 50.

A Fúria é gravada no personagem e ganha 25 pontos por turno ofensivo que acerta. O saldo acompanha o personagem entre batalhas, inclusive após vitória, derrota, fuga, a cada etapa da masmorra, durante viagens, no descanso e ao voltar ao jogo. Ao chegar a 100, o especial da classe gasta a carga inteira e tem multiplicador de dano 4,5 antes dos bônus. Os três especiais miram todos os inimigos vivos. O servidor calcula acerto e crítico para cada alvo.

- Guerreiro e Guerreira usam **Espada da Justiça**. Uma espada cai sobre a formação, e o impacto explode no chão.
- Arqueiro e Arqueira usam **Chuva Mortal**. Uma chuva de flechas cai sobre os adversários.
- Mago e Maga usam **Ira dos Deuses**. Uma bola de fogo cai do céu e explode no chão. Cada inimigo atingido que sobreviver tem 35% de chance de sofrer queimadura pelos três turnos seguintes.

Coletas têm 30 segundos de recarga. Baús, santuários e expedições podem ser resgatados uma vez por personagem. As forjas regionais aplicam a mesma tabela de aprimoramentos e encaixes usada por Dorian. A loja apresenta a ficha completa do item antes de confirmar a venda.

### Prompt 10/24 · Pântano Sombrio e Cemitério das Almas

O Vale do Freixo, a Vila do Freixo, o Bosque Ocidental e as Ruínas do Freixo já pertenciam à área inicial. A Floresta Esmeralda e o Reino das Sombras continuam no mundo. A Floresta do Esquecimento é o território arenoso já cadastrado como `deserto` e corresponde ao Deserto dos Esquecidos. As Montanhas do Gelo Eterno correspondem às Montanhas Congeladas, e as Terras da Cinza correspondem às Terras Vulcânicas. Os níveis efetivos, as coordenadas e os encontros desses mapas foram preservados.

| Região nova | Nível recomendado | Conexão a pé | Terreno |
| --- | --- | --- | --- |
| Pântano Sombrio | 15 a 20 | Duas entradas ao sul dos campos da Floresta Esmeralda | Canal de água profunda, duas pontes de madeira, caminhos de terra e ruínas |
| Cemitério das Almas | 30 a 40 | Duas entradas ao sul dos campos das Montanhas do Gelo Eterno | Caminhos de pedra, cercas, sepulturas, árvores mortas e cripta fechada |

As conexões permitem ida e volta a pé. O mapa-múndi oferece **Caminhar até a entrada** nas novas regiões. O nível recomendado é exibido nas placas, no mapa-múndi e ao chegar. A viagem rápida segue a cadeia de chefões regionais. Cada povoado tem um ponto de chegada junto ao portal, mercador, hospedaria e ferreiro.

O descanso e as caminhadas mantêm o saldo de Fúria. Os locais para missões, monstros, chefões e masmorras ficam identificados e reservados. A construção e o NPC do ferreiro usam o visual de Dorian em todos os povoados. Os sete ferreiros regionais ficam em suas estações, com o mesmo atendimento de comércio, aprimoramento e encaixe.


### Prompt 11/24 · Monstros regionais e espera em combate

| Região do jogo | Nível base dos novos encontros | Criaturas |
| --- | --- | --- |
| Pântano Sombrio | 15 a 18 | Sanguessuga Gigante, Crocodilo do Musgo, Sapo Venenoso e Guardião do Pântano |
| Floresta do Esquecimento | 20 a 23 | Escorpião Gigante, Víbora do Deserto, Saqueador Esquelético e Golem de Arenito |
| Montanhas do Gelo Eterno | 30 a 33 | Lobo Branco, Aranha Glacial, Elemental de Gelo e Troll das Neves |
| Cemitério das Almas | 30 a 35 | Espadachim Esqueleto, Espectro Sombrio, Cervo Zumbi e Mago Esqueleto |
| Terras da Cinza | 40 a 43 | Gosma de Magma, Cão de Obsidiana, Morcego de Fogo e Demônio de Basalto |

A ficha de encontro mostra nome, nível, categoria e dificuldade em relação ao campeão. Raros e elites têm indicação própria no mapa. Cada criatura fica acessível pela caminhada e inicia o combate pela ficha de aproximação. Os locais reservados para missões, masmorras e chefões no Pântano e no Cemitério continuam reservados. Cervo Zumbi e Mago Esqueleto reaproveitam os cadastros existentes. O Lobo Branco tem uma cabeça e é uma espécie distinta do Lobo Branco de Duas Cabeças.

Guerreiro, Arqueiro, Mago e Maga usam os ciclos de espera dos vídeos oficiais na arena. As poses de ataque e os efeitos de habilidades continuam sendo executados pelo fluxo de turno. O modo de movimento reduzido carrega um quadro estático. Cajados com arte de batalha própria usam a animação do equipamento.

Os novos encontros concedem XP, ouro e itens pela mesma operação de vitória dos encontros existentes. A categoria e o progresso da luta continuam no save ao recarregar. Os itens excedentes são encaminhados à recuperação da mochila. Veja [Balanceamento](BALANCING.md) e [Assets](ASSETS.md) para as tabelas.


## Equipamentos e consumíveis na loja

A loja principal separa Armas, Artefatos, Poções, Materiais, Skins, Kits e Moedas Rúnicas em abas. Cada aba mostra somente seu catálogo e inventário de venda. Livros de habilidades seguem em uma seção acessível da loja, com seu atendimento especializado nos NPCs. No Android e no PC as abas e o botão de fechar permanecem acessíveis durante a rolagem. Os produtos de skins, kits e Moedas Rúnicas serão controlados pelo catálogo futuro de ofertas.


É possível comprar equipamentos de várias categorias e conferir cada encaixe pelo painel **Campeão**. Itens vazios podem listar equipamentos compatíveis do inventário. O Elixir de Experiência acrescenta 25% ao XP de cada uma das próximas cinco vitórias e só pode ser consumido fora de batalha. Outro elixir fica indisponível até o efeito terminar. Para a classe Mago, a arma principal muda de aparência conforme o cajado equipado. O Cajado da Aurora Glacial (branco-azulado) tem o maior bônus entre os cinco novos cajados.

### Prompt 08/24 · Poções e consumíveis

A mochila reúne os consumíveis em pilhas por tipo. A ficha mostra efeito, raridade, nível, quantidade e valor de venda. O mercador desbloqueia compras por nível e informa o total antes da confirmação. Recompensas de combate, masmorra, missão e baú usam a caixa de recuperação quando uma nova pilha excede a capacidade.

Na batalha, **Itens** mostra os consumíveis carregados e o motivo de cada bloqueio. Uma utilização bem-sucedida gasta o turno do campeão. Vida e mana respeitam seus máximos. O antídoto remove só o veneno. O elixir completo recupera HP e MP de campeões vivos. O pergaminho exige confirmação e leva ao Acampamento do Freixo fora de batalhas e masmorras.

Força, defesa e poder mágico duram três turnos de ação em batalha. A defesa conta ações dos inimigos, incluindo as reações ao uso da poção. Força e poder mágico contam as três ações seguintes do campeão. Efeitos ativos da mesma poção impedem outra dose. Quando uma técnica e uma poção alteram o mesmo atributo, vale o maior bônus, com contagens independentes. Os três bônus por turnos saem ao encerrar o combate.

As pilhas antigas de vida e mana passam a corresponder às poções pequenas. As quantidades anteriores de força e defesa também são mantidas. Um efeito legado de força ou defesa ainda ativo em um combate salvo recebe três turnos no carregamento. O Elixir de Experiência continua disponível.

### Prompt 09/24 · Correções de jogabilidade

As barras do campeão seguem Vida, Mana e Escudo. O valor do escudo indica a duração restante da proteção sobre a capacidade de dois turnos. Escudo Mágico e Postura Defensiva mantêm suas porcentagens de absorção e descontam a reação do turno de ativação.

O jogador pode clicar no acampamento do Vale do Freixo ou em uma hospedaria regional para caminhar até o atendimento. Ao chegar, o menu de descanso abre automaticamente. Um descanso gratuito restaura toda a vida e a mana em uma ação salva pelo servidor, fora de batalhas e masmorras.

As poções de vida pequena, média e grande continuam com 40, 120 e 300 HP. As três podem ser compradas no nível indicado e usadas no mapa ou em combate, agrupadas nas pilhas do Prompt 08. Durante a batalha uma poção de vida válida gasta um turno.

### Chances de combate e cajados lendários

Cada golpe calcula acerto a partir da precisão do atacante e da esquiva do alvo. O acerto tem piso de 65% e teto de 99%. A chance de crítico de um golpe que acertou cresce com o nível e o equipamento, até 55%. Um crítico causa 50% mais dano. As poções legadas de crítico e poder arcano mantêm seus efeitos de três minutos.

Os quatro cajados de mago de nível 50 aumentam de 105 a 165 MAG e de 16% a 32% o dano de habilidades mágicas, incluindo Ira dos Deuses. A loja cobra de 8.500 a 15.000 ouro. Chefões acima do nível 70 têm 3% de chance de deixar um dos quatro cajados, com a mesma probabilidade para cada modelo.

### Monstros por região

| Área | Encontros comuns e de elite |
| --- | --- |
| Vale e Ruínas do Freixo | Goblin, Slime, Lobo Cinzento e Barata Gigante |
| Floresta Esmeralda | Rato Monstro, Goblin Vermelho, Árvore Monstro, Macaco de Um Olho e Barata Gigante |
| Floresta do Esquecimento | Águia Vermelha, Cobra Monstro, Verme Gigante, Inseto Monstro e Aranha Gigante |
| Montanhas do Gelo Eterno | Corvo de Três Olhos, Goblin Azul, Hipogrifo, Macaco Branco e Lobo Branco de Duas Cabeças |
| Terras da Cinza | Águia Negra, Javali-Caveira, Urso-Caveira, Homem de Pedra e Elfo Monstro |
| Reino das Sombras | Ciclope, Cervo Zumbi, Mago Esqueleto, Corvo de Três Olhos, Aranha Gigante e Cobra Monstro |

O Esqueleto aparece na Cripta do Freixo. Na arena, o campeão usa um sprite 20% mais alto, com os pés na mesma linha de chão.

## Prompt 12/24 · Chefões regionais e minibosses

| Área | Chefão e nível | Miniboss e nível | Material do chefão |
| --- | --- | --- | --- |
| Vale do Freixo | Rei da Floresta · 8 | Javali Blindado · 5 | Fragmento Ancestral |
| Pântano Sombrio | Hidra do Pântano · 19 | Cogumelo Venenoso Gigante · 16 | Escama da Hidra |
| Floresta do Esquecimento | Faraó de Arenito · 27 | Escaravelho Imperial · 23 | Selo do Faraó |
| Montanhas do Gelo Eterno | Dragão Glacial · 39 | Yeti Glacial · 34 | Cristal Glacial |
| Cemitério das Almas | Rei dos Mortos · 36 | Cavaleiro Sem Cabeça · 33 | Essência Sombria |
| Terras da Cinza | Dragão de Magma · 50 | Minotauro de Obsidiana · 43 | Escama de Magma |

| Criatura | Técnicas |
| --- | --- |
| Rei da Floresta | Investida ancestral, Proteção da floresta, Fúria da natureza |
| Javali Blindado | Investida brutal, Couro resistente |
| Hidra do Pântano | Mordida venenosa, Ataque triplo, Regeneração |
| Cogumelo Venenoso Gigante | Esporos tóxicos, Nuvem venenosa |
| Faraó de Arenito | Maldição antiga, Armadura de pedra, Impacto do deserto |
| Escaravelho Imperial | Mandíbulas de bronze, Carapaça reforçada |
| Dragão Glacial | Sopro congelante, Ataque com garras, Barreira de gelo |
| Yeti Glacial | Golpe congelante, Fúria das montanhas |
| Rei dos Mortos | Explosão sombria, Drenagem de vida, Maldição espectral |
| Cavaleiro Sem Cabeça | Espada espectral, Defesa sombria |
| Dragão de Magma | Sopro de fogo, Erupção vulcânica, Fúria de magma |
| Minotauro de Obsidiana | Machado flamejante, Investida de obsidiana |

Chefões e minibosses têm bases fixas, com marca vermelha ou laranja, respectivamente. A ficha permite voltar ao mapa sem iniciar a luta e indica a dificuldade, as principais recompensas, as vitórias e o prazo de retorno. Chefões têm uma fase enfurecida independente da Fúria do campeão. As técnicas mais fortes dão oportunidade de reagir quando anunciadas. Níveis recomendados, portais, estruturas das regiões e pontos dos chefões anteriores permanecem válidos.

No Pântano e no Cemitério, os chefões ocupam os locais preparados no Prompt 10. O Dragão Glacial reaproveita cadastro e base. Faraó e Dragão de Magma entram em novas bases nas mesmas regiões de Imperador Escorpião e Titã das Chamas. O Guardião do Freixo mantém sua base nas ruínas.

A população passou de 114 para **228 inimigos móveis** em 11 áreas. Após derrotar um encontro, seus inimigos reaparecem juntos em outro ponto caminhável da mesma área, afastados de obstáculos e serviços. O servidor salva o ponto e o tempo restante por campeão. Os materiais do chefe são empilháveis na mochila e podem seguir para a caixa de recuperação. As receitas específicas continuam previstas. Os parâmetros e os atributos completos estão no [Balanceamento](BALANCING.md).

## Prompt 13/24 · Masmorras e exploração especial

| Masmorra | Região | Nível recomendado | Salas e encontros na ordem |
| --- | --- | ---: | --- |
| Caverna dos Ancestrais | Vale do Freixo | 6 | 3 · Slime, Javali Blindado, Rei da Floresta |
| Gruta Venenosa | Pântano Sombrio | 18 | 4 · Sanguessuga Gigante, Sapo Venenoso, Cogumelo Venenoso Gigante, Hidra do Pântano |
| Tumba do Faraó | Floresta do Esquecimento | 24 | 4 · Escorpião Gigante, Golem de Arenito, Escaravelho Imperial, Faraó de Arenito |
| Caverna Glacial | Montanhas do Gelo Eterno | 34 | 5 · Lobo Branco, Aranha Glacial, Elemental de Gelo de elite, Yeti Glacial, Dragão Glacial |
| Cripta dos Condenados | Cemitério das Almas | 35 | 5 · Espadachim Esqueleto, Espectro Sombrio, Mago Esqueleto, Cavaleiro Sem Cabeça, Rei dos Mortos |
| Fortaleza de Magma | Terras da Cinza | 46 | 6 · Gosma de Magma, Morcego de Fogo, Cão de Obsidiana, Demônio de Basalto de elite, Minotauro de Obsidiana, Dragão de Magma |

O jogador toca na entrada, caminha até ela e confirma a entrada. Nas regiões com criptas anteriores, **Etapas da cripta** permite iniciar o modo anterior. As tentativas antigas já em andamento continuam disponíveis. Todas as novas entradas são livres, com dificuldade e nível recomendado na ficha.

Cada ambiente usa o mesmo controle de toque ou mouse do mapa. A vitória libera o portão. O jogador abre o portão diretamente ou aciona uma alavanca em uma sala específica. As passagens avançam mediante confirmação. Os baús comuns abrem livremente. Uma chave do tipo certo abre o baú especial e só é consumida após a confirmação bem-sucedida. As chaves são empilháveis e podem ser encontradas na primeira sala e em recompensas de combate.

O santuário opcional recupera até metade da vida e da mana uma vez por tentativa nas cinco aventuras regionais após a Caverna dos Ancestrais. O herói conserva os recursos entre salas, com as regras de nível, poções, escudo e Fúria usuais. Os chefões reutilizam as técnicas, avisos e fase enfurecida do Prompt 12. Uma retirada de combate volta à sala. A desistência confirmada ou derrota encerra a tentativa com uma recarga de cinco minutos. O portal da sala final devolve o campeão à entrada.

A tela de vitória final separa os ganhos da exploração do bônus de conclusão. A primeira conclusão de cada masmorra aumenta seu bônus. O servidor guarda a posição, a tentativa, o estado da batalha, recompensas, objetos usados, vitórias e prazos. A mochila e a caixa de recuperação continuam recebendo os itens. Menus, mochila e lojas têm fechamento visível no topo. As lojas mostram saldo e as poções de vida na barra fixa.

Veja [Balanceamento](BALANCING.md) e [Assets](ASSETS.md) para probabilidades, recargas e arquivos.

## Prompt 14/24 · Missões principais, secundárias e diárias

As missões do diário passam por seis estados: Bloqueada, Disponível, Aceita, Em andamento, Objetivos concluídos e Recompensa resgatada. Ao tocar no NPC, o campeão caminha até o raio de interação. O indicador de entrega tem prioridade sobre os indicadores de novas missões. O diário permite filtrar por Principais, Secundárias, Diárias e Concluídas. Até três missões podem ficar acompanhadas no mapa. O botão de minimizar e as escolhas são salvos por campeão.

### Missões cadastradas

| Área e NPC | Missões |
| --- | --- |
| Vale do Freixo · Lia, a Patrulheira | **Principais, em ordem:** Primeiros passos (3 batalhas comuns), Preparando o campeão (mochila e arma equipada), Recuperando as forças (hospedaria e descanso), A arte do ferreiro (visita e aprimoramento com Dorian). **Secundárias:** Ervas medicinais (5 ervas), A mensagem perdida (carta e entrega), A ameaça da floresta (Rei da Floresta), Segredos subterrâneos (Caverna dos Ancestrais). |
| Floresta Esmeralda · Patrulheira Esmeralda | Ronda Esmeralda (5 monstros). |
| Pântano Sombrio · Patrulheira do Pântano | Criaturas do pântano (5 monstros), O veneno da gruta (Cogumelo Venenoso Gigante), A ameaça da Hidra (Hidra do Pântano), Exploração venenosa (Gruta Venenosa). |
| Floresta do Esquecimento · Vigia do Deserto | Perigos da areia (5 monstros), Mapa antigo (pergaminho), Segredos do Faraó (Faraó de Arenito), A tumba esquecida (Tumba do Faraó). |
| Montanhas do Gelo Eterno · Batedora do Gelo | Sobrevivendo ao frio (5 monstros), Cristais congelados (3 cristais glaciais), O terror das montanhas (Dragão Glacial), Expedição glacial (Caverna Glacial). |
| Cemitério das Almas · Vigia das Almas | Almas inquietas (5 mortos-vivos), O amuleto perdido (pingente), O reino dos mortos (Rei dos Mortos), A cripta proibida (Cripta dos Condenados). |
| Terras da Cinza · Patrulheiro da Cinza | Criaturas das chamas (5 monstros), As forças da obsidiana (Minotauro de Obsidiana), O senhor do magma (Dragão de Magma), Fortaleza em chamas (Fortaleza de Magma). |
| Reino das Sombras · Vigia das Sombras | Patrulha do Abismo (5 monstros). |

As secundárias exigem o nível da região, do chefe ou da masmorra, conforme o caso. Os NPCs apresentam os requisitos das missões próximas ao nível do campeão. As expedições regionais anteriores e **A infestação de slimes** continuam disponíveis com o progresso existente. Ao abandonar uma secundária, uma confirmação antecede a remoção do progresso e dos objetos protegidos dessa missão. Itens normais continuam na mochila.

Três diárias ficam disponíveis a cada período de 00h UTC a 00h UTC. A rotação considera o nível do campeão. Combates no Vale, descanso e visitas à hospedaria estão entre as opções iniciais. Raros, elites, o Javali Blindado, a Caverna dos Ancestrais, visitas regionais e pontos de coleta entram conforme o nível recomendado. Aceitação e resgate das diárias ficam disponíveis no diário. Após a renovação, as tarefas incompletas encerram e as recompensas prontas continuam disponíveis.

As recompensas combinam XP e ouro com poções, chaves e, em **Mapa antigo**, um livro próprio da classe. O material de entrega utiliza os cristais glaciais existentes. Os demais objetos ficam protegidos no diário até a entrega. Suprimentos para o primeiro aprimoramento ficam em uma caixa ao lado da forja. Recompensas que excedem a capacidade da mochila vão para a caixa de recuperação. Consulte os valores no [Balanceamento](BALANCING.md).

## Prompt 15/24 · NPCs, história de Eldrath e áudio

Seis tribos guardavam as relíquias de Eldrath. A Ruptura enfraqueceu as relíquias, corrompeu os guardiões e espalhou criaturas pelos territórios. O campeão investiga o ocorrido a partir do Vale do Freixo. As três classes seguem a mesma história.

| Região | NPCs e serviços | Capítulo | Marco de conclusão |
| --- | --- | --- | --- |
| Vale do Freixo | Aldren, história e missões principais. Elara, coleta e loja de consumíveis. | O despertar do campeão | A arte do ferreiro |
| Pântano Sombrio | Thoren, caça e avisos sobre veneno. Mirella, travessias e Gruta Venenosa. | A corrupção do pântano | Criaturas do pântano ou A ameaça da Hidra |
| Floresta do Esquecimento | Rashan, loja e entrega do pergaminho. Naima, relíquias e Tumba do Faraó. | Os segredos da areia | Mapa antigo ou Segredos do Faraó |
| Montanhas do Gelo Eterno | Bjorn, proteção das rotas. Freya, cristais, loja de livros e aprendizado. | O silêncio das montanhas | Sobrevivendo ao frio ou O terror das montanhas |
| Cemitério das Almas | Morvan, mortos-vivos e Cripta dos Condenados. Selene, pingente e investigação da corrupção. | As almas esquecidas | O amuleto perdido ou O reino dos mortos |
| Terras da Cinza | Darius, criaturas vulcânicas e chefões. Lyra, Fortaleza de Magma e tesouros. | As chamas da Ruptura | O senhor do magma |

Os nomes das regiões seguem os mapas atuais. O menu do mapa dá acesso a **História de Eldrath**. A entrega de um marco revela a descoberta do capítulo e abre o próximo capítulo disponível. O histórico identifica os resgates existentes, e visitar, lutar ou participar de masmorras segue as regras próprias do mapa. Lia e os outros postos mantêm o atendimento e os registros existentes. O mesmo registro de missão é exibido nos NPCs autorizados.

Os diálogos abrem após a caminhada até o raio de interação. A introdução pode ser pulada e fica registrada por campeão. Falas de retorno indicam entregas pendentes, dão instruções de jogo ou reconhecem capítulos concluídos. Os postos novos têm ícones para missão disponível, em andamento e pronta para entrega.

No menu do mapa, **Configurações de áudio** expõe volume geral, música e efeitos, iniciados em 70%, 35% e 65%, além de silenciamentos independentes. A preferência é salva no navegador. A trilha de exploração acompanha mapa, diálogos, lojas e masmorras fora de combate. Na batalha, ela pausa com uma transição suave. A faixa de exploração retoma do ponto anterior. A reprodução começa após interação e pausa quando a página fica oculta.

## Prompt 16/24 · Balanceamento e exploração

Monstros, chefões e masmorras seguem a curva configurada em `shared/combat-balance.ts`. O jogador pode examinar a dificuldade antes de entrar na batalha. Defender um ataque anunciado de um chefão abre duas respostas para agir enquanto ele se recompõe. A caverna inicial tem um perfil de entrada.

Na exploração, toque em um recurso, caminhe até ele e selecione **Coletar**. As ervas levam dois segundos, a madeira leva três, e os minérios e cristais levam quatro. Cada recarga é salva por personagem. Baús únicos registram a abertura e baús renováveis exibem a próxima disponibilidade. Descobertas são registradas ao passar perto do local pela primeira vez e podem ser lidas pelo menu.

Elara usa os materiais coletados em receitas de cinco poções já cadastradas. Dorian aceita uma receita alternativa de coleta em cada grau da forja. Lia, Aldren e Darius usam os registros da exploração no diário. Veja o [relatório do Prompt 16](PROMPT_16_RELATORIO.md) para a lista de áreas e a comparação de combate.

## Prompt 17/24 · Login animado e tutorial interativo

A tela de login exibe os seis campeões com os vídeos oficiais na proporção 9:16. A abertura de 12 segundos toca uma vez. O trecho de quatro segundos começa em seguida e fica em loop até a autenticação. O formulário fica na região inferior da composição e pode ser usado durante toda a abertura. A imagem estática atende a preferência por movimento reduzido e falhas de mídia. A trilha de exploração usa os controles de áudio existentes.

Um campeão novo recebe a opção de iniciar ou pular o tutorial. As 16 etapas usam as ações já disponíveis no jogo. Depois de conversa e combate, o guia ensina mochila, equipamentos, poções, hospedaria, ferreiro, missões, dificuldade e coleta. O jogo registra as etapas concluídas e ignoradas. A conclusão paga 30 ouro uma vez por campeão. O guia contextual aparece quando o jogador alcança livros compatíveis, elites, minibosses, chefões e masmorras.

Em **Menu → Tutorial e Ajuda**, o jogador pode abrir os 13 assuntos de referência e confirmar uma repetição do tutorial. Campeões de versões anteriores podem usar a ajuda no mesmo menu. O tutorial usa os atributos comuns do jogo desde a primeira batalha. Consulte o [relatório do Prompt 17](PROMPT_17_RELATORIO.md).

## Prompt 18/24 · Caminhada, encontros próximos e portais

Os seis campeões usam quatro direções no mapa. Cada ciclo tem seis fases com braços, botas e tecido derivados das vistas oficiais. O perfil original também fornece o lado espelhado. O passo ocupa 105 ms por tile e a última vista permanece ao parar. Toque ou clique em outro destino para recalcular a rota. O botão **Parar caminhada** encerra a marcha e cancela a interação pendente.

Selecionar um monstro faz o campeão caminhar até um tile livre ao lado dele. A ficha abre quando o servidor confirma a chegada. A distância máxima é um tile ortogonal na mesma região. A seleção de um inimigo distante de outro bioma usa os caminhos terrestres. Chefões e minibosses continuam com suas confirmações e indicadores de dificuldade.

A viagem rápida progride por Vale do Freixo, Floresta Esmeralda, Pântano Sombrio, Floresta do Esquecimento, Montanhas do Gelo Eterno, Cemitério das Almas, Terras da Cinza e Reino das Sombras. Cada destino exige o chefe da região imediatamente anterior e todos os requisitos anteriores. O portal do povoado escolhido deve estar ao alcance. O retorno ao Vale fica disponível a partir dos outros portais. As travessias a pé permanecem abertas com os avisos de dificuldade atuais.

Golpes, projéteis, impactos e indicadores usam os eventos do turno. Brilhos de raridade, portais e partículas de bioma usam a arte fornecida. Em **Menu → Efeitos visuais**, o jogador pode reduzir o brilho e as partículas. A preferência do sistema por movimento reduzido também é respeitada. Consulte o [relatório do Prompt 18](PROMPT_18_RELATORIO.md).

## Prompt 19/24 · Exploração em 2.5D e economia

A exploração usa cenário em pixel art com fachadas, telhados e objetos apoiados em bases próprias. O chão, os caminhos, a água e as sombras ficam abaixo dos objetos. A posição dos pés define quem aparece à frente. Copas e telhados deixam o campeão visível ao passar atrás. A câmera segue a caminhada e os controles e o minimapa ficam sobre o mapa.

O Vale, a Vila do Freixo, o Bosque Ocidental e as Ruínas do Freixo ganharam área e novos percursos. Os sete biomas regionais têm o dobro das dimensões anteriores. A Vila reúne a praça com freixo e fonte, hospedaria, salão, forja, comércio, alquimista, casas, trilhas, passagem sobre o riacho e portal. Os mesmos serviços continuam conectados às ações existentes. As seis masmorras exploráveis usam piso, paredes em relevo, obstáculos e objetos apoiados no chão, com o progresso e as posições das salas mantidos.

A navegação usa um caminho cardinal até a entrada de um estabelecimento ou um tile vizinho ao inimigo. O servidor usa as bases das estruturas para colisão e valida a chegada. Os caminhos entre regiões continuam abertos e a viagem rápida segue a cadeia de chefões. As coordenadas externas dos saves passam para a versão 3. Pontos obstruídos são deslocados para um tile livre na mesma região.

A fórmula de nível permanece `piso(100 × nível^1,5)`. As vitórias avaliam separadamente o nível de cada oponente. A diferença de até três níveis mantém a recompensa base de XP. Acima dessa faixa, inimigos inferiores passam a render menos e adversários superiores têm bônus limitado. Poções básicas, equipamento de nível inicial e os primeiros aprimoramentos custam menos. O Vale tem descanso gratuito. Hospedarias das outras regiões cobram um valor limitado ao ouro disponível e recuperam HP e MP numa ação. Consulte [Balanceamento](BALANCING.md) para os valores.

## Prompt 20/22 · Multiplayer e funcionalidades sociais

**Multiplayer** fica na barra inferior do mapa quando o servidor aceita sessões compartilhadas e também pode ser acessado pelo **Menu**. O mapa mostra campeões autenticados da mesma região em até 20 tiles, com limite de 32 por jogador. Dentro de masmorras de equipe, os campeões aparecem apenas na própria sala. A mesma arte direcional e a profundidade dos pés se aplicam aos campeões remotos. Toque no campeão para abrir o perfil.

Solicitações, amizades e bloqueios são salvos. O chat regional acompanha a região, o chat de equipe acompanha o grupo e o chat privado exige amizade aceita. Mensagens têm até 240 caracteres e podem ser enviadas uma por segundo. Cada página carrega até 40 mensagens. Denúncias registram o alvo, o motivo e a mensagem, quando informada, para revisão no servidor.

Equipes aceitam até três campeões de qualquer classe. Cada integrante opera seus próprios controles, caminha até o encontro e obedece a seus requisitos de portal. Todos confirmam o convite para iniciar. O servidor verifica proximidade, simultaneidade, recarga e diferença máxima de oito níveis. O combate sincroniza inimigos, vida, efeitos e ordem dos jogadores por agilidade, com desempate pela identidade da conta. Defender e curar contam para participação. O relógio de 30 segundos usa defesa automática ao expirar. A tolerância de reconexão é de 60 segundos. A ausência prolongada retira o integrante da batalha quando chega sua vez. A liderança passa a um integrante online após o prazo se o líder continuar ausente.

| Campeões | Vida dos monstros | Dano dos monstros |
| --- | --- | --- |
| 1 | 100% | 100% |
| 2 | 175% | 115% |
| 3 | 245% | 130% |

O servidor calcula os fatores uma vez por encontro, sobre o balanceamento original da espécie. Cada participante elegível recebe suas próprias recompensas e o progresso individual de missão, chefão e portal. O servidor grava a conclusão e os saves na mesma transação. A masmorra de equipe reaproveita as seis expedições, valida a chegada de cada campeão e mantém as regras de portas, alavancas, baús e chefe final. Sobreviventes que ainda estão na instância podem prosseguir pelas salas acessíveis.

O duelo amistoso depende de convite e confirmação entre campeões próximos com até três níveis de diferença. A Arena PvP começa com a mesma faixa de três níveis. Após 45 segundos, a fila passa a aceitar até cinco níveis de diferença entre campeões de nível 8 ou superior. Cada jogador entra com vida e mana cheias, uma poção de cada tipo e Fúria zerada. O dano de uma ação PvP tem teto inicial de 32% da vida máxima do alvo. A saída restaura o estado PvE por meio do save separado. A pontuação parte de 1.000 e transfere até 20 pontos em uma vitória competitiva elegível, com pelo menos duas ações de cada participante. Desistência, ausência e duelo amistoso não alteram a pontuação. A mesma dupla aguarda 24 horas para voltar a se enfrentar no ranqueado. As quatro classificações têm páginas de 20 e mostram a própria posição. [Relatório do Prompt 20](PROMPT_20_RELATORIO.md)

## Prompt 21/22 · Experiência horizontal e jornada do campeão

O login mantém o vídeo original em formato vertical. O mapa, o combate e os menus passam a abrir em paisagem depois da autenticação. Em aparelhos que permitem orientar a tela, o jogo solicita o bloqueio horizontal. O aviso para virar o celular aparece se o aparelho continuar em retrato. O botão **H/V** permite escolher a apresentação manualmente.

A câmera 2.5D usa como referência a proporção da praça mostrada pelo jogador. Na exploração, o quadro normal mantém o campeão perto de 11,5% da altura útil, com ajuste para telas compactas. Roda do mouse, pinça e controles usam a mesma projeção. O botão **Ver região inteira** enquadra a área pelas dimensões reais. **Mapa-múndi** mostra todos os destinos e informa a disponibilidade dos portais. A viagem segue a rota a pé ou as condições do portal. As coordenadas, a velocidade de 105 ms por tile e a colisão continuam validadas pelo servidor.

Cada campeão tem atlas de corrida e respiração derivados dos vídeos oficiais. Os quadros da frente, das costas e do perfil são reproduzidos localmente. O outro lado usa o espelho do perfil. Ao parar, o campeão respira na última direção. Cajados com visuais de equipamento próprios usam as poses originais com a variação correspondente. Na batalha, os campeões aparecem cerca de 20% maiores e conservam a posição dos pés. Os três especiais de Fúria usam atlas transparentes da espada, flechas e bola de fogo. O cliente apresenta dano e som no quadro de contato da sequência que recebeu do servidor.

**Jornada do campeão** reúne 12 conquistas e os títulos associados, um baú diário, quatro metas semanais e os eventos ativos. Os títulos aparecem nos perfis e são cosméticos. Metas semanais renovam à meia-noite UTC de segunda-feira. O baú diário depende de duas entregas diárias. Quem concluiu um objetivo pode resgatar seu baú depois da virada. O Festival da Vila do Freixo dura sete dias após a data UTC configurada no servidor. O progresso e o resgate usam o relógio do servidor e o save versionado.

A revisão aumenta a vida do Crocodilo do Musgo, da Barata Gigante de nível 8 e dos encontros comuns e de elite das masmorras. A curva de XP, o dano dos monstros revisados, os efeitos de classe e as regras da Arena PvP praticadas no Prompt 20 conservam suas fórmulas. Consulte o [relatório do Prompt 21](PROMPT_21_RELATORIO.md).

## Prompt 22/22 · Auditoria e candidata para testes fechados

Na exploração em computador, WASD e setas movem o campeão a 105 ms por tile. A tecla mais recente determina o sentido. Ao soltar a última tecla, o servidor encerra a marcha no último tile alcançado. Clique e toque continuam selecionando destinos, NPCs, monstros e estabelecimentos. Uma nova forma de navegação substitui a rota em andamento. Esc cancela a marcha ou fecha o diálogo. Campos de digitação, batalha e janelas modais bloqueiam os comandos de exploração.

### Ajustes de movimentação e combate da 1.0.0-rc.2

O passo ocupa 150 ms por tile em teclado, clique e toque. Segurar WASD ou uma seta renova a rota antes de acabar, mantendo o tempo do passo em andamento e a animação de corrida. O servidor valida a direção, colisão e ritmo de cada trecho.

Na Fúria, o dano calculado pelo servidor é exibido do quadro de impacto até o final da animação. Inimigos sobreviventes iniciam a resposta após o efeito. A Chuva Mortal usa um som de flechas no ar e uma sequência de explosões no chão. O painel de itens abre na lateral direita, com cabeçalho fixo e lista rolável acima das ações.

### Áudio, escala e ritmo da candidata 1.0.0-rc.3

O deslocamento usa 170 ms por tile em todos os controles. O atlas da arqueira usa a cor da tela verde como referência de transparência para preservar o verde do capuz e da capa. A escala do campeão e de cada espécie inimiga é constante entre encontros individuais e grupos, que se distribuem no espaço acima das ações.

Os inimigos controlados pelo jogo aguardam 2,2 segundos depois da sequência ofensiva para iniciar o contra-ataque. O servidor continua resolvendo dano, estados e recompensas no mesmo turno. Os cinco clipes enviados são usados no saque no começo da luta, no golpe de espada, no uso de poções e nas Fúrias de Mago e Guerreiro, nas duas aparências de cada classe.

### Mundo ampliado na candidata 1.0.0-rc.4

O Vale do Freixo, seus arredores e os sete biomas ganharam 50% em largura e comprimento, ou 2,25 vezes a área anterior. Construções, portais e pontos de interesse foram espaçados mantendo seus destinos e conexões. A árvore diante da loja do Vale saiu da passagem. O Rio do Freixo e a ponte acompanham a nova largura. A grama tem variações de tom, tufos e flores. A água tem margens, reflexos e cores por bioma. O deserto ganhou árvores secas e o gelo, pinheiros com tons frios.

O zoom distante passa da região atual a três regiões próximas e ao mapa-múndi. O atlas usa o terreno, as margens e os caminhos do mapa e suspende os setores detalhados enquanto estiver aberto. O salvamento v4 reposiciona personagens, pontos de retorno e monstros salvos de forma compatível com a escala anterior.

A hospedaria usa o ponto onde a fachada toca o piso e abre a janela de descanso ao chegar à entrada. O ferreiro, o comércio e outras construções com fachada seguem a mesma lógica de contato. Em combate, as poses físicas usam o comprimento de referência do corpo do campeão e a posição dos pés. Projéteis, armas em movimento e explosões podem se estender para fora do quadro do ator. As habilidades conservam seus custos e o servidor aplica o efeito por turno.

A candidata `1.0.0-rc.1` usa a mesma progressão e os mesmos saves. O modo de teste para Windows inclui o servidor e abre o jogo no navegador. Em Android, o cliente web pode ser instalado pelo navegador quando servido em HTTPS. A validação de lançamento continua condicionada aos ambientes físicos e remotos registrados na [auditoria final](TRIBO_FINAL_AUDIT.md).

## Efeitos do Guerreiro

O Golpe Giratório é uma técnica física de área disponível no nível 15 e custa 20 MP. Seu dano base equivale a 1,15× ATQ por inimigo vivo. O servidor calcula acertos, críticos e defesa por alvo. A Espada da Justiça continua reservada à Fúria cheia. A Postura Defensiva e a Fúria do Guerreiro mantêm efeitos visuais individuais durante os respectivos turnos.

Os dez efeitos aprovados, a prévia local e as evidências ficam registrados em [VFX-I.03](docs/vfx/VFX-I.03.md).
