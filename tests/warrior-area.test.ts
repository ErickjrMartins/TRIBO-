import assert from 'node:assert/strict';
import test from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {battleEncounter,battleUnits,damage,encounterParty,maxFury,spawns,stats,type BattleEnemy} from '../shared/game.js';
import {bookForSkill} from '../shared/books.js';
import {skillsFor} from '../shared/skills.js';

const spin=skillsFor.guerreiro[3];
const time=1_800_000;
const spawn=spawns.findIndex(entry=>entry.groupSize===4);
function ready(female=false){
  const player=newPlayer('Freixo','guerreiro',female);
  player.level=50;
  [player.hp,player.mp]=stats(player,time);
  player.learnedSkills=[spin.id];
  player.activeSkills=[spin.id];
  const [lead,...companions]=encounterParty(spawn).map(spawn=>({spawn,hp:4_000,poison:0}));
  player.battle={...lead,companions};
  return player;
}

test('Golpe Giratório mantém livro e índice e custa 20 MP por formação',()=>{
  assert.equal(spin.id,'guerreiro:golpe_giratorio');
  assert.deepEqual([spin.index,spin.level,spin.cost,spin.multiplier,spin.area?.element],[3,15,20,1.15,'physical']);
  assert.equal(bookForSkill(spin.id)?.id,'book:guerreiro:golpe_giratorio');
  for(const female of [false,true]){
    const player=ready(female);
    const units=battleUnits(player.battle!);
    units[1].hp=0;
    const [hp,mp,attack]=stats(player,time);
    const result=apply(player,{action:'skill',skill:spin.index,target:units[1].spawn},()=>.1,time);
    const impacts=result.areaCast?.impactIndices.map(index=>result.feedback[index]);
    const living=units.filter(unit=>unit!==units[1]);
    assert.deepEqual(impacts?.map(event=>event.enemy),living.map(unit=>unit.spawn));
    for(const [index,unit] of living.entries()){
      const dealt=damage(attack,1.15,battleEncounter(unit).def,.1,true,false);
      assert.equal(impacts?.[index].amount,dealt);
      assert.equal(unit.hp,4_000-dealt);
    }
    assert.equal(player.mp,mp-20);
    assert.equal(player.fury,25);
    assert(player.hp<=hp);
  }
});

test('Golpe Giratório calcula crítico e erro por alvo e alcança chefes',()=>{
  const player=ready();
  const units=battleUnits(player.battle!);
  const rolls=[.1,.5,.1,.999,.1,.5,.99,.1,.5,.1];
  const result=apply(player,{action:'skill',skill:spin.index},()=>rolls.shift()??.1,time);
  assert.deepEqual(result.areaCast?.impactIndices.map(index=>{
    const event=result.feedback[index];
    return [event.kind,Boolean(event.critical)];
  }),[['hit',true],['miss',false],['hit',false],['hit',true]]);
  assert.equal(units[1].hp,4_000);
  const boss:BattleEnemy={spawn:spawns.findIndex(entry=>entry.challenge?.id==='dragao-glacial'),hp:4_000,poison:0};
  player.battle=boss;
  const cast=apply(player,{action:'skill',skill:spin.index},()=>.1,time);
  assert.equal(cast.areaCast?.impactIndices.length,1);
  assert(boss.hp<4_000);
});

test('PvP resolve apenas o rival enquanto a Espada da Justiça conserva a regra da Fúria',()=>{
  const player=ready(true);
  const rival=ready();
  const units=battleUnits(player.battle!);
  const result=apply(player,{action:'skill',skill:spin.index},()=>.1,time,undefined,{opponent:{player:rival,guarding:true}});
  assert.equal(result.areaCast?.impactIndices.length,1);
  assert(units.slice(1).every(unit=>unit.hp===4_000));

  const warrior=ready();
  assert.throws(()=>apply(warrior,{action:'special'},()=>.1,time),/Encha a Fúria/);
  warrior.fury=maxFury;
  const mana=warrior.mp;
  const special=apply(warrior,{action:'special'},()=>.1,time);
  assert.equal(special.feedback.filter(event=>event.target==='foe'&&event.kind==='hit').length,4);
  assert.equal(warrior.fury,0);
  assert.equal(warrior.mp,mana);
});
