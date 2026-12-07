import {missionView} from '../shared/missions.js';
import {explorePoint,discoveries,potionRecipes,type Discovery,type ExploreChest} from '../shared/exploration.js';
import {distance,type Player,type Point,type Item} from '../shared/game.js';
import {stackDefinition,stackQuantity,type RecoveryEntry,type StackId} from '../shared/inventory.js';
import {weaponCatalog} from '../shared/weapons.js';
import {questBook} from '../shared/books.js';
import {npcDefinition} from '../shared/npcs.js';
import {supplies} from '../shared/consumables.js';
import type {DungeonTreasure} from '../shared/dungeons.js';
import {randomUUID} from 'node:crypto';
import {debitStack} from './inventory.js';
import {recordMissionEvents} from './missions.js';
import {gainXp,insist} from './rules.js';

type Ingredients=readonly (readonly [StackId,number])[];
type Award=(entry:RecoveryEntry)=>boolean;
type Report={events:string[];treasure?:DungeonTreasure};
type Unlocks=(before:number)=>void;

export function debitIngredients(p:Player,ingredients:Ingredients){
  const required=ingredients.map(([id,count])=>({stack:stackDefinition(id)!,count}));
  for(const {stack,count} of required) insist(stackQuantity(p,stack)>=count,'Materiais insuficientes · '+stack.name+'.');
  for(const {stack,count} of required) debitStack(p,stack,count);
}

function registerDiscovery(p:Player,site:Discovery,now:number,report:Report,notifyUnlocks:Unlocks){
  const discoveryLog=(p.exploration??={}).discoveries??={};
  if(discoveryLog[site.id]!==undefined) return;
  discoveryLog[site.id]=now;
  const before=p.level;
  gainXp(p,site.xp);
  notifyUnlocks(before);
  report.events.push(site.name+' descoberto · '+site.description+' +'+site.xp+' XP');
}

export function recordExplorationRoute(p:Player,path:readonly Point[],now:number,report:Report,notifyUnlocks:Unlocks){
  for(const site of discoveries){
    if(p.exploration?.discoveries?.[site.id]!==undefined) continue;
    if(path.some(step=>distance(step,site.position)<=1)) registerDiscovery(p,site,now,report,notifyUnlocks);
  }
}

function chestContents(p:Player,site:ExploreChest,random:()=>number,award:Award):DungeonTreasure{
  const list:DungeonTreasure['items']=[];
  const book=site.book&&questBook(p.class,site.book);
  const rewards:Ingredients=[...site.items,...(book?[[book.id,1] as const]:[])];
  for(const [id,quantity] of rewards)
    list.push({name:stackDefinition(id)!.name,id,quantity,stored:award({kind:'stack',id,quantity})});
  if(site.level!==undefined&&!site.respawn&&site.level<=30){
    const pool=weaponCatalog.filter(item=>item.gear.class===p.class&&item.gear.slot==='Arma principal'&&
      item.gear.level<=site.level!&&item.gear.level>=site.level!-5);
    const found=pool[Math.floor(random()*pool.length)];
    if(found){
      const item:Item={...found.gear,id:randomUUID(),origin:site.name};
      list.push({name:item.name,item,quantity:1,stored:award({kind:'equipment',item})});
    }
  }
  p.gold+=site.gold;
  return {title:site.name,gold:site.gold,items:list};
}

const actions=new Set(['gatherStart','gatherFinish','gatherCancel','exploreChest','exploreDiscover','brewPotion']);
export const isGatherAction=(action:unknown)=>action==='gatherStart'||action==='gatherFinish'||action==='gatherCancel';

export function explorationAction(p:Player,input:Record<string,unknown>,now:number,random:()=>number,report:Report,
  award:Award,notifyUnlocks:Unlocks){
  const {action,id}=input;
  if(typeof action!=='string'||!actions.has(action)) return false;
  insist(!p.battle&&!p.dungeon,'Volte ao mapa para interagir.');
  if(action==='brewPotion'){
    insist(distance(p.pos,npcDefinition('elara').position)<=1,'Aproxime-se de Elara para preparar uma poção.');
    const recipe=potionRecipes.find(entry=>entry.id===id);
    insist(recipe&&p.level>=supplies[recipe.id].level,'Receita indisponível para seu nível.');
    debitIngredients(p,recipe.ingredients);
    award({kind:'stack',id:`supply:${recipe.id}`,quantity:1});
    report.events.push(supplies[recipe.id].name+' preparada.');
    return true;
  }
  if(action==='gatherCancel'){
    const progress=p.exploration;
    if(progress&&progress.pending?.id===id) delete progress.pending;
    return true;
  }
  const site=explorePoint(id);
  insist(site&&distance(p.pos,site.position)<=1,'Aproxime-se para interagir com o local.');
  const explore=p.exploration??={};
  if(action==='exploreDiscover'){
    insist(site.kind==='discovery','Local inválido.');
    registerDiscovery(p,site,now,report,notifyUnlocks);
  }else if(action==='exploreChest'){
    insist(site.kind==='chest','Baú inválido.');
    const opened=(explore.chests??={});
    const timestamp=opened[site.id];
    insist(timestamp===undefined||Boolean(site.respawn&&timestamp+site.respawn<=now),'Baú indisponível.');
    insist(site.level===undefined||p.level>=site.level,'Este baú exige nível '+site.level+'.');
    report.treasure=chestContents(p,site,random,award);
    opened[site.id]=now;
    report.events.push(site.name+' aberto.');
  }else{
    insist(site.kind==='resource','Recurso inválido.');
    const cooldowns=(explore.resources??={});
    insist((cooldowns[site.id]??0)<=now,'O recurso ainda está se regenerando.');
    if(action==='gatherStart'){
      if(explore.pending?.id!==site.id) explore.pending={id:site.id,readyAt:now+site.time};
    }else{
      insist(explore.pending?.id===site.id,'Inicie a coleta primeiro.');
      insist(explore.pending.readyAt<=now,'A coleta ainda está em andamento.');
      delete explore.pending;
      cooldowns[site.id]=now+site.respawn;
      award({kind:'stack',id:site.stack,quantity:site.quantity});
      report.events.push('+'+site.quantity+' '+stackDefinition(site.stack)!.name);
      recordMissionEvents(p,[{kind:'gather',region:site.region}],now,report.events);
      const herbs=site.stack==='gather:erva_medicinal'?missionView(p,'ervas-medicinais',now):undefined;
      if(herbs?.record&&herbs.state!=='claimed'){
        const count=herbs.mission.objectives[0].count;
        report.events.push('Ervas medicinais · '+herbs.progress[0]+'/'+count);
      }
    }
  }
  return true;
}
