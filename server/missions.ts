import {landmarks} from '../shared/adventure.js';
import {forgeLevels} from '../shared/enhancements.js';
import {distance,type Player} from '../shared/game.js';
import {stackDefinition,type RecoveryEntry} from '../shared/inventory.js';
import {activeMissionObjects,missionBalance,missionRewardItems,missionView,missionsFor,nearMissionIssuer,syncMissionDay,
  type MissionEvent,type MissionView} from '../shared/missions.js';
import {regionAt} from '../shared/regions.js';
import {innAt} from '../shared/services.js';
import {debitStack} from './inventory.js';
import {recordJourneyDaily,recordJourneyRoute} from './journey.js';
import {gainXp,insist} from './rules.js';

export function recordMissionEvents(p:Player,signals:readonly MissionEvent[],now:number,notes:string[]){
  if(!p.missions||!signals.length) return;
  syncMissionDay(p,now);
  const changed:string[]=[];
  for(const view of missionsFor(p,now)){
    const {record,mission}=view;
    if(!record||record.claimedAt!==undefined) continue;
    let updated=-1;
    mission.objectives.forEach((goal,index)=>{
      if(!('event' in goal)) return;
      const target=goal.event;
      const amount=signals.filter(signal=>signal.kind===target.kind&&(!target.region||signal.region===target.region)&&
        (!target.id||signal.id===target.id)&&(!target.rare||signal.rare)).reduce((sum,signal)=>sum+(signal.amount??1),0);
      const before=record.progress[index]??0;
      const next=Math.min(goal.count,before+amount);
      if(next<=before) return;
      record.progress[index]=next;
      updated=index;
    });
    if(updated<0) continue;
    if(missionView(p,view.key,now)?.state==='ready'){
      if(mission.category==='daily') record.readyAt??=now;
      changed.push('Objetivos concluídos · '+mission.name);
    }else{
      changed.push(mission.name+' · '+record.progress[updated]+'/'+mission.objectives[updated].count);
    }
  }
  if(changed.length) notes.push(changed[0]+(changed.length>1?' · +'+(changed.length-1)+' missões atualizadas':''));
}


export function recordMissionRoute(p:Player,path:Player['pos'][],now:number,notes:string[]){
  recordJourneyRoute(p,path,now,notes);
  if(!p.missions) return;
  const visited=new Set(path.map(point=>regionAt(point)?.id??'vale'));
  const signals:MissionEvent[]=[...visited].map(region=>({kind:'visit',region}));
  const inns=new Set(path.filter(point=>distance(point,innAt(point))<=1).map(point=>regionAt(point)?.id??'vale'));
  for(const region of inns) signals.push({kind:'visitInn',region});
  if(path.some(point=>distance(point,landmarks.forge)<=1)) signals.push({kind:'visitForge',region:'vale'});
  recordMissionEvents(p,signals,now,notes);
}

const missionActions=new Set(['missionAccept','missionClaim','missionTrack','missionTracker','missionAbandon',
  'missionCollect','missionBag','missionVisit']);
type Award=(entry:RecoveryEntry)=>boolean;

function claim(p:Player,view:MissionView,now:number,notes:string[],award:Award){
  const {mission,record,progress}=view;
  insist(record&&record.claimedAt===undefined,'Recompensa indisponível.');
  if(mission.category!=='daily') insist(nearMissionIssuer(p,mission),'Aproxime-se do NPC para entregar a missão.');
  const incomplete=mission.objectives.findIndex((goal,index)=>!('delivery' in goal)&&progress[index]<goal.count);
  if(incomplete!==-1){
    const goal=mission.objectives[incomplete];
    throw new Error(goal.label+' · Faltam '+(goal.count-progress[incomplete])+'.');
  }
  for(const goal of mission.objectives){
    if('material' in goal) debitStack(p,stackDefinition(goal.material)!,goal.count);
    if('item' in goal){
      const items=record.items??={};
      const held=items[goal.item]??0;
      const fromMission=Math.min(held,goal.count);
      items[goal.item]=held-fromMission;
      if(goal.item==='erva_medicinal'&&fromMission<goal.count)
        debitStack(p,stackDefinition('gather:erva_medicinal')!,goal.count-fromMission);
    }
  }
  record.claimedAt=now;
  if(mission.category==='daily') recordJourneyDaily(p,now);
  const before=p.level;
  p.gold+=mission.reward.gold;
  const levels=gainXp(p,mission.reward.xp);

  for(const [id,quantity] of missionRewardItems(mission,p.class)) award({kind:'stack',id,quantity});
  notes.push('Recompensa recebida · '+mission.name+' · +'+mission.reward.xp+' XP · +'+mission.reward.gold+' ouro');
  if(levels) notes.push('Você chegou ao nível '+p.level+'!');
  if(missionsFor(p,now).some(next=>next.mission.after===mission.id&&next.state==='available'))
    notes.push('Nova missão disponível no Vale do Freixo!');
}

export function applyMissionAction(p:Player,input:Record<string,unknown>,now:number,notes:string[],
  award:Award){
  const {action,id}=input;
  if(typeof action!=='string'||!missionActions.has(action)) return false;
  insist(!p.battle&&!p.dungeon,'As missões podem ser gerenciadas no mapa.');
  const journal=syncMissionDay(p,now);
  if(action==='missionTracker'){
    insist(typeof input.minimized==='boolean','Opção inválida.');
    journal.minimized=input.minimized;
    return true;
  }
  if(action==='missionBag'){
    recordMissionEvents(p,[{kind:'bag'}],now,notes);
    return true;
  }
  if(action==='missionVisit'){
    insist(id==='inn'||id==='forge','Local inválido.');
    const region=regionAt(p.pos)?.id??'vale';
    if(id==='inn'){
      insist(distance(p.pos,innAt(p.pos))<=1,'Aproxime-se da hospedaria.');
      recordMissionEvents(p,[{kind:'visitInn',region}],now,notes);
    }else{
      insist(region==='vale'&&distance(p.pos,landmarks.forge)<=1,'Aproxime-se de Dorian.');
      recordMissionEvents(p,[{kind:'visitForge',region}],now,notes);
    }
    return true;
  }
  if(action==='missionCollect'){
    const object=activeMissionObjects(p).find(entry=>entry.id===id);
    insist(object&&object.art!=='fragmento_cristal','Objeto de missão indisponível.');
    insist(distance(p.pos,object.position)<=1,'Aproxime-se para coletar.');
    const record=journal.records[object.mission];
    (record.collected??=[]).push(object.id);
    if(object.art==='caixa_suprimentos'){
      const starter=forgeLevels[0];
      p.gold+=starter.gold;
      award({kind:'stack',id:starter.material,quantity:starter.count});
      notes.push('Suprimentos de Dorian · '+starter.gold+' ouro e '+starter.count+' fragmentos de ferro.');
    }else{
      const items=record.items??={};
      items[object.art]=(items[object.art]??0)+1;
      const view=missionView(p,object.mission,now)!;
      notes.push(view.state==='ready'?'Objetivos concluídos · '+view.mission.name:
        object.name+' coletado · '+items[object.art]+'/'+view.mission.objectives[0].count);
    }
    return true;
  }
  const view=typeof id==='string'?missionView(p,id,now):undefined;
  insist(view,'Missão indisponível.');
  const {key,mission,state}=view;
  if(action==='missionAccept'){
    insist(state==='available',view.missing.join(' ')||'Missão indisponível para aceitar.');
    if(mission.category!=='daily') insist(nearMissionIssuer(p,mission),'Aproxime-se do NPC para aceitar a missão.');
    journal.records[key]={acceptedAt:now,progress:mission.objectives.map(()=>0)};
    notes.push('Missão aceita · '+mission.name);
  }else if(action==='missionClaim'){
    claim(p,view,now,notes,award);
  }else if(action==='missionTrack'){
    const tracked=journal.tracked??=[];
    if(tracked.includes(key)) journal.tracked=tracked.filter(entry=>entry!==key);
    else{
      insist(state==='accepted'||state==='active'||state==='ready','Aceite a missão antes de acompanhar.');
      insist(tracked.length<missionBalance.trackLimit,'Você pode acompanhar até três missões.');
      tracked.push(key);
      journal.minimized=false;
    }
  }else if(action==='missionAbandon'){
    insist(mission.category==='side'&&view.record&&state!=='claimed'&&input.confirm===true,'Confirme o abandono de uma missão secundária ativa.');
    delete journal.records[key];
    journal.tracked=journal.tracked?.filter(entry=>entry!==key);
    notes.push('Missão abandonada · '+mission.name);
  }
  return true;
}
