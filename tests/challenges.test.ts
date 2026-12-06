import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {challengeEquipment} from '../server/challenge-loot.js';
import {restoreBoss} from '../server/challenge-combat.js';
import {apply,newPlayer} from '../server/rules.js';
import {landmarks} from '../shared/adventure.js';
import {bossMaterials,challengeBalance,challenges} from '../shared/challenges.js';
import {enemyCategories,enemyCategory} from '../shared/enemy-categories.js';
import {classes,distance,encounter,encounterParty,home,route,spawns,stats,walkable} from '../shared/game.js';
import {stackDefinition,stackQuantity} from '../shared/inventory.js';
import {arrival,regionAt,regionServices,spot,worldPortal} from '../shared/regions.js';
import {shopGear} from '../shared/shop.js';
import {relocateEncounter,spawnPosition} from '../shared/spawn-locations.js';
import {areaAt} from '../shared/world-map.js';

const idFor=(key:string)=>spawns.findIndex(entry=>entry.challenge?.id===key);
const territory=(p:{x:number;y:number})=>areaAt(p)?.name;
const mobile=spawns.flatMap((spawn,id)=>!spawn.challenge&&spawn.kind!=='guardian'&&!spawn.dungeonOnly?[id]:[]);
const testRoll=()=>.5;

test('doze desafios usam artes transparentes em pontos seguros e o Dragão Glacial conserva índice e base',async()=>{
  assert.equal(challenges.length,12);
  assert.equal(new Set(challenges.map(entry=>entry.id)).size,12);
  assert.equal(idFor('dragao-glacial'),27);
  const positions=new Set<string>();
  for(const challenge of challenges){
    const id=idFor(challenge.id);
    assert.ok(id>=0);
    const p=spawnPosition({},id);
    assert.deepEqual({x:p.x,y:p.y},challenge.position);
    const region=regionAt(p);
    assert.equal(region?.id??'vale',challenge.region);
    assert.equal(walkable(p),true);
    assert.ok(route(region?arrival(region):home,p).length);
    assert.ok([home,worldPortal,...Object.values(landmarks)].every(point=>distance(p,point)>1));
    if(region) assert.ok(regionServices(region).filter(service=>service!=='boss').every(service=>distance(p,spot(region,service))>1));
    assert.ok(!positions.has(p.x+','+p.y));
    positions.add(p.x+','+p.y);
    const png=await readFile(new URL('../client/challenge-art/'+challenge.image+'.png',import.meta.url));
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.equal(png[25],6);
  }
  assert.equal(enemyCategories[enemyCategory('elite',undefined,true)].name,'Miniboss');
  assert.equal(enemyCategories[enemyCategory('boss')].name,'Chefão');
});

test('cada área dobra a população e grupos mudam juntos para um ponto livre após a vitória',()=>{
  const p=newPlayer('Lume','mago',true);
  const count=new Map<string,{old:number;now:number}>();
  for(const id of mobile){
    const area=territory(spawnPosition(p,id))!;
    const info=count.get(area)??{old:0,now:0};
    if(spawns[id].copyOf===undefined) info.old++;
    else assert.equal(area,territory(spawns[spawns[id].copyOf!]));
    info.now++;
    count.set(area,info);
  }
  const firstDraw=structuredClone(p),lastDraw=structuredClone(p);
  relocateEncounter(firstDraw,0,()=>0);
  relocateEncounter(lastDraw,0,()=>.999);
  assert.notDeepEqual(spawnPosition(firstDraw,0),spawnPosition(lastDraw,0));
  assert.equal(mobile.length,228);
  assert.equal(count.size,11);
  for(const {old,now} of count.values()) assert.equal(now,old*2);
  for(const id of [0,9,mobile.find(index=>spawns[index].groupSize===4)!,mobile.at(-1)!]){
    const original=spawnPosition(p,id);
    const members=encounterParty(id);
    const others=spawns.map((_,index)=>spawnPosition(p,index));
    const nearIds=new Set(members);
    relocateEncounter(p,id,testRoll);
    const current=spawnPosition(p,id);
    assert.ok(distance(original,current)>0);
    assert.equal(territory(original),territory(current));
    for(const member of members){
      const parked=spawnPosition(p,member);
      assert.equal(parked.x-current.x,others[member].x-original.x);
      assert.equal(parked.y-current.y,others[member].y-original.y);
      assert.ok(walkable(parked));
      assert.ok(spawns.every((_,index)=>nearIds.has(index)||distance(parked,spawnPosition(p,index))>0));
      assert.ok(members.every(index=>distance(parked,others[index])>0));
    }
  }
  const id=0;
  const old=spawnPosition(p,id);
  p.pos={...old};
  p.level=20;
  [p.hp,p.mp]=stats(p);
  apply(p,{action:'fight',spawn:id},testRoll,1);
  assert.equal(apply(p,{action:'attack'},testRoll,1).outcome,'Vitória');
  assert.ok(distance(spawnPosition(p,id),old)>0);
  assert.throws(()=>apply(p,{action:'fight',spawn:id},testRoll,10),/disponível/);
  const reloaded=JSON.parse(JSON.stringify(p));
  assert.deepEqual(spawnPosition(reloaded,id),spawnPosition(p,id));
  apply(reloaded,{action:'move',...spawnPosition(p,id)},testRoll,p.respawn[id]);
  assert.equal(apply(reloaded,{action:'fight',spawn:id},testRoll,p.respawn[id]).outcome,'');
});

test('ameaça anuncia uma ação real, tem intervalo e a fase de fúria ocorre uma única vez',()=>{
  const id=idFor('dragao-magma');
  const p=newPlayer('Escudo','guerreiro',false);
  const m=encounter(id);
  p.level=50;
  [p.hp,p.mp]=stats(p);
  p.fury=50;
  p.battle={spawn:id,hp:Math.floor(m.hp*.30),poison:0};
  const defend=()=>apply(p,{action:'defend'},testRoll,1000);
  const first=defend();
  assert.ok(first.events.includes('Dragão de Magma está enfurecido!'));
  assert.equal(p.battle.enraged,true);
  assert.equal(p.fury,50);
  assert.equal(defend().events.some(event=>event.includes('enfurecido')),false);
  const warning=defend();
  assert.ok(warning.events.includes('Dragão de Magma está preparando seu ataque especial!'));
  assert.equal(warning.feedback.length,0);
  const ready=structuredClone(p);
  assert.equal(ready.battle?.pendingSkill,2);
  const hit=defend();
  assert.ok(hit.events.some(event=>event.includes('Fúria de magma')));
  assert.ok(hit.feedback.some(event=>event.amount>0));
  assert.equal(p.battle.pendingSkill,undefined);
  for(let i=0;i<challengeBalance.boss.interval;i++){
    const cooldown=defend();
    assert.ok(cooldown.events.every(event=>!event.includes('preparando')));
    assert.ok(cooldown.feedback.some(event=>event.kind==='hit'));
  }
  assert.equal(p.fury,50);
});

test('veneno, gelo, proteção e regeneração são temporários e a derrota mantém a fúria do campeão',()=>{
  const venomId=idFor('hidra-pantano');
  const p=newPlayer('Lume','mago',true);
  p.level=45;
  [p.hp,p.mp]=stats(p);
  p.fury=75;
  p.battle={spawn:venomId,hp:encounter(venomId).hp,poison:0,actions:2};
  const technique=apply(p,{action:'defend'},testRoll);
  assert.ok(technique.events.some(event=>event.includes('Mordida venenosa')));
  assert.equal(p.battle.heroPoison?.turns,2);
  for(let i=0;i<2;i++) assert.ok(apply(p,{action:'defend'},testRoll).feedback.some(event=>event.effect==='poison'));
  assert.equal(p.battle.heroPoison,undefined);
  p.battle.hp=200;
  const restored=restoreBoss(p.battle,.10);
  assert.ok(restored>0);
  assert.ok(restoreBoss(p.battle,.10)>0);
  assert.equal(restoreBoss(p.battle,.10),0);

  const yeti=idFor('yeti-glacial');
  p.battle={spawn:yeti,hp:encounter(yeti).hp,poison:0,actions:2};
  apply(p,{action:'defend'},testRoll);
  assert.equal(p.battle.heroChill,2);
  assert.ok(apply(p,{action:'attack'},testRoll).feedback.some(entry=>entry.target==='foe'));
  p.hp=1;
  const defeat=apply(p,{action:'defend'},testRoll);
  assert.equal(defeat.outcome,'Derrota');
  assert.equal(p.battle,null);
  assert.equal(p.fury,100);
});

test('primeira vitória, material, raridades, caixa de recuperação e recarga são persistidos uma vez',()=>{
  const id=idFor('dragao-magma');
  const p=newPlayer('Lume','mago',true);
  p.level=50;
  p.pos={...spawns[id]};
  [p.hp,p.mp]=stats(p);
  const m=encounter(id);
  p.items.push(...Array.from({length:40},(_,i)=>({...p.items[0],id:'full-'+i})));
  const fought=100;
  apply(p,{action:'fight',spawn:id},testRoll,fought);
  p.battle!.hp=1;
  const first=apply(p,{action:'attack'},()=>.01,fought);
  assert.equal(first.reward?.firstBossVictory,true);
  assert.equal(first.reward?.xp,m.xp+Math.floor(m.xp*.5));
  assert.equal(first.reward?.gold,m.gold+Math.floor(m.gold*.5));
  assert.ok(first.reward?.recovery?.some(item=>item.kind==='stack'&&item.id==='boss:magma'));
  const ready=fought+challengeBalance.boss.respawn;
  assert.deepEqual(p.challengeLog?.['dragao-magma'],{wins:1,firstVictory:fought,lastDefeated:fought,availableAt:ready});
  assert.throws(()=>apply(p,{action:'attack'},()=>0,fought),/Nenhuma batalha/);

  const restored=JSON.parse(JSON.stringify(p)) as typeof p;
  assert.equal(restored.respawn[id],ready);
  assert.throws(()=>apply(restored,{action:'fight',spawn:id},testRoll,ready-1),/disponível/);
  assert.deepEqual(spawnPosition(restored,id),spawnPosition(p,id));
  restored.items=restored.items.slice(0,1);
  apply(restored,{action:'fight',spawn:id},testRoll,ready);
  restored.battle!.hp=1;
  const next=apply(restored,{action:'attack'},()=>.01,ready);
  assert.equal(next.reward?.firstBossVictory,false);
  assert.equal(next.reward?.gold,m.gold);
  assert.equal(next.reward?.bossMaterial,'boss:magma');
  assert.equal(stackQuantity(restored,stackDefinition('boss:magma')!),1);
  assert.equal(bossMaterials.magma.name,'Escama de Magma');
  assert.equal(restored.challengeLog?.['dragao-magma']?.wins,2);
  assert.equal(restored.challengeLog?.['dragao-magma']?.firstVictory,100);

  assert.equal(challengeEquipment('mago',50,'boss','Teste',()=>.99),undefined);
  assert.equal(challengeEquipment('mago',50,'boss','Teste',()=>.03)?.rarity,'Lendário');
  assert.equal(challengeEquipment('mago',50,'boss','Teste',()=>.09)?.rarity,'Épico');
  assert.equal(challengeEquipment('mago',50,'boss','Teste',()=>.5)?.rarity,'Raro');
  assert.equal(challengeEquipment('mago',34,'miniboss','Teste',()=>.4),undefined);

  const mini=idFor('javali-blindado');
  restored.pos={...spawns[mini]};
  apply(restored,{action:'fight',spawn:mini},testRoll,ready);
  restored.battle!.hp=1;
  assert.equal(apply(restored,{action:'attack'},testRoll,ready).outcome,'Vitória');
  assert.equal(restored.respawn[mini],ready+challengeBalance.miniboss.respawn);
});

test('todas as classes vencem os desafios no nível indicado com armas da loja e poções comuns',()=>{
  for(const challenge of challenges){
    for(const role of Object.keys(classes) as (keyof typeof classes)[]){
      const p=newPlayer('Treino',role,false);
      p.level=challenge.level;
      p.pos={...challenge.position};
      for(const slot of ['Arma principal','Peitoral','Cabeça'] as const){
        const gear=shopGear.map(entry=>entry.gear).filter(item=>item.slot===slot&&
          item.level<=p.level&&(!item.class||item.class===role)&&item.rarity!=='Lendário').sort((a,b)=>b.bonus-a.bonus)[0];
        if(gear){
          p.items.push({...gear,id:slot,origin:'Teste'});
          p.equipped[slot]=slot;
        }
      }
      [p.hp,p.mp]=stats(p);
      p.potions=3;
      const id=idFor(challenge.id);
      apply(p,{action:'fight',spawn:id},testRoll);
      let outcome='';
      for(let turn=0;turn<20&&p.battle;turn++){
        const action=p.hp<stats(p)[0]*.40&&p.potions?{action:'potion'}:p.fury===100?{action:'special'}:
          p.mp>=20?{action:'skill',skill:0}:{action:'attack'};
        outcome=apply(p,action,testRoll).outcome;
      }
      assert.equal(outcome,'Vitória',role+' · '+challenge.name);
    }
  }
});
