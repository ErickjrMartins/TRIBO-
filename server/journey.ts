import type {Player} from '../shared/game.js';
import {achievements,dailyChest,dayPeriod,festivalGoal,journeyGoals,journeyRegions,weekPeriod,weeklyGoals,
  type AchievementId,type Festival,type Journey,type WeeklyId} from '../shared/journey.js';
import {regionAt} from '../shared/regions.js';
import {gainXp,insist} from './rules.js';
import {deliverReward} from './inventory.js';

const day=86_400_000;
const configured=process.env.TRIBO_FREIXO_FESTIVAL_START;
const start=configured&&/^\d{4}-\d{2}-\d{2}$/.test(configured)?Date.parse(configured):NaN;
export const festival:Festival|undefined=Number.isFinite(start)&&dayPeriod(start)===configured?{start,end:start+7*day}:undefined;

const state=(p:Player):Journey=>p.journey??={monsters:0,wins:0,coop:0,pvp:0,legacyDungeons:0,
  visited:[],earned:{},counters:{},claimed:{}};
const ids=Object.keys(achievements) as AchievementId[];

export function updateAchievements(p:Player,now:number,notes:string[]){
  const data=state(p);
  for(const id of ids){
    const entry=achievements[id];
    if(data.earned[id]!==undefined||entry.measure(p)<entry.target) continue;
    data.earned[id]=now;
    notes.push('Conquista desbloqueada · '+entry.name+'!');
  }
}

function add(data:Journey,key:string,amount:number,cap:number){
  if(amount>0&&!data.claimed[key]) data.counters[key]=Math.min(cap,(data.counters[key]??0)+amount);
}

function weekly(data:Journey,now:number,id:WeeklyId,amount:number){
  add(data,'week/'+weekPeriod(now)+'/'+id,amount,weeklyGoals[id].target);
}

export function recordJourneyRoute(p:Player,path:Player['pos'][],now:number,notes:string[]){
  if(!path.length) return;
  const data=state(p);
  for(const pos of path){
    const id=regionAt(pos)?.id??'vale';
    if(!data.visited.includes(id)&&journeyRegions.includes(id)) data.visited.push(id);
  }
  updateAchievements(p,now,notes);
}

export function recordJourneyVictory(p:Player,now:number,notes:string[],win:{
  levels:number[];bossLevels:number[];region:string;legacyDungeon:boolean;expedition:boolean;cooperative:boolean;
}){
  const data=state(p);
  data.wins++;
  data.monsters+=win.levels.length;
  if(win.cooperative) data.coop++;
  if(win.legacyDungeon) data.legacyDungeons++;
  weekly(data,now,'hunt',win.levels.length);
  weekly(data,now,'expedition',Number(win.legacyDungeon||win.expedition));
  weekly(data,now,'boss',win.bossLevels.filter(level=>level>=p.level-8).length);
  if(win.region==='vale'&&festival&&now>=festival.start&&now<festival.end&&p.level>=festivalGoal.level){
    add(data,'festival/'+dayPeriod(festival.start),win.levels.filter(level=>level>=p.level-5).length,festivalGoal.target);
  }
  updateAchievements(p,now,notes);
}

export function recordJourneyDaily(p:Player,now:number){
  const data=state(p);
  add(data,'daily/'+dayPeriod(now),1,dailyChest.target);
  weekly(data,now,'daily',1);
}

export function recordDuelWin(p:Player,now:number,notes:string[]){
  state(p).pvp++;
  updateAchievements(p,now,notes);
}

export function journeyAction(p:Player,input:Record<string,unknown>,now:number,notes:string[]){
  if(input.action!=='journeyClaim'&&input.action!=='journeyTitle') return false;
  insist(!p.battle&&!p.multiplayerMatch,'Conclua a batalha antes de abrir as recompensas.');
  updateAchievements(p,now,notes);
  const data=state(p);
  const id=input.id;
  if(input.action==='journeyTitle'){
    if(id===null){delete data.title;return true;}
    insist(typeof id==='string'&&ids.includes(id as AchievementId)&&data.earned[id as AchievementId]!==undefined,
      'Conquiste este título antes de equipá-lo.');
    data.title=id as AchievementId;
    notes.push('Título equipado · '+achievements[data.title].title+'.');
    return true;
  }
  insist(typeof id==='string'&&!data.claimed[id],'Recompensa indisponível.');
  const trophy=ids.find(key=>'achievement/'+key===id);
  const goal=trophy?undefined:journeyGoals(p,now,festival).find(entry=>entry.key===id);
  const entry=trophy&&data.earned[trophy]!==undefined?achievements[trophy]:goal&&goal.amount>=goal.target?goal:undefined;
  insist(entry,'Conclua o objetivo antes de abrir o baú.');
  data.claimed[id]=now;
  p.gold+=entry.prize.gold;
  gainXp(p,entry.prize.xp);
  const stored=deliverReward(p,{kind:'stack',id:entry.prize.stack,quantity:entry.prize.quantity},now);
  notes.push('Baú aberto · '+entry.prize.gold+' ouro · '+entry.prize.xp+' XP.'+(stored?'':' Itens enviados à caixa de recuperação.'));
  return true;
}
