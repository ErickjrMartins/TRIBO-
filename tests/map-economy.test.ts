import assert from 'node:assert/strict';
import {test} from 'node:test';
import {apply,migratePlayerMap,newPlayer} from '../server/rules.js';
import {applyTimedAction,advanceWalking} from '../server/walking.js';
import {landmarks} from '../shared/adventure.js';
import {dungeonCatalog,dungeonInfo,roomPoints} from '../shared/dungeons.js';
import {economy,victoryPayout} from '../shared/economy.js';
import {explorePoints} from '../shared/exploration.js';
import {distance,home,spawns,stats,xpRequired} from '../shared/game.js';
import {championHeight,footprint,regionalBuildings,scenery,villageProps} from '../shared/map-scenery.js';
import {enlarged,fromMapV3,worldMapVersion} from '../shared/map-scale.js';
import {missionObjects} from '../shared/missions.js';
import {movement} from '../shared/movement.js';
import {npcDefinition,npcIds} from '../shared/npcs.js';
import {rarities,regionalRarity} from '../shared/rarity.js';
import {mapEntrance,mapRegions,regionAt,regionServices,spot,worldPortal} from '../shared/regions.js';
import {innCost,localInn} from '../shared/services.js';
import {shopGear,gearResale,supplies} from '../shared/shop.js';
import {areas,bridge,crossing,river,route,trees,walkable} from '../shared/world-map.js';
import {explorationFrame} from '../client/creature-scale.js';

test('todos os mapas têm 2,25 vezes a área, com passagem livre aos serviços e masmorras',()=>{
  assert.deepEqual(mapRegions.map(({width,height})=>[width,height]),[
    [156,156],[120,108],[156,156],[156,156],[120,108],[156,156],[156,156],
  ]);
  assert.deepEqual(areas.map(({width,height})=>[width,height]),[
    [27,27],[12,6],[24,27],[9,12],[33,39],[42,48],
  ]);
  assert.ok(!trees.some(tree=>distance(tree,enlarged({x:6,y:12}))===0));
  assert.ok(walkable(enlarged({x:6,y:12})));
  const sites=[localInn,worldPortal,...Object.values(landmarks),...npcIds.map(id=>npcDefinition(id).position),
    ...explorePoints.map(({position})=>position),...missionObjects.map(({position})=>position),
    ...Object.values(dungeonCatalog).map(info=>info.entry),
    ...mapRegions.flatMap(region=>[mapEntrance(region),...regionServices(region).map(id=>spot(region,id))])];
  for(const site of sites){
    assert.ok(walkable(site),JSON.stringify(site));
    const trail=route(home,site);
    assert.ok(trail.length,JSON.stringify(site));
    assert.ok(trail.every((point,index)=>walkable(point)&&distance(point,trail[index-1]??home)===1));
  }
  const props=[...villageProps,...mapRegions.flatMap(regionalBuildings)];
  assert.ok(props.flatMap(footprint).every(cell=>!walkable(cell)));
  assert.ok(river.filter(point=>!crossing(point)).every(point=>!walkable(point)));
  assert.ok(walkable(bridge));
  assert.ok(river.filter(({y})=>y===bridge.y).every(walkable));
  const crossingRoute=route({x:bridge.x-3,y:bridge.y},{x:bridge.x+3,y:bridge.y});
  assert.equal(crossingRoute.length,6);
  assert.ok(crossingRoute.every(point=>point.y===bridge.y));
  assert.equal(walkable({x:10000,y:0}),false);
  assert.ok(scenery.hospedaria.height>=5*championHeight);
  assert.ok(scenery.ferreiro.height>=4*championHeight);
  assert.ok(scenery.freixo.height>championHeight);
  const cockroach=spawns.find(spawn=>spawn.creature===11)!;
  const dragon=spawns.find(spawn=>spawn.challenge?.id==='dragao-glacial')!;
  assert.ok(explorationFrame(cockroach)[1]<championHeight/2);
  assert.ok(explorationFrame(dragon)[1]>championHeight*2);
  assert.ok(spawns.filter(spawn=>!spawn.dungeonOnly).every(walkable));
});

test('um save v3 mantém a posição regional e os portais ao abrir o mapa ampliado',()=>{
  const p=newPlayer('Viajante','arqueiro',true);
  const previousShop={x:142,y:8};
  p.pos=previousShop;
  p.gold=469;
  p.world={mapVersion:3,fastTravel:['deserto']};
  migratePlayerMap(p);
  assert.deepEqual(p.pos,fromMapV3(previousShop));
  assert.equal(regionAt(p.pos)?.id,'deserto');
  assert.equal(p.gold,469);
  assert.deepEqual(p.world?.fastTravel,['deserto']);
  assert.equal(p.world?.mapVersion,4);
});

test('migrar um save do mapa v2 mantém a região, o progresso e a sala ativa',()=>{
  const p=newPlayer('Viajante','mago',true);
  const legacy={x:155,y:12};
  p.pos=legacy;
  p.world={mapVersion:2,fastTravel:['esmeralda']};
  p.level=22;
  p.xp=148;
  p.gold=321;
  p.fury=75;
  p.potions=7;
  p.challengeLog={'rei-floresta':{wins:1,firstVictory:1,lastDefeated:1,availableAt:1000}};
  p.walking={path:[{x:156,y:12}],startedAt:5};
  p.dungeon={stage:1,run:{id:'caverna_glacial',attempt:'legado',room:1,pos:{...roomPoints.start},
    returnPoint:legacy,cleared:[0],openGates:[0],chests:[0],consumed:{bronze:1},xp:16,gold:12,loot:{}}};
  const before=structuredClone(p);
  migratePlayerMap(p);
  assert.equal(p.world?.mapVersion,worldMapVersion);
  assert.equal(regionAt(p.pos)?.id,'gelo');
  assert.ok(walkable(p.pos));
  assert.deepEqual(p.dungeon.run?.returnPoint,p.pos);
  assert.deepEqual(p.dungeon.run?.pos,before.dungeon?.run?.pos);
  assert.deepEqual(p.dungeon.run?.chests,[0]);
  assert.equal(p.walking,undefined);
  for(const key of ['items','equipped','level','xp','gold','fury','potions','challengeLog'] as const){
    assert.deepEqual(p[key],before[key],key);
  }
  assert.deepEqual(p.world?.fastTravel,['esmeralda']);
  const migrated=structuredClone(p);
  migratePlayerMap(p);
  assert.deepEqual(p,migrated);
  assert.deepEqual(dungeonInfo('caverna_glacial').entry,spot(mapRegions.find(r=>r.id==='gelo')!,'dungeon'));
});

test('água e paredes bloqueiam caminhada, e a API exige a aproximação real mesmo na nova geometria',()=>{
  const p=newPlayer('Teste','arqueiro',false);
  const id=spawns.findIndex(spawn=>spawn.challenge?.id==='rei-floresta');
  const enemy=spawns[id];
  const path=applyTimedAction(p,{action:'move',x:enemy.x,y:enemy.y,approach:id},1000).path;
  assert.ok(path.length);
  assert.ok(path.every(walkable));
  assert.throws(()=>applyTimedAction(p,{action:'fight',spawn:id},1001),/Aguarde/);
  const now=1000+path.length*movement.tileMs;
  advanceWalking(p,now);
  assert.equal(distance(p.pos,enemy),1);
  applyTimedAction(p,{action:'fight',spawn:id},now);
  assert.equal(p.battle?.spawn,id);
  assert.equal(walkable(enlarged({x:7,y:-1})),false);
});

test('economia financia poções básicas cedo, contém revenda e reduz a recompensa de inimigos muito fracos',()=>{
  const regular=victoryPayout(1,1,25,10,xpRequired(1),false);
  assert.deepEqual(regular,{xp:25,gold:12});
  assert.ok(regular.gold>=supplies.health.cost);
  assert.ok(3*regular.gold>=shopGear.find(p=>p.gear.definition==='staff-red')!.cost);
  const weak=victoryPayout(30,1,25,10,xpRequired(30),false);
  assert.ok(weak.xp<=4&&weak.gold<regular.gold);
  const challenge=victoryPayout(7,11,122,20,xpRequired(7),false);
  assert.ok(challenge.xp>122);
  assert.ok(victoryPayout(1,50,5000,30,xpRequired(1),true).xp<=xpRequired(1)*economy.victory.overlevelShare);
  for(const {cost,gear} of shopGear) assert.ok(gearResale({...gear,price:100_000})<cost);
  for(const supply of Object.values(supplies)) assert.ok(supply.price<supply.cost);
  const p=newPlayer('Viajante','mago',false);
  p.pos=spot(mapRegions[0],'inn');
  p.hp=p.mp=1;
  assert.equal(innCost(p),0);
  apply(p,{action:'rest'});
  assert.deepEqual([p.hp,p.mp],stats(p).slice(0,2));
  p.gold=90;
  p.hp=p.mp=1;
  const cost=innCost(p);
  assert.ok(cost>0);
  apply(p,{action:'rest'});
  assert.equal(p.gold,90-cost);
  assert.deepEqual([p.hp,p.mp],stats(p).slice(0,2));
});

test('10.000 amostras por faixa conferem a ordem das raridades regionais e de chefes',()=>{
  for(const boss of [false,true]){
    const totals=[0,0,0,0,0];
    for(let i=0;i<10_000;i++) totals[rarities.indexOf(regionalRarity((i+.5)/10_000,boss))]++;
    assert.deepEqual(totals,boss?[0,0,7400,2200,400]:[6000,2500,1000,400,100]);
  }
});
