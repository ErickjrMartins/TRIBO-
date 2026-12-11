import {encounter,encounterParty,spawnRank,spawns,type Class,type Player} from './game.js';

export const classIntroductions:Record<Class,string>={
  guerreiro:'Combate físico e resistência para enfrentar ataques de perto.',
  arqueiro:'Ataques à distância e habilidades de precisão.',
  mago:'Magia elemental e habilidades que usam mana.',
};

export const tutorialSteps=[
  'move','npc','fight','attack','skill','attributes','victory','bag','equip','potion',
  'inn','forge','mission','difficulty','gather','finish',
] as const;
export type TutorialStep=typeof tutorialSteps[number];
export const tutorialContexts=['books','elite','boss','dungeon'] as const;
export type TutorialContext=typeof tutorialContexts[number];
export type TutorialMode='offered'|'active'|'skipped'|'complete'|'legacy';

export type TutorialProgress={
  mode:TutorialMode;
  step:number;
  completed:TutorialStep[];
  skipped:TutorialStep[];
  contexts:TutorialContext[];
  wonOpeningBattle?:true;
  rewardClaimed?:true;
};

export const tutorialProgress=(mode:TutorialMode):TutorialProgress=>({mode,step:0,completed:[],skipped:[],contexts:[]});
export const currentTutorialStep=(p?:TutorialProgress)=>p?.mode==='active'?tutorialSteps[p.step]:undefined;
export const tutorialWelcome='Bem-vindo ao TRIBO! Sua aventura começa agora. Aprenda os primeiros passos para evoluir seu campeão e explorar este mundo.';
export const tutorialCongratulations='Parabéns, campeão! Você já conhece os primeiros passos do TRIBO. Explore as regiões, complete missões e fique mais forte!';
export const tutorialGold=30;

export function openingEnemy(p:Player,id:number){
  const spawn=spawns[id];
  if(!spawn||spawn.dungeonOnly||spawn.region||spawn.kind!=='slime'||encounterParty(id).length!==1) return false;
  const rank=spawnRank(p,id);
  const monster=encounter(id,rank);
  return monster.tier==='common'&&(!rank||rank==='common')&&monster.level<=4;
}

export const tutorialLessons:Record<TutorialStep,{title:string;tip:string}>={
  move:{title:'Movimentação',tip:'Use WASD, as setas ou clique no chão. No celular, toque no destino. Ajuste o zoom com a roda, uma pinça ou os botões + e −.'},
  npc:{title:'Ancião Aldren',tip:'Toque em Aldren no Vale. Seu campeão caminha até ele antes de abrir a conversa.'},
  fight:{title:'Primeira batalha',tip:'Toque em um Slime comum de nível 1 a 4 no Vale. Veja seu nível, aproxime-se e selecione Enfrentar.'},
  attack:{title:'Ataque básico',tip:'Utilize seu ataque básico para causar dano ao inimigo. Aguarde seu próximo turno para agir novamente.'},
  skill:{title:'Habilidade inicial',tip:'Use sua habilidade inicial. Ela é mais forte que um ataque básico e consome mana. Se faltar mana, descanse na hospedaria.'},
  attributes:{title:'Vida, mana, escudo e fúria',tip:'As barras mostram seus recursos durante o combate. Consulte o significado de cada uma.'},
  victory:{title:'Recompensas da batalha',tip:'Vença um encontro inicial e confira os ganhos. Se já venceu, consulte as recompensas aqui.'},
  bag:{title:'Mochila',tip:'Abra Inventário. Use os filtros de Poções e consumíveis ou Equipamentos e toque em um item para ver seus atributos.'},
  equip:{title:'Equipamentos',tip:'Compare os atributos e equipe uma peça compatível. Se só tiver a arma inicial, você pode desequipá-la e equipá-la novamente em Campeão.'},
  potion:{title:'Poções de vida',tip:'Quando perder vida, abra Itens na batalha ou Inventário no mapa e utilize uma poção de vida.'},
  inn:{title:'Hospedaria',tip:'Escolha Hospedaria no Menu e descanse. A hospedaria do Vale e as de outras regiões restauram toda a vida e a mana.'},
  forge:{title:'Ferreiro',tip:'Visite Dorian, selecione Aprimorar equipamentos e abra uma peça para conferir seus materiais, custo e confirmação.'},
  mission:{title:'Missões',tip:'Aceite uma missão de Aldren ou Lia. Veja o objetivo no diário Missões e, ao concluí-lo, volte para resgatar a recompensa.'},
  difficulty:{title:'Dificuldade dos inimigos',tip:'Abra a ficha de um monstro próximo e compare seu nível com o do campeão.'},
  gather:{title:'Coleta de recursos',tip:'Toque em uma erva, madeira ou minério para se aproximar. Selecione Coletar e aguarde o material, que pode servir ao ferreiro e à alquimista.'},
  finish:{title:'Tutorial inicial concluído',tip:'Derrote os chefes regionais para liberar portais na ordem do mapa. Explore sozinho ou abra Multiplayer para jogar com amigos.'},
};

export const resourceLessons=[
  'Vida (HP) indica quanto dano você ainda pode suportar.',
  'Mana (MP) é consumida por determinadas habilidades.',
  'Escudo reduz o dano recebido. Sua barra fica abaixo da mana.',
  'Fúria libera o especial quando o orbe está cheio e continua acumulada entre batalhas.',
];

export const difficultyLesson='Inimigos muito acima do seu nível podem derrotar seu campeão. Evolua, aprimore seus equipamentos e prepare-se antes de enfrentá-los.';
export const difficultyNames='Muito fácil, Fácil, Normal, Desafiador, Difícil, Perigoso e Muito perigoso.';

export const contextLessons:Record<TutorialContext,{title:string;tip:string}>={
  books:{title:'Livros de habilidades',tip:'Abra um livro compatível com sua classe e confira nível e pré-requisitos. Depois de aprender, selecione a técnica na árvore para usá-la.'},
  elite:{title:'Monstros de elite',tip:'Elites têm mais vida, ataque e defesa que inimigos comuns do mesmo nível. Consulte a ficha e prepare seus consumíveis.'},
  boss:{title:'Minibosses e chefões',tip:'Melhore seus equipamentos e leve poções. Observe os avisos de técnicas fortes e defenda para abrir uma oportunidade de reagir.'},
  dungeon:{title:'Masmorras',tip:'Entre pelo portal e complete o objetivo de cada sala. Use baús e chaves para avançar, administre vida e mana, derrote o chefe final e volte ao mapa pelo portal.'},
};
