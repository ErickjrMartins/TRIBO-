import {enlarged} from '../shared/map-scale.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {apply,newPlayer} from '../server/rules.js';
import {creditItem} from '../server/inventory.js';
import {explorePoint,explorePoints,gatheringForgeRecipes,resourcePoints,explorationChests,potionRecipes,discoveries,type ResourcePoint} from '../shared/exploration.js';
import {home,route,spawns,stats,type Player} from '../shared/game.js';
import {stackDefinition,stackQuantity,type StackId} from '../shared/inventory.js';
import {npcDefinition} from '../shared/npcs.js';
import {missionNpc,missionView} from '../shared/missions.js';
import {landmarks} from '../shared/adventure.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {regionAt} from '../shared/regions.js';

const start=1_250;
const act=(p:Player,action:string,data:object={},now=start)=>apply(p,{action,...data},()=>.5,now);
const count=(p:Player,id:StackId)=>stackQuantity(p,stackDefinition(id)!);
const stock=(p:Player,id:StackId,quantity:number)=>creditItem(p,{kind:'stack',id,quantity},start);
const gather=(p:Player,site:ResourcePoint,now=start)=>{
  p.pos={...site.position};
  act(p,'gatherStart',{id:site.id},now);
  return act(p,'gatherFinish',{id:site.id},now+site.time);
};

test('cada recurso tem PNG transparente, ponto alcançável e pilha cadastrada',async()=>{
  assert.equal(new Set(explorePoints.map(site=>site.id)).size,explorePoints.length);
  assert.equal(new Set(explorePoints.map(({position})=>JSON.stringify(position))).size,explorePoints.length);
  for(const site of explorePoints){
    const actual=regionAt(site.position)?.id??'vale';
    assert.equal(actual,site.region,site.id);
    assert.ok(route(home,site.position).length,site.id);
    assert.ok(!spawns.some((spawn,id)=>!spawn.dungeonOnly&&JSON.stringify(spawnPosition({},id))===JSON.stringify(site.position)),site.id);
    if(site.kind!=='resource') continue;
    assert.ok(stackDefinition(site.stack),site.id);
    const image=await readFile(new URL('../client/exploration-art/recursos_mapa/'+site.art+'.png',import.meta.url));
    assert.equal(image[25],6);
  }
});

test('coleta todas as categorias com atraso, segue salva fora do mapa e empilha',()=>{
  const p=newPlayer('Naturalista','arqueiro',true);
  for(const site of resourcePoints){
    const before=count(p,site.stack);
    p.pos={...site.position};
    act(p,'gatherStart',{id:site.id});
    assert.equal(p.exploration?.pending?.readyAt,start+site.time);
    assert.equal(count(p,site.stack),before);
    assert.throws(()=>act(p,'gatherFinish',{id:site.id},start+site.time-1),/andamento/);
    act(p,'gatherFinish',{id:site.id},start+site.time);
    assert.equal(count(p,site.stack),before+site.quantity);
    assert.throws(()=>act(p,'gatherStart',{id:site.id},start+site.time+100),/regenerando/);
  }
  const site=resourcePoints[0];
  const restored:Player=JSON.parse(JSON.stringify(p));
  const cool=restored.exploration!.resources![site.id];
  restored.pos={...site.position};
  assert.throws(()=>act(restored,'gatherStart',{id:site.id},cool-1),/regenerando/);
  const before=count(restored,site.stack);
  gather(restored,site,cool);
  assert.equal(count(restored,site.stack),before+site.quantity);
});

test('andar, cancelar ou iniciar uma batalha impede concluir uma coleta pendente',()=>{
  const p=newPlayer('Naturalista','mago',false);
  const site=resourcePoints.find(site=>site.id==='vale-erva-bosque')!;
  assert.throws(()=>act(p,'gatherStart',{id:site.id}),/Aproxime-se/);
  p.pos={...site.position};
  act(p,'gatherStart',{id:site.id});
  act(p,'gatherCancel',{id:site.id});
  assert.throws(()=>act(p,'gatherFinish',{id:site.id},start+site.time),/Inicie/);
  act(p,'gatherStart',{id:site.id});
  act(p,'move',home);
  assert.equal(p.exploration?.pending,undefined);
  const mob=0;
  p.pos={...site.position};
  p.spawnSites={[mob]:{x:site.position.x+1,y:site.position.y}};
  act(p,'gatherStart',{id:site.id});
  act(p,'fight',{spawn:mob});
  assert.ok(p.battle);
  assert.equal(p.exploration?.pending,undefined);
  assert.throws(()=>act(p,'gatherFinish',{id:site.id},start+site.time),/Volte ao mapa/);
  assert.equal(count(p,site.stack),0);
});

test('mochila cheia envia coleta e baú para recuperação sem perder ou duplicar itens',()=>{
  const p=newPlayer('Cheia','mago',true);
  p.items.push(...Array.from({length:39},(_,i)=>({...p.items[0],id:'i-'+i})));
  const site=resourcePoints[0];
  const result=gather(p,site);
  assert.ok(result.events.some(event=>event.includes('Mochila cheia')));
  assert.equal(count(p,site.stack),0);
  assert.ok(p.backpack!.recovery.some(entry=>entry.kind==='stack'&&entry.id===site.stack&&entry.quantity===site.quantity));
  const chest=explorationChests[0];
  p.pos={...chest.position};
  const opened=act(p,'exploreChest',{id:chest.id},start+1000);
  assert.ok(opened.treasure?.items.some(entry=>!entry.stored));
  assert.ok(opened.treasure?.items.some(entry=>entry.item?.class==='mago'));
  assert.equal(p.potions,5);
  const saved:Player=JSON.parse(JSON.stringify(p));
  assert.throws(()=>act(saved,'exploreChest',{id:chest.id},start+1_000_000),/indisponível/);
  saved.items.pop();
  act(saved,'claimRecovery',{id:site.stack});
  assert.equal(count(saved,site.stack),site.quantity);
});

test('primeira visita, baús renováveis e objetivos do diário usam o mesmo histórico',()=>{
  const p=newPlayer('Exploradora','guerreiro',false);
  p.level=3;
  p.pos={...missionNpc('vale').position};
  act(p,'missionAccept',{id:'ecos-pedras'});
  act(p,'missionAccept',{id:'ervas-medicinais'});
  const ruin=explorePoint('ruina-freixo');
  assert.ok(ruin?.kind==='discovery');
  const before=p.xp;
  act(p,'move',ruin.position);
  assert.equal(p.xp,before+ruin.xp);
  assert.equal(p.exploration?.discoveries?.[ruin.id],start);
  act(p,'exploreDiscover',{id:ruin.id},start+9);
  assert.equal(p.xp,before+ruin.xp);
  assert.equal(missionView(p,'ecos-pedras',start)?.state,'ready');
  gather(p,resourcePoints[0]);
  assert.deepEqual(missionView(p,'ervas-medicinais',start)?.progress,[2]);
  stock(p,'gather:erva_medicinal',4);
  p.pos={...missionNpc('vale').position};
  act(p,'missionClaim',{id:'ervas-medicinais'});
  assert.equal(count(p,'gather:erva_medicinal'),1);
  const renewable=explorationChests.find(chest=>chest.respawn)!;
  p.pos={...renewable.position};
  act(p,'exploreChest',{id:renewable.id});
  assert.throws(()=>act(p,'exploreChest',{id:renewable.id},start+renewable.respawn!-1),/indisponível/);
  assert.ok(act(p,'exploreChest',{id:renewable.id},start+renewable.respawn!).treasure);
  const unique=explorationChests[0];
  p.pos={...unique.position};
  act(p,'exploreChest',{id:unique.id});
  p.pos={...missionNpc('vale').position};
  act(p,'missionAccept',{id:'tesouro-bosque'});
  assert.equal(missionView(p,'tesouro-bosque',start)?.state,'ready');
  assert.ok(discoveries.length>=6);
});

test('receitas novas debitam todos os ingredientes atomicamente e mantêm a forja e as poções existentes',()=>{
  const p=newPlayer('Ferreira','mago',true);
  p.level=25;
  p.gold=500;
  const weapon=p.items[0];
  p.pos={...landmarks.forge};
  stock(p,'material:goblin',4);
  assert.throws(()=>act(p,'forge',{id:weapon.id,step:0,method:'gathering'}),/Madeira/);
  assert.equal(count(p,'material:goblin'),4);
  assert.equal(p.gold,500);
  for(const [id,amount] of gatheringForgeRecipes[0]) stock(p,id,amount);
  act(p,'forge',{id:weapon.id,step:0,method:'gathering'});
  assert.equal(weapon.upgrade,1);
  assert.equal(count(p,'material:goblin'),4);
  assert.throws(()=>act(p,'forge',{id:weapon.id,step:0,method:'gathering'}),/mudou/);
  act(p,'forge',{id:weapon.id,step:1});
  assert.equal(weapon.upgrade,2);
  assert.equal(p.gold,260);

  p.pos={...npcDefinition('elara').position};
  for(const recipe of potionRecipes){
    const key=`supply:${recipe.id}` as const;
    const before=count(p,key);
    for(const [id,amount] of recipe.ingredients) stock(p,id,amount);
    act(p,'brewPotion',{id:recipe.id});
    assert.equal(count(p,key),before+1);
  }
  assert.throws(()=>act(p,'brewPotion',{id:'health'}),/insuficientes/);
  p.pos={...home};
  assert.throws(()=>act(p,'brewPotion',{id:'health'}),/Elara/);
});
