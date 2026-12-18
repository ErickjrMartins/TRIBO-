import {economy} from '../shared/economy.js';
import {randomUUID} from 'node:crypto';
import {bookDrop} from '../shared/books.js';
import {
  dungeonIds,dungeonInfo,dungeonKeys,dungeonRoom,dungeonRoute,expeditionBalance,gateStatus,roomPoints,
  type DungeonRun,type DungeonCompletion,type DungeonTreasure,
} from '../shared/dungeons.js';
import {distance,stats,type Player,type Point} from '../shared/game.js';
import {stackDefinition,stackQuantity,type RecoveryEntry,type StackId} from '../shared/inventory.js';
import {challengeEquipment} from './challenge-loot.js';
import {standardArtifactBonus} from './artifact-drops.js';
import {debitStack} from './inventory.js';
import {insist} from './rules.js';

export type ExpeditionResult={
  path:Point[];events:string[];tutorial?:true;
  treasure?:DungeonTreasure;
};
type Award=(entry:RecoveryEntry)=>boolean;
const at=(run:DungeonRun,point:Point)=>distance(run.pos,point)<=1;
const available=(p:Player,run:DungeonRun|undefined,message='Nenhuma tentativa ativa.')=>{
  insist(run&&!p.battle,message);
  return run;
};

export function closeExpedition(p:Player,run:DungeonRun,now:number){
  if(!run.complete){
    const log=p.dungeonLog??={};
    log[run.id]={completions:0,...log[run.id],availableAt:now+expeditionBalance.abandoned};
  }
  p.pos={...run.returnPoint};
  delete p.dungeon;
}

export function finishExpedition(p:Player,run:DungeonRun,now:number){
  const info=dungeonInfo(run.id);
  const log=p.dungeonLog??={};
  const previous=log[run.id];
  const first=!previous?.completions;
  const extra=first?1+expeditionBalance.firstCompletion:1;
  run.complete=true;
  log[run.id]={completions:(previous?.completions??0)+1,firstCompletedAt:previous?.firstCompletedAt??now,
    lastCompletedAt:now,availableAt:now+info.cooldown};
  return {name:info.name,rooms:info.rooms.length,bonusXp:Math.floor(info.xp*extra),bonusGold:Math.round(info.gold*extra*economy.dungeon.completionGoldMultiplier),first};
}

export function expeditionSummary(run:DungeonRun,finish:Omit<DungeonCompletion,'xp'|'gold'|'loot'>):DungeonCompletion{
  return {...finish,xp:run.xp,gold:run.gold,loot:{...run.loot}};
}

function openChest(p:Player,run:DungeonRun,random:()=>number,award:Award){
  const info=dungeonInfo(run.id);
  const room=dungeonRoom(run);
  insist(room.chest&&at(run,roomPoints.chest),'Aproxime-se do baú.');
  insist(!run.chests.includes(run.room),'O baú já foi aberto nesta tentativa.');
  const key=stackDefinition('key:'+info.key)!;
  if(room.chest==='special') insist(stackQuantity(p,key)>0,'Você precisa de uma '+key.name+'.');

  const drops:RecoveryEntry[]=[];
  let gold=0;
  if(room.chest==='common'){
    gold=economy.dungeon.commonChestBase+info.level*economy.dungeon.commonChestPerLevel;
    drops.push({kind:'stack',id:random()<.55?'supply:health':'supply:mana',quantity:1},
      {kind:'stack',id:'material:goblin',quantity:info.level>=30?2:1});
  }else{
    const roll=random();
    if(roll<expeditionBalance.specialEquipment){
      const item=challengeEquipment(p.class,info.level,'miniboss',info.name,random,.30);
      if(item){
        drops.push({kind:'equipment',item});
        const bonus=standardArtifactBonus(item,info.level,false);
        if(bonus) drops.push({kind:'equipment',item:bonus});
      }
    }else if(roll<.82){
      const book=bookDrop(p.class,'elite',info.level,true,random);
      if(book) drops.push({kind:'stack',id:book.id,quantity:1});
    }
    if(!drops.length) drops.push({kind:'stack',id:info.level>=30?'gem:cristal_aprimoramento':info.level>=15?'gem:topazio':'gem:rubi',quantity:1});
    debitStack(p,key,1);
    run.consumed[info.key]=(run.consumed[info.key]??0)+1;
  }
  run.chests.push(run.room);
  p.gold+=gold;
  run.gold+=gold;
  const items=drops.map(entry=>{
    const stored=award(entry);
    return entry.kind==='equipment'?{name:entry.item.name,quantity:1,stored,item:entry.item}:
      {name:stackDefinition(entry.id)!.name,quantity:entry.quantity,stored,id:entry.id};
  });
  return {title:room.chest==='common'?'Baú comum aberto':'Baú especial aberto',gold,items};
}

export function expeditionAction(
  p:Player,input:Record<string,unknown>,now:number,random:()=>number,result:ExpeditionResult,award:Award,walked?:Point[],
){
  const current=p.dungeon?.run;
  switch(input.action){
    case 'enterExpedition':{
      const id=dungeonIds.find(entry=>entry===input.id);
      insist(id&&!p.battle,'Masmorra inválida ou combate em andamento.');
      if(current){insist(current.id===id,'Você já tem uma tentativa em andamento.');return true;}
      const info=dungeonInfo(id);
      insist(!p.dungeon&&distance(p.pos,info.entry)<=1,'Aproxime-se da entrada da masmorra.');
      const record=p.dungeonLog?.[id];
      insist((record?.availableAt??0)<=now,'A masmorra ainda está em recarga.');
      p.dungeon={stage:0,run:{id,attempt:randomUUID(),room:0,pos:{...roomPoints.start},returnPoint:{...p.pos},
        cleared:[],openGates:[],chests:[],consumed:{},xp:0,gold:0,loot:{}}};
      if(!p.expeditionTutorial){
        p.expeditionTutorial=true;
        result.tutorial=true;
      }
      result.events.push('Você entrou em '+info.name+'.');
      return true;
    }
    case 'move':{
      if(!current) return false;
      const run=available(p,current,'Termine o combate antes de andar.');
      insist(typeof input.x==='number'&&typeof input.y==='number','Destino inválido.');
      result.path=walked??dungeonRoute(run,{x:input.x,y:input.y});
      insist(result.path.length>0,'Escolha um destino livre na sala.');
      run.pos={...result.path[result.path.length-1]};
      return true;
    }
    case 'expeditionGate':{
      const run=available(p,current);
      insist(!run.complete&&run.room+1<dungeonInfo(run.id).rooms.length,'O portal é a saída desta sala.');
      const room=dungeonRoom(run);
      const opening=input.open===true;
      insist(at(run,opening&&room.lever?roomPoints.lever:roomPoints.door),'Aproxime-se para interagir.');
      if(opening){
        insist(gateStatus(run)==='ready','Derrote o inimigo para liberar o portão.');
        run.openGates.push(run.room);
        result.events.push('O portão está aberto.');
      }else{
        insist(gateStatus(run)==='open','O portão ainda está fechado.');
        run.room++;
        run.pos={...roomPoints.start};
        result.events.push('Sala '+(run.room+1)+'/'+dungeonInfo(run.id).rooms.length+'.');
      }
      return true;
    }
    case 'expeditionChest':{
      const run=available(p,current);
      result.treasure=openChest(p,run,random,award);
      result.events.push(result.treasure.title+'.');
      return true;
    }
    case 'expeditionKey':{
      const run=available(p,current);
      insist(run.room===0&&!run.keyFound&&at(run,roomPoints.key),'Chave indisponível ou fora de alcance.');
      const key=dungeonInfo(run.id).key;
      run.keyFound=true;
      award({kind:'stack',id:'key:'+key as StackId,quantity:1});
      result.events.push(dungeonKeys[key].name+' encontrada.');
      return true;
    }
    case 'expeditionShrine':{
      const run=available(p,current);
      insist(dungeonRoom(run).shrine&&at(run,roomPoints.shrine),'Aproxime-se do santuário.');
      insist(!run.shrineUsed,'Santuário já utilizado nesta tentativa.');
      const [hp,mp]=stats(p,now);
      insist(p.hp<hp||p.mp<mp,'Vida e mana já estão cheias.');
      run.shrineUsed=true;
      p.hp=Math.min(hp,p.hp+Math.ceil(hp*expeditionBalance.shrine));
      p.mp=Math.min(mp,p.mp+Math.ceil(mp*expeditionBalance.shrine));
      result.events.push('O santuário restaurou até 50% da sua vida e mana.');
      return true;
    }
    case 'leaveDungeon':{
      if(!current) return false;
      const run=available(p,current);
      insist(input.confirm===true,'Confirme antes de sair da masmorra.');
      closeExpedition(p,run,now);
      result.events.push(run.complete?'Você retornou ao mapa.':'Você saiu da masmorra. Nova tentativa em 5 minutos.');
      return true;
    }
    case 'expeditionExit':{
      const run=available(p,current);
      insist(run.complete&&at(run,roomPoints.exit),'Aproxime-se do portal de saída.');
      closeExpedition(p,run,now);
      result.events.push('Você retornou ao mapa.');
      return true;
    }
    default:return false;
  }
}
