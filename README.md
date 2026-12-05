# TRIBO

RPG medieval em orientação vertical. Consulte GAME_DESIGN.md para a visão completa e ROADMAP.md para o recorte da Fase 1.

## Executar

Use Node.js 24 e npm.

```sh
npm ci
npm run dev
```

Abra http://localhost:5173 no navegador. O servidor escuta em 127.0.0.1:3001. Crie uma conta de teste com um e-mail fictício e senha de pelo menos oito caracteres. Por padrão, o progresso fica em `data/tribo.sqlite`, no servidor local. Apontar `TRIBO_DB` para outro arquivo cria um ambiente separado.

Toque no terreno para andar. Toque em um slime, aproxime-se e confirme **Enfrentar**. Use habilidades, ataque ou defenda. Os equipamentos sorteados vão para **Inventário**, onde podem ser equipados. O acampamento recupera HP e MP gratuitamente. Saia e entre com a mesma conta para recuperar o personagem.

## Configurar Supabase

Copie `.env.example` para `.env`. Configure `SUPABASE_URL`, `SUPABASE_PUBLIC_KEY` (publishable ou anon) e `DATABASE_URL` (conexão direta ou pooler de sessão, com SSL conforme o painel do Supabase). Habilite cadastro por e-mail e senha em Authentication e configure as URLs de confirmação. O usuário PostgreSQL configurado precisa ter privilégios para criar a tabela de personagens e acessar seus registros pelo servidor. O esquema está em `server/schema.sql`. O cliente conversa somente com a API do jogo. Ao usar confirmação de e-mail, confirme o cadastro antes de entrar. O modo local funciona sem essas variáveis.

## Verificar

```sh
npm run check
npm test
npm run build
npm start
```

Após o build, `npm start` também serve o cliente em http://127.0.0.1:3001. Para mudar a porta no modo Vite, ajuste também o destino em `vite.config.ts`.

## Escopo do protótipo

Inclui contas de teste, seis opções de personagem, mapa sem GPS, cinco tipos de inimigos, combate por turnos, itens, ouro, XP e salvamento. Os encontros são individuais. Os seis heróis e os cinco tipos de inimigos usam as artes fornecidas. Supabase exige configuração e validação com uma instância real. Multiplayer sincronizado, artes finais, publicação Android e compras ficam para as próximas etapas.

Para rodar também o teste ponta a ponta com toque em Chromium, mantenha o build servido e execute:

```sh
npx playwright install chromium
TRIBO_TEST_URL=http://127.0.0.1:3001 npm test
```

Use `CHROMIUM_PATH` para um Chromium já instalado. O teste mobile cria contas de teste no servidor indicado. O teste da API usa um banco temporário separado.

## Jogar no Windows

Baixe o ZIP [TRIBO-Windows-Poses-de-Ataque-x64.zip](https://raw.githubusercontent.com/ErickjrMartins/TRIBO-/43c9949937f6533edf4f76a8ec90dd14f9f933f4/TRIBO-Windows-Poses-de-Ataque-x64.zip), escolha **Extrair Tudo** e abra **Jogar TRIBO.exe** dentro da pasta extraída. O pacote suporta Windows 10/11 x64 e inclui os componentes do jogo para funcionar offline. O navegador padrão abre no servidor local. O save fica em `%LOCALAPPDATA%\TRIBO\progresso.sqlite`.

Para gerar o pacote a partir do repositório, use Linux ou WSL com Node.js 24, Go, curl e zip. Execute `npm ci` e `packaging/windows/build.sh /caminho/TRIBO-Windows-x64.zip`.

## Arena de batalha

A arena ocupa a área visível do celular, com ações no rodapé na vertical e na horizontal. O fundo acompanha a região do encontro, com clareira no vale e ruínas ao norte. A vida vermelha e a mana azul ficam sob o herói. Inimigos comuns exibem a vida sob o próprio sprite e chefões exibem uma barra maior no topo. O **Guardião do Freixo** é um chefão de nível 10 ao norte do mapa e rende um equipamento em caso de vitória, se houver espaço no inventário.

## Orientação e árvore de habilidades

Use **Girar para horizontal** ou **Girar para vertical** no cabeçalho do mapa ou da batalha. O jogo acompanha a rotação automática até a primeira escolha manual. Em navegadores móveis compatíveis, o botão também pode solicitar tela cheia para girar a apresentação. Nos demais, ele alterna a disposição dos elementos sem girar fisicamente o visor.

No mapa, abra **Árvore de habilidades**. Cada classe começa com um ponto e recebe mais um a cada cinco níveis. A habilidade inicial dá acesso aos dois ramos de aprimoramento, disponíveis nos níveis 5 e 10. Cada ponto aumenta em 10% o multiplicador de dano da habilidade escolhida, até o grau 3, sem aumentar o custo de mana. Os graus são salvos no personagem, e as habilidades continuam disponíveis pelos níveis usuais.

## Mapa em tela cheia

Toque no chão para caminhar, arraste para explorar e use dois dedos, a roda do mouse ou os botões **−** e **+** para controlar o zoom. O botão **⌖** centraliza no personagem. A vida e a mana aparecem durante as batalhas. Inventário, árvore de habilidades, descanso e saída ficam em **Menu**.

O Vale do Freixo se conecta ao Bosque Ocidental e às Ruínas do Freixo. Os arredores dos biomas têm grama apagada, com uma faixa explorável ao redor do mundo. Para acrescentar uma região, configure o terreno e os obstáculos em `shared/world-map.ts`. O cliente e o servidor usam essa mesma definição.

## Segunda etapa

No desktop, o jogo abre no formato de um celular. Use o botão de orientação para testar o layout horizontal. Em dispositivos móveis, o jogo ocupa a área disponível e respeita as áreas seguras.

Encontre **Lia** a oeste do acampamento para aceitar a primeira missão, **Bento** para comprar poções e vender equipamentos e a **Cripta do Freixo** ao norte para enfrentar cinco etapas. O painel de recompensas mostra XP, ouro, materiais e itens concedidos pelo servidor. A presença de jogadores próximos é ativada no modo online e sincronizada entre sessões na mesma instância do servidor. O pacote portátil usa o modo local.

## Mapa-múndi

Siga a estrada para explorar todas as regiões a pé. Em **Menu → Mapa-múndi → Ver no mapa**, confira o terreno e o nível recomendado de cada região. Arraste para mover a câmera, faça pinça para aproximar, gire dois dedos para mudar a direção e deslize os dois juntos na vertical para inclinar. O botão **Mudar ângulo do mapa** também alterna três vistas. A viagem rápida fica disponível ao se aproximar do portal do destino pela primeira vez ou ao atingir o nível recomendado.

Cada turno ofensivo bem-sucedido enche 25% do orbe amarelo de **Fúria**. Toque no orbe cheio para usar o especial da sua classe. A **Explosão Arcana** atinge todos os inimigos vivos.

Em uma loja, selecione o item para comparar atributos e revisar raridade, nível, classe, origem e preço antes de confirmar a venda.

## Precisão e equipamentos

A ficha do encontro mostra as chances de acerto e crítico de cada lado. Luvas, anéis e botas podem melhorar ataque, precisão, esquiva ou crítico. As poções de força, defesa, crítico e poder arcano duram três minutos. Na loja, o selo **Equipado** indica o item em uso.

Os quatro cajados lendários exigem mago de nível 50. Eles custam de 8.500 a 15.000 ouro na loja ou podem cair do chefe de nível 75 no Reino das Sombras.
