# TRIBO

RPG medieval em pixel art, jogável na vertical e na horizontal. Consulte [GAME_DESIGN.md](GAME_DESIGN.md) e [ROADMAP.md](ROADMAP.md).

## Executar

Use Node.js 24 e npm.

```sh
npm ci
npm run dev
```

Abra http://localhost:5173 no navegador. O servidor escuta em 127.0.0.1:3001. Crie uma conta de teste com um e-mail fictício e senha de pelo menos oito caracteres. Por padrão, o progresso fica em `data/tribo.sqlite`, no servidor local. Apontar `TRIBO_DB` para outro arquivo cria um ambiente separado.

Toque no terreno para andar. Toque em um slime, aproxime-se e confirme **Enfrentar**. Use habilidades, ataque ou defenda. Os equipamentos sorteados vão para **Inventário**, onde podem ser equipados. O acampamento recupera HP e MP gratuitamente. Saia e entre com a mesma conta para recuperar o personagem.

## Testar o multiplayer com duas ou três contas

```sh
npm ci
npm run build
TRIBO_MULTIPLAYER=1 TRIBO_DB=./data/tribo-multiplayer.sqlite npm start
```

1. Abra `http://127.0.0.1:3001` em dois ou três navegadores ou perfis independentes. Use a mesma URL e crie uma conta diferente em cada sessão.
2. Conclua ou pule o tutorial. Deixe os campeões próximos, na mesma região. Toque em outro campeão para abrir o perfil, ou use **Multiplayer → Amigos** para buscar pelo nome.
3. Envie e aceite convites. Abra **Minha equipe** para organizar o grupo. Cada participante caminha até o inimigo e confirma o encontro proposto pelo líder. Em **Masmorras**, confira o nível exigido e chegue à entrada antes de confirmar.
4. Use **Arena PvP** para a fila ranqueada ou abra o perfil de um campeão próximo e envie um desafio amistoso. **Ranking** mostra as classificações e a própria posição.

No Windows portátil, feche a versão anterior do jogo e execute no PowerShell aberto na pasta `TRIBO`.

```powershell
$env:TRIBO_MULTIPLAYER = '1'
& '.\Jogar TRIBO.exe'
```

Abra o endereço exibido em outro navegador ou perfil no mesmo computador. Para testar a partir de outros aparelhos na mesma rede, sirva o projeto Node com `TRIBO_HOST=0.0.0.0` e use o endereço de rede desse computador em todos os aparelhos. A opção **Menu → Multiplayer** explica como habilitar o modo quando o servidor roda no modo individual padrão.

## Configurar Supabase

Copie `.env.example` para `.env`. No servidor, configure `SUPABASE_URL`, `SUPABASE_PUBLIC_KEY` (publishable ou anon) e `DATABASE_URL` (conexão direta ou pooler de sessão com SSL). O Supabase Auth deve aceitar e-mail e senha, com URLs compatíveis com a confirmação de cadastro. Guarde a cadeia PostgreSQL e as credenciais administrativas no servidor. O frontend usa a API do jogo.

O usuário PostgreSQL precisa criar e acessar as tabelas de `server/schema.sql` e `server/migrations/020-multiplayer.sql`. O servidor aplica a migração de forma idempotente e habilita RLS na tabela multiplayer, que é acessada pelo backend como proprietário. Use uma única instância da aplicação por banco para manter presença e agendas de turnos no mesmo processo. Sirva o cliente e a API na mesma origem HTTPS. `TRIBO_TURN_MS` e `TRIBO_RECONNECT_MS` ajustam os valores padrão de 30 e 60 segundos.

## Verificar

```sh
npm run check
npm test
npm run build
npm start
```

Após o build, `npm start` também serve o cliente em http://127.0.0.1:3001. Para mudar a porta no modo Vite, ajuste também o destino em `vite.config.ts`.

## Escopo do protótipo

Na exploração, o modo individual e o cooperativo usam o mesmo mapa e as mesmas regras de movimento. O ambiente SQLite de teste guarda suas próprias contas e progressos. O modo online usa as contas Supabase e os personagens PostgreSQL existentes.

Para rodar também o teste ponta a ponta com toque em Chromium, mantenha o build servido e execute:

```sh
npx playwright install chromium
TRIBO_TEST_URL=http://127.0.0.1:3001 npm test
```

Use `TRIBO_SOCIAL_URL` para executar o teste multiplayer com Chromium contra um servidor temporário com `TRIBO_MULTIPLAYER=1`. Use `CHROMIUM_PATH` para um Chromium já instalado. Os testes de navegador criam contas no servidor indicado. Os testes da API usam bancos temporários separados.

## Jogar no Windows

Entre no GitHub com uma conta que tenha acesso ao repositório. Na página do pacote, clique em **Download raw file**. No Windows, escolha **Extrair Tudo** e abra **Jogar TRIBO.exe** dentro da pasta extraída. O pacote suporta Windows 10/11 x64 e funciona offline. O navegador padrão abre no servidor local. O save fica em `%LOCALAPPDATA%\TRIBO\progresso.sqlite`. [Baixar TRIBO-Windows-RC4-x64.zip](https://github.com/ErickjrMartins/TRIBO-/blob/d979de955d4a64bdde6212833c70ec5f4aef7bb9/TRIBO-Windows-RC4-x64.zip)

Para gerar o pacote a partir do repositório, use Linux ou WSL com Node.js 24, Go, curl e zip. Execute `npm ci` e `packaging/windows/build.sh /caminho/TRIBO-Windows-x64.zip`.

## Arena de batalha

A arena ocupa a área visível do celular, com ações no rodapé na vertical e na horizontal. O fundo acompanha a região do encontro, com clareira no vale e ruínas ao norte. A vida vermelha e a mana azul ficam sob o herói. Inimigos comuns exibem a vida sob o próprio sprite e chefões exibem uma barra maior no topo. O **Guardião do Freixo** é um chefão de nível 10 ao norte do mapa e rende um equipamento em caso de vitória, se houver espaço no inventário.

## Orientação e árvore de habilidades

Use **Girar para horizontal** ou **Girar para vertical** no cabeçalho do mapa ou da batalha. O jogo acompanha a rotação automática até a primeira escolha manual. Em navegadores móveis compatíveis, o botão também pode solicitar tela cheia para girar a apresentação. Nos demais, ele alterna a disposição dos elementos sem girar fisicamente o visor.

No mapa, abra **Árvore de habilidades**. Cada classe começa com um ponto e recebe mais um a cada cinco níveis. A habilidade inicial dá acesso aos dois ramos de aprimoramento, disponíveis nos níveis 5 e 10. Cada ponto aumenta em 10% o multiplicador de dano da habilidade escolhida, até o grau 3, sem aumentar o custo de mana. Os graus são salvos no personagem, e as habilidades continuam disponíveis pelos níveis usuais.

## Mapa em tela cheia

Toque no chão para caminhar, arraste para explorar e use dois dedos, a roda do mouse ou os botões **−** e **+** para controlar o zoom. O botão **⌖** centraliza no personagem. A vida e a mana aparecem durante as batalhas. Inventário, árvore de habilidades, descanso e saída ficam em **Menu**.

Use **Ver região inteira** e depois **−** para enxergar três regiões juntas. Afaste mais uma vez para abrir o mapa-múndi. Toque em uma região do atlas para aproximar. O Vale do Freixo e os sete biomas agora têm 2,25 vezes a área anterior.

O Vale do Freixo se conecta ao Bosque Ocidental e às Ruínas do Freixo. Os arredores dos biomas têm grama apagada, com uma faixa explorável ao redor do mundo. Para acrescentar uma região, configure o terreno e os obstáculos em `shared/world-map.ts`. O cliente e o servidor usam essa mesma definição.

## Segunda etapa

O login mantém o formato vertical. Depois de entrar, o jogo abre em paisagem e ocupa a área disponível. Em um celular, vire o aparelho ou use H/V para alternar a apresentação manualmente.

Encontre **Lia** a oeste do acampamento para aceitar a primeira missão, **Bento** para comprar poções e vender equipamentos e a **Cripta do Freixo** ao norte para enfrentar cinco etapas. O painel de recompensas mostra XP, ouro, materiais e itens concedidos pelo servidor. A presença de jogadores próximos é ativada no modo online e sincronizada entre sessões na mesma instância do servidor. O pacote portátil usa o modo local.

## Mapa-múndi

Siga a estrada para explorar todas as regiões a pé. Em **Menu → Mapa-múndi → Ver no mapa**, confira o terreno e o nível recomendado de cada região. Arraste para mover a câmera, faça pinça para aproximar, gire dois dedos para mudar a direção e deslize os dois juntos na vertical para inclinar. O botão **Mudar ângulo do mapa** também alterna três vistas. A viagem rápida fica disponível ao se aproximar do portal do destino pela primeira vez ou ao atingir o nível recomendado.

Cada turno ofensivo bem-sucedido enche 25% do orbe amarelo de **Fúria**. Toque no orbe cheio para usar o especial da sua classe. A **Explosão Arcana** atinge todos os inimigos vivos.

Em uma loja, selecione o item para comparar atributos e revisar raridade, nível, classe, origem e preço antes de confirmar a venda.

## Precisão e equipamentos

A ficha do encontro mostra as chances de acerto e crítico de cada lado. Luvas, anéis e botas podem melhorar ataque, precisão, esquiva ou crítico. As poções de força, defesa, crítico e poder arcano duram três minutos. Na loja, o selo **Equipado** indica o item em uso.

Os quatro cajados lendários exigem mago de nível 50. Eles custam de 8.500 a 15.000 ouro na loja ou podem cair do chefe de nível 75 no Reino das Sombras.

## Jornada do campeão

O **Menu → Jornada do campeão** reúne conquistas, títulos, baús e metas semanais. Para ativar o Festival da Vila do Freixo em um ambiente de teste, defina `TRIBO_FREIXO_FESTIVAL_START` no servidor com uma data UTC no formato `AAAA-MM-DD`. O objetivo fica disponível por sete dias. Baús concluídos continuam disponíveis depois do evento. Veja o [relatório do Prompt 21](PROMPT_21_RELATORIO.md).

## Candidata 1.0.0-rc.4

No PC, use **WASD** ou as setas para correr, clique no chão para navegar e pressione **Esc** para cancelar a rota. No celular, toque no destino e use dois dedos para o zoom. A velocidade é a mesma nos três controles e o movimento por tecla mantém a corrida entre os trechos.

Em batalha, **Itens** abre um painel compacto à direita do campeão. Na Fúria, a vida dos alvos baixa a partir do impacto. Os inimigos aguardam 2,2 segundos depois da sequência ofensiva antes de contra-atacar. A escala dos combatentes é a mesma em duelos e grupos. A **Chuva Mortal** tem sons próprios para as flechas no ar e os impactos no chão.

Para executar o build web, use Node.js 24, `npm ci`, `npm run build` e `npm start`. Em homologação, sirva o cliente e a API pela mesma origem HTTPS. Configure `PORT`, `TRIBO_HOST`, o caminho privado de `TRIBO_DB` e, quando aplicável, as três variáveis do Supabase descritas acima. Os logs do servidor local do pacote Windows ficam em `%LOCALAPPDATA%\TRIBO\servidor.log`.

No Android, também é possível abrir o endereço HTTPS no Chrome e usar **Instalar app** ou **Adicionar à tela inicial**, conforme a versão do navegador. O manifesto dessa opção está em `/tribo.webmanifest`.

### APK de teste para Android

Baixe o [TRIBO-Android-RC4.apk](packaging/android/downloads/TRIBO-Android-RC4.apk) no celular, abra o arquivo e confirme a instalação. Se o Android pedir permissão para instalar a partir do navegador ou do app Arquivos, permita a instalação nessa origem. O pacote roda a partir do Android 8.0.

Na primeira abertura, preencha **Endereço do servidor** e toque em **Jogar**. Na mesma rede Wi-Fi do PC, use o IPv4 do PC e a porta que você configurou, por exemplo `http://192.168.1.25:3010`. O servidor do PC deve continuar aberto com `TRIBO_HOST=0.0.0.0`. Para jogar de fora da rede, use o link HTTPS do servidor depois de publicá-lo. A conta, os personagens e o multiplayer são os do servidor escolhido. Para mudar de servidor, use o botão **Voltar** do Android até chegar à tela de configuração do app.

O APK tem uma assinatura de teste para instalação manual. Consulte [como compilar e assinar](packaging/android/README.md) para preparar um novo pacote.

### Publicação HTTPS para teste no celular

1. Crie um projeto Supabase para o teste. Em **Connect**, copie a URI do **Session pooler** e preencha a senha do banco na URI. Copie também a URL do projeto e a chave **Publishable** (ou a chave `anon` legada).
2. No [painel de Blueprints do Render](https://dashboard.render.com/blueprints), conecte o GitHub, conceda acesso ao repositório `ErickjrMartins/TRIBO-` e selecione a branch que contém `render.yaml`. Informe os três valores no painel como `DATABASE_URL`, `SUPABASE_URL` e `SUPABASE_PUBLIC_KEY`.
3. Após o deploy, abra o endereço HTTPS mostrado pelo Render. Configure esse endereço como **Site URL** em **Authentication → URL Configuration** do Supabase para que o link de confirmação leve ao jogo. Verifique se `/api/config` informa a versão `1.0.0-rc.4` e `multiplayer: true`.
4. Cadastre uma conta de teste, confirme o e-mail conforme a configuração do Supabase e teste se o personagem continua salvo após sair e entrar. No iPhone, use **Safari → Compartilhar → Adicionar à Tela de Início**. No Android, use o menu do Chrome conforme indicado acima.

O plano gratuito do Render pode demorar para responder depois de um período sem uso. O banco de teste é novo e o progresso do pacote Windows fica no SQLite do computador. A RC4 usa publicação manual para manter o build do teste até a próxima atualização autorizada.

Para atualizar o Windows, feche o jogo e finalize o processo **Node.js** do TRIBO se o servidor antigo continuar aberto. Copie a pasta `%LOCALAPPDATA%\TRIBO` para guardar o progresso antes da atualização. Extraia o ZIP novo em uma pasta separada e abra **Jogar TRIBO.exe**. Para voltar à versão anterior, encerre a nova, preserve uma cópia dos dados atuais e abra o executável anterior com o backup correspondente. Nunca altere diretamente o banco de produção para testar uma atualização.

A [auditoria final](TRIBO_FINAL_AUDIT.md) reúne os testes, as evidências de navegador e os limites da candidata.
