import assert from 'node:assert/strict';
import test from 'node:test';
import {battleVfxManifest} from '../client/battle-vfx/registry.js';
import {config as doubleCut,contactPlayback} from '../client/battle-vfx/studio/guerreiro-corte-duplo/v001/effect.js';
import {config as wrath,wrathPlan} from '../client/battle-vfx/studio/ira-dos-deuses/v002/effect.js';
import {impactLedger,impactMeterValue} from '../client/battle-vfx/turn-presentation.js';

test('VFX-I.05.3 verifica os vínculos aprovados e mantém o histórico local para restauração',()=>{
  const versions=battleVfxManifest.versions;
  for(const [id,before,after] of [
    ['mago:bola_fogo',1,3],['mago:explosao_arcana',1,2],['arqueiro:special@activation',2,3],
  ] as const){
    const old=versions.find(entry=>entry.effectId===id&&entry.version===before);
    const current=versions.find(entry=>entry.effectId===id&&entry.version===after);
    assert(old?.localDirectory&&old.approved&&old.status==='historical');
    assert(current?.localDirectory&&current.approved&&current.status==='integrated');
    assert.equal(current.previousVersion,before);
    assert.equal(current.gameSkillId,old.gameSkillId);
    assert.equal(current.phase,old.phase);
  }
});

test('Corte Duplo usa os dois tempos aprovados sem repetir e aceita apenas um resultado letal',()=>{
  const first={target:'foe',enemy:1,amount:36,kind:'hit'} as const;
  const second={...first,amount:24};
  for(const amounts of [[first,second],[{...first,amount:100}]]){
    const ledger=impactLedger(amounts);
    const native=contactPlayback(doubleCut.events);
    const direct=amounts.map((_,index)=>index);
    const [a,b]=native.cues;
    let hp=100;
    const observed:number[]=[];
    const deliver=(index:number)=>ledger.present(index,event=>{
      hp=impactMeterValue(hp,100,event);
      observed.push(hp);
    });
    native.present(-1,a.at-1,{direct},deliver);
    assert.equal(hp,100);
    native.present(a.at-1,a.at,{direct},deliver);
    assert.equal(hp,100-amounts[0].amount);
    native.present(a.at,b.at,{direct},deliver);
    native.present(-1,b.at,{direct},deliver);
    assert.deepEqual(observed,amounts.length===1?[0]:[64,40]);
  }
});

test('Ira dos Deuses V2 tem chegadas por alvo anteriores ao impacto global e repetições só visuais',()=>{
  const hero={x:35,y:155,width:82,height:146};
  const enemies=[420,530,610,720].map((x,index)=>({x,y:170+index*15,width:82,height:118}));
  const plan=wrathPlan(hero,enemies,[],880,540,wrath.parameters,[...wrath.events])?.plan;
  assert(plan);
  const global=wrath.events.find(row=>row.phase==='Impacto')!.start;
  const first=enemies.map((_,index)=>plan.find(contact=>contact.target===index)!.hit);
  assert(first.every(time=>time<global));
  assert.equal(new Set(first).size,4);
  for(const index of enemies.keys()) assert(plan.filter(contact=>contact.target===index).length>1);
});
