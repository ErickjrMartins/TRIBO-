import {footprint,regionalBuildings} from '../shared/map-scenery.js';
import {portalProgression} from '../shared/portals.js';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {landmarks,quest} from '../shared/adventure.js';
import {apply,migratePlayerMap,newPlayer} from '../server/rules.js';
import {expansionApproaches,expansionDecorationAt,expansionEncounters,expansionEntrances,expansionRegions,isSwampBridge}
  from '../shared/expansion-regions.js';
import {home,route,spawns,stats,walkable,xpRequired,type Point} from '../shared/game.js';
import {arrival,containsRegion,landscapeAt,mapEntrance,mapRegions,regionAt,regions,regionPoint,regionServices,spot,worldPortal}
  from '../shared/regions.js';

const cell=(p:Point)=>p.x+','+p.y;

test('a expansão acrescenta somente dois biomas, fora dos mapas e encontros anteriores',()=>{
  assert.deepEqual(regions.map(({id,x,y,width,height})=>[id,x,y,width,height]),[
    ['esmeralda',22,0,104,104],['deserto',126,0,104,104],['gelo',230,0,104,104],
    ['cinza',334,0,104,104],['sombras',438,0,104,104],
  ]);
  assert.deepEqual(mapRegions.map(region=>region.id),['esmeralda','pantano','deserto','gelo','cemiterio','cinza','sombras']);
  assert.deepEqual(expansionRegions.map(({name,levelRange})=>[name,levelRange]),[
    ['Pântano Sombrio','15 a 20'],['Cemitério das Almas','30 a 40'],
  ]);
  const original=spawns.slice(0,101);
  assert.ok(original.every(spawn=>spawn.copyOf===undefined&&!spawn.regional));
  assert.equal(original.length,101);
  for(const spawn of original){
    assert.equal(expansionRegions.some(region=>containsRegion(region,spawn.x,spawn.y)),false);
  }
});

test('as entradas, pontes e serviços ligam todas as células transitáveis e bloqueiam os obstáculos',()=>{
  for(const region of expansionRegions){
    const buildings=new Set(regionalBuildings(region).flatMap(footprint).map(cell));
    const start=arrival(region);
    const previousPath=route(home,mapEntrance(region));
    assert.ok(previousPath.length);
    for(const gate of expansionEntrances){
      const point=regionPoint(region,gate);
      assert.equal(regionAt(point)?.id,region.id);
      const exit={x:point.x,y:point.y-1};
      assert.deepEqual(route(exit,point),[point]);
      assert.deepEqual(route(point,exit),[exit]);
    }
    for(const approach of expansionApproaches(region)){
      assert.ok(route(start,approach).length);
    }
    for(const id of regionServices(region)){
      const destination=spot(region,id);
      assert.ok(walkable(destination));
      assert.ok(route(start,destination).length,id);
    }
    for(const encounter of expansionEncounters){
      assert.ok(route(start,regionPoint(region,encounter)).length);
    }

    const reachable=[start];
    const visited=new Set([cell(start)]);
    for(const {x,y} of reachable){
      for(const next of [{x:x-1,y},{x:x+1,y},{x,y:y-1},{x,y:y+1}]){
        if(!visited.has(cell(next))&&containsRegion(region,next.x,next.y)&&walkable(next)){
          visited.add(cell(next));
          reachable.push(next);
        }
      }
    }
    for(let y=0;y<region.height;y++) for(let x=0;x<region.width;x++){
      const point={x:region.x+x,y:region.y+y};
      const inside=containsRegion(region,point.x,point.y);
      if(!inside){
        if(point.y>=region.y+1) assert.equal(walkable(point),false,cell(point));
        continue;
      }
      const land=landscapeAt(region,point.x,point.y);
      const decoration=expansionDecorationAt(region,x,y);
      const atService=[start,...regionServices(region).map(id=>spot(region,id))].some(site=>cell(site)===cell(point));
      const blocked=!atService&&(land==='water'||decoration?.solid===true||buildings.has(cell(point)));
      assert.equal(walkable(point),!blocked,cell(point));
      assert.equal(visited.has(cell(point)),!blocked,cell(point));
      if(region.id==='pantano'&&isSwampBridge(x,y)) assert.equal(walkable(point),true);
    }
    assert.equal(walkable({x:region.x+20,y:region.y+region.height}),false);
  }
});

test('o servidor mantém a viagem a pé, exige chefões e reaproveita os serviços',()=>{
  for(const region of expansionRegions){
    const player=newPlayer('Iara','mago',true);
    player.pos={...worldPortal};
    player.fury=50;
    player.gold=200;
    player.materials={goblin:2};
    player.gems={safira:1};
    assert.throws(()=>apply(player,{action:'travel',region:region.id}),/Derrote/);
    const entrance=mapEntrance(region);
    const entered=apply(player,{action:'move',...entrance});
    assert.ok(entered.path.length);
    assert.match(entered.events[0],new RegExp(region.levelRange));
    assert.equal(player.level,1);
    const portal=spot(region,'portal');
    apply(player,{action:'move',...portal});
    assert.deepEqual(player.world?.fastTravel??[],[]);
    apply(player,{action:'travel',region:'vale'});
    assert.throws(()=>apply(player,{action:'travel',region:region.id}),/Derrote/);
    player.challengeLog=Object.fromEntries(portalProgression.map(gate=>[gate.boss,{wins:1,firstVictory:1,lastDefeated:1,availableAt:0}]));
    const travel=apply(player,{action:'travel',region:region.id});
    assert.match(travel.events[0],new RegExp(region.levelRange));
    assert.deepEqual(player.pos,arrival(region));
    assert.equal(player.fury,50);

    apply(player,{action:'move',...spot(region,'inn')});
    player.hp=7;
    player.mp=9;
    apply(player,{action:'rest'});
    assert.deepEqual([player.hp,player.mp],stats(player).slice(0,2));
    assert.equal(player.fury,50);

    apply(player,{action:'move',...spot(region,'shop')});
    apply(player,{action:'buyPotion'});
    assert.equal(player.potions,4);
    player.gold+=12;
    apply(player,{action:'move',...spot(region,'forge')});
    const id=player.items[0].id;
    apply(player,{action:'forge',id,step:0});
    apply(player,{action:'socketGem',id,gem:'safira'});
    assert.equal(player.items[0].upgrade,1);
    assert.equal(player.items[0].socket,'safira');

    const loaded=JSON.parse(JSON.stringify(player));
    migratePlayerMap(loaded);
    assert.deepEqual(loaded.pos,spot(region,'forge'));
    assert.equal(loaded.fury,50);
    assert.ok(loaded.world.fastTravel.includes(region.id));

    apply(player,{action:'move',...spot(region,'dungeon')});
    assert.throws(()=>apply(player,{action:'dungeon'}),/reservada/);
    apply(player,{action:'move',...spot(region,'quest')});
    assert.throws(()=>apply(player,{action:'regionQuest'}),/indisponível/);
    assert.equal(player.battle,null);
  }
});

test('ganhar o nível recomendado preserva o bloqueio até vencer os chefões',()=>{
  for(const region of expansionRegions){
    const player=newPlayer('Iara','mago',true);
    player.level=region.level-1;
    player.xp=xpRequired(player.level)-1;
    player.pos={x:landmarks.ranger.x,y:landmarks.ranger.y};
    player.quest={kills:quest.count,claimed:false};
    const reward=apply(player,{action:'claimQuest'});
    assert.equal(player.level,region.level);
    assert.deepEqual(player.world?.fastTravel??[],[]);
    assert.ok(reward.events.every(event=>!event.startsWith('Nova viagem rápida desbloqueada')));
    player.pos={...worldPortal};
    assert.deepEqual(player.world?.portals??[],[]);
    assert.throws(()=>apply(player,{action:'travel',region:region.id}),/Derrote/);
  }
});

test('os PNGs dos dois biomas têm transparência, dimensão original e uso no conteúdo',async()=>{
  for(const region of expansionRegions){
    const directory=new URL('../client/expansion-art/'+region.assetDirectory+'/',import.meta.url);
    const assets=await readdir(directory);
    assert.equal(assets.length,8);
    const used=new Set<string>();
    for(let y=0;y<region.height;y++) for(let x=0;x<region.width;x++){
      if(!containsRegion(region,region.x+x,region.y+y)) continue;
      const decoration=expansionDecorationAt(region,x,y);
      if(decoration) used.add(decoration.asset+'.png');
    }
    used.add(region.id==='pantano'?'cabana.png':'entrada_cripta.png');
    assert.deepEqual([...used].sort(),assets);
    for(const asset of assets){
      const binary=await readFile(new URL(asset,directory));
      assert.equal(binary.subarray(1,4).toString(),'PNG');
      assert.deepEqual([binary.readInt32BE(16),binary.readInt32BE(20),binary[25]],[264,264,6]);
    }
  }
});
