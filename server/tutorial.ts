import {learnRestriction} from '../shared/books.js';
import {supplies,type Supply} from '../shared/consumables.js';
import {enemyCategory} from '../shared/enemy-categories.js';
import {canUpgrade} from '../shared/enhancements.js';
import {currentTutorialStep,openingEnemy,tutorialGold,tutorialProgress,tutorialSteps,type TutorialMode,type TutorialStep} from '../shared/tutorial.js';
import {distance,encounter,spawnRank,spawns,stats,type Player,type Point} from '../shared/game.js';
import {stackDefinition,stackQuantity} from '../shared/inventory.js';
import {atForge} from '../shared/services.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {insist} from './rules.js';

type Action=Record<string,unknown>;
type Result={path:Point[];outcome:string;events:string[];context?:'dungeon';tutorial?:true};
type Previous={battle?:number;hpMissing:boolean;equipped:Player['equipped']};

function progress(p:Player,step:TutorialStep,ignore=false){
  const tutorial=p.tutorial;
  if(!tutorial||currentTutorialStep(tutorial)!==step) return;
  (ignore?tutorial.skipped:tutorial.completed).push(step);
  tutorial.step++;
}

function reset(p:Player,mode:TutorialMode){
  p.tutorial={...tutorialProgress(mode),contexts:p.tutorial?.contexts??[],rewardClaimed:p.tutorial?.rewardClaimed};
}

function nearbyEncounter(p:Player,id:unknown,now:number){
  insist(typeof id==='number'&&Number.isInteger(id)&&spawns[id]&&!spawns[id].dungeonOnly&&
    !p.battle&&!p.dungeon&&distance(p.pos,spawnPosition(p,id))<=1&&(p.respawn[id]??0)<=now,
  'Aproxime-se de um inimigo disponível para consultar sua ficha.');
  return id;
}

function acknowledgeContext(p:Player,input:Action,now:number){
  const context=input.context;
  if(context==='books'){
    const book=stackDefinition(input.id);
    insist(!p.battle&&book?.kind==='book'&&stackQuantity(p,book)>0&&!learnRestriction(p,book.book),
      'Consulte um livro que seu campeão pode aprender.');
  }else if(context==='elite'||context==='boss'){
    const id=nearbyEncounter(p,input.id,now);
    const spawn=spawns[id];
    const rank=spawnRank(p,id);
    const category=enemyCategory(encounter(id,rank).tier,rank,spawn.challenge?.category==='miniboss');
    insist(context==='elite'?category==='elite':category==='boss'||category==='miniboss','Categoria incompatível.');
  }else throw Error('Ajuda contextual inválida.');
  const tutorial=p.tutorial??=tutorialProgress('legacy');
  if(!tutorial.contexts.includes(context)) tutorial.contexts.push(context);
}

export function tutorialAction(p:Player,input:Action,now:number,result:Result){
  const action=input.action;
  const tutorial=p.tutorial;
  if(action==='tutorialStart'){
    insist(tutorial?.mode==='offered'&&!p.battle&&!p.dungeon,'O tutorial já foi iniciado ou ignorado.');
    tutorial.mode='active';
  }else if(action==='tutorialSkip'){
    insist(tutorial?.mode==='offered','O tutorial já foi iniciado ou ignorado.');
    tutorial.mode='skipped';
  }else if(action==='tutorialReplay'){
    insist(input.confirm===true&&!p.battle&&!p.dungeon,'Confirme e volte ao mapa para repetir o tutorial.');
    reset(p,'active');
  }else if(action==='tutorialContext'){
    acknowledgeContext(p,input,now);
  }else if(action==='tutorialSkipStep'){
    const step=currentTutorialStep(tutorial);
    insist(step&&step!=='finish'&&input.step===step,'Esta etapa do tutorial já mudou.');
    progress(p,step,true);
  }else if(action==='tutorialInspect'){
    const step=currentTutorialStep(tutorial);
    insist(step===input.step,'Esta etapa do tutorial já mudou.');
    switch(step){
      case 'attributes': break;
      case 'victory':
        insist(tutorial?.wonOpeningBattle,'Vença um encontro inicial para continuar.');
        break;
      case 'bag':
        insist(!p.battle,'Abra a mochila fora da batalha.');
        break;
      case 'forge':
        insist(atForge(p)&&p.items.some(item=>item.id===input.id&&canUpgrade(item)),
          'Abra o orçamento de uma peça que pode ser aprimorada.');
        break;
      case 'difficulty':
        nearbyEncounter(p,input.id,now);
        break;
      default: throw Error('Complete a ação indicada para continuar.');
    }
    progress(p,step);
  }else if(action==='tutorialFinish'){
    insist(tutorial&&currentTutorialStep(tutorial)==='finish','Conclua as etapas do tutorial primeiro.');
    progress(p,'finish');
    tutorial.mode='complete';
    if(!tutorial.rewardClaimed){
      tutorial.rewardClaimed=true;
      p.gold+=tutorialGold;
      result.events.push('Tutorial concluído · +'+tutorialGold+' ouro.');
    }
  }else return false;
  return true;
}

export function tutorialPrevious(p:Player,now:number):Previous|undefined{
  if(p.tutorial?.mode!=='active') return;
  return {battle:p.battle?.spawn,hpMissing:p.hp<stats(p,now)[0],equipped:p.equipped};
}

export function recordTutorialAction(p:Player,input:Action,before:Previous|undefined,result:Result){
  if(input.action==='enterExpedition'&&p.dungeon?.run){
    const tutorial=p.tutorial??=tutorialProgress('legacy');
    if(!tutorial.contexts.includes('dungeon')){
      tutorial.contexts.push('dungeon');
      result.context='dungeon';
    }
  }
  if(!before) return;
  if(result.outcome==='Vitória'&&before.battle!==undefined&&openingEnemy(p,before.battle)) p.tutorial!.wonOpeningBattle=true;
  const combat=before.battle!==undefined;
  switch(input.action){
    case 'move': if(result.path.length) progress(p,'move'); break;
    case 'npcTalk': if(input.id==='aldren') progress(p,'npc'); break;
    case 'fight':
      if(p.battle&&openingEnemy(p,p.battle.spawn)) progress(p,'fight');
      break;
    case 'attack': if(combat) progress(p,'attack'); break;
    case 'skill': if(combat) progress(p,'skill'); break;
    case 'equip':
      if(Object.values(p.equipped).includes(String(input.id))&&
        !Object.values(before.equipped).includes(String(input.id))) progress(p,'equip');
      break;
    case 'useSupply':
    case 'potion': {
      const key=input.action==='potion'?'health':input.supply;
      const effect=typeof key==='string'&&Object.hasOwn(supplies,key)?supplies[key as Supply].effect:undefined;
      if(before.hpMissing&&effect?.kind==='restore'&&effect.resource==='hp') progress(p,'potion');
      break;
    }
    case 'rest': progress(p,'inn'); break;
    case 'forge': progress(p,'forge'); break;
    case 'missionClaim': progress(p,'mission'); break;
    case 'gatherFinish': progress(p,'gather'); break;
  }
}
