import {spawnPosition} from '../shared/spawn-locations.js';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {test} from 'node:test';
import {apply,loot,newPlayer} from '../server/rules.js';
import {landmarks} from '../shared/adventure.js';
import {accuracyStat,encounter,itemStats,spawns,stats,type Class,type Item} from '../shared/game.js';
import {bagUsed,equipmentCategory,equipmentKey} from '../shared/inventory.js';
import {legendaryStaffs,shopGear,staffStyle} from '../shared/shop.js';
import {weaponCatalog,weaponDefinition,weaponDrops,type WeaponDefinition} from '../shared/weapons.js';

function catalog(asset:string){
  const entry=weaponDefinition('armas03-'+asset);
  assert.ok(entry,asset);
  return entry;
}

function grant(p:ReturnType<typeof newPlayer>,entry:WeaponDefinition,id:string){
  const item:Item={...entry.gear,id,origin:'Teste'};
  p.items.push(item);
  return item;
}

test('catálogo cadastra os 45 equipamentos e vincula cada PNG RGBA transparente',()=>{
  const root=new URL('../client/weapon-art/',import.meta.url);
  const levelByClass={
    guerreiro:[1,5,10,20,40,10,25,40,15,35,15,25,1,20,40],
    mago:[1,10,15,35,40,5,25,20,30,50,1,10,20,30,40],
    arqueiro:[1,5,10,15,40,25,30,10,45,50,5,10,15,25,40],
  };
  assert.equal(weaponCatalog.length,45);
  assert.equal(new Set(weaponCatalog.map(({gear})=>gear.definition)).size,45);
  assert.equal(new Set(weaponCatalog.map(({image})=>image)).size,45);
  for(const [role,levels] of Object.entries(levelByClass)){
    const entries=weaponCatalog.filter(({gear})=>gear.class===role);
    assert.deepEqual(entries.map(({gear})=>gear.level),levels);
    assert.deepEqual(entries.map(({image})=>image.split('/')[1]).sort(),readdirSync(new URL(role+'/',root)).sort());
    for(const {gear,image,cost,source} of entries){
      const png=readFileSync(new URL(image,root));
      assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a',image);
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[264,264,6],image);
      assert.equal(gear.price,Math.floor(cost/2));
      assert.ok(gear.description&&gear.bonus>0&&gear.class&&gear.rarity);
      assert.equal(shopGear.some(entry=>entry.gear.definition===gear.definition),source==='merchant');
    }
  }
});

test('a classe e o nível bloqueiam compra e equipagem, com venda pelo ID da instância',()=>{
  const product=catalog('espada-ferro');
  const id=product.gear.definition;
  const p=newPlayer('Oren','guerreiro',false);
  p.pos={...landmarks.merchant};
  p.gold=400;
  assert.throws(()=>apply(p,{action:'purchase',id}),/nível 10/);
  assert.equal(p.gold,400);
  const wrongClass=newPlayer('Iara','mago',true);
  wrongClass.pos=p.pos;
  wrongClass.gold=p.gold;
  wrongClass.level=50;
  assert.throws(()=>apply(wrongClass,{action:'purchase',id}),/classe/);
  const foreign=grant(wrongClass,product,'foreign');
  assert.throws(()=>apply(wrongClass,{action:'equip',id:foreign.id}),/classe/);
  p.level=10;
  assert.throws(()=>apply(p,{action:'purchase',id:'armas03-espada-dourada'}),/Produto inválido/);
  for(let count=0;count<2;count++) apply(p,{action:'purchase',id});
  const [first,second]=p.items.filter(item=>item.definition===id);
  assert.notEqual(first.id,second.id);
  assert.equal(p.gold,400-2*product.cost);
  assert.throws(()=>apply(p,{action:'purchase',id}),/Ouro insuficiente/);
  apply(p,{action:'equip',id:first.id});
  assert.throws(()=>apply(p,{action:'sell',id:first.id}),/mochila/);
  apply(p,{action:'favoriteItem',id:equipmentKey(second),favorite:true});
  assert.throws(()=>apply(p,{action:'sell',id:second.id}),/favorito/);
  apply(p,{action:'favoriteItem',id:equipmentKey(second),favorite:false});
  apply(p,{action:'sell',id:second.id});
  assert.ok(p.items.includes(first));
  assert.ok(!p.items.includes(second));
  assert.equal(p.gold,400-2*product.cost+product.gear.price);
  p.level=9;
  apply(p,{action:'unequip',id:first.id});
  assert.throws(()=>apply(p,{action:'equip',id:first.id}),/Nível 10/);
});

test('cada família equipa e desequipa pelos seus slots e aplica todos os bônus',()=>{
  const families=new Map(weaponCatalog.map(entry=>[entry.type,entry]));
  assert.equal(families.size,10);
  for(const entry of families.values()){
    const {gear}=entry;
    const p=newPlayer('Nara',gear.class,true);
    p.level=50;
    p.equipped={};
    const before=stats(p);
    const item=grant(p,entry,'test');
    apply(p,{action:'equip',id:item.id,slot:gear.slot});
    assert.equal(p.equipped[gear.slot],item.id);
    const after=stats(p);
    for(const [index,value] of itemStats(gear)) assert.equal(after[index],before[index]+value);
    apply(p,{action:'unequip',id:item.id});
    assert.deepEqual(stats(p),before);
  }
  assert.ok(catalog('besta-aco').gear.modifiers?.[accuracyStat]);
  assert.equal(equipmentCategory({...catalog('grimorio-aprendiz').gear,id:'g',origin:'Teste'}),'weapons');
});

test('arma de duas mãos devolve o escudo em uma única troca e recusa se a mochila estiver cheia',()=>{
  const p=newPlayer('Oren','guerreiro',false);
  p.level=25;
  const shield=p.equipped['Mão secundária'];
  const hammer=grant(p,catalog('martelo-guerra'),'hammer');
  while(bagUsed(p)<40) grant(p,catalog('espada-aco'),'fill-'+p.items.length);
  p.pos={...landmarks.merchant};
  p.gold=1000;
  const before=structuredClone(p);
  assert.throws(()=>apply(p,{action:'purchase',id:'armas03-escudo-aco'}),/Mochila cheia/);
  assert.throws(()=>apply(p,{action:'equip',id:hammer.id}),/Mochila cheia/);
  assert.deepEqual(p,before);
  p.items.pop();
  apply(p,{action:'equip',id:hammer.id});
  assert.equal(p.equipped['Mão secundária'],undefined);
  assert.equal(p.items.filter(item=>item.id===shield).length,1);
  assert.throws(()=>apply(p,{action:'equip',id:shield}),/duas mãos/);
  const archer=newPlayer('Lina','arqueiro',false);
  archer.level=30;
  const bow=grant(archer,catalog('arco-gelo'),'bow');
  const crossbow=grant(archer,catalog('besta-aco'),'crossbow');
  assert.equal(bow.twoHanded,true);
  assert.equal(crossbow.twoHanded,false);
});

test('grimório funciona junto de cajados do catálogo e dos lendários anteriores em combate',()=>{
  const attack=(legacy:boolean)=>{
    const p=newPlayer('Iara','mago',true);
    p.level=50;
    const staff=legacy?{...legendaryStaffs[0].gear,id:'legacy',origin:'Teste'}:grant(p,catalog('cajado-floresta'),'staff');
    if(legacy) p.items.push(staff);
    const book=grant(p,catalog('grimorio-gelo'),'book');
    apply(p,{action:'equip',id:staff.id});
    apply(p,{action:'equip',id:book.id});
    assert.equal(staffStyle(p),legacy?staff.definition:undefined);
    assert.equal(p.equipped['Mão secundária'],book.id);
    assert.equal(stats(p)[3],28+49*5+staff.bonus+book.bonus);
    p.pos=spawnPosition(p,0);
    apply(p,{action:'fight',spawn:0},()=>.5);
    return apply(p,{action:'skill',skill:0},()=>.5);
  };
  const legacy=attack(true);
  const modern=attack(false);
  assert.equal(modern.outcome,'Vitória');
  assert.ok(legacy.feedback[0].amount>modern.feedback[0].amount);
});

test('todos os drops do catálogo têm fontes existentes e avançam junto do nível dos monstros',()=>{
  const classes:Class[]=['guerreiro','mago','arqueiro'];
  const drops=new Set<string>();
  for(const role of classes){
    for(const spawn of spawns.keys()){
      const foe=encounter(spawn);
      const candidates=weaponDrops(role,foe.tier,foe.level);
      for(const [index,entry] of candidates.entries()){
        const rolls=[0.1,(index+.5)/candidates.length];
        if(foe.tier==='elite'||foe.level>70) rolls.unshift(.1);
        const item=loot(role,spawn,()=>rolls.shift()!);
        assert.equal(item?.definition,entry.gear.definition);
        assert.equal(item?.origin,foe.name);
        assert.ok(item.level<=foe.level);
        drops.add(item.definition);
      }
    }
  }
  assert.deepEqual([...drops].sort(),weaponCatalog.filter(entry=>entry.source!=='merchant').map(entry=>entry.gear.definition).sort());

  const elite=spawns.findIndex(entry=>entry.region==='deserto'&&entry.index===4);
  const rolls=[.1,.01,.1];
  const variant=loot('guerreiro',elite,()=>rolls.shift()!);
  assert.equal(variant?.definition,'armas03-flail-aco');
  assert.equal(variant?.rarity,'Épico');
  assert.equal(variant?.bonus,catalog('flail-aco').gear.bonus+2);

  const spawn=spawns.findIndex(entry=>entry.region==='sombras'&&entry.index===5);
  const p=newPlayer('Lina','arqueiro',true);
  p.level=49;
  p.battle={spawn,hp:1,poison:0};
  const result=apply(p,{action:'attack'},()=>.1);
  assert.equal(result.reward?.items?.[0].definition,'armas03-arco-encantado');
  assert.ok(p.items.some(item=>item.id===result.reward?.items?.[0].id));
});
