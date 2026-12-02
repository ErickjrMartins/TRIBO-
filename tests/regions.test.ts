import assert from 'node:assert/strict';
import {test} from 'node:test';
import {arrival,regions,services,spot,worldPortal,type Service} from '../shared/regions.js';
import {encounter,route,spawns,stats,walkable} from '../shared/game.js';
import {areas} from '../shared/world-map.js';
import {apply,newPlayer} from '../server/rules.js';

test('cinco regiões têm área caminhável cinco vezes maior e caminhos aos serviços e inimigos',()=>{
  const original=new Set<string>();
  for(const area of areas) for(let y=area.y;y<area.y+area.height;y++) for(let x=area.x;x<area.x+area.width;x++){
    if(walkable({x,y},1)) original.add(x+','+y);
  }
  for(const region of regions){
    let open=0;
    for(let y=0;y<region.height;y++) for(let x=region.x;x<region.x+region.width;x++){
      if(walkable({x,y},region.level)) open++;
    }
    assert.ok(open>=original.size*5,region.name+' · '+open+' vs '+original.size*5);
    for(const service of Object.keys(services) as Service[]){
      assert.ok(route(arrival(region),spot(region,service),region.level).length,region.id+'/'+service);
    }
    for(const spawn of spawns.filter(s=>s.region===region.id)){
      assert.ok(route(arrival(region),spawn,region.level).length,region.id+'/'+spawn.index);
    }
    assert.equal(walkable(arrival(region),region.level-1),false);
    assert.equal(route(worldPortal,arrival(region),50).length,0);
  }
});

test('entrada, comércio, coleta, forja e baús respeitam acesso e persistem por região',()=>{
  for(const region of regions){
    const p=newPlayer('Delta','mago',false);
    p.pos={...worldPortal};
    p.level=region.level-1;
    p.world={unlocked:[region.id]};
    assert.throws(()=>apply(p,{action:'travel',region:region.id}),/exige nível/);
    assert.deepEqual(p.pos,worldPortal);
    p.level=region.level;
    apply(p,{action:'travel',region:region.id});
    assert.deepEqual(p.pos,arrival(region));
    assert.ok(p.world?.portals?.includes(region.id));
    assert.throws(()=>apply(p,{action:'forge',id:p.items[0].id}),/Aproxime-se/);
    p.pos=spot(region,'collect');
    apply(p,{action:'collectRegion'},Math.random,100);
    assert.throws(()=>apply(p,{action:'collectRegion'},Math.random,101),/regenerando/);
    p.pos=spot(region,'chest');
    apply(p,{action:'openChest'});
    assert.throws(()=>apply(p,{action:'openChest'}),/já coletada/);
    p.pos=spot(region,'forge');
    apply(p,{action:'forge',id:p.items[0].id});
    assert.equal(p.items[0].bonus,4);
    p.pos=spot(region,'shop');
    apply(p,{action:'buyPotion'});
    p.pos=spot(region,'inn');
    p.hp=1;
    apply(p,{action:'rest'});
    assert.equal(p.hp,stats(p)[0]);
    p.pos=spot(region,'portal');
    apply(p,{action:'travel',region:'vale'});
    assert.deepEqual(p.pos,worldPortal);
  }
});

test('expedições, masmorras e chefes concedem prêmios regionais uma única vez por etapa',()=>{
  const region=regions[4];
  const p=newPlayer('Delta','mago',false);
  p.level=50;
  p.pos=spot(region,'quest');
  apply(p,{action:'regionQuest'});
  p.pos=spot(region,'dungeon');
  const ids:number[]=[];
  for(let stage=0;stage<5;stage++){
    p.hp=stats(p)[0];
    p.mp=stats(p)[1];
    apply(p,{action:'dungeon'},()=>.5);
    const id=p.battle!.spawn;
    ids.push(id);
    assert.equal(spawns[id].region,region.id);
    let result;
    while(p.battle) result=apply(p,{action:'skill',skill:2},()=>.5);
    assert.equal(result?.reward?.material,region.material);
    assert.equal(result?.reward?.dungeonStage,stage+1);
  }
  assert.equal(new Set(ids).size,5);
  assert.equal(encounter(ids[4]).level,60);
  assert.ok(p.world?.bosses?.includes(region.id));
  p.pos=spot(region,'quest');
  apply(p,{action:'regionClaim'});
  assert.throws(()=>apply(p,{action:'regionClaim'}),/indisponível/);
});
