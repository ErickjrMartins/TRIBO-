import assert from 'node:assert/strict';
import test from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {advanceWalking,applyTimedAction} from '../server/walking.js';
import {directionBetween,movement,nearEncounter} from '../shared/movement.js';
import {distance,home,spawns,stats,walkable} from '../shared/game.js';
import {arrival,regionAt,worldPortal} from '../shared/regions.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {portalProgression,portalStates} from '../shared/portals.js';
import {dungeonInfo,roomPoints} from '../shared/dungeons.js';
import {strideOffset} from '../client/walking-art.js';

test('os quatro sentidos e as seis fases mantêm a velocidade por tile e deslocam as pernas em oposição',()=>{
  assert.equal(movement.tileMs,170);
  assert.deepEqual([{x:0,y:-1},{x:0,y:1},{x:1,y:0},{x:-1,y:0}].map(direction=>directionBetween({x:0,y:0},direction)),
    ['up','down','right','left']);
  for(const profile of [true,false]){
    const phases=Array.from({length:movement.frames},(_,frame)=>JSON.stringify(strideOffset(48,81,frame,profile)));
    assert.equal(new Set(phases).size,6);
  }
  assert.ok(strideOffset(37,81,0,false).x<0);
  assert.ok(strideOffset(66,81,0,false).x>0);
  assert.equal(strideOffset(52,18,1,false).x,0);
});

test('a caminhada atravessa regiões até um vizinho livre e o combate exige chegada real',()=>{
  const p=newPlayer('Ari','arqueiro',false);
  const id=spawns.findIndex(spawn=>spawn.challenge?.id==='hidra-pantano');
  const enemy=spawnPosition(p,id);
  const started=3200;
  const walk=applyTimedAction(p,{action:'move',...enemy,approach:id},started);
  assert.ok(walk.path.length>25);
  assert.deepEqual(p.pos,home);
  assert.equal(p.walking?.startedAt,started);
  const prefix=[home,...walk.path];
  assert.ok(prefix.slice(1).every((step,index)=>distance(step,prefix[index])===1&&walkable(step)));
  assert.throws(()=>applyTimedAction(p,{action:'fight',spawn:id},started+movement.tileMs-1),/Aguarde/);
  advanceWalking(p,started+movement.tileMs*3);
  assert.deepEqual(p.pos,walk.path[2]);
  const serialized=JSON.stringify(p);
  const resumed=JSON.parse(serialized) as typeof p;
  const finished=started+walk.path.length*movement.tileMs;
  advanceWalking(resumed,finished);
  assert.equal(resumed.walking,undefined);
  assert.ok(nearEncounter(resumed,id));
  assert.equal(regionAt(resumed.pos),regionAt(enemy));
  assert.equal(distance(resumed.pos,enemy),1);
  assert.equal(p.world?.fastTravel,undefined);
  resumed.level=50;
  [resumed.hp,resumed.mp]=stats(resumed);
  applyTimedAction(resumed,{action:'fight',spawn:id},finished+1);
  assert.equal(resumed.battle?.spawn,id);
});

test('trocar o destino ou parar descarta a aproximação e preserva apenas os passos percorridos',()=>{
  const p=newPlayer('Mara','guerreiro',true);
  const id=spawns.findIndex(spawn=>spawn.challenge?.id==='rei-floresta');
  const enemy=spawnPosition(p,id);
  const started=500;
  const walk=applyTimedAction(p,{action:'move',...enemy,approach:id},started);
  const halfway=started+movement.tileMs*2+30;
  applyTimedAction(p,{action:'stopWalk'},halfway);
  assert.deepEqual(p.pos,walk.path[1]);
  assert.equal(p.walking,undefined);
  assert.throws(()=>applyTimedAction(p,{action:'fight',spawn:id},halfway),/ao alcance/);
  const first=applyTimedAction(p,{action:'move',...enemy,approach:id},halfway);
  assert.ok(first.path.length>1);
  const redirect=applyTimedAction(p,{action:'move',...home},halfway+20);
  assert.deepEqual(redirect.path.at(-1),home);
  advanceWalking(p,halfway+10_000);
  assert.deepEqual(p.pos,home);
  assert.throws(()=>applyTimedAction(p,{action:'move',x:10000,y:10000},halfway+10_001),/destino livre/);
});

test('inimigo da masmorra exige chegada e mantém a sala salva ao retomar a marcha',()=>{
  const p=newPlayer('Lina','mago',true);
  const info=dungeonInfo('caverna_ancestrais');
  p.pos=info.entry;
  apply(p,{action:'enterExpedition',id:'caverna_ancestrais'});
  const to={x:roomPoints.enemy.x,y:roomPoints.enemy.y+1};
  const start=2000;
  const walk=applyTimedAction(p,{action:'move',...to},start);
  assert.ok(walk.path.length);
  assert.throws(()=>applyTimedAction(p,{action:'expeditionFight'},start),/Aguarde/);
  advanceWalking(p,start+walk.path.length*movement.tileMs);
  assert.deepEqual(p.dungeon?.run?.pos,to);
  applyTimedAction(p,{action:'expeditionFight'},start+walk.path.length*movement.tileMs+1);
  assert.ok(p.battle);
});

test('portais usam a cadeia de chefões e a vitória fora de ordem é preservada',()=>{
  const p=newPlayer('Iara','mago',true);
  p.level=50;
  p.pos={...worldPortal};
  p.world={unlocked:portalProgression.map(gate=>gate.region.id),portals:['pantano','sombras'],bosses:['deserto']};
  const win={wins:1,firstVictory:5,lastDefeated:5,availableAt:9000};
  p.challengeLog={'hidra-pantano':win,'javali-blindado':win};
  assert.deepEqual(portalStates(p).map(state=>state.unlocked),Array(7).fill(false));
  assert.throws(()=>apply(p,{action:'travel',region:'deserto'}),/Rei da Floresta/);
  const fight=(key:string,now:number)=>{
    const id=spawns.findIndex(spawn=>spawn.challenge?.id===key||key==='legacy-esmeralda'&&spawn.region==='esmeralda'&&spawn.index===5);
    p.pos=spawnPosition(p,id);
    p.battle={spawn:id,hp:1,poison:0};
    [p.hp,p.mp]=stats(p);
    return apply(p,{action:'attack'},()=>.5,now);
  };
  const first=fight('rei-floresta',8000);
  assert.equal(first.outcome,'Vitória');
  assert.deepEqual(p.world?.fastTravel,['esmeralda']);
  assert.equal(first.events.filter(event=>event.startsWith('Nova viagem rápida')).length,1);
  const next=fight('legacy-esmeralda',9000);
  assert.deepEqual(p.world?.fastTravel,['esmeralda','pantano','deserto']);
  assert.equal(next.events.filter(event=>event.startsWith('Nova viagem rápida')).length,2);
  assert.equal(fight('legacy-esmeralda',10000).events.filter(event=>event.startsWith('Nova viagem rápida')).length,0);
  const restored=JSON.parse(JSON.stringify(p)) as typeof p;
  restored.pos={...worldPortal};
  apply(restored,{action:'travel',region:'deserto'},()=>.5,100_000);
  assert.deepEqual(restored.pos,arrival(portalProgression[2].region));
  assert.deepEqual(restored.world?.fastTravel,['esmeralda','pantano','deserto']);
});

test('WASD usa o mesmo relógio, troca uma rota em andamento e para antes de uma parede',()=>{
  const p=newPlayer('Teclas','guerreiro',false);
  p.pos={...home};
  const now=Date.UTC(2026,11,11);
  const first=applyTimedAction(p,{action:'moveDirection',direction:'right'},now);
  assert.equal(first.path.length,movement.keyboardTiles);
  assert.ok(first.path.every((point,index)=>point.x===home.x+index+1&&point.y===home.y&&walkable(point)));
  const mid=now+movement.tileMs+10;
  const second=applyTimedAction(p,{action:'moveDirection',direction:'left'},mid);
  assert.deepEqual(p.pos,{x:home.x+1,y:home.y});
  assert.deepEqual(second.path[0],home);
  applyTimedAction(p,{action:'stopWalk'},mid+movement.tileMs+10);
  assert.deepEqual(p.pos,home);
  assert.equal(p.walking,undefined);
  assert.throws(()=>applyTimedAction(p,{action:'moveDirection',direction:'up-right'},now),/Direção inválida/);
  const candidates=Array.from({length:210},(_,index)=>({x:index%15-4,y:Math.floor(index/15)+13}));
  const wall=candidates.find(position=>walkable(position)&&!walkable({x:position.x,y:position.y-1}))!;
  assert.ok(wall);
  p.pos=wall;
  assert.deepEqual(applyTimedAction(p,{action:'moveDirection',direction:'up'},now).path,[]);
  assert.deepEqual(p.pos,wall);
});

test('a renovação do trajeto por teclado preserva o tempo do passo em andamento',()=>{
  const p=newPlayer('Teclas','guerreiro',false);
  const start=Date.UTC(2026,11,11);
  const action={action:'moveDirection',direction:'right'};
  const first=applyTimedAction(p,action,start);
  const next=applyTimedAction(p,action,start+2*movement.tileMs+60);
  assert.equal(p.walking?.startedAt,start+2*movement.tileMs);
  assert.equal(next.path.length,movement.keyboardTiles);
  assert.deepEqual(next.path.slice(0,2),first.path.slice(2));
  advanceWalking(p,start+3*movement.tileMs-1);
  assert.deepEqual(p.pos,first.path[1]);
  advanceWalking(p,start+3*movement.tileMs);
  assert.deepEqual(p.pos,first.path[2]);
});
