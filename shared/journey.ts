import type {Player} from './game.js';
import {challenges,legacyBossKey} from './challenges.js';
import {mapRegions,regions} from './regions.js';
import type {StackId} from './inventory.js';

type Prize={gold:number;xp:number;stack:StackId;quantity:number};
type Goal={name:string;description:string;target:number;prize:Prize};
export type Journey={monsters:number;wins:number;coop:number;pvp:number;legacyDungeons:number;
  visited:string[];earned:Partial<Record<AchievementId,number>>;title?:AchievementId;
  counters:Record<string,number>;claimed:Record<string,number>};
export type Festival={start:number;end:number};
const day=86_400_000;
export const dayPeriod=(now:number)=>new Date(now).toISOString().slice(0,10);
export const weekPeriod=(now:number)=>dayPeriod(now-((new Date(now).getUTCDay()+6)%7)*day);
export const journeyRegions=['vale',...mapRegions.map(region=>region.id)];
const prize=(gold:number,xp:number,stack:StackId='supply:health',quantity=1):Prize=>({gold,xp,stack,quantity});
const achievement=(name:string,description:string,target:number,title:string,art:string,measure:(p:Player)=>number,award:Prize)=>
  ({name,description,target,title,art,measure,prize:award});
const bosses=(p:Player)=>{
  const won=(id:string)=>(p.challengeLog?.[id]?.wins??0)>0;
  const vale=Number(won(legacyBossKey())||challenges.some(boss=>boss.region==='vale'&&boss.category==='boss'&&won(boss.id)));
  return vale+mapRegions.filter(region=>p.world?.bosses?.includes(region.id as typeof regions[number]['id'])||
    won(legacyBossKey(region.id as typeof regions[number]['id']))||
    challenges.some(boss=>boss.region===region.id&&boss.category==='boss'&&won(boss.id))).length;
};
const dungeons=(p:Player)=>(p.journey?.legacyDungeons??0)+Object.values(p.dungeonLog??{}).reduce((sum,log)=>sum+log.completions,0);

export const achievements={
  first:achievement('Primeiro passo','Vença uma batalha',1,'Aventureiro do Freixo','medalha_primeira_vitoria',
    p=>Math.max(p.journey?.wins??0,Number(Boolean(p.tutorial?.wonOpeningBattle||p.level>1||p.quest?.kills||bosses(p)||dungeons(p)))),prize(20,25)),
  adventurer:achievement('Aventureiro','Alcance o nível 10',10,'Viajante do Freixo','medalha_explorador',p=>p.level,prize(70,75)),
  veteran:achievement('Veterano','Alcance o nível 20',20,'Veterano de Eldrath','medalha_explorador',p=>p.level,prize(125,130)),
  explorer:achievement('Explorador','Visite todas as regiões',journeyRegions.length,'Explorador dos Reinos','medalha_explorador',
    p=>journeyRegions.filter(id=>p.journey?.visited.includes(id)||id==='vale'||p.world?.unlocked?.includes(id as typeof regions[number]['id'])).length,prize(150,160)),
  hunter:achievement('Domador de monstros','Derrote 50 monstros',50,'Caçador de Monstros','medalha_primeira_vitoria',p=>p.journey?.monsters??0,prize(65,90)),
  huntsman:achievement('Caçador experiente','Derrote 200 monstros',200,'Caçador de Eldrath','medalha_primeira_vitoria',p=>p.journey?.monsters??0,prize(150,180)),
  giant:achievement('Matador de gigantes','Derrote um chefe regional',1,'Matador de Gigantes','medalha_chefe',bosses,prize(60,75)),
  conqueror:achievement('Conquistador','Derrote um chefe em cada região',journeyRegions.length,'Guardião da Tribo','medalha_chefe',bosses,prize(250,250)),
  dungeon:achievement('Explorador de masmorras','Conclua uma masmorra',1,'Explorador de Masmorras','bau_comum',dungeons,prize(60,70)),
  master:achievement('Mestre das masmorras','Conclua 10 masmorras',10,'Mestre das Masmorras','bau_especial',dungeons,prize(150,170)),
  companion:achievement('Companheiro de jornada','Vença um encontro com aliados',1,'Companheiro de Jornada','medalha_primeira_vitoria',p=>p.journey?.coop??0,prize(45,55)),
  duelist:achievement('Duelista','Vença uma luta PvP',1,'Campeão da Arena','medalha_chefe',p=>p.journey?.pvp??0,prize(50,60)),
} satisfies Record<string,Goal>;
export type AchievementId=keyof typeof achievements;

export const weeklyGoals={
  hunt:{name:'Grande caçada',description:'Derrote 30 monstros',target:30,prize:prize(120,150,'supply:health',2)},
  expedition:{name:'Além dos portões',description:'Conclua três masmorras',target:3,prize:prize(150,175,'supply:mana',2)},
  boss:{name:'Guardiões dos reinos',description:'Derrote dois chefes',target:2,prize:prize(120,140)},
  daily:{name:'Ritmo de aventura',description:'Entregue cinco missões diárias',target:5,prize:prize(100,125,'supply:mana')},
} satisfies Record<string,Goal>;
export type WeeklyId=keyof typeof weeklyGoals;
export const dailyChest={name:'Baú diário',description:'Entregue duas missões diárias',target:2,prize:prize(28,35)} satisfies Goal;
export const festivalGoal={name:'Festival da Vila do Freixo',description:'Derrote oito monstros no Vale do Freixo, até cinco níveis abaixo do seu campeão.',
  target:8,level:3,prize:prize(85,105,'supply:health',2)} satisfies Goal & {level:number};
export const equippedTitle=(p:Player)=>p.journey?.title?achievements[p.journey.title]?.title:undefined;

export function journeyGoals(p:Player,now:number,festival?:Festival){
  const goals=new Map<string,Goal & {art:string}>();
  const daily='daily/'+dayPeriod(now),weekly='week/'+weekPeriod(now)+'/';
  const currentFestival=festival&&now>=festival.start&&now<festival.end?'festival/'+dayPeriod(festival.start):undefined;
  goals.set(daily,{...dailyChest,art:'missao_diaria'});
  for(const [id,goal] of Object.entries(weeklyGoals)) goals.set(weekly+id,{...goal,art:'missao_semanal'});
  if(currentFestival&&p.level>=festivalGoal.level) goals.set(currentFestival,{...festivalGoal,art:'festival'});
  for(const [key,amount] of Object.entries(p.journey?.counters??{})){
    if(goals.has(key)||p.journey?.claimed[key]) continue;
    const [kind,,id]=key.split('/');
    const archived=kind==='daily'?dailyChest:kind==='festival'?festivalGoal:kind==='week'?weeklyGoals[id as WeeklyId]:undefined;
    if(archived&&amount>=archived.target) goals.set(key,{...archived,art:'bau_especial'});
  }
  return [...goals].map(([key,goal])=>({key,...goal,amount:p.journey?.counters[key]??0,claimed:Boolean(p.journey?.claimed[key])}));
}
