import assert from 'node:assert/strict';
import test from 'node:test';
import {impactLedger,impactMeterValue,impactPhases} from '../client/battle-vfx/turn-presentation.js';
import {apply,newPlayer} from '../server/rules.js';
import type {TurnFeedback} from '../shared/adventure.js';
import {battleEncounter,battleUnits,encounterParty,spawns,stats} from '../shared/game.js';
import {skillsFor} from '../shared/skills.js';

test('um índice autorizado é exibido uma vez mesmo após cancelamento e repetição do cue',()=>{
  const feedback:TurnFeedback[]=[
    {target:'foe',enemy:2,kind:'hit',amount:24},
    {target:'foe',enemy:2,kind:'miss',amount:0},
    {target:'foe',enemy:2,kind:'hit',amount:37},
    {target:'hero',enemy:3,kind:'hit',amount:8,blocked:'magic',phase:'response',guardTurns:0},
  ];
  let hp=80;
  const bars=[80];
  const ledger=impactLedger(feedback);
  const update=(event:TurnFeedback)=>{
    hp=impactMeterValue(hp,80,event);
    bars.push(hp);
  };
  ledger.present(0,update);
  ledger.present(0,update);
  // Remaining cues may be flushed when the renderer is cancelled.
  for(const index of [0,1,2,2,20]) ledger.present(index,update);
  assert.deepEqual(bars,[80,56,56,19]);
  assert.deepEqual(impactPhases(feedback,false),{direct:[0,1,2],effects:[],response:[3]});
  assert.equal(impactMeterValue(2,50,{target:'foe',kind:'hit',amount:9}),0);
  assert.equal(impactMeterValue(45,50,{target:'hero',kind:'heal',amount:9}),50);
});

test('preserva os índices da área, os efeitos periódicos e a cura pela ordem de resposta',()=>{
  const feedback:TurnFeedback[]=[
    {target:'foe',enemy:5,kind:'hit',amount:24},
    {target:'foe',enemy:6,kind:'hit',amount:15},
    {target:'foe',enemy:5,kind:'hit',amount:3,effect:'burn'},
    {target:'hero',kind:'heal',amount:16,resource:'mp'},
    {target:'foe',enemy:6,kind:'heal',amount:30,phase:'response'},
    {target:'hero',enemy:6,kind:'hit',amount:17,phase:'response'},
  ];
  assert.deepEqual(impactPhases(feedback,false,[0,1]),{direct:[0,1],effects:[2,3],response:[4,5]});
  assert.deepEqual(impactPhases([{target:'hero',enemy:0,kind:'hit',amount:17}],true),
    {direct:[0],effects:[],response:[]});
});

test('servidor não autoriza contra-ataque de alvo derrotado e guarda confirma o saldo no contato',()=>{
  const player=newPlayer('Lia','mago',true);
  player.level=50;
  [player.hp,player.mp]=stats(player);
  const leader=spawns.findIndex(spawn=>spawn.groupSize===4);
  const [foe,...companions]=encounterParty(leader).map(spawn=>({spawn,hp:10_000,poison:0}));
  player.battle={...foe,hp:1,companions,guard:{turns:1,ratio:.5}};
  const result=apply(player,{action:'attack',target:foe.spawn},()=>.1,1_800_000);
  assert.equal(battleUnits(player.battle!)[0].hp,0);
  const counters=impactPhases(result.feedback,false).response.map(index=>result.feedback[index]);
  assert(counters.length>0);
  assert(counters.every(event=>event.enemy!==foe.spawn));
  assert(counters.some(event=>event.blocked==='magic'));
  assert.equal(counters.at(-1)?.guardTurns,0);
});

test('Chuva de Flechas retorna cada contato autorizado e para quando o alvo é derrotado',()=>{
  const player=newPlayer('Lia','arqueiro',true);
  player.level=50;
  [player.hp,player.mp]=stats(player);
  const skill=skillsFor.arqueiro[5];
  player.learnedSkills=[skill.id];
  player.activeSkills=[skill.id];
  const foe={spawn:0,hp:1_000,poison:0};
  player.battle=foe;
  const full=apply(player,{action:'skill',skill:skill.index},()=>.1,1_800_000);
  assert.equal(impactPhases(full.feedback,false).direct.length,3);
  assert.equal(player.mp,stats(player)[1]-skill.cost);
  player.battle={...foe,hp:1};
  const finishing=apply(player,{action:'skill',skill:skill.index},()=>.1,1_800_000);
  assert.equal(impactPhases(finishing.feedback,false).direct.length,1);
  assert.equal(impactPhases(finishing.feedback,false).response.length,0);
  assert(battleEncounter(foe).hp>0);
});
