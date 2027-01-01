import {socialClock} from './social-clock.js';
import {recordDuelWin} from './journey.js';
import {equippedTitle} from '../shared/journey.js';
import {randomUUID} from 'node:crypto';
import {apply,insist} from './rules.js';
import {closeExpedition} from './expeditions.js';
import {battleEncounter,battleUnits,distance,dungeonSpawn,encounter,encounterParty,home,spawnRank,stats,type Battle,type BattleEnemy,type Player} from '../shared/game.js';
import {dungeonRoom,roomPoints} from '../shared/dungeons.js';
import {encounterAvailable} from '../shared/movement.js';
import {regionAt,arrival} from '../shared/regions.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {staffStyle} from '../shared/shop.js';
import {equippedItem} from '../shared/equipment.js';
import {equipmentAppearance} from '../shared/paper-doll.js';
import {multiplayer,type CombatMode,type CombatResult,type CombatView,type Fighter} from '../shared/social.js';
import type {Save} from './social-store.js';

type Participant={id:string;actions:number;damage:number;out:boolean;guarding:boolean;pvp?:Player};
type Turn=NonNullable<CombatView['last']>;
export type Match={
  id:string;mode:CombatMode;participants:Participant[];units:BattleEnemy[];started:number;
  actor:number;turn:number;deadline:number;last?:Turn;
};
export type CombatAccess={
  get:(id:string)=>Promise<Save|null>;write:(id:string,save:Save)=>void;seen:(id:string)=>number|undefined;
  complete:(match:Match,results:Record<string,CombatResult>)=>void;online:(id:string)=>boolean;
};

const heroFields=['fury','power','guard','heroPoison','heroChill','heroCurse','potionEffects'] as const;
function enemyUnit(battle:Battle):BattleEnemy {
  const {companions,...unit}=battle;
  for(const key of heroFields) delete unit[key];
  return unit;
}
export function stagedBattle(units:BattleEnemy[],personal?:Battle|null):Battle{
  const [first,...companions]=structuredClone(units);
  const stage:Battle={...first,...(companions.length?{companions}:{})};
  if(personal) for(const key of heroFields) Object.assign(stage,{[key]:structuredClone(personal[key])});
  return stage;
}
const phase=(match:Match)=>match.participants[match.actor];
const duel= (match:Match)=>match.mode!=='coop';
const current=(participant:Participant,save:Save)=>participant.pvp??save.state;

export function fighter(id:string,p:Player,online:boolean,damage=0,actions=0):Fighter{
  const [maxHp,maxMp]=stats(p);
  return {id,name:p.name,class:p.class,female:p.female,level:p.level,online,title:equippedTitle(p),
    hp:p.hp,mp:p.mp,maxHp,maxMp,damage,actions,staff:staffStyle(p),equipment:equipmentAppearance(p),
    fury:p.fury??0,guard:p.battle?.guard?.turns??0,power:p.battle?.power?.turns??0,
    weapon:equippedItem(p,'Arma principal')?.definition,shield:equippedItem(p,'Mão secundária')?.definition};
}

export async function startMatch(ctx:CombatAccess,mode:CombatMode,members:string[],now:number,spawn?:number){
  const saves=await Promise.all(members.map(async id=>{
    const save=await ctx.get(id);
    insist(save&&ctx.online(id)&&!save.state.multiplayerMatch&&!save.state.battle&&!save.state.walking,
      'Um integrante está ocupado, em movimento ou offline.');
    return {id,save,p:save.state};
  }));
  const levels=saves.map(({p})=>p.level);
  const gap=Math.max(...levels)-Math.min(...levels);
  insist(mode==='coop'?gap<=multiplayer.groupGap:gap<=(mode==='duel'?multiplayer.levelGap:multiplayer.maxLevelGap),
    'A diferença de nível entre os campeões é muito grande.');
  const first=saves[0].p;
  const instance=first.dungeon?.run?.teamInstance;
  let units:BattleEnemy[];
  if(mode==='coop'){
    if(instance){
      const run=first.dungeon!.run!;
      insist(saves.every(({p})=>{const r=p.dungeon?.run;
        return r?.teamInstance===instance&&r.room===run.room&&!r.complete&&!r.cleared.includes(r.room)&&
          distance(r.pos,roomPoints.enemy)<=1;
      }),'Aguardando os integrantes da equipe na mesma sala e perto do inimigo.');
      spawn=dungeonSpawn(run);
      units=[{spawn,rank:dungeonRoom(run).elite?'elite':undefined,teamSize:members.length,hp:0,poison:0}];
    }else{
      const target=spawn;
      const anchor=target===undefined?undefined:spawnPosition(first,target);
      insist(target!==undefined&&anchor&&saves.every(({p})=>!p.dungeon&&encounterAvailable(p,target,now)&&
        regionAt(p.pos)===regionAt(anchor)&&distance(p.pos,anchor)<=1),
        'Aguardando os integrantes da equipe junto ao mesmo inimigo.');
      units=encounterParty(target).map(id=>({spawn:id,rank:spawnRank(first,id),teamSize:members.length,hp:0,poison:0}));
    }
    for(const unit of units) unit.hp=battleEncounter(unit).hp;
  }else{
    insist(saves.every(({p})=>!p.dungeon),'Saia da masmorra antes de entrar na arena.');
    if(mode==='duel') insist(regionAt(first.pos)===regionAt(saves[1].p.pos)&&distance(first.pos,saves[1].p.pos)<=2,
      'Aproxime-se do adversário para confirmar o duelo.');
    units=[];
  }
  const id=randomUUID();
  const ordered=[...saves].sort((a,b)=>stats(b.p,now)[6]-stats(a.p,now)[6]||a.id.localeCompare(b.id));
  const match:Match={id,mode,units,participants:[],started:now,actor:0,turn:0,deadline:now+socialClock.turn};
  for(const {id:owner,save,p} of ordered){
    const participant:Participant={id:owner,actions:0,damage:0,out:false,guarding:false};
    if(mode==='coop') p.battle=stagedBattle(units);
    else{
      const copy=structuredClone(p);
      delete copy.boostExpires;
      copy.fury=0;
      copy.battle={spawn:0,hp:1,poison:0};
      [copy.hp,copy.mp]=stats(copy,now);
      copy.potions=copy.manaPotions=1;
      copy.consumables={};
      participant.pvp=copy;
    }
    p.multiplayerMatch=id;
    match.participants.push(participant);
    ctx.write(owner,save);
  }
  return match;
}

export async function viewMatch(ctx:CombatAccess,match:Match,owner:string):Promise<CombatView>{
  const fighters=await Promise.all(match.participants.map(async member=>{
    const p=current(member,(await ctx.get(member.id))!);
    return fighter(member.id,p,ctx.online(member.id),member.damage,member.actions);
  }));
  const mine=match.participants.find(member=>member.id===owner)!;
  const player=current(mine,(await ctx.get(owner))!);
  const rival=duel(match)?fighters.find(line=>line.id!==owner):undefined;
  const battle=rival?{...player.battle!,spawn:0,hp:rival.hp}:stagedBattle(match.units,player.battle);
  return {id:match.id,mode:match.mode,turn:match.turn,actor:phase(match).id,deadline:match.deadline,phase:match.actor,
    fighters,battle,maxLife:rival?{0:rival.maxHp}:Object.fromEntries(match.units.map(unit=>[unit.spawn,battleEncounter(unit).hp])),
    enemy:rival,last:match.last,selfBattle:duel(match)?{hp:player.hp,mp:player.mp,battle:player.battle,fury:player.fury,potions:player.potions,manaPotions:player.manaPotions,consumables:player.consumables}:undefined};
}

async function finish(ctx:CombatAccess,match:Match,now:number,reason:string,winner:string|null,victory=false){
  const saves=await Promise.all(match.participants.map(async member=>({member,save:(await ctx.get(member.id))!})));
  const portraits=saves.map(({member,save})=>fighter(member.id,current(member,save),ctx.online(member.id),member.damage,member.actions));
  const loser=winner&&match.participants.find(member=>member.id!==winner);
  const eligibleRating=match.mode==='ranked'&&winner&&reason==='Duelo concluído.'&&saves.every(({member})=>member.actions>=2);
  const loserRating=loser?saves.find(({member})=>member===loser)?.save.state.arenaRating:undefined;
  const gain=eligibleRating?Math.min(multiplayer.ratingChange,loserRating??multiplayer.startRating):0;
  const results:Record<string,CombatResult>={};
  for(const {member,save} of saves){
    const p=save.state;
    delete p.multiplayerMatch;
    const result:CombatResult={id:match.id,mode:match.mode,winner,loser:loser?loser.id:undefined,
      victory:match.mode==='coop'?victory:undefined,reason,turns:match.turn,fighters:portraits,points:0,last:match.last};
    const untapped=match.turn<match.participants.length&&ctx.online(member.id);
    if(victory&&!member.out&&(member.actions>0||untapped)){
      p.battle=stagedBattle(match.units,p.battle);
      const awarded=apply(p,{action:'defend'},Math.random,now,undefined,{settle:true});
      result.reward=awarded.reward;
      if(awarded.events.length) result.reason+=' '+awarded.events.join(' ');
    }else if(match.mode==='coop'&&p.dungeon?.run?.teamInstance){
      closeExpedition(p,p.dungeon.run,now);
    }
    if(match.mode!=='coop'&&winner===member.id&&reason==='Duelo concluído.') {
      const notes:string[]=[];
      recordDuelWin(p,now,notes);
      if(notes.length) result.reason+=' '+notes.join(' ');
    }
    if(gain){
      result.points=winner===member.id?gain:-gain;
      p.arenaRating=(p.arenaRating??multiplayer.startRating)+result.points;
    }
    p.battle=null;
    results[member.id]=result;
    ctx.write(member.id,save);
  }
  ctx.complete(match,results);
}

const actions=new Set(['attack','skill','special','defend','potion','manaPotion','useSupply','flee']);
const dropped=(ctx:CombatAccess,match:Match,owner:string,now:number)=>now-Math.max(match.started,ctx.seen(owner)??0)>=socialClock.reconnect;
async function retreat(ctx:CombatAccess,match:Match,member:Participant,now:number,automatic:boolean){
  member.out=true;
  const save=(await ctx.get(member.id))!;
  if(match.mode==='coop'){
    const p=save.state;
    if(automatic){
      if(p.dungeon?.run) closeExpedition(p,p.dungeon.run,now);
      else{
        const region=regionAt(p.pos);
        p.pos=region?arrival(region):{...home};
      }
      const [hp,mp]=stats(p,now);
      p.hp=Math.max(1,Math.ceil(hp/2));p.mp=Math.ceil(mp/2);
    }else if(p.dungeon?.run) closeExpedition(p,p.dungeon.run,now);
    p.battle=null;
    ctx.write(member.id,save);
  }
}

export async function playMatch(ctx:CombatAccess,match:Match,owner:string,input:Record<string,unknown>,now:number,automatic=false){
  const member=phase(match);
  insist(owner===member.id&&input.id===match.id&&input.turn===match.turn,'Aguarde seu turno ou atualize a batalha.');
  insist(automatic||now<match.deadline,'O tempo deste turno terminou.');
  const choice=input.action;
  insist(typeof choice==='string'&&actions.has(choice),'Ação indisponível nesta batalha.');
  const save=(await ctx.get(owner))!;
  const p=current(member,save);
  const timedOut=automatic&&dropped(ctx,match,owner,now);
  if(choice==='flee'||timedOut){
    match.turn++;
    await retreat(ctx,match,member,now,timedOut);
    match.last={actor:owner,action:'flee',feedback:[],events:[p.name+' saiu da batalha.']};
    if(duel(match)){
      const other=match.participants.find(line=>line.id!==owner)!;
      await finish(ctx,match,now,timedOut?'Fim do prazo de reconexão.':'O adversário desistiu.',
        timedOut&&dropped(ctx,match,other.id,now)?null:other.id);
      return;
    }
  }else{
    const rivalMember=duel(match)?match.participants.find(line=>line!==member):undefined;
    const rival=rivalMember?.pvp;
    if(rival){
      insist(choice!=='useSupply'||input.supply==='health'||input.supply==='mana','Na arena, use as poções básicas da partida.');
      p.battle=stagedBattle([{...enemyUnit(p.battle!),hp:rival.hp}],p.battle);
    }else p.battle=stagedBattle(match.units,p.battle);
    const active=p.battle;
    const before=battleUnits(active).reduce((sum,unit)=>sum+unit.hp,0);
    const result=apply(p,{action:choice,skill:input.skill,target:rival?0:input.target,supply:input.supply},
      Math.random,now,undefined,rival?{opponent:{player:rival,guarding:Boolean(rivalMember?.guarding)}}:{});
    const changed=battleUnits(active).map(enemyUnit);
    const after=changed.reduce((sum,unit)=>sum+unit.hp,0);
    member.damage+=Math.max(0,before-after);
    if(!automatic) member.actions++;
    match.turn++;
    match.last={actor:owner,action:choice,skill:typeof input.skill==='number'?input.skill:undefined,
      feedback:result.feedback,events:automatic?['Tempo encerrado. '+p.name+' assumiu posição defensiva.',...result.events]:result.events,
      bossEnraged:result.bossEnraged,areaCast:result.areaCast};
    if(rival&&rivalMember){
      rival.hp=changed[0].hp;
      if(rival.battle?.guard){
        if(--rival.battle.guard.turns===0) delete rival.battle.guard;
        const contact=result.feedback.findLast(event=>event.target==='foe'&&(event.kind==='hit'||event.kind==='miss')&&!event.effect);
        if(contact) contact.guardTurns=rival.battle.guard?.turns??0;
      }
      member.guarding=choice==='defend';
      rivalMember.guarding=false;
      if(rival.hp===0){await finish(ctx,match,now,'Duelo concluído.',owner);return;}
    }else{
      match.units=changed;
      if(p.hp===0||result.outcome==='Derrota') member.out=true;
      ctx.write(owner,save);
      if(after===0){await finish(ctx,match,now,'Equipe vitoriosa.',null,true);return;}
    }
  }
  if(match.participants.every(line=>line.out)||match.turn>=multiplayer.maxTurns){
    await finish(ctx,match,now,'A batalha foi encerrada.',null);
    return;
  }
  do match.actor=(match.actor+1)%match.participants.length;
  while(match.participants[match.actor].out);
  match.deadline=now+socialClock.turn;
}
