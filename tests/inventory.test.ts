import assert from 'node:assert/strict';
import {test} from 'node:test';
import {landmarks} from '../shared/adventure.js';
import {bagCapacity,bagUsed,equipmentKey,stackDefinition,stackQuantity} from '../shared/inventory.js';
import {apply,newPlayer} from '../server/rules.js';

test('pilhas compradas ocupam um espaço e expansões descontam ouro uma etapa por vez',()=>{
  const p=newPlayer('Iara','mago',true);
  const starter=p.items[0];
  p.items.push(...Array.from({length:39},(_,index)=>({...starter,id:'extra-'+index})));
  p.pos={...landmarks.merchant};
  p.gold=3500;
  assert.equal(bagUsed(p),40);
  apply(p,{action:'purchase',id:'health'});
  assert.equal(p.potions,4);
  assert.equal(stackQuantity(p,stackDefinition('supply:health')!),4);
  assert.equal(bagUsed(p),40);
  assert.throws(()=>apply(p,{action:'purchase',id:'mana'}),/Mochila cheia/);
  assert.throws(()=>apply(p,{action:'purchase',id:'staff-red'}),/Mochila cheia/);
  assert.equal(p.gold,3488);
  for(const capacity of [60,80]){
    apply(p,{action:'expandBag'});
    assert.equal(bagCapacity(p),capacity);
  }
  assert.throws(()=>apply(p,{action:'expandBag'}),/Ouro insuficiente/);
  p.gold+=12;
  apply(p,{action:'expandBag'});
  assert.equal(bagCapacity(p),100);
  assert.equal(p.gold,0);
  assert.throws(()=>apply(p,{action:'expandBag'}),/capacidade máxima/);
});

test('favoritos e equipamentos em uso não podem ser vendidos e a venda exige proximidade',()=>{
  const p=newPlayer('Iara','mago',true);
  p.pos={...landmarks.merchant};
  p.gold=100;
  apply(p,{action:'purchase',id:'staff-red'});
  const staff=p.items[1];
  const id=equipmentKey(staff);
  apply(p,{action:'favoriteItem',id,favorite:true});
  assert.throws(()=>apply(p,{action:'sell',id:staff.id}),/favorito/);
  apply(p,{action:'equip',id:staff.id});
  assert.equal(p.equipped['Arma principal'],staff.id);
  apply(p,{action:'favoriteItem',id,favorite:false});
  assert.throws(()=>apply(p,{action:'sell',id:staff.id}),/precisa estar na mochila/);
  apply(p,{action:'unequip',id:staff.id});
  p.pos={x:3,y:9};
  assert.throws(()=>apply(p,{action:'sell',id:staff.id}),/Aproxime-se/);
  p.pos={...landmarks.merchant};
  const gold=p.gold;
  apply(p,{action:'sell',id:staff.id});
  assert.equal(p.gold,gold+staff.price);
  assert.equal(p.items.some(item=>item.id===staff.id),false);
});

test('desequipar e trocar para arma de duas mãos respeitam o espaço devolvido',()=>{
  const p=newPlayer('Iara','guerreiro',false);
  const sword=p.items[0];
  const next={...sword,id:'duas-maos',twoHanded:true};
  p.items.push(next,...Array.from({length:38},(_,index)=>({...sword,id:'extra-'+index})));
  assert.equal(bagUsed(p),40);
  assert.throws(()=>apply(p,{action:'unequip',id:sword.id}),/Mochila cheia/);
  const equipped={...p.equipped};
  assert.ok(equipped['Mão secundária']);
  assert.throws(()=>apply(p,{action:'equip',id:next.id}),/Mochila cheia/);
  assert.deepEqual(p.equipped,equipped);
  p.items.pop();
  apply(p,{action:'equip',id:next.id});
  assert.equal(p.equipped['Arma principal'],next.id);
  assert.equal(p.equipped['Mão secundária'],undefined);
  assert.equal(bagUsed(p),40);
});
