import assert from 'node:assert/strict';
import test from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {stats} from '../shared/game.js';
import {skillsFor} from '../shared/skills.js';
import {impactLedger,impactMeterValue,impactPhases} from '../client/battle-vfx/turn-presentation.js';
import {config,contactPlayback} from '../client/battle-vfx/studio/mago-drenagem-vida/v001/effect.js';

test('Drenagem libera o dano no impacto e a cura confirmada na chegada da energia',()=>{
  const player=newPlayer('Lia','mago',true);
  player.level=50;
  const [hp,mp]=stats(player);
  player.hp=Math.floor(hp/2);
  player.mp=mp;
  const initialHp=player.hp;
  const drain=skillsFor.mago[6];
  player.learnedSkills=[drain.id];
  player.activeSkills=[drain.id];
  const foe={spawn:0,hp:1_000,poison:0};
  player.battle=foe;
  const result=apply(player,{action:'skill',skill:drain.index},()=>.1,1_800_000);
  const phases=impactPhases(result.feedback,false);
  const heal=phases.effects.find(index=>result.feedback[index].kind==='heal');
  assert.notEqual(heal,undefined);
  assert.equal(phases.direct.length,1);
  assert.equal(player.mp,mp-drain.cost);
  const native=contactPlayback(config.events,true);
  const [damage,recovery]=native.cues;
  assert.equal(damage.channel,'direct');
  assert.equal(recovery.channel,'heal');
  assert(recovery.at>damage.at);
  const ledger=impactLedger(result.feedback);
  let shownHp=initialHp,shownFoe=1_000;
  const show=(index:number)=>ledger.present(index,event=>{
    if(event.target==='hero') shownHp=impactMeterValue(shownHp,hp,event);
    else shownFoe=impactMeterValue(shownFoe,1_000,event);
  });
  const authorized={direct:phases.direct,heal};
  native.present(0,damage.at,authorized,show);
  assert.equal(shownFoe,1_000-result.feedback[phases.direct[0]].amount);
  assert.equal(shownHp,initialHp);
  native.present(damage.at,recovery.at,authorized,show);
  show(heal!); // The general presentation also sees the event after the animation.
  assert.equal(shownHp,initialHp+result.feedback[heal!].amount);
  assert.equal(shownFoe,foe.hp);
});

test('Drenagem sem cura autorizada emite apenas o contato, inclusive ao errar com HP cheio',()=>{
  const skill=skillsFor.mago[6];
  for(const roll of [.1,.999]){
    const player=newPlayer('Alva','mago',false);
    player.level=50;
    [player.hp,player.mp]=stats(player);
    player.battle={spawn:0,hp:1_000,poison:0};
    player.learnedSkills=[skill.id];
    player.activeSkills=[skill.id];
    const result=apply(player,{action:'skill',skill:skill.index},()=>roll,1_800_000);
    const phases=impactPhases(result.feedback,false);
    assert(!result.feedback.some(event=>event.kind==='heal'));
    const native=contactPlayback(config.events,true);
    const seen:number[]=[];
    native.present(-1,config.events.at(-1)!.end,{direct:phases.direct},index=>seen.push(index));
    assert.deepEqual(seen,phases.direct);
  }
});
