import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {migrateSupplyEffects} from '../server/consumables.js';
import {creditItem} from '../server/inventory.js';
import {apply,newPlayer} from '../server/rules.js';
import {landmarks} from '../shared/adventure.js';
import {returnPoints,supplies,supplyDrop,supplyId,supplyKeys,type Supply} from '../shared/consumables.js';
import {creatures} from '../shared/creatures.js';
import {spawns,stats,type Player} from '../shared/game.js';
import {bagCapacity,bagUsed,stackDefinition,stackQuantity} from '../shared/inventory.js';
import {regionalDungeon,regions,spot} from '../shared/regions.js';

const keys=supplyKeys.filter(key=>supplies[key].image);
const owned=(p:Player,key:Supply)=>stackQuantity(p,stackDefinition(supplyId(key))!);
const add=(p:Player,key:Supply,quantity=1)=>creditItem(p,{kind:'stack',id:supplyId(key),quantity},1000);
const act=(p:Player,input:Record<string,unknown>,roll=.5)=>apply(p,input,()=>roll,1000);
const use=(p:Player,supply:Supply,roll=.5)=>act(p,{action:'useSupply',supply},roll);
const ready=(level=30)=>{
  const p=newPlayer('Iara','mago',true);
  p.level=level;
  [p.hp,p.mp]=stats(p);
  return p;
};
const fight=(p:Player,spawn=6):NonNullable<Player['battle']>=>p.battle={spawn,hp:8000,poison:0};

test('catálogo conecta os 12 consumíveis a PNGs com canal alfa e preços compartilhados',async()=>{
  assert.equal(keys.length,12);
  assert.equal(new Set(keys.map(key=>supplies[key].image)).size,12);
  assert.deepEqual(keys.map(key=>[supplies[key].level,supplies[key].cost,supplies[key].rarity]),[
    [1,10,'Comum'],[10,35,'Incomum'],[25,85,'Raro'],[1,12,'Comum'],[10,40,'Incomum'],[25,95,'Raro'],
    [1,16,'Comum'],[15,60,'Incomum'],[15,60,'Incomum'],[15,60,'Incomum'],[30,250,'Épico'],[1,50,'Incomum'],
  ]);
  for(const key of keys){
    const entry=supplies[key];
    assert.equal(entry.price,Math.floor(entry.cost*.4));
    assert.equal(stackDefinition(supplyId(key))?.name,entry.name);
    assert.ok(entry.sources.includes('merchant'));
    assert.ok(entry.sources.includes('alchemist'));
    const png=await readFile(new URL('../client/consumable-art/'+entry.image,import.meta.url));
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.equal(png[25],6);
  }
  for(const source of ['common','elite','boss','dungeon','quest','chest'] as const){
    assert.ok(supplyDrop(source,75,()=>0));
  }
});

test('pilhas de vida e mana antigas mantêm quantidades e as três doses respeitam os limites',()=>{
  const p=ready();
  const [maxHp,maxMp]=stats(p);
  p.potions=7;
  p.manaPotions=5;
  assert.deepEqual([owned(p,'health'),owned(p,'mana')],[7,5]);
  const occupied=bagUsed(p);
  add(p,'health',2);
  add(p,'mana');
  assert.equal(bagUsed(p),occupied);
  for(const [key,hp,mp] of [
    ['health',41,1],['healthMedium',121,1],['healthLarge',301,1],
    ['mana',1,31],['manaMedium',1,81],['manaLarge',1,201],
  ] as const){
    add(p,key);
    p.hp=1;
    p.mp=1;
    const before=owned(p,key);
    use(p,key);
    assert.deepEqual([p.hp,p.mp],[Math.min(maxHp,hp),Math.min(maxMp,mp)]);
    assert.equal(owned(p,key),before-1);
  }
  p.hp=maxHp-1;
  p.mp=maxMp-1;
  use(p,'health');
  use(p,'mana');
  assert.deepEqual([p.hp,p.mp],[maxHp,maxMp]);
  const before=owned(p,'health');
  assert.throws(()=>use(p,'health'),/já está cheio/);
  assert.equal(owned(p,'health'),before);
  add(p,'healthLarge');
  p.level=10;
  p.hp=1;
  assert.throws(()=>use(p,'healthLarge'),/Nível 25/);
  assert.equal(owned(p,'healthLarge'),1);
});

test('mordida da Cobra Monstro envenena e o antídoto remove só o veneno e gasta um turno',()=>{
  const p=ready(50);
  add(p,'antidote',2);
  const snake=spawns.findIndex(spawn=>spawn.creature===creatures.monsterSnake);
  const battle=fight(p,snake);
  assert.throws(()=>use(p,'antidote'),/não está envenenado/);
  assert.equal(owned(p,'antidote'),2);
  act(p,{action:'defend'},0);
  assert.equal(p.battle,battle);
  assert.equal(p.battle!.heroPoison?.turns,3);
  const tick=act(p,{action:'defend'});
  assert.ok(tick.feedback.some(entry=>entry.effect==='poison'&&entry.amount>0));
  assert.equal(p.battle!.heroPoison?.turns,2);
  battle.burn={turns:4,damage:1};
  const start=p.hp;
  const cure=use(p,'antidote');
  assert.equal(p.battle!.heroPoison,undefined);
  assert.equal(battle.burn.turns,3);
  assert.equal(owned(p,'antidote'),1);
  assert.ok(cure.feedback.some(entry=>entry.enemy===snake));
  assert.ok(!cure.feedback.some(entry=>entry.effect==='poison'||entry.kind==='heal'));
  assert.ok(p.hp<=start);
});

test('bônus comparam a habilidade, descontam turnos individuais e somem com a batalha',()=>{
  const p=ready();
  const base=stats(p);
  add(p,'strength',2);
  add(p,'magic');
  add(p,'defense');
  assert.throws(()=>use(p,'strength'),/durante uma batalha/);
  const battle=fight(p);
  (p.battle as NonNullable<Player['battle']>).power={turns:2,ratio:.25};
  use(p,'strength');
  assert.ok(Math.abs(stats(p)[2]-base[2]*1.25)<1e-9);
  assert.equal(p.battle!.potionEffects?.strength?.turns,3);
  const before=structuredClone(p);
  assert.throws(()=>use(p,'strength'),/ainda está ativo/);
  assert.deepEqual(p,before);
  use(p,'magic');
  assert.ok(Math.abs(stats(p)[2]-base[2]*1.2)<1e-9);
  assert.ok(Math.abs(stats(p)[3]-base[3]*1.2)<1e-9);
  assert.equal(p.battle!.potionEffects?.strength?.turns,2);
  assert.equal(p.battle!.potionEffects?.magic?.turns,3);
  use(p,'defense');
  assert.ok(Math.abs(stats(p)[4]-base[4]*1.2)<1e-9);
  assert.equal(p.battle!.potionEffects?.defense?.turns,2);
  act(p,{action:'defend'});
  assert.equal(p.battle!.potionEffects?.strength,undefined);
  assert.equal(p.battle!.potionEffects?.magic?.turns,1);
  assert.equal(p.battle!.potionEffects?.defense?.turns,1);
  act(p,{action:'defend'});
  assert.equal(stats(p)[3],base[3]);
  assert.equal(stats(p)[4],base[4]);
  use(p,'strength');
  assert.equal(p.battle,battle);
  act(p,{action:'flee'});
  assert.equal(p.battle,null);
  assert.equal(stats(p)[2],base[2]);
});

test('migração preserva o estoque prévio e converte efeitos ativos de força e defesa',()=>{
  const p=ready();
  fight(p);
  p.boostPotions={strength:3,defense:4,arcane:2};
  p.boostExpires={strength:2000,defense:2000,arcane:2000,critical:900};
  migrateSupplyEffects(p,1000);
  assert.deepEqual(p.battle!.potionEffects,{strength:{turns:3,ratio:.2},defense:{turns:3,ratio:.2}});
  assert.deepEqual(p.boostExpires,{arcane:2000,critical:900});
  assert.deepEqual([owned(p,'strength'),owned(p,'defense'),owned(p,'arcane')],[3,4,2]);
  act(p,{action:'defend'});
  migrateSupplyEffects(p,1100);
  assert.equal(p.battle!.potionEffects?.strength?.turns,2);
  p.battle=null;
  p.boostExpires={...p.boostExpires,strength:2000};
  migrateSupplyEffects(p,1100);
  assert.deepEqual(p.boostExpires,{arcane:2000,critical:900});
});

test('elixir não revive, preserva estados e usa um turno quando necessário',()=>{
  const p=ready();
  add(p,'full',3);
  const [hp,mp]=stats(p);
  assert.throws(()=>use(p,'full'),/já estão cheias/);
  p.hp=0;
  assert.throws(()=>use(p,'full'),/derrotado/);
  assert.equal(owned(p,'full'),3);
  p.hp=1;
  p.mp=1;
  use(p,'full');
  assert.deepEqual([p.hp,p.mp],[hp,mp]);
  p.hp=1;
  p.mp=1;
  fight(p);
  p.battle!.heroPoison={turns:3,damage:2};
  const result=use(p,'full');
  assert.equal(p.mp,mp);
  assert.equal(p.battle!.heroPoison?.turns,2);
  assert.ok(result.feedback.some(entry=>entry.kind==='heal'&&entry.amount===hp-1));
  assert.ok(result.feedback.some(entry=>entry.enemy===6));
  assert.equal(owned(p,'full'),1);
});

test('pergaminho valida contexto e confirmação e usa o destino seguro do servidor',()=>{
  const p=ready();
  add(p,'return',2);
  p.pos={...landmarks.merchant};
  assert.throws(()=>use(p,'return'),/Confirme/);
  fight(p);
  const action={action:'useSupply',supply:'return',confirm:true,destination:{x:-999,y:-999}};
  assert.throws(()=>act(p,action),/Termine a batalha/);
  p.battle=null;
  p.dungeon={stage:0};
  assert.throws(()=>act(p,action),/Saia da masmorra/);
  assert.equal(owned(p,'return'),2);
  assert.deepEqual(p.pos,landmarks.merchant);
  delete p.dungeon;
  act(p,action);
  assert.deepEqual(p.pos,returnPoints.freixo.position);
  assert.equal(owned(p,'return'),1);
});

test('compras e vendas conferem nível, ouro, espaço e favoritos antes de alterar o estoque',()=>{
  const p=ready(1);
  p.pos={...landmarks.merchant};
  p.gold=150;
  const purchase=(id:Supply,quantity?:number)=>act(p,{action:'purchase',id,quantity});
  assert.throws(()=>purchase('healthMedium',2),/nível 10/);
  assert.throws(()=>purchase('antidote',0),/Quantidade inválida/);
  assert.throws(()=>purchase('antidote',1.5),/Quantidade inválida/);
  assert.throws(()=>purchase('antidote',10),/Ouro insuficiente/);
  assert.equal(p.gold,150);
  purchase('antidote',3);
  purchase('antidote');
  assert.equal(owned(p,'antidote'),4);
  assert.equal(p.gold,86);
  const id=supplyId('antidote');
  act(p,{action:'favoriteItem',id,favorite:true});
  const sell=(quantity:number)=>act(p,{action:'sellSupply',id,quantity});
  assert.throws(()=>sell(1),/favorito/i);
  act(p,{action:'favoriteItem',id,favorite:false});
  assert.throws(()=>sell(5),/insuficiente/);
  sell(2);
  sell(1);
  assert.equal(owned(p,'antidote'),1);
  assert.equal(p.gold,104);
  const filler=p.items[0];
  p.items.push(...Array.from({length:bagCapacity(p)-bagUsed(p)},(_,i)=>({...filler,id:'filler-'+i})));
  assert.throws(()=>purchase('return'),/Mochila cheia/);
  purchase('antidote',2);
  assert.equal(owned(p,'antidote'),3);
  assert.equal(p.gold,72);
});

test('vitórias mantêm a poção de vida e novas recompensas vão para recuperação quando falta espaço',()=>{
  const p=ready();
  const filler=p.items[0];
  p.items.push(...Array.from({length:bagCapacity(p)-bagUsed(p)},(_,i)=>({...filler,id:'filler-'+i})));
  const legacyHealth=owned(p,'health');
  p.battle={spawn:0,hp:1,poison:0};
  const result=act(p,{action:'attack'},0);
  assert.equal(result.reward?.potions,1);
  assert.equal(owned(p,'health'),legacyHealth+1);
  assert.equal(owned(p,'mana'),0);
  assert.ok(p.backpack?.recovery.some(entry=>entry.kind==='stack'&&entry.id===supplyId('mana')&&entry.quantity===1));
  p.items.pop();
  act(p,{action:'claimRecovery',id:supplyId('mana')});
  assert.equal(owned(p,'mana'),1);
  assert.throws(()=>act(p,{action:'claimRecovery',id:supplyId('mana')}));
});

test('chefia, masmorra, expedição e baú entregam consumíveis pelas fontes existentes',()=>{
  const p=ready(50);
  const region=regions.find(candidate=>candidate.id==='sombras')!;
  const boss=regionalDungeon(region).at(-1)!;
  p.battle={spawn:boss,hp:1,poison:0};
  const win=act(p,{action:'attack'},0);
  assert.equal(win.reward?.consumable,supplyId('healthLarge'));
  p.battle={spawn:boss,hp:1,poison:0};
  p.dungeon={stage:4,region:region.id};
  const end=act(p,{action:'attack'},0);
  assert.equal(end.reward?.dungeonComplete,true);
  assert.equal(end.reward?.consumable,supplyId('healthLarge'));
  assert.equal(owned(p,'healthLarge'),2);
  assert.equal(p.dungeon,undefined);

  p.pos=spot(region,'chest');
  const chest=act(p,{action:'openChest'},0);
  assert.ok(chest.events.some(event=>event.includes(supplies.healthMedium.name)));
  assert.equal(owned(p,'healthMedium'),1);
  assert.throws(()=>act(p,{action:'openChest'},0),/já coletada/);
  p.pos=spot(region,'quest');
  p.world!.quests={[region.id]:{kills:3,claimed:false}};
  const mission=act(p,{action:'regionClaim'},0);
  assert.ok(mission.events.some(event=>event.includes(supplies.healthMedium.name)));
  assert.equal(owned(p,'healthMedium'),2);
});

test('as três poções de vida podem ser compradas e utilizadas dentro e fora de batalha',()=>{
  for(const [key,restored,price] of [['health',40,10],['healthMedium',120,35],['healthLarge',300,85]] as const){
    const p=ready(50);
    p.pos={...landmarks.merchant};
    p.gold=500;
    const count=owned(p,key);
    act(p,{action:'purchase',id:key,quantity:2});
    assert.equal(p.gold,500-price*2);
    assert.equal(owned(p,key),count+2);
    p.hp=1;
    use(p,key);
    assert.equal(p.hp,1+restored);
    fight(p);
    p.hp=1;
    const turn=use(p,key);
    assert.ok(turn.feedback.some(event=>event.kind==='heal'&&event.amount===restored));
    assert.ok(turn.feedback.some(event=>event.enemy===6));
    assert.equal(owned(p,key),count);
    add(p,key);
    p.hp=stats(p)[0];
    assert.throws(()=>use(p,key),/já está cheio/);
    assert.equal(owned(p,key),count+1);
  }
});
