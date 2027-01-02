import {victoryPayout} from '../shared/economy.js';
import {fightPrepared,prepareChampion} from './combat-fixtures.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {apply,loot,newPlayer} from '../server/rules.js';
import {creatures} from '../shared/creatures.js';
import {battleEncounter,classes,distance,encounter,route,spawnRank,spawns,stats,walkable,xpRequired} from '../shared/game.js';
import {regionalRank,regionalRankRules,regionalSkills,regionalStatus} from '../shared/regional-monsters.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {arrival,regionAt,regionServices,spot} from '../shared/regions.js';

const regional=spawns.flatMap((spawn,id)=>spawn.regional&&!spawn.inside&&spawn.copyOf===undefined?[{id,spawn,monster:spawn.regional}]:[]);
const idFor=(monster:string)=>regional.find(entry=>entry.monster.id===monster)!.id;

test('os vinte encontros regionais têm arte em PNG, acesso a pé e espaço longe de serviços e monstros',async()=>{
  assert.deepEqual(regional.map(({id})=>id),Array.from({length:20},(_,i)=>101+i));
  assert.equal(new Set(regional.map(({monster})=>monster.id)).size,20);
  for(const {id,spawn,monster} of regional){
    const region=regionAt(spawn)!;
    assert.equal(region.id,monster.region);
    assert.equal(walkable(spawn),true);
    assert.ok(route(arrival(region),spawn).length,monster.id);
    assert.ok(regionServices(region).every(service=>distance(spot(region,service),spawn)>3));
    assert.ok(spawns.every((other,index)=>index===id||other.inside||other.copyOf!==undefined||other.challenge||distance(other,spawn)>3));
    assert.equal(encounter(id).tier,'common');
    assert.ok(encounter(id,'elite').level<=region.level+7);
    const png=await readFile(new URL('../client/regional-monster-art/'+monster.image,import.meta.url));
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.equal(png[25],6);
  }
  for(const [slug,creature] of [['cervo_zumbi',creatures.zombieDeer],['mago_esqueleto',creatures.skeletonMage]] as const){
    const id=idFor(slug);
    const earlier=spawns.findIndex(s=>s.region==='sombras'&&s.creature===creature);
    assert.equal(spawns[id].creature,creature);
    assert.equal(encounter(id).name,encounter(earlier).name);
  }
  assert.notEqual(encounter(idFor('lobo_branco')).name,encounter(spawns.findIndex(s=>s.creature===creatures.whiteWolf)).name);
});

test('a categoria anunciada é estável e aumenta atributos, recompensas e recarga na proporção configurada',()=>{
  assert.deepEqual(Array.from({length:100},(_,i)=>regionalRank((i+.5)/100)).reduce((counts,rank)=>{
    counts[rank]++;
    return counts;
  },{common:0,rare:0,elite:0}),{common:80,rare:15,elite:5});
  const id=idFor('sanguessuga_gigante');
  const ranks=['common','rare','elite'] as const;
  for(const [i,rank] of ranks.entries()){
    const monster=encounter(id,rank);
    const lower=i?encounter(id,ranks[i-1]):undefined;
    if(lower) for(const key of ['hp','atk','def','res','agi','xp','gold'] as const) assert.ok(monster[key]>lower[key]);
    const p=newPlayer('Regiões','guerreiro',false);
    p.pos={x:spawns[id].x-1,y:spawns[id].y};
    p.level=50;
    [p.hp,p.mp]=stats(p);
    p.fury=50;
    // Find a past respawn timestamp whose saved seed yields the desired category.
    for(let stamp=1;spawnRank(p,id)!==rank;stamp++){
      assert.ok(stamp<1000);
      p.respawn[id]=stamp;
    }
    const now=12_000;
    apply(p,{action:'fight',spawn:id,rank:'boss'},()=>.5,now);
    assert.equal(p.battle?.rank,rank);
    assert.equal(p.battle?.hp,monster.hp);
    assert.equal(spawnRank(structuredClone(p),id),rank);
    p.battle!.hp=1;
    const payout=victoryPayout(p.level,monster.level,monster.xp,monster.gold,xpRequired(p.level),false);
    const result=apply(p,{action:'attack'},()=>0,now);
    assert.equal(result.reward?.xp,payout.xp);
    assert.equal(result.reward?.gold,payout.gold);
    assert.equal(result.reward?.item?.origin,monster.name);
    assert.equal(p.gold,payout.gold);
    assert.equal(p.materials?.slime,1);
    assert.equal(p.potions,4);
    assert.equal(p.fury,75);
    assert.equal(p.respawn[id],now+regionalRankRules[rank].respawn);
    assert.throws(()=>apply(p,{action:'attack'}),/Nenhuma batalha/);
    assert.throws(()=>apply(p,{action:'fight',spawn:id},()=>.5,now+1),/disponível/);
    p.pos=spawnPosition(p,id);
    apply(p,{action:'fight',spawn:id},()=>.5,p.respawn[id]);
    assert.equal(p.battle?.rank,spawnRank(p,id));
  }
});

test('seis técnicas regionais reaproveitam defesa, resistência e efeitos temporários',()=>{
  const actions={
    venom:'sapo_venenoso',bite:'crocodilo_musgo',chill:'elemental_gelo',
    fire:'mago_esqueleto',harden:'golem_arenito',spectral:'espectro_sombrio',
  } as const;
  for(const [kind,name] of Object.entries(actions) as [keyof typeof actions,string][]){
    const id=idFor(name);
    const p=newPlayer('Guardião','guerreiro',false);
    p.level=50;
    [p.hp,p.mp]=stats(p);
    p.battle={spawn:id,hp:encounter(id,'common').hp,poison:0,rank:'common'};
    const originalAgi=stats(p)[6];
    const first=apply(p,{action:'defend'},()=>.5);
    for(let i=2;i<regionalRankRules.common.skillInterval;i++) apply(p,{action:'defend'},()=>.5);
    const last=apply(p,{action:'defend'},()=>.5);
    assert.ok(last.events.join(' ').includes(regionalSkills[kind].name));
    if(kind==='bite') assert.ok(last.feedback[0].amount>first.feedback[0].amount);
    if(kind==='venom'){
      assert.equal(p.battle.heroPoison?.turns,2);
      for(let i=0;i<2;i++) assert.ok(apply(p,{action:'defend'},()=>.5).feedback.some(event=>event.effect==='poison'));
      assert.equal(p.battle.heroPoison,undefined);
    }
    if(kind==='chill'){
      assert.equal(stats(p)[6],originalAgi*regionalStatus.chill.agility);
      apply(p,{action:'defend'},()=>.5);
      apply(p,{action:'defend'},()=>.5);
      assert.equal(stats(p)[6],originalAgi);
    }
    if(kind==='harden'){
      assert.deepEqual(last.feedback,[{target:'foe',enemy:id,kind:'status',amount:0,phase:'response',statuses:['guard']}]);
      const withoutBuff=structuredClone(p);
      delete withoutBuff.battle!.hardened;
      const attack={action:'attack'};
      assert.ok(apply(p,attack,()=>.5).feedback[0].amount<apply(withoutBuff,attack,()=>.5).feedback[0].amount);
      apply(p,{action:'defend'},()=>.5);
      assert.equal(p.battle.hardened,undefined);
    }
    if(regionalSkills[kind].magic){
      const arcane=battleEncounter(p.battle);
      assert.ok('magic' in arcane&&arcane.magic>0);
      assert.ok(last.feedback[0].amount>first.feedback[0].amount);
    }
  }
});

test('as três classes vencem comuns da primeira região com equipamento do próprio nível e recebem armas adequadas',()=>{
  for(const role of Object.keys(classes) as (keyof typeof classes)[]){
    for(const {id,monster} of regional){
      const common=encounter(id);
      const prize=loot(role,id,()=>0);
      assert.ok(prize&&prize.level<=common.level&&prize.class===role);
      if(monster.region!=='pantano') continue;
      const p=prepareChampion(role,common.level,0);
      p.battle={spawn:id,hp:common.hp,poison:0,rank:'common'};
      assert.equal(fightPrepared(p,()=>.5),'Vitória',role+' · '+common.name);
    }
  }
});

test('as quatro poses têm a sequência WebP a 12 fps e um quadro estático no mesmo tamanho',async()=>{
  const poses=[
    ['guerreiro',22,287],['arqueiro',26,230],['mago-masculino',35,253],['maga-feminina',30,272],
  ] as const;
  for(const [name,frames,width] of poses){
    const asset=(suffix:string)=>readFile(new URL('../client/champion-idle/'+name+'-espera'+suffix+'.webp',import.meta.url));
    const animation=await asset('');
    const poster=await asset('-quadro');
    assert.equal(animation.subarray(8,12).toString(),'WEBP');
    assert.equal(poster.subarray(8,12).toString(),'WEBP');
    assert.deepEqual([animation.readUIntLE(24,3)+1,animation.readUIntLE(27,3)+1],[width,300]);
    assert.deepEqual([poster.readUIntLE(24,3)+1,poster.readUIntLE(27,3)+1],[width,300]);
    const durations:number[]=[];
    for(let cursor=12;cursor+8<animation.length;){
      const size=animation.readUInt32LE(cursor+4);
      if(animation.subarray(cursor,cursor+4).toString()==='ANMF') durations.push(animation.readUIntLE(cursor+20,3));
      cursor+=8+size+(size%2);
    }
    assert.equal(durations.length,frames);
    assert.equal(durations.reduce((total,duration)=>total+duration,0),Math.round(frames*1000/12));
  }
});
