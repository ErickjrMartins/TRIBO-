import assert from 'node:assert/strict';
import test from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {missionNpc} from '../shared/missions.js';
import {npcDefinition} from '../shared/npcs.js';
import {resourcePoints} from '../shared/exploration.js';
import {dungeonInfo} from '../shared/dungeons.js';
import {distance,encounter,home,spawns,stats,type Class,type Point} from '../shared/game.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {innAt} from '../shared/services.js';
import {landmarks} from '../shared/adventure.js';
import {currentTutorialStep,openingEnemy,tutorialGold,tutorialProgress,tutorialSteps,type TutorialStep} from '../shared/tutorial.js';

const start=Date.UTC(2026,11,7,18);
const roles:Class[]=['guerreiro','arqueiro','mago'];

for(const role of roles) for(const female of [false,true]){
  test(`tutorial completo usa ações reais para ${role} (${female?'feminino':'masculino'})`,()=>{
    let p=newPlayer('Ari',role,female);
    p.tutorial=tutorialProgress('offered');
    let now=start;
    const act=(action:string,fields:object={})=>apply(p,{action,...fields},()=>.5,now+=1000);
    const move=(point:Point)=>{if(distance(p.pos,point)) act('move',point);};
    const next=(step:TutorialStep)=>assert.equal(currentTutorialStep(p.tutorial),step);
    const enemy=()=>{
      const id=spawns.findIndex((_spawn,id)=>openingEnemy(p,id)&&(p.respawn[id]??0)<=now);
      assert.ok(id>=0);
      return id;
    };
    const fight=()=>{
      const id=enemy();
      move(spawnPosition(p,id));
      act('fight',{spawn:id});
      assert.ok(p.battle);
      return id;
    };
    const win=()=>{
      let last='';
      for(let turns=0;p.battle&&turns<12;turns++) last=act('attack').outcome;
      assert.equal(last,'Vitória');
    };
    act('tutorialStart');
    next('move');
    assert.throws(()=>act('tutorialInspect',{step:'move'}),/ação indicada/);
    move(npcDefinition('aldren').position);
    next('npc');
    act('npcTalk',{id:'aldren'});
    next('fight');
    const serialized=JSON.stringify(p);
    p=JSON.parse(serialized);
    next('fight');
    fight();
    next('attack');
    act('attack');
    next('skill');
    if(!p.battle) fight();
    act('skill',{skill:0});
    next('attributes');
    act('tutorialInspect',{step:'attributes'});
    next('victory');
    if(!p.tutorial!.wonOpeningBattle){
      if(!p.battle) fight();
      win();
    }else if(p.battle) win();
    act('tutorialInspect',{step:'victory'});
    next('bag');
    act('tutorialInspect',{step:'bag'});
    next('equip');
    const id=p.equipped['Arma principal'];
    act('unequip',{id});
    act('equip',{id});
    next('potion');
    if(p.hp===stats(p)[0]){
      fight();
      act('defend');
    }
    assert.ok(p.hp<stats(p)[0]);
    act('useSupply',{supply:'health'});
    next('inn');
    if(p.battle) win();
    move(innAt(home));
    act('rest');
    assert.deepEqual([p.hp,p.mp],stats(p).slice(0,2));
    next('forge');
    assert.throws(()=>act('tutorialInspect',{step:'forge',id}),/orçamento/);
    move(landmarks.forge);
    act('tutorialInspect',{step:'forge',id});
    next('mission');
    const lia=missionNpc('vale').position;
    move(lia);
    act('missionAccept',{id:'primeiros-passos'});
    act('missionTrack',{id:'primeiros-passos'});
    for(let count=0;count<3;count++){
      now+=90_000;
      fight();
      win();
      if(p.hp<20) {move(innAt(home));act('rest');}
    }
    move(lia);
    act('missionClaim',{id:'primeiros-passos'});
    next('difficulty');
    const monster=enemy();
    move(spawnPosition(p,monster));
    act('tutorialInspect',{step:'difficulty',id:monster});
    next('gather');
    const node=resourcePoints.find(site=>site.id==='vale-flor-norte')!;
    move(node.position);
    act('gatherStart',{id:node.id});
    assert.throws(()=>act('gatherFinish',{id:node.id}),/andamento/);
    next('gather');
    now+=node.time;
    act('gatherFinish',{id:node.id});
    next('finish');
    const gold=p.gold;
    act('tutorialFinish');
    assert.deepEqual(p.tutorial?.completed,[...tutorialSteps]);
    assert.equal(p.tutorial?.mode,'complete');
    assert.equal(p.gold,gold+tutorialGold);
    assert.throws(()=>act('tutorialFinish'),/etapas/);
    act('tutorialReplay',{confirm:true});
    for(const step of tutorialSteps.slice(0,-1)) act('tutorialSkipStep',{step});
    act('tutorialFinish');
    assert.equal(p.gold,gold+tutorialGold);
    assert.equal(p.tutorial?.skipped.length,15);
  });
}

test('campeões anteriores mantêm o progresso e seções contextuais exigem acesso real',()=>{
  const p=newPlayer('Anterior','arqueiro',false);
  const act=(action:string,data:object={})=>apply(p,{action,...data},()=>.6,start);
  act('move',npcDefinition('aldren').position);
  assert.equal(p.tutorial,undefined);
  assert.throws(()=>act('tutorialStart'),/iniciado/);
  assert.throws(()=>act('tutorialContext',{context:'books',id:'livro-inexistente'}),/livro/);
  const boss=spawns.findIndex((monster,id)=>!monster.dungeonOnly&&encounter(id).tier==='boss');
  assert.throws(()=>act('tutorialContext',{context:'boss',id:boss}),/Aproxime/);
  const dungeon=dungeonInfo('caverna_ancestrais');
  act('move',dungeon.entry);
  const result=act('enterExpedition',{id:'caverna_ancestrais'});
  assert.equal(result.context,'dungeon');
  assert.deepEqual((p as ReturnType<typeof newPlayer>).tutorial?.contexts,['dungeon']);
  assert.throws(()=>act('tutorialReplay'),/Confirme/);
  assert.throws(()=>act('tutorialReplay',{confirm:true}),/volte ao mapa/);
});

test('pular a oferta não altera ouro ou progresso e a Central de Ajuda pode iniciar o tutorial',()=>{
  const p=newPlayer('Nara','mago',true);
  p.tutorial=tutorialProgress('offered');
  const act=(action:string,fields:object={})=>apply(p,{action,...fields},()=>.5,start);
  act('tutorialSkip');
  assert.equal(p.tutorial.mode,'skipped');
  assert.equal(p.gold,0);
  assert.throws(()=>act('tutorialFinish'),/etapas/);
  assert.throws(()=>act('tutorialReplay'),/Confirme/);
  act('tutorialReplay',{confirm:true});
  assert.equal(currentTutorialStep(p.tutorial),'move');
  assert.throws(()=>act('tutorialSkipStep',{step:'fight'}),/mudou/);
});
