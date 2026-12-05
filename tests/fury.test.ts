import assert from 'node:assert/strict';
import {test} from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {battleUnits,encounterParty,furyBurn,maxFury,special,spawns,stats,type Class,type Player} from '../shared/game.js';

const spawn=spawns.findIndex(entry=>entry.groupSize===4&&!entry.region);
const names={guerreiro:'Espada da Justiça',arqueiro:'Chuva Mortal',mago:'Ira dos Deuses'} as const;

function fighter(role:Class,female=false){
  const p=newPlayer('Herói',role,female);
  p.level=12;
  p.hp=stats(p)[0];
  p.mp=0;
  const [leader,...companions]=encounterParty(spawn).map(id=>({spawn:id,hp:1500,poison:0}));
  assert.equal(companions.length,3);
  p.battle={...leader,companions,fury:75};
  return p;
}

test('os três especiais exigem Fúria cheia, acertam a formação inteira e gastam só Fúria',()=>{
  for(const role of ['guerreiro','arqueiro','mago'] as const){
    for(const female of [false,true]){
      const p=fighter(role,female);
      assert.equal(special(role).name,names[role]);
      const battle=p.battle!;
      const units=battleUnits(battle);
      units[1].hp=0;
      const action=role==='mago'&&female?{action:'skill',skill:2}:{action:'special'};
      const before=structuredClone(p);
      assert.throws(()=>apply(p,action,()=>.5),/Fúria/);
      assert.deepEqual(p,before);
      battle.fury=maxFury;
      const result=apply(p,{...action,target:units[1].spawn},()=>.5);
      const hits=result.feedback.filter(event=>event.target==='foe');
      assert.deepEqual(hits.map(event=>event.enemy),units.filter(unit=>unit.hp>0).map(unit=>unit.spawn));
      assert.ok(hits.every(event=>event.kind==='hit'&&event.amount>0));
      assert.equal(p.mp,0);
      assert.equal(battle.fury,0);
      assert.throws(()=>apply(p,action,()=>.5),/Fúria/);
    }
  }
});

test('Ira dos Deuses rola a queimadura por inimigo atingido e aplica três turnos a partir da próxima ação',()=>{
  let p=fighter('mago',true);
  p.battle!.fury=maxFury;
  const rolls=[
    .1,.5,.5,.34,
    .1,.5,.5,.35,
    .999,
    .1,.5,.5,.8,
  ];
  const cast=apply(p,{action:'special'},()=>rolls.shift()??.5);
  const units=battleUnits(p.battle!);
  const damage=Math.max(1,Math.round(stats(p)[3]*furyBurn.magicRatio));
  assert.equal(furyBurn.chance,.35);
  assert.deepEqual(units.map(unit=>unit.burn),[{turns:3,damage},undefined,undefined,undefined]);
  assert.equal(cast.feedback.filter(event=>event.effect==='burn').length,0);
  assert.ok(cast.feedback.some(event=>event.enemy===units[2].spawn&&event.kind==='miss'));
  p=JSON.parse(JSON.stringify(p)) as Player;
  const target=p.battle!;
  for(const remaining of [2,1,0]){
    const hp=target.hp;
    const turn=apply(p,{action:'defend'},()=>.5);
    assert.equal(target.hp,hp-damage);
    assert.equal(target.burn?.turns??0,remaining);
    assert.deepEqual(turn.feedback.filter(event=>event.effect==='burn').map(event=>[event.enemy,event.amount]),[[target.spawn,damage]]);
  }
  const end=apply(p,{action:'defend'},()=>.5);
  assert.equal(end.feedback.some(event=>event.effect==='burn'),false);
});

test('queimadura fatal impede a reação do alvo e concede a vitória uma vez',()=>{
  const p=fighter('mago');
  p.battle={spawn:0,hp:1,poison:0,burn:{turns:2,damage:3}};
  const turn=apply(p,{action:'defend'},()=>.5);
  assert.equal(turn.outcome,'Vitória');
  assert.equal(p.battle,null);
  assert.deepEqual(turn.feedback,[
    {target:'foe',enemy:0,amount:1,kind:'hit',effect:'burn'},
  ]);
  assert.ok(turn.reward);
  assert.throws(()=>apply(p,{action:'defend'},()=>.5),/Nenhuma batalha/);
});
