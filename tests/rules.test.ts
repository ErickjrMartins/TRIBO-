import {victoryPayout} from '../shared/economy.js';
import {landmarks} from '../shared/adventure.js';
import {enlarged} from '../shared/map-scale.js';
import {battleEncounter} from '../shared/game.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {battleUnits,damage,encounter,enemyCombat,playerCombat,strikeChances,route,skill,skillPoints,spawns,stats,walkable,xpRequired} from '../shared/game.js';
import {apply,gainXp,loot,newPlayer} from '../server/rules.js';

test('dano físico, mágico, crítico, defesa e limites',()=>{
  assert.equal(damage(20,1.5,15,.5),26);
  assert.equal(damage(28,1.6,2,.5),44);
  assert.equal(damage(20,1.5,15,.5,true),39);
  assert.equal(damage(20,1.5,15,.5,true,true),20);
  assert.equal(damage(1,1,800,.0),1);
});
test('rota contorna obstáculos e valida destinos',()=>{
  const tree=enlarged({x:1,y:2});
  const from={x:tree.x+1,y:tree.y},to={x:tree.x-1,y:tree.y};
  const path=route(from,to);
  assert.equal(path.length,4);
  assert.ok(path.every(walkable));
  assert.deepEqual(route(from,tree),[]);
});
test('XP mantém excedente, restaura recursos e respeita teto 50',()=>{
  const p=newPlayer('Teste','mago',true);
  p.hp=1;p.mp=1;
  assert.equal(xpRequired(2),282);
  assert.equal(gainXp(p,400),2);
  assert.equal(p.xp,18);
  assert.deepEqual([p.hp,p.mp],stats(p).slice(0,2));
  gainXp(p,10_000_000);
  assert.equal(p.level,50);
  assert.equal(p.xp,0);
});
test('habilidade consome mana, vence e recompensa uma única vez',()=>{
  const p=newPlayer('Teste','mago',false);
  apply(p,{action:'move',...spawnPosition(p,0)});
  apply(p,{action:'fight',spawn:0});
  const win=apply(p,{action:'skill',skill:0},()=>.02,1000);
  assert.equal(win.outcome,'Vitória');
  assert.equal(p.mp,108);
  assert.equal(p.xp,25);
  assert.equal(p.gold,12);
  assert.throws(()=>apply(p,{action:'attack'}),/Nenhuma/);
  assert.throws(()=>apply(p,{action:'fight',spawn:0},Math.random,1000),/disponível/);
  const item=p.items[1];
  const before=stats(p)[3];
  apply(p,{action:'equip',id:item.id});
  assert.ok(stats(p)[3]>before);
});
test('loot usa chance e raridade e respeita inventário cheio',()=>{
  assert.equal(loot('mago',0,()=>.15),undefined);
  const values=[.14,.995];
  assert.equal(loot('mago',0,()=>values.shift()!)?.rarity,'Lendário');
  const p=newPlayer('Teste','mago',true);
  const starter=p.items[0];
  p.items.push(...Array.from({length:39},(_,i)=>({...starter,id:'extra-'+i})));
  apply(p,{action:'move',...spawnPosition(p,0)});
  apply(p,{action:'fight',spawn:0});
  const win=apply(p,{action:'skill',skill:0},()=>.01,1000);
  assert.equal(p.items.length,40);
  assert.ok(win.events.some(event=>event.includes('Mochila cheia')));
  assert.ok(win.reward?.recovery?.some(entry=>entry.kind==='equipment'));
  assert.ok(p.backpack?.recovery.some(entry=>entry.kind==='stack'&&entry.id==='material:slime'));
  assert.equal(p.potions,4);
  assert.equal(p.gold,12);
  assert.equal(p.xp,25);
  assert.throws(()=>apply(p,{action:'attack'}),/Nenhuma/);
});

test('mana insuficiente bloqueia habilidade sem gastar turno ou alterar HP',()=>{
  const p=newPlayer('Teste','mago',true);
  apply(p,{action:'move',...spawnPosition(p,0)});
  apply(p,{action:'fight',spawn:0});
  p.mp=11;
  const before=structuredClone(p);
  assert.throws(()=>apply(p,{action:'skill',skill:0}),/mana insuficiente/);
  assert.deepEqual(p,before);
});

test('chefão garante equipamento exclusivo da classe',()=>{
  const item=loot('arqueiro',6,()=>.5);
  assert.equal(item?.name,'Arco do Guardião');
  assert.equal(item?.level,10);
});

test('árvore exige nível e pré-requisito e aplica o grau no servidor',()=>{
  const p=newPlayer('Teste','mago',true);
  assert.equal(skillPoints(p),1);
  assert.throws(()=>apply(p,{action:'upgradeSkill',skill:1}),/Nível 5/);
  p.level=5;
  assert.throws(()=>apply(p,{action:'upgradeSkill',skill:1}),/primeiro/);
  p.level=1;
  apply(p,{action:'upgradeSkill',skill:0});
  assert.equal(skillPoints(p),0);
  assert.throws(()=>apply(p,{action:'upgradeSkill',skill:0}),/Sem pontos/);
  p.level=5;
  apply(p,{action:'upgradeSkill',skill:1});
  assert.deepEqual(p.skillRanks,[1,1,0]);
  apply(p,{action:'move',...enlarged({x:6,y:2})});
  assert.throws(()=>apply(p,{action:'fight',spawn:5},()=>.5),/disponível/);
  apply(p,{action:'move',...landmarks.dungeon});
  p.dungeon={stage:2};
  apply(p,{action:'dungeon'},()=>.5);
  assert.equal(p.battle?.spawn,5);
  assert.throws(()=>apply(p,{action:'upgradeSkill',skill:0}),/Termine a batalha/);
  const before=p.battle!.hp;
  const mp=p.mp;
  const resistance=battleEncounter(p.battle!).res;
  apply(p,{action:'skill',skill:1},()=>.5);
  const spell=skill('mago',1,1);
  assert.equal(before-p.battle!.hp,damage(stats(p)[3],spell.multiplier,resistance,.5));
  assert.equal(mp-p.mp,spell.cost);
});

test('mundo permite atravessar regiões criadas e rejeita o vazio',()=>{
  const p=newPlayer('Teste','mago',false);
  for(const point of [{x:-9,y:8},{x:7,y:-5}].map(enlarged)){
    const path=route(p.pos,point);
    assert.deepEqual(path.at(-1),point);
    assert.ok(path.every(walkable));
  }
  assert.equal(walkable(enlarged({x:7,y:-1})),false);
  assert.equal(walkable({x:-1000,y:4}),false);
  assert.throws(()=>apply(p,{action:'move',x:-1000,y:4}),/destino livre/);
});

test('missão conta eliminações, paga uma vez e o mercador aplica o preço',()=>{
  const p=newPlayer('Teste','mago',false);
  p.pos={...landmarks.ranger};
  apply(p,{action:'acceptQuest'});
  assert.throws(()=>apply(p,{action:'acceptQuest'}),/já aceita/);
  for(let i=0;i<5;i++){
    p.mp=120;
    const now=i*10_000;
    p.pos=spawnPosition(p,0);
    apply(p,{action:'fight',spawn:0},()=>.5,now);
    const win=apply(p,{action:'skill',skill:0},()=>.5,now);
    assert.equal(win.reward?.questProgress,i+1);
    assert.equal(win.reward?.material,'Gel de slime');
  }
  assert.equal(p.materials?.slime,5);
  assert.throws(()=>apply(p,{action:'claimQuest'}),/Aproxime-se/);
  p.pos={...landmarks.ranger};
  apply(p,{action:'claimQuest'});
  assert.equal(p.gold,160);
  assert.equal(p.potions,6);
  assert.throws(()=>apply(p,{action:'claimQuest'}),/pronta/);
  p.pos={...landmarks.merchant};
  apply(p,{action:'buyPotion'});
  assert.equal(p.gold,150);
  assert.equal(p.potions,7);
});

test('cripta só avança ao vencer e concede bônus na quinta etapa',()=>{
  const p=newPlayer('Teste','mago',false);
  assert.throws(()=>apply(p,{action:'dungeon'}),/entrada/);
  p.pos={...landmarks.dungeon};
  p.level=26;
  p.skillRanks=[0,3,0];
  p.hp=300;
  p.mp=300;
  for(let i=0;i<5;i++){
    apply(p,{action:'dungeon'},()=>.5);
    assert.throws(()=>apply(p,{action:'dungeon'}),/entrada/);
    p.battle!.hp=1;
    const win=apply(p,{action:'skill',skill:1},()=>.5);
    assert.equal(win.reward?.dungeonStage,i+1);
    assert.equal(win.reward?.dungeonComplete,i===4);
    if(i===4) assert.equal(win.reward?.gold,140);
  }
  assert.equal(p.dungeon,undefined);
  assert.equal(Object.keys(p.respawn).length,0);
});

test('grupos de dois a quatro mantêm alvos individuais e pagam apenas na vitória',()=>{
  for(const size of [2,3,4]){
    const id=spawns.findIndex(spawn=>!spawn.region&&spawn.groupSize===size);
    const p=newPlayer('Teste','mago',true);
    p.level=30;
    [p.hp,p.mp]=stats(p);
    p.pos={x:spawns[id].x,y:spawns[id].y};
    apply(p,{action:'fight',spawn:id},()=>.5,1000);
    const units=battleUnits(p.battle!);
    assert.equal(units.length,size);
    const initialGold=p.gold;
    assert.throws(()=>apply(p,{action:'attack',target:0}),/Selecione um inimigo/);
    const target=units.at(-1)!;
    const partial=apply(p,{action:'skill',skill:0,target:target.spawn},()=>.5,1000);
    assert.equal(target.hp,0);
    assert.deepEqual(partial.feedback.filter(event=>event.target==='hero').map(event=>event.enemy),units.slice(0,-1).map(unit=>unit.spawn));
    assert.equal(partial.feedback[0].enemy,target.spawn);
    assert.equal(partial.reward,undefined);
    assert.equal(p.gold,initialGold);
    assert.throws(()=>apply(p,{action:'attack',target:target.spawn}),/Selecione um inimigo/);
    for(let n=0;n<size-1;n++){
      const turn=apply(p,{action:'attack'},()=>.5,1000);
      if(n<size-2) assert.equal(turn.reward,undefined);
      else{
        assert.equal(turn.outcome,'Vitória');
        assert.equal(turn.reward?.materialCount,size);
        assert.equal(turn.reward?.gold,units.reduce((sum,unit)=>{
          const m=encounter(unit.spawn);
          return sum+victoryPayout(p.level,m.level,m.xp,m.gold,xpRequired(p.level),false).gold;
        },0));
      }
    }
    assert.equal(p.battle,null);
    assert.ok(units.every(unit=>p.respawn[unit.spawn]===9000));
  }
});

test('Fúria cresce uma vez por ataque e Arcana só gasta a carga cheia, atingindo todos os vivos',()=>{
  const p=newPlayer('Delta','mago',false);
  p.level=8;
  p.hp=500;
  p.mp=stats(p)[1];
  const spawn=spawns.findIndex(entry=>entry.groupSize===4&&!entry.region);
  p.pos={x:spawns[spawn].x,y:spawns[spawn].y};
  apply(p,{action:'fight',spawn},()=>.5);
  const battle=p.battle!;
  const units=battleUnits(battle);
  for(const unit of units) unit.hp=500;
  assert.throws(()=>apply(p,{action:'special'},()=>.5),/Fúria/);
  assert.throws(()=>apply(p,{action:'skill',skill:2},()=>.5),/Fúria/);
  apply(p,{action:'defend'},()=>.5);
  assert.equal(p.fury??0,0);
  let normalHit=0;
  for(let turn=1;turn<=4;turn++){
    const attack=apply(p,{action:'skill',skill:0},()=>.5);
    normalHit=attack.feedback.find(event=>event.target==='foe')!.amount;
    assert.equal(p.fury,turn*25);
  }
  const mana=p.mp;
  const arcana=apply(p,{action:'special'},()=>.5);
  const hits=arcana.feedback.filter(event=>event.target==='foe');
  assert.deepEqual(hits.map(hit=>hit.enemy),units.map(unit=>unit.spawn));
  assert.ok(hits.every(hit=>hit.amount>normalHit));
  assert.equal(p.mp,mana);
  assert.equal(p.fury,0);
  assert.throws(()=>apply(p,{action:'special'},()=>.5),/Fúria/);
});

test('herói e monstro podem errar e acertar crítico, com chance crescente por nível e equipamento',()=>{
  const p=newPlayer('Eira','mago',false);
  const mob=0;
  p.pos=spawnPosition(p,mob);
  apply(p,{action:'fight',spawn:mob},()=>.5);
  p.battle!.hp=200;
  const oldHp=p.hp;
  const failed=apply(p,{action:'attack'},()=>.999);
  assert.deepEqual(failed.feedback.map(hit=>[hit.target,hit.kind]),[['foe','miss'],['hero','miss']]);
  assert.equal(p.hp,oldHp);
  assert.equal(p.battle!.hp,200);
  assert.equal(p.fury??0,0);
  const critical=apply(p,{action:'attack'},()=>.01);
  assert.ok(critical.feedback.every(hit=>hit.kind==='hit'&&hit.critical));
  assert.equal(p.fury,25);
  const oddsAtOne=strikeChances(playerCombat(p),enemyCombat(encounter(mob)));
  p.level=30;
  assert.ok(playerCombat(p).critical>oddsAtOne.critical);
  assert.ok(enemyCombat(encounter(6)).critical>enemyCombat(encounter(mob)).critical);
  const ring={id:'test',name:'Anel',definition:'test',stat:7,bonus:8,slot:'Anel 1' as const,level:1,rarity:'Raro',origin:'Teste',price:1,modifiers:{8:3}};
  p.items.push(ring);
  const without=playerCombat(p);
  p.equipped['Anel 1']=ring.id;
  assert.equal(playerCombat(p).critical,without.critical+8);
  assert.equal(playerCombat(p).accuracy,without.accuracy+3);
});
