import {portalProgression} from '../shared/portals.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {arrival,regionAt,regions,services,spot,worldPortal,type Service} from '../shared/regions.js';
import {encounter,home,route,spawns,stats,walkable} from '../shared/game.js';
import {areas} from '../shared/world-map.js';
import {staffs} from '../shared/shop.js';
import {apply,loot,migratePlayerMap,newPlayer} from '../server/rules.js';

test('cinco regiões têm área caminhável cinco vezes maior e caminhos aos serviços e inimigos',()=>{
  const original=new Set<string>();
  for(const area of areas) for(let y=area.y;y<area.y+area.height;y++) for(let x=area.x;x<area.x+area.width;x++){
    if(walkable({x,y})) original.add(x+','+y);
  }
  for(const region of regions){
    let open=0;
    for(let y=0;y<region.height;y++) for(let x=region.x;x<region.x+region.width;x++){
      if(walkable({x,y})) open++;
    }
    assert.ok(open>=original.size*5,region.name+' · '+open+' vs '+original.size*5);
    for(const service of Object.keys(services) as Service[]){
      assert.ok(route(arrival(region),spot(region,service)).length,region.id+'/'+service);
    }
    for(const spawn of spawns.filter(s=>s.region===region.id)){
      assert.ok(route(arrival(region),spawn).length,region.id+'/'+spawn.index);
    }
    assert.ok(route(worldPortal,arrival(region)).length);
  }
});

test('entrada, comércio, coleta, forja e baús respeitam acesso e persistem por região',()=>{
  for(const region of regions){
    const p=newPlayer('Delta','mago',false);
    p.pos={...worldPortal};
    p.level=region.level-1;
    p.world={unlocked:[region.id]};
    assert.throws(()=>apply(p,{action:'travel',region:region.id}),/Derrote/);
    assert.deepEqual(p.pos,worldPortal);
    p.level=region.level;
    p.challengeLog=Object.fromEntries(portalProgression.map(gate=>[gate.boss,{wins:1,firstVictory:1,lastDefeated:1,availableAt:0}]));
    apply(p,{action:'travel',region:region.id});
    assert.deepEqual(p.pos,arrival(region));
    assert.ok(p.world?.fastTravel?.includes(region.id));
    assert.throws(()=>apply(p,{action:'forge',id:p.items[0].id}),/Aproxime-se/);
    p.pos=spot(region,'collect');
    apply(p,{action:'collectRegion'},Math.random,100);
    assert.throws(()=>apply(p,{action:'collectRegion'},Math.random,101),/regenerando/);
    p.pos=spot(region,'chest');
    apply(p,{action:'openChest'});
    assert.throws(()=>apply(p,{action:'openChest'}),/já coletada/);
    p.pos=spot(region,'forge');
    p.gold=125;
    p.materials={goblin:2};
    apply(p,{action:'forge',id:p.items[0].id,step:0});
    assert.equal(p.items[0].upgrade,1);
    assert.equal(p.items[0].bonus,2);
    assert.equal(p.world.resources?.[region.id],4);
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
  p.skillRanks=[0,3,0];
  const staff={...staffs[4].gear,id:'aurora-teste',origin:'Loja'};
  p.items.push(staff);
  p.equipped['Arma principal']=staff.id;
  for(let stage=0;stage<5;stage++){
    p.hp=stats(p)[0];
    p.mp=stats(p)[1];
    apply(p,{action:'dungeon'},()=>.5);
    const id=p.battle!.spawn;
    ids.push(id);
    assert.equal(spawns[id].region,region.id);
    p.battle!.hp=1;
    const result=apply(p,{action:'skill',skill:1},()=>.5);
    assert.equal(result?.outcome,'Vitória');
    assert.equal(result?.reward?.material,region.material);
    assert.equal(result?.reward?.dungeonStage,stage+1);
  }
  assert.equal(new Set(ids).size,5);
  assert.equal(encounter(ids[4]).level,75);
  assert.ok(p.world?.bosses?.includes(region.id));
  p.pos=spot(region,'quest');
  apply(p,{action:'regionClaim'});
  assert.throws(()=>apply(p,{action:'regionClaim'}),/indisponível/);
});

test('explorador de nível 1 caminha pelo mundo, mas enfrenta inimigos mais fortes a cada região',()=>{
  const p=newPlayer('Delta','mago',false);
  const last=regions.at(-1)!;
  const portal=spot(last,'portal');
  const walk=apply(p,{action:'move',...portal});
  assert.deepEqual(p.pos,portal);
  assert.equal(p.level,1);
  assert.deepEqual([...new Set(walk.path.flatMap(step=>regionAt(step)?.id??[]))],regions.map(region=>region.id));
  assert.deepEqual(p.world?.fastTravel??[],[]);
  apply(p,{action:'travel',region:'vale'});
  assert.throws(()=>apply(p,{action:'travel',region:last.id}),/Derrote/);
  apply(p,{action:'move',...portal});
  const firstEnemies=regions.map(region=>spawns.findIndex(spawn=>spawn.region===region.id&&spawn.index===0));
  const strength=firstEnemies.map(id=>encounter(id).atk);
  assert.ok(strength.every((power,index)=>index===0||power>strength[index-1]));
  for(const [index,region] of regions.entries()){
    const boss=spawns.findIndex(spawn=>spawn.region===region.id&&spawn.index===5);
    assert.ok(encounter(boss).hp>encounter(firstEnemies[index]).hp);
    assert.ok(spawns.every((spawn,id)=>spawn.inside||spawn.region!==region.id||id===boss||encounter(id).atk<encounter(boss).atk));
    assert.ok(loot('mago',boss,()=>.99));
  }
  const danger=spawns.findIndex(spawn=>spawn.region===last.id&&spawn.index===5);
  apply(p,{action:'move',x:spawns[danger].x,y:spawns[danger].y});
  assert.equal(apply(p,{action:'fight',spawn:danger},()=>.5).outcome,'Derrota');
});

test('coordenadas salvas da versão anterior migram uma vez para o mesmo bioma',()=>{
  const p=newPlayer('Delta','mago',false);
  delete p.world?.mapVersion;
  p.pos={x:185,y:6};
  migratePlayerMap(p);
  assert.deepEqual(p.pos,arrival(regions[1]));
  migratePlayerMap(p);
  assert.deepEqual(p.pos,arrival(regions[1]));
  p.pos={...home};
  delete p.world?.mapVersion;
  migratePlayerMap(p);
  assert.deepEqual(p.pos,home);
});

test('espécies, ordem dos encontros e chefes correspondem às suas regiões',()=>{
  const rosters=[
    ['Rato Monstro','Goblin Vermelho','Árvore Monstro','Macaco de Um Olho','Barata Gigante'],
    ['Águia Vermelha','Cobra Monstro','Verme Gigante','Inseto Monstro','Aranha Gigante'],
    ['Corvo de Três Olhos','Goblin Azul','Hipogrifo','Macaco Branco','Lobo Branco de Duas Cabeças'],
    ['Águia Negra','Javali-Caveira','Urso-Caveira','Homem de Pedra','Elfo Monstro'],
    ['Ciclope','Cervo Zumbi','Mago Esqueleto','Corvo de Três Olhos','Aranha Gigante','Cobra Monstro'],
  ];
  const bosses=['Guardião Ancestral','Imperador Escorpião','Dragão Glacial','Titã das Chamas','Senhor do Abismo'];
  for(const [index,region] of regions.entries()){
    const entries=spawns.flatMap((spawn,id)=>spawn.region===region.id&&!spawn.inside&&spawn.copyOf===undefined?[{spawn,monster:encounter(id)}]:[]);
    assert.deepEqual(entries.filter(({spawn})=>spawn.index!==undefined&&spawn.index<5).map(({monster})=>monster.name),rosters[index].slice(0,5));
    const common=entries.filter(({monster})=>monster.tier!=='boss');
    assert.ok(common.every(({spawn})=>Boolean(spawn.creature)));
    assert.deepEqual(new Set(common.map(({monster})=>monster.name)),new Set(rosters[index]));
    assert.deepEqual(entries.filter(({monster})=>monster.tier==='boss').map(({monster})=>monster.name),[bosses[index]]);
  }
  const valley=spawns.flatMap((spawn,id)=>spawn.region||spawn.regional||spawn.challenge||spawn.dungeonOnly||spawn.copyOf!==undefined?[]:[encounter(id).name]);
  assert.deepEqual(new Set(valley),new Set(['Goblin','Slime','Lobo Cinzento','Barata Gigante','Goblin de elite','Guardião do Freixo']));
});
