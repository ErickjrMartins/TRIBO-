import assert from 'node:assert/strict';
import test from 'node:test';
import {dayPeriod,journeyGoals,weekPeriod} from '../shared/journey.js';

process.env.TRIBO_FREIXO_FESTIVAL_START='2026-12-07';
const {apply,newPlayer}=await import('../server/rules.js');
const {festival,recordJourneyRoute,recordJourneyVictory,recordJourneyDaily,recordDuelWin}=await import('../server/journey.js');
const {arrival,mapRegions}=await import('../shared/regions.js');
const {home}=await import('../shared/game.js');

const sunday=Date.parse('2026-12-13T23:59:59Z');
const monday=sunday+1000;
const victory={levels:[12,10,7],bossLevels:[13],region:'vale',legacyDungeon:false,expedition:true,cooperative:true};

test('conquistas migram de níveis, chefes e masmorras e os títulos não mudam combate',()=>{
  const p=newPlayer('Raquel','arqueiro',true);
  p.level=20;
  p.challengeLog={'rei-floresta':{wins:1,firstVictory:sunday,lastDefeated:sunday,availableAt:sunday}};
  p.dungeonLog={caverna_ancestrais:{completions:10,availableAt:0,firstCompletedAt:sunday,lastCompletedAt:sunday}};
  assert.throws(()=>apply(p,{action:'journeyTitle',id:'hunter'},Math.random,sunday),/Conquiste/);
  const snapshot=[p.hp,p.mp,p.level,p.gold,p.items.length];
  apply(p,{action:'journeyTitle',id:'master'},Math.random,sunday);
  assert.equal(p.journey!.title,'master');
  assert.deepEqual([p.hp,p.mp,p.level,p.gold,p.items.length],snapshot);
  apply(p,{action:'journeyTitle',id:null},Math.random,sunday);
  assert.equal(p.journey!.title,undefined);
  recordJourneyRoute(p,[home,...mapRegions.map(arrival)],sunday,[]);
  assert.ok(p.journey!.earned.explorer);
  recordDuelWin(p,sunday,[]);
  assert.ok(p.journey!.earned.duelist);
});

test('recompensas de datas anteriores continuam disponíveis e o servidor recusa duplicação',()=>{
  const p=newPlayer('Davi','guerreiro',false);
  p.level=10;
  assert.equal(weekPeriod(sunday),'2026-12-07');
  assert.equal(weekPeriod(monday),'2026-12-14');
  assert.equal(dayPeriod(sunday),'2026-12-13');
  assert.ok(festival);
  recordJourneyDaily(p,sunday);recordJourneyDaily(p,sunday);
  for(let run=0;run<10;run++) recordJourneyVictory(p,sunday,[],victory);
  assert.ok(p.journey!.earned.first&&p.journey!.earned.companion);
  const goals=journeyGoals(p,monday,festival);
  const carried=goals.filter(goal=>goal.amount>=goal.target);
  assert.ok(carried.some(goal=>goal.key==='daily/2026-12-13'));
  assert.ok(carried.some(goal=>goal.key==='festival/2026-12-07'));
  assert.ok(carried.some(goal=>goal.key==='week/2026-12-07/hunt'));
  assert.equal(goals.find(goal=>goal.key==='week/2026-12-14/hunt')?.amount,0);
  for(const goal of carried){
    const gold=p.gold;
    apply(p,{action:'journeyClaim',id:goal.key},Math.random,monday);
    assert.equal(p.gold,gold+goal.prize.gold);
    assert.throws(()=>apply(p,{action:'journeyClaim',id:goal.key},Math.random,monday),/indisponível/);
  }
  recordJourneyVictory(p,monday,[],victory);
  assert.ok(journeyGoals(p,monday,festival).every(goal=>!goal.key.startsWith('festival/')));
});
