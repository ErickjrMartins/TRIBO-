import {equivalentArtifact,equivalentDefinition} from '../shared/equipment-cutover.js';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {test} from 'node:test';
import {apply,accessoryLoot,newPlayer} from '../server/rules.js';
import {accessoryCatalog,accessoryDropChance,accessoryDrops} from '../shared/accessories.js';
import {landmarks} from '../shared/adventure.js';
import {catalogDefinition} from '../shared/catalog.js';
import {encounter,itemStats,spawns,stats,type Player} from '../shared/game.js';
import {gemDrop,gemKeys,gems} from '../shared/gems.js';
import {bagUsed,equipmentCategory,equipmentKey,stackDefinition,stacks,stackQuantity} from '../shared/inventory.js';
import {rarities,rarityRules,regionalRarity,standardRarityRank} from '../shared/rarity.js';
import {regionalDungeon,regions} from '../shared/regions.js';
import {shopGear} from '../shared/shop.js';

const accessory=(id:string)=>catalogDefinition('acessorios05-'+id)!;
const material=(id:string)=>stackDefinition(id)!;
function equip(p:Player,id:string,slot?:'Anel'|'Colar'){
  apply(p,{action:'equip',id,slot});
}

test('30 acessórios, dez materiais e cinco insígnias apontam aos arquivos oficiais',()=>{
  const root=new URL('../client/accessory-art/',import.meta.url);
  const materials=stacks.filter(stack=>stack.upgrade);
  assert.equal(accessoryCatalog.filter(({gear})=>gear.slot==='Anel 1').length,15);
  assert.equal(accessoryCatalog.filter(({gear})=>gear.slot==='Amuleto').length,15);
  assert.equal(materials.length,10);
  assert.equal(stacks.filter(({name})=>name==='Fragmento de ferro').length,1);
  assert.deepEqual(accessoryCatalog.map(({gear})=>gear.level),[
    1,5,10,20,40,10,10,10,15,15,25,25,50,35,40,1,5,10,15,10,10,15,20,25,30,30,40,40,45,50,
  ]);
  const ids=accessoryCatalog.map(({gear})=>gear.definition);
  assert.equal(new Set(ids).size,30);
  for(const entry of accessoryCatalog){
    const {gear}=entry;
    assert.equal(catalogDefinition(gear.definition),entry);
    assert.equal(equipmentCategory(equivalentArtifact({...gear,id:'X',origin:'Teste'})),'artifacts');
    assert.ok(!gear.class&&itemStats(gear).length<=2);
    assert.equal(shopGear.some(item=>item.gear.definition===equivalentDefinition(gear.definition)),entry.source==='merchant');
  }
  const files=[
    ...accessoryCatalog.map(({image})=>image),
    ...materials.map(stack=>'pedras/'+stack.upgrade!.image),
    ...rarityRules.map(rule=>'raridades/'+rule.file),
  ];
  assert.deepEqual(files.sort(),readdirSync(root,{recursive:true,encoding:'utf8'}).filter(file=>file.endsWith('.png')).sort());
  for(const file of files){
    const png=readFileSync(new URL(file,root));
    assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a',file);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[264,264,6],file);
  }
});

test('anel e colar convertidos somam atributos e respeitam nível, propriedade e troca',()=>{
  for(const job of ['guerreiro','mago','arqueiro'] as const){
    const p=newPlayer('Nilo',job,false);
    p.gold=150;
    p.pos={...landmarks.merchant};
    assert.throws(()=>apply(p,{action:'purchase',id:accessory('aneis-bronze').gear.definition}),/nível 5/);
    assert.throws(()=>apply(p,{action:'purchase',id:accessory('aneis-dragao').gear.definition}),/Produto inválido/);
    assert.throws(()=>equip(p,'anel-alheio'),/incompatível/);
    const before=stats(p);
    for(const key of ['aneis-ferro','aneis-ferro','amuletos-colar-osso']) apply(p,{action:'purchase',id:accessory(key).gear.definition});
    const [first,second,necklace]=p.items.slice(-3);
    assert.notEqual(first.id,second.id);
    equip(p,first.id,'Anel');
    assert.throws(()=>equip(p,first.id,'Anel'),/já está equipado/);
    assert.throws(()=>equip(p,necklace.id,'Anel'),/espaço/);
    equip(p,second.id,'Anel');
    equip(p,necklace.id,'Colar');
    assert.equal(stats(p)[4],before[4]+3);
    assert.equal(stats(p)[0],before[0]+7);
    assert.throws(()=>apply(p,{action:'sell',id:second.id}),/mochila/);
    apply(p,{action:'favoriteItem',id:equipmentKey(first),favorite:true});
    assert.throws(()=>apply(p,{action:'sell',id:first.id}),/favorito/);
    apply(p,{action:'favoriteItem',id:equipmentKey(first),favorite:false});
    apply(p,{action:'sell',id:first.id});
    const cost=(definition:string)=>shopGear.find(product=>product.gear.definition===definition)!.cost;
    assert.equal(p.gold,150-cost(first.definition)*2-cost(necklace.definition)+first.price);
    assert.equal(p.equipped.Anel,second.id);
  }
});

test('sorteio padrão respeita 60/25/10/4/1 e chefão regional mantém a tabela própria',()=>{
  const totals=rarities.map(()=>0);
  for(let i=0;i<10_000;i++) totals[standardRarityRank((i+.5)/10_000)]++;
  assert.deepEqual(totals,[6000,2500,1000,400,100]);
  for(const [index,rule] of rarityRules.entries()) assert.equal(standardRarityRank(rule.threshold),Math.min(index+1,4));
  assert.equal(regionalRarity(0,true),'Raro');
  assert.equal(regionalRarity(.99,true),'Lendário');
  assert.equal(regionalRarity(0,false),'Comum');
});

test('as fontes existentes cobrem todos os drops de acessórios e pedras sem trocar o drop original',()=>{
  const finalStages=regions.map(region=>regionalDungeon(region).at(-1)!);
  const accessories=new Set<string>();
  const stones=new Set<string>();
  for(const spawn of spawns.keys()){
    const enemy=encounter(spawn);
    for(const done of [false,...(finalStages.includes(spawn)?[true]:[])]){
      const dungeonPool=done?accessoryDrops('dungeon',enemy.level):[];
      const source=dungeonPool.length?'dungeon':enemy.tier;
      const pool=dungeonPool.length?dungeonPool:accessoryDrops(source,enemy.level);
      if(!pool.length) continue;
      assert.equal(accessoryLoot(spawn,()=>accessoryDropChance[source],done),undefined);
      for(const [index,entry] of pool.entries()){
        const rolls=[0,(index+.5)/pool.length];
        const drop=accessoryLoot(spawn,()=>rolls.shift()!,done);
        assert.equal(drop?.definition,equivalentDefinition(entry.gear.definition));
        assert.ok(drop.level<=enemy.level);
        accessories.add(drop.legacyEquipment!.definition);
      }
    }
    for(let index=0;index<100;index++){
      const rolls=[0,index/100];
      const gem=gemDrop(enemy.tier,enemy.level,()=>rolls.shift()!);
      if(gem){
        assert.ok(enemy.level>=gems[gem].level);
        stones.add(gem);
      }
    }
  }
  assert.deepEqual([...accessories].sort(),accessoryCatalog.filter(entry=>entry.source!=='merchant')
    .map(entry=>entry.gear.definition).sort());
  assert.deepEqual([...stones].sort(),[...gemKeys].sort());
  const p=newPlayer('Nilo','mago',true);
  p.level=1;
  p.battle={spawn:3,hp:1,poison:0};
  const battle=apply(p,{action:'attack'},()=>.01);
  assert.equal(battle.reward?.gem,'gem:rubi');
  assert.equal(battle.reward?.materialId,'material:goblin');
  assert.equal(p.gems?.rubi,1);
  assert.equal(p.materials?.goblin,1);
  assert.ok(battle.reward?.items?.some(item=>item.definition===equivalentDefinition('goblin-armor')));
});

test('a mochila agrupa pedras e ferro no formato de save existente e guarda excedentes',()=>{
  const p=newPlayer('Nilo','mago',true);
  p.materials={goblin:5};
  p.battle={spawn:3,hp:1,poison:0};
  const starter=p.items[0];
  while(bagUsed(p)<40) p.items.push({...starter,id:'fill-'+p.items.length});
  const reward=apply(p,{action:'attack'},()=>.01).reward!;
  assert.equal(p.materials.goblin,6);
  assert.equal(p.gems,undefined);
  assert.ok(reward.recovery?.some(item=>item.kind==='stack'&&item.id==='gem:rubi'));
  assert.throws(()=>apply(p,{action:'claimRecovery',id:'gem:rubi'}),/Mochila cheia/);
  p.items.pop();
  apply(p,{action:'claimRecovery',id:'gem:rubi'});
  assert.equal(stackQuantity(p,material('gem:rubi')),1);
  p.battle={spawn:3,hp:1,poison:0};
  apply(p,{action:'attack'},()=>.01);
  assert.equal(stackQuantity(p,material('gem:rubi')),2);
  assert.equal(bagUsed(p),40);
  assert.equal(stackQuantity(p,material('material:goblin')),7);
});

test('mercador confere quantidade, propriedade e favoritos para vender a pilha ou uma unidade',()=>{
  const p=newPlayer('Nilo','mago',true);
  p.materials={goblin:5};
  p.gems={rubi:3};
  const sell=(id:string,quantity:unknown)=>apply(p,{action:'sellMaterial',id,quantity});
  assert.throws(()=>sell('gem:rubi',1),/Aproxime/);
  p.pos={...landmarks.merchant};
  for(const bad of [0,-1,.5,'1',Infinity,Number.MAX_SAFE_INTEGER+1]){
    assert.throws(()=>sell('gem:rubi',bad),/inválida/);
  }
  assert.throws(()=>sell('gem:rubi',4),/insuficiente/);
  assert.throws(()=>sell('gem:safira',1),/insuficiente/);
  assert.throws(()=>sell('supply:health',1),/inválida/);
  apply(p,{action:'favoriteItem',id:'gem:rubi',favorite:true});
  assert.throws(()=>sell('gem:rubi',1),/favorito/);
  apply(p,{action:'favoriteItem',id:'gem:rubi',favorite:false});
  sell('gem:rubi',1);
  assert.equal(p.gems.rubi,2);
  sell('gem:rubi',2);
  assert.equal(p.gems.rubi,0);
  sell('material:goblin',5);
  assert.equal(p.materials.goblin,0);
  assert.equal(p.gold,67);
});
