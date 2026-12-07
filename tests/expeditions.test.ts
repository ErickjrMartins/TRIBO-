import {missionNpc,missionView} from '../shared/missions.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {creditItem} from '../server/inventory.js';
import {dungeonIds,dungeonInfo,dungeonRoute,dungeonWalkable,expeditionBalance,gateStatus,roomPoints,type DungeonId} from '../shared/dungeons.js';
import {classes,dungeonSpawn,encounter,route,home,spawns,stats,type Player,type Point} from '../shared/game.js';
import {stackDefinition,stackQuantity} from '../shared/inventory.js';
import {shopGear} from '../shared/shop.js';

const start=10_000;
const roll=()=>.5;
function enter(p:Player,id:DungeonId,now=start){
  p.pos={...dungeonInfo(id).entry};
  return apply(p,{action:'enterExpedition',id},roll,now);
}
const current=(p:Player)=>p.dungeon!.run!;
function approach(p:Player,target:Point,now=start){
  const run=current(p);
  if(Math.abs(run.pos.x-target.x)+Math.abs(run.pos.y-target.y)<=1) return;
  const positions=[{x:target.x,y:target.y+1},{x:target.x,y:target.y-1},{x:target.x+1,y:target.y},{x:target.x-1,y:target.y}];
  const next=positions.find(point=>dungeonRoute(run,point).length);
  assert.ok(next,'Objeto inacessível em '+run.id+' / '+run.room);
  assert.ok(apply(p,{action:'move',...next},roll,now).path.length);
}
function defeatRoom(p:Player,now=start){
  approach(p,roomPoints.enemy,now);
  apply(p,{action:'expeditionFight'},roll,now);
  p.battle!.hp=1;
  return apply(p,{action:'attack'},roll,now);
}
function advance(p:Player,now=start){
  const info=dungeonInfo(current(p).id);
  approach(p,info.rooms[current(p).room].lever?roomPoints.lever:roomPoints.door,now);
  apply(p,{action:'expeditionGate',open:true},roll,now);
  approach(p,roomPoints.door,now);
  apply(p,{action:'expeditionGate'},roll,now);
}

test('as seis entradas conectam-se ao mundo e há 27 encontros privados com os monstros oficiais',async()=>{
  const counts=[3,4,4,5,5,6];
  const bosses=['Rei da Floresta','Hidra do Pântano','Faraó de Arenito','Dragão Glacial','Rei dos Mortos','Dragão de Magma'];
  const privateIds=new Set<number>();
  for(const [index,id] of dungeonIds.entries()){
    const info=dungeonInfo(id);
    assert.ok(route(home,info.entry).length,id);
    assert.equal(info.rooms.length,counts[index]);
    const png=await readFile(new URL('../client/dungeon-art/entradas/'+id+'.png',import.meta.url));
    assert.equal(png[25],6);
    for(const [roomIndex] of info.rooms.entries()){
      const idInside=dungeonSpawn({id,room:roomIndex});
      assert.deepEqual(spawns[idInside].inside,{id,room:roomIndex});
      assert.equal(spawns[idInside].dungeonOnly,true);
      assert.ok(!privateIds.has(idInside));
      privateIds.add(idInside);
    }
    assert.equal(encounter(dungeonSpawn({id,room:info.rooms.length-1})).name,bosses[index]);
  }
  assert.equal(privateIds.size,27);
});

test('entra por confirmação, valida colisões e habilita a alavanca somente após o combate',()=>{
  const p=newPlayer('Lume','mago',true);
  const id='gruta_venenosa';
  assert.throws(()=>apply(p,{action:'enterExpedition',id},roll,start),/Aproxime-se/);
  p.level=25;
  [p.hp,p.mp]=stats(p);
  p.mp-=33;
  p.fury=50;
  const hp=p.hp,mp=p.mp;
  assert.equal(enter(p,id).tutorial,true);
  assert.deepEqual([p.hp,p.mp,p.fury],[hp,mp,50]);
  const attempt=current(p).attempt;
  apply(p,{action:'enterExpedition',id},roll,start);
  assert.equal(current(p).attempt,attempt);
  assert.throws(()=>apply(p,{action:'enterExpedition',id:'tumba_farao'},roll,start),/andamento/);
  assert.throws(()=>apply(p,{action:'dungeon'},roll,start),/explorando/);
  assert.throws(()=>apply(p,{action:'fight',spawn:0},roll,start),/alcance/);
  assert.throws(()=>apply(p,{action:'expeditionFight'},roll,start),/alcance/);
  assert.equal(dungeonWalkable(current(p),{x:0,y:5}),false);
  assert.equal(dungeonWalkable(current(p),roomPoints.door),false);
  assert.equal(dungeonWalkable(current(p),roomPoints.enemy),false);
  approach(p,roomPoints.door);
  assert.throws(()=>apply(p,{action:'expeditionGate',open:true},roll,start),/Derrote/);
  assert.throws(()=>apply(p,{action:'expeditionGate'},roll,start),/fechado/);
  assert.equal(defeatRoom(p).outcome,'Vitória');
  assert.equal(gateStatus(current(p)),'ready');
  approach(p,roomPoints.enemy);
  assert.throws(()=>apply(p,{action:'expeditionFight'},roll,start),/disponível/);
  const resources=[p.hp,p.mp,p.fury];
  advance(p);
  assert.equal(current(p).room,1);
  assert.deepEqual([p.hp,p.mp,p.fury],resources);
  assert.equal(defeatRoom(p).outcome,'Vitória');
  approach(p,roomPoints.door);
  assert.throws(()=>apply(p,{action:'expeditionGate',open:true},roll,start),/Aproxime-se/);
  approach(p,roomPoints.lever);
  apply(p,{action:'expeditionGate',open:true},roll,start);
  assert.equal(gateStatus(current(p)),'open');
  assert.equal(dungeonWalkable(current(p),roomPoints.door),true);
  assert.ok(dungeonRoute(current(p),roomPoints.door).length);
});

test('chaves e baús persistem sem duplicação, com recuperação para mochila cheia e recarga de abandono',()=>{
  const p=newPlayer('Lume','arqueiro',false);
  p.level=20;
  [p.hp,p.mp]=stats(p);
  p.items.push(...Array.from({length:39},(_,i)=>({...p.items[0],id:'cheia-'+i})));
  enter(p,'caverna_ancestrais');
  approach(p,roomPoints.chest);
  const treasure=apply(p,{action:'expeditionChest'},roll,start).treasure;
  assert.equal(treasure?.title,'Baú comum aberto');
  assert.ok(treasure?.items.some(item=>!item.stored));
  assert.throws(()=>apply(p,{action:'expeditionChest'},roll,start),/já foi aberto/);
  approach(p,roomPoints.key);
  apply(p,{action:'expeditionKey'},roll,start);
  assert.ok(p.backpack?.recovery.some(entry=>entry.kind==='stack'&&entry.id==='key:bronze'));
  assert.throws(()=>apply(p,{action:'expeditionKey'},roll,start),/indisponível/);
  defeatRoom(p);
  advance(p);
  approach(p,roomPoints.chest);
  assert.throws(()=>apply(p,{action:'expeditionChest'},roll,start),/Chave de Bronze/);
  assert.deepEqual(current(p).chests,[0]);
  p.items.pop();
  apply(p,{action:'claimRecovery',id:'key:bronze'},roll,start);
  const snapshot=JSON.parse(JSON.stringify(p)) as Player;
  const special=apply(snapshot,{action:'expeditionChest'},roll,start).treasure;
  assert.equal(special?.title,'Baú especial aberto');
  assert.equal(stackQuantity(snapshot,stackDefinition('key:bronze')!),0);
  assert.equal(current(snapshot).consumed.bronze,1);
  assert.throws(()=>apply(snapshot,{action:'expeditionChest'},roll,start),/aberto/);
  assert.throws(()=>apply(snapshot,{action:'leaveDungeon'},roll,start),/Confirme/);
  const before=structuredClone(snapshot.pos);
  apply(snapshot,{action:'leaveDungeon',confirm:true},roll,start);
  assert.deepEqual(snapshot.pos,before);
  assert.throws(()=>enter(snapshot,'caverna_ancestrais',start+expeditionBalance.abandoned-1),/recarga/);
  assert.equal(enter(snapshot,'caverna_ancestrais',start+expeditionBalance.abandoned).tutorial,undefined);
  assert.notEqual(current(snapshot).attempt,current(p).attempt);
});

test('o santuário opcional preserva a Fúria e uma derrota encerra a tentativa mantendo os itens',()=>{
  const p=newPlayer('Lume','guerreiro',false);
  p.level=25;
  [p.hp,p.mp]=stats(p);
  enter(p,'gruta_venenosa');
  defeatRoom(p);
  advance(p);
  defeatRoom(p);
  advance(p);
  const [maxHp,maxMp]=stats(p);
  p.hp=15;p.mp=5;p.fury=50;
  approach(p,roomPoints.shrine);
  apply(p,{action:'expeditionShrine'},roll,start);
  assert.deepEqual([p.hp,p.mp,p.fury],[15+Math.ceil(maxHp/2),5+Math.ceil(maxMp/2),50]);
  assert.throws(()=>apply(p,{action:'expeditionShrine'},roll,start),/utilizado/);
  creditItem(p,{kind:'stack',id:'key:prata',quantity:1},start);
  approach(p,roomPoints.enemy);
  apply(p,{action:'expeditionFight'},roll,start);
  p.hp=1;
  const lost=apply(p,{action:'defend'},roll,start);
  assert.equal(lost.outcome,'Derrota');
  assert.equal(p.fury,50);
  assert.equal(p.hp,Math.ceil(maxHp/2));
  assert.equal(p.dungeon,undefined);
  assert.equal(p.dungeonLog?.gruta_venenosa?.availableAt,start+expeditionBalance.abandoned);
  assert.equal(p.dungeonKeys?.prata,1);
});

test('conclusão dispõe portal, mantém recarga própria e concede o bônus único só na primeira tentativa',()=>{
  const p=newPlayer('Lume','mago',false);
  p.level=20;
  p.fury=50;
  [p.hp,p.mp]=stats(p);
  const id='caverna_ancestrais',info=dungeonInfo(id);
  const quest='segredos-subterraneos',bossQuest='ameaca-floresta';
  p.pos={...missionNpc('vale').position};
  apply(p,{action:'missionAccept',id:quest},roll,start);
  apply(p,{action:'missionAccept',id:bossQuest},roll,start);
  const clear=(now:number,first:boolean)=>{
    enter(p,id,now);
    for(let room=0;room<info.rooms.length-1;room++){
      assert.equal(defeatRoom(p,now).outcome,'Vitória');
      if(first) assert.equal(missionView(p,quest,now)?.state,'accepted');
      advance(p,now);
    }
    const reward=defeatRoom(p,now).reward;
    assert.equal(reward?.expedition?.first,first);
    assert.equal(reward?.expedition?.bonusXp,Math.floor(info.xp*(first?1.5:1)));
    assert.equal(reward?.expedition?.bonusGold,Math.floor(info.gold*(first?1.5:1)));
    assert.equal(reward?.expedition?.rooms,3);
    assert.ok(reward?.bossMaterial==='boss:ancestral');
    assert.ok(current(p).complete);
    assert.throws(()=>apply(p,{action:'attack'},roll,now),/Nenhuma batalha/);
    approach(p,roomPoints.exit,now);
    apply(p,{action:'expeditionExit'},roll,now);
    assert.deepEqual(p.pos,info.entry);
    assert.equal(p.dungeon,undefined);
  };
  clear(start,true);
  assert.equal(missionView(p,quest,start)?.state,'ready');
  assert.equal(missionView(p,bossQuest,start)?.state,'ready');
  p.pos={...missionNpc('vale').position};
  apply(p,{action:'missionClaim',id:quest},roll,start);
  assert.equal(missionView(p,quest,start)?.state,'claimed');
  assert.equal(p.dungeonLog?.caverna_ancestrais?.availableAt,start+info.cooldown);
  assert.throws(()=>enter(p,id,start+info.cooldown-1),/recarga/);
  enter(p,'gruta_venenosa',start);
  apply(p,{action:'leaveDungeon',confirm:true},roll,start);
  clear(start+info.cooldown,false);
  assert.equal(p.dungeonLog?.caverna_ancestrais?.firstCompletedAt,start);
  assert.equal(p.dungeonLog?.caverna_ancestrais?.completions,2);
});

test('as três classes percorrem uma masmorra sem recuperar atributos entre salas automaticamente',()=>{
  for(const role of Object.keys(classes) as (keyof typeof classes)[]){
    const p=newPlayer('Lume',role,role!=='guerreiro');
    p.level=7;
    const gear=shopGear.map(entry=>entry.gear).filter(item=>item.slot==='Arma principal'&&
      item.class===role&&item.level<=p.level).sort((a,b)=>b.bonus-a.bonus)[0];
    if(gear){
      p.items.push({...gear,id:'arma',origin:'Teste'});
      p.equipped['Arma principal']='arma';
    }
    [p.hp,p.mp]=stats(p);
    enter(p,'caverna_ancestrais');
    for(let room=0;room<3;room++){
      approach(p,roomPoints.enemy);
      apply(p,{action:'expeditionFight'},roll,start);
      let outcome='';
      for(let i=0;i<16&&p.battle;i++){
        const action=p.hp<stats(p)[0]*.4&&p.potions?{action:'potion'}:
          p.fury===100?{action:'special'}:p.mp>=14?{action:'skill',skill:0}:{action:'attack'};
        outcome=apply(p,action,roll,start).outcome;
      }
      assert.equal(outcome,'Vitória',role+' sala '+room);
      const resources=[p.hp,p.mp,p.fury];
      if(room<2) advance(p);
      assert.deepEqual([p.hp,p.mp,p.fury],resources);
    }
    assert.equal(current(p).complete,true);
  }
});
