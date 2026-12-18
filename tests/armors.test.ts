import {equivalentArtifact,equivalentDefinition} from '../shared/equipment-cutover.js';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {test} from 'node:test';
import {apply,armorLoot,newPlayer} from '../server/rules.js';
import {landmarks} from '../shared/adventure.js';
import {armorCatalog,armorDefinition,armorDrops,armorDropChance,armorSets,equippedSetCount,type ArmorDefinition} from '../shared/armors.js';
import {catalogDefinition,equipmentCatalog} from '../shared/catalog.js';
import {encounter,itemStats,spawns,stats,type Class,type Item,type Player} from '../shared/game.js';
import {backpackCategories,bagUsed,equipmentCategory,equipmentKey} from '../shared/inventory.js';
import {regionalDungeon,regions} from '../shared/regions.js';
import {shopGear} from '../shared/shop.js';
import {weaponCatalog} from '../shared/weapons.js';

const jobs={guerreiro:28,mago:28,arqueiro:24} as const;
function armor(id:string){
  const entry=armorDefinition('armaduras04-'+id);
  assert.ok(entry,id);
  return entry;
}
function grant(p:Player,entry:ArmorDefinition,id=entry.gear.definition):Item{
  const item=equivalentArtifact({...entry.gear,id,origin:'Teste'});
  p.items.push(item);
  return item;
}

test('catálogo compartilhado associa os 80 PNGs aos 15 conjuntos e preserva as 45 armas',()=>{
  const root=new URL('../client/armor-art/',import.meta.url);
  const images=readdirSync(root,{recursive:true,encoding:'utf8'}).filter(name=>name.endsWith('.png')).sort();
  assert.equal(armorSets.length,15);
  assert.equal(new Set(equipmentCatalog.map(entry=>entry.gear.definition)).size,equipmentCatalog.length);
  assert.deepEqual(armorCatalog.map(entry=>entry.image).sort(),images);
  assert.equal(images.length,80);
  for(const weapon of weaponCatalog) assert.equal(catalogDefinition(weapon.gear.definition),weapon);
  for(const [job,count] of Object.entries(jobs)){
    const entries=armorCatalog.filter(entry=>entry.gear.class===job);
    assert.equal(entries.length,count,job);
    assert.equal(new Set(entries.map(entry=>entry.setId)).size,5);
    assert.deepEqual([...new Set(entries.map(entry=>entry.gear.level))],[1,5,10,20,40]);
    assert.equal(new Set(entries.map(entry=>entry.gear.slot)).size,7);
  }
  for(const entry of armorCatalog){
    const {image,gear,cost,source}=entry;
    const png=readFileSync(new URL(image,root));
    assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a',image);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[264,264,6],image);
    assert.equal(itemStats(gear).length,2);
    assert.equal(gear.price,Math.floor(cost/2));
    assert.equal(gear.twoHanded,undefined);
    assert.equal(backpackCategories[equipmentCategory(equivalentArtifact({...gear,id:'test',origin:'Teste'}))],'Artefatos');
    assert.equal(shopGear.some(stock=>stock.gear.definition===equivalentDefinition(gear.definition)),source==='merchant');
  }
});

test('peças de conjuntos diferentes somam seus atributos e a contagem acompanha o que está equipado',()=>{
  const p=newPlayer('Lira','arqueiro',true);
  p.level=10;
  const hood=grant(p,armor('arqueiro-aprendiz-capuz'));
  const chest=grant(p,armor('arqueiro-aprendiz-colete'));
  const boots=grant(p,armor('arqueiro-cacador-botas'));
  const ornament=grant(p,armor('arqueiro-patrulheiro-acessorio-cabeca'));
  const before=stats(p);
  for(const item of [hood,chest,boots]){
    apply(p,{action:'equip',id:item.id});
    for(const [stat,bonus] of itemStats(item)) before[stat]+=bonus;
  }
  assert.deepEqual(stats(p),before);
  assert.equal(equippedSetCount(p,'arqueiro-aprendiz'),2);
  assert.equal(equippedSetCount(p,'arqueiro-cacador'),1);
  assert.equal(equippedSetCount(p,'mago-aprendiz'),0);
  apply(p,{action:'equip',id:ornament.id});
  assert.equal(equippedSetCount(p,'arqueiro-aprendiz'),1);
  assert.equal(equippedSetCount(p,'arqueiro-patrulheiro'),1);
  assert.ok(p.items.includes(hood));
  apply(p,{action:'unequip',id:ornament.id});
  assert.equal(equippedSetCount(p,'arqueiro-patrulheiro'),0);
  assert.equal(p.equipped['Tiara'],undefined);
});

test('mercador, propriedade, nível e slot validam o artefato equivalente universal',()=>{
  const player=newPlayer('Ada','mago',true);
  const merchandise=armor('mago-fogo-tunica');
  const id=merchandise.gear.definition;
  player.gold=1000;
  assert.throws(()=>apply(player,{action:'purchase',id}),/Aproxime/);
  player.pos={...landmarks.merchant};
  assert.throws(()=>apply(player,{action:'purchase',id}),/nível 10/);
  assert.throws(()=>apply(player,{action:'purchase',id:armor('mago-arcano-tunica').gear.definition}),/Produto inválido/);
  assert.equal(player.gold,1000);
  player.level=10;
  apply(player,{action:'purchase',id});
  const owned=player.items.at(-1)!;
  assert.equal(owned.definition,equivalentDefinition(id));
  assert.equal(player.gold,1000-merchandise.cost);
  assert.throws(()=>apply(player,{action:'equip',id:'item-alheio'}),/incompatível/);
  assert.throws(()=>apply(player,{action:'equip',id:owned.id,slot:'Tiara'}),/espaço/);
  const foreign=grant(player,armor('arqueiro-sombras-colete'));
  player.level=foreign.level;
  apply(player,{action:'equip',id:foreign.id});
  assert.equal(player.equipped[foreign.slot],foreign.id);
  player.level=9;
  assert.throws(()=>apply(player,{action:'equip',id:owned.id}),/Nível 10/);
  player.level=10;
  apply(player,{action:'equip',id:owned.id});
  assert.throws(()=>apply(player,{action:'sell',id:owned.id}),/mochila/);
  apply(player,{action:'unequip',id:owned.id});
  apply(player,{action:'favoriteItem',id:equipmentKey(owned),favorite:true});
  assert.throws(()=>apply(player,{action:'sell',id:owned.id}),/favorito/);
  apply(player,{action:'favoriteItem',id:equipmentKey(owned),favorite:false});
  apply(player,{action:'sell',id:owned.id});
  assert.equal(player.gold,1000-merchandise.cost+owned.price);
  assert.equal(player.items.some(item=>item.id===owned.id),false);
});

test('mochila cheia bloqueia compra e desequipar, mas permite troca que libera a vaga necessária',()=>{
  const p=newPlayer('Bela','guerreiro',true);
  p.level=5;
  p.pos={...landmarks.merchant};
  p.gold=1000;
  const first=grant(p,armor('guerreiro-couro-botas'));
  const replacement=grant(p,armor('guerreiro-bronze-botas'));
  apply(p,{action:'equip',id:first.id});
  while(bagUsed(p)<40) grant(p,armor('guerreiro-couro-capa'),'full-'+p.items.length);
  const before=structuredClone(p);
  assert.throws(()=>apply(p,{action:'purchase',id:first.definition}),/Mochila cheia/);
  assert.throws(()=>apply(p,{action:'unequip',id:first.id}),/Mochila cheia/);
  assert.deepEqual(p,before);
  apply(p,{action:'equip',id:replacement.id});
  assert.equal(bagUsed(p),40);
  assert.equal(p.equipped['Pedra'],replacement.id);
  assert.equal(p.items.filter(item=>item.id===first.id).length,1);
  assert.equal(p.items.length,before.items.length);
});

test('cada armadura tem uma fonte ativa e recompensas de masmorra vão para a recuperação quando necessário',()=>{
  const finalStages=regions.map(region=>regionalDungeon(region).at(-1)!);
  const armorObtained=new Set<string>();
  for(const job of Object.keys(jobs) as Class[]){
    for(const spawn of spawns.keys()){
      const enemy=encounter(spawn);
      const stages=[false,...(finalStages.includes(spawn)?[true]:[])];
      for(const completed of stages){
        const dungeonPool=completed?armorDrops(job,'dungeon',enemy.level):[];
        const source=dungeonPool.length?'dungeon':enemy.tier;
        const entries=dungeonPool.length?dungeonPool:armorDrops(job,source,enemy.level);
        if(!entries.length) continue;
        assert.equal(armorLoot(job,spawn,()=>armorDropChance[source],completed),undefined);
        for(const [index,entry] of entries.entries()){
          const rolls=[0,(index+.5)/entries.length];
          const drop=armorLoot(job,spawn,()=>rolls.shift()!,completed);
          assert.equal(drop?.definition,equivalentDefinition(entry.gear.definition));
          assert.ok(drop.level<=enemy.level);
          assert.equal(drop.origin,completed&&source==='dungeon'?'Masmorra · '+enemy.name:enemy.name);
          armorObtained.add(drop.legacyEquipment!.definition);
        }
      }
    }
  }
  assert.deepEqual([...armorObtained].sort(),armorCatalog.filter(entry=>entry.source!=='merchant')
    .map(entry=>entry.gear.definition).sort());
  assert.equal(armorLoot('mago',0,()=>0),undefined);

  const p=newPlayer('Lira','mago',true);
  const spawn=finalStages[3];
  p.level=40;
  p.dungeon={stage:4,region:'cinza'};
  p.battle={spawn,hp:1,poison:0};
  while(bagUsed(p)<40) grant(p,armor('mago-aprendiz-botas'),'pack-'+p.items.length);
  const result=apply(p,{action:'attack'},()=>.1);
  assert.equal(result.reward?.dungeonComplete,true);
  const recovered=result.reward?.recovery?.find(entry=>entry.kind==='equipment'&&entry.item.origin.startsWith('Masmorra'));
  assert.ok(recovered&&recovered.kind==='equipment');
  assert.equal(recovered.item.definition,equivalentDefinition('armaduras04-mago-arcano-tunica'));
  assert.ok(p.backpack?.recovery.some(entry=>entry.kind==='equipment'&&entry.item.id===recovered.item.id));
  assert.equal(p.items.some(item=>item.id===recovered.item.id),false);
  p.items.pop();
  apply(p,{action:'claimRecovery',id:equipmentKey(recovered.item)});
  assert.equal(p.items.filter(item=>item.id===recovered.item.id).length,1);
  assert.equal(p.backpack?.recovery.some(entry=>entry.kind==='equipment'&&entry.item.id===recovered.item.id),false);
});
