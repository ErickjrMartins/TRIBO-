import assert from 'node:assert/strict';
import test from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {battleVfxManifest} from '../client/battle-vfx/registry.js';
import {visualImpacts,vfxActionId} from '../client/battle-vfx/contracts.js';
import {bookDefinition,bookDrop,bookForSkill,questBook} from '../shared/books.js';
import {combatBalance,mageAreaResistance} from '../shared/combat-balance.js';
import {battleEncounter,battleUnits,damage,encounterParty,magicSkillStat,maxFury,skill,spawns,stats,type BattleEnemy} from '../shared/game.js';
import {stackDefinition,stackQuantity} from '../shared/inventory.js';
import {creditItem} from '../server/inventory.js';
import {activeSkills,migrateLearnedSkills,skillsFor,type SkillDefinition} from '../shared/skills.js';
import {multiplayer} from '../shared/social.js';

const mageArea=skillsFor.mago.filter(skill=>skill.area);
const [ice,meteors,blizzard,electric,thor]=mageArea;
const strongest=spawns.reduce((max,_,id)=>Math.max(max,encounterParty(id).length),0);
const time=1_800_000;
const setup=(ability:SkillDefinition,count:number,female=false)=>{
  const player=newPlayer('Lumi','mago',female);
  player.level=50;
  [player.hp,player.mp]=stats(player,time);
  player.learnedSkills=[ability.id];
  player.activeSkills=[ability.id];
  const spawn=spawns.findIndex(value=>count===1?!value.pack:value.groupSize===count);
  const enemies=encounterParty(spawn).map(spawn=>({spawn,hp:2_000,poison:0}));
  const [lead,...companions]=enemies;
  player.battle={...lead,companions};
  return player;
};
const cast=(player:ReturnType<typeof setup>,definition:SkillDefinition,roll=.1)=>
  apply(player,{action:'skill',skill:definition.index,target:-1},()=>roll,time);
const hits=(result:ReturnType<typeof apply>)=>result.areaCast?.impactIndices.map(index=>result.feedback[index]);

test('cinco magias resolvem uma vez por inimigo vivo em todas as formações do jogo',()=>{
  assert.equal(strongest,4);
  for(const [index,ability] of mageArea.entries()){
    for(let count=1;count<=strongest;count++){
      const player=setup(ability,count,index%2===0);
      const units=battleUnits(player.battle!);
      if(count>1&&count%2===0) units[1].hp=0;
      const living=units.filter(unit=>unit.hp>0);
      const mp=player.mp;
      const result=cast(player,ability);
      const events=hits(result)!;
      assert.equal(result.areaCast?.skillId,ability.id);
      assert.equal(events.length,living.length);
      assert.deepEqual(events.map(event=>event.enemy),living.map(unit=>unit.spawn));
      assert(events.every(event=>event.target==='foe'&&event.kind==='hit'&&event.critical));
      assert.deepEqual(living.map(unit=>2_000-unit.hp),events.map(event=>event.amount));
      assert.equal(player.mp,mp-ability.cost);
      assert.equal(player.fury,25);
      assert(!result.reward);
      assert.equal(vfxActionId('mago','skill',ability.index),ability.id);
      assert.deepEqual(visualImpacts(result.feedback,result.areaCast!.impactIndices).map(event=>event.target),
        living.map(unit=>`enemy:${unit.spawn}`));
      assert.equal(battleVfxManifest.versions.filter(entry=>entry.gameSkillId===ability.id&&entry.approved).length,1);
    }
  }
});

test('cada inimigo tem acerto e crítico próprios, e cada status usa o resultado confirmado',()=>{
  const player=setup(meteors,3);
  const units=battleUnits(player.battle!);
  const rolls=[.1,.5,.1, .999, .1,.5,.99, .1,.9];
  const result=apply(player,{action:'skill',skill:meteors.index},()=>rolls.shift()??.1,time);
  assert.deepEqual(hits(result)?.map(event=>[event.kind,event.critical??false]),[['hit',true],['miss',false],['hit',false]]);
  assert.deepEqual(units.map(unit=>unit.burn?.turns),[3,undefined,undefined]);
  assert(!result.feedback.some(event=>event.effect==='burn'),'a queimadura não pulsa no turno de aplicação');

  for(const [ability,label] of [[blizzard,'congelado'],[electric,'atordoado'],[thor,'atordoado']] as const){
    const player=setup(ability,3);
    const result=cast(player,ability);
    assert.equal(result.events.filter(event=>event.endsWith(' ficou '+label+'.')).length,3);
    assert.equal(result.feedback.filter(event=>event.target==='hero').length,0);
  }
});

test('resistência elemental usa a afinidade apenas na magia correspondente e chefes preservam a resposta',()=>{
  const leader=spawns.findIndex(spawn=>spawn.challenge?.id==='dragao-glacial');
  for(const ability of [ice,meteors,electric]){
    const player=setup(ability,1);
    const unit:BattleEnemy={spawn:leader,hp:3_000,poison:0};
    player.battle=unit;
    const attributes=stats(player,time);
    const power=skill('mago',ability.index).multiplier*(1+attributes[magicSkillStat]/100);
    const res=battleEncounter(unit).res;
    const factor=ability===ice?mageAreaResistance.multiplier:1;
    assert.equal(hits(cast(player,ability))?.[0].amount,damage(attributes[3],power,res*factor,.1,true,false));
    if(ability===ice){
      assert.equal(unit.mustRespond,true);
      assert(!cast(player,ability).events.some(event=>event.endsWith(' ficou congelado.')));
      assert.equal(unit.mustRespond,undefined);
    }
  }
});

test('PvP tem um rival, aplica guarda e teto de dano, e preserva os turnos',()=>{
  const player=setup(thor,3);
  const rival=newPlayer('Lia','arqueiro',true);
  rival.level=50;
  [rival.hp,rival.mp]=stats(rival,time);
  rival.battle={spawn:0,hp:1_000,poison:0,guard:{turns:2,ratio:.5}};
  const units=battleUnits(player.battle!);
  player.fury=maxFury;
  const result=apply(player,{action:'skill',skill:thor.index},()=>.01,time,undefined,{opponent:{player:rival,guarding:true}});
  assert.deepEqual(hits(result)?.map(event=>event.enemy),[units[0].spawn]);
  assert(units.slice(1).every(unit=>unit.hp===2_000));
  assert(hits(result)![0].amount<=Math.floor(rival.hp*multiplayer.pvpStrikeCap));
  assert(!result.events.some(event=>event.endsWith(' ficou atordoado.')));
  assert.equal(player.fury,maxFury);
  assert.equal(result.feedback.length,1);
  assert.equal(rival.battle.guard?.turns,2);

  const unguarded=setup(thor,1);
  const novice=newPlayer('Nilo','arqueiro',false);
  const uncapped=apply(unguarded,{action:'skill',skill:thor.index},()=>.01,time,undefined,
    {opponent:{player:novice,guarding:false}});
  assert.equal(hits(uncapped)?.[0].amount,Math.floor(stats(novice,time)[0]*multiplayer.pvpStrikeCap));
});

test('valida mana, aprendizagem, seleção, nível e mantém Meteoro, Raio Elétrico e Ira dos Deuses',()=>{
  const player=setup(ice,3);
  const mana=player.mp;
  player.mp=ice.cost-1;
  assert.throws(()=>cast(player,ice),/mana insuficiente/);
  player.mp=mana;
  player.learnedSkills=[];
  assert.throws(()=>cast(player,ice),/Aprenda/);
  player.learnedSkills=[ice.id];
  player.activeSkills=[];
  assert.throws(()=>cast(player,ice),/Selecione/);
  player.activeSkills=[ice.id];
  player.level=ice.level-1;
  assert.throws(()=>cast(player,ice),/Nível/);
  assert.equal(player.mp,mana);
  assert(battleUnits(player.battle!).every(unit=>unit.hp===2_000));

  for(const ability of [skillsFor.mago[3],skillsFor.mago[4]]){
    const wizard=setup(ability,3);
    const result=apply(wizard,{action:'skill',skill:ability.index},()=>.1,time);
    assert.equal(result.areaCast,undefined);
    assert.equal(result.feedback.filter(event=>event.target==='foe'&&event.kind==='hit'&&!event.effect).length,1);
  }
  const wizard=setup(ice,3);
  assert.throws(()=>apply(wizard,{action:'skill',skill:2}),/Encha a Fúria/);
  wizard.fury=maxFury;
  const special=apply(wizard,{action:'skill',skill:2},()=>.1,time);
  assert.equal(special.areaCast,undefined);
  assert.equal(special.feedback.filter(event=>event.target==='foe').length,3);
  assert.equal(wizard.fury,0);
  assert.equal(wizard.mp,stats(wizard,time)[1]);
  assert.equal(combatBalance.furyMultiplier,3.8);
});

test('livros novos não entram na economia e o nível, índice e aprendizagens legadas são preservados',()=>{
  const player=setup(ice,1);
  player.battle=null;
  player.learnedSkills=[];
  player.skillRanks=[1,0,0,0,0,0,0,2];
  migrateLearnedSkills(player);
  assert.equal(ice.index,7);
  assert.deepEqual(player.learnedSkills,[ice.id]);
  assert.equal(activeSkills(player)[0].id,ice.id);
  assert.equal(bookDefinition('book:mago:tempestade_gelo')?.cost,2600);

  for(const ability of mageArea.slice(1)){
    const book=bookForSkill(ability.id)!;
    const stack=stackDefinition(book.id)!;
    assert.equal(book.cost,undefined);
    assert.equal(book.price,undefined);
    assert.deepEqual(book.sources,[]);
    assert.notEqual(questBook('mago',ability.level)?.id,book.id);
    for(const tier of ['common','elite','boss'] as const){
      assert.notEqual(bookDrop('mago',tier,ability.level,false,()=>0)?.id,book.id);
    }
    creditItem(player,{kind:'stack',id:book.id,quantity:2},time);
    apply(player,{action:'learnSkill',id:book.id},()=>.1,time);
    assert.equal(stackQuantity(player,stack),1);
    const reloaded=JSON.parse(JSON.stringify(player)) as typeof player;
    assert(reloaded.learnedSkills?.includes(ability.id));
    assert.throws(()=>apply(reloaded,{action:'learnSkill',id:book.id}),/já aprendeu/);
    assert.equal(stackQuantity(reloaded,stack),1);
  }
});

test('limpar a formação com um lançamento encerra a batalha e entrega a recompensa uma única vez',()=>{
  const player=setup(thor,strongest);
  for(const unit of battleUnits(player.battle!)) unit.hp=1;
  const result=cast(player,thor);
  assert.equal(result.outcome,'Vitória');
  assert(result.reward);
  const gold=player.gold;
  assert.throws(()=>cast(player,thor),/Nenhuma batalha ativa/);
  assert.equal(player.gold,gold);
});
