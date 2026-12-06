import {spawnPosition} from '../shared/spawn-locations.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {landmarks} from '../shared/adventure.js';
import {legendaryStaffs,staffs,staffStyle} from '../shared/shop.js';
import {apply,loot,newPlayer} from '../server/rules.js';
import {boostDuration,magicSkillStat,spawns,stats} from '../shared/game.js';

test('a loja compra e equipa os cinco cajados com potência e aparências diferentes',()=>{
  const player=newPlayer('Eira','mago',true);
  player.level=50;
  player.pos={...landmarks.merchant};
  player.gold=1000;
  for(const {gear} of staffs){
    apply(player,{action:'purchase',id:gear.definition});
    const item=player.items.find(i=>i.definition===gear.definition)!;
    apply(player,{action:'equip',id:item.id});
    assert.equal(staffStyle(player),gear.definition);
    assert.equal(stats(player)[3],28+49*5+gear.bonus);
  }
  assert.equal(staffs.at(-1)?.gear.rarity,'Lendário');
  assert.equal(Math.max(...staffs.map(s=>s.gear.bonus)),58);
  assert.throws(()=>apply(player,{action:'purchase',id:'forjado'}),/Produto inválido/);
});

test('mana restaura até 30 MP e elixir dá XP por cinco vitórias sem empilhar',()=>{
  const player=newPlayer('Eira','mago',true);
  player.pos={...landmarks.merchant};
  player.gold=100;
  apply(player,{action:'purchase',id:'mana'});
  apply(player,{action:'purchase',id:'experience'});
  player.mp=10;
  apply(player,{action:'manaPotion'});
  assert.equal(player.mp,40);
  assert.equal(player.manaPotions,0);
  apply(player,{action:'drinkXp'});
  player.xpElixirs=1;
  assert.throws(()=>apply(player,{action:'drinkXp'}),/bônus já está ativo/);
  player.pos={x:5,y:9};
  for(let i=0;i<6;i++){
    const now=10000*i;
    player.pos=spawnPosition(player,0);
    player.mp=stats(player)[1];
    apply(player,{action:'fight',spawn:0},()=>.5,now);
    const win=apply(player,{action:'skill',skill:0},()=>.5,now);
    assert.equal(win.reward?.xp,i<5?31:25);
  }
  assert.equal(player.xpVictories,0);
});

test('cajados do ZIP exigem mago 50 e só saem de chefão 71+ ou compra',()=>{
  const player=newPlayer('Eira','mago',true);
  player.pos={...landmarks.merchant};
  player.gold=70_000;
  for(const {gear,cost} of legendaryStaffs){
    player.level=49;
    assert.ok(cost>=8500);
    apply(player,{action:'purchase',id:gear.definition});
    const item=player.items.find(i=>i.definition===gear.definition)!;
    assert.throws(()=>apply(player,{action:'equip',id:item.id}),/incompatível/);
    player.level=50;
    apply(player,{action:'equip',id:item.id});
    assert.equal(stats(player)[magicSkillStat],gear.modifiers[magicSkillStat]);
    assert.equal(staffStyle(player),gear.definition);
    assert.throws(()=>apply(player,{action:'sell',id:item.id}),/mochila/);
  }
  const endBoss=spawns.findIndex(s=>s.region==='sombras'&&s.index===5);
  const rare=loot('mago',endBoss,()=>.02);
  assert.equal(rare?.definition,legendaryStaffs[0].gear.definition);
  assert.equal(rare?.level,50);
  assert.ok(!legendaryStaffs.some(({gear})=>gear.definition===loot('mago',endBoss,()=>.5)?.definition));
  assert.ok(!legendaryStaffs.some(({gear})=>gear.definition===loot('mago',6,()=>.02)?.definition));
});

test('poções legadas de crítico e poder arcano coexistem por três minutos, sem empilhar ou renovar o mesmo efeito ativo',()=>{
  const p=newPlayer('Eira','mago',false);
  p.pos={...landmarks.merchant};
  p.gold=500;
  for(const key of ['critical','arcane','critical']){
    apply(p,{action:'purchase',id:key});
    if((p.boostExpires?.critical??0)>1000&&key==='critical') continue;
    apply(p,{action:'drinkBoost',boost:key},()=>.5,1000);
  }
  assert.throws(()=>apply(p,{action:'drinkBoost',boost:'critical'},()=>.5,1001),/ainda está ativo/);
  const before=stats(p,1000+boostDuration-1),after=stats(p,1000+boostDuration);
  assert.deepEqual([7,magicSkillStat].map(i=>before[i]-after[i]),[12,20]);
  apply(p,{action:'drinkBoost',boost:'critical'},()=>.5,1000+boostDuration);
  assert.equal(p.boostPotions?.critical,0);
});
