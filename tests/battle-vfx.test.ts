import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import type {TurnFeedback} from '../shared/adventure.js';
import {skillsFor} from '../shared/skills.js';
import {visualImpacts,vfxActionId} from '../client/battle-vfx/contracts.js';
import {battleVfxManifest,createVfxRegistry} from '../client/battle-vfx/registry.js';
import {presentationCues} from '../client/battle-vfx/runtime.js';

test('o manifesto fixa versões aprovadas e associa somente IDs reais do combate',()=>{
  const gameIds=new Set(Object.values(skillsFor).flatMap(skills=>skills.map(skill=>skill.id)));
  for(const role of ['mago','guerreiro','arqueiro'] as const){
    gameIds.add(vfxActionId(role,'attack')!);
    gameIds.add(vfxActionId(role,'special')!);
  }
  assert.equal(vfxActionId('mago','skill',2),'mago:explosao_arcana');
  assert.equal(vfxActionId('mago','special'),'mago:explosao_arcana');
  assert.equal(vfxActionId('arqueiro','potion'),undefined);

  const versions=new Set<string>();
  const selected=new Set<string>();
  for(const entry of battleVfxManifest.versions){
    const version=`${entry.effectId}@${entry.version}`;
    assert(!versions.has(version));
    versions.add(version);
    assert.match(entry.originCommit,/^[a-f0-9]{40}$/);
    if(entry.gameSkillId) assert(gameIds.has(entry.gameSkillId),entry.gameSkillId);
    if(entry.status==='historical'||entry.status==='under-development') continue;
    assert(entry.approved);
    const binding=entry.gameSkillId?`${entry.gameSkillId}@${entry.phase}`:entry.effectId;
    assert(!selected.has(binding));
    selected.add(binding);
  }
  assert.equal(selected.size,36);
  assert.equal(battleVfxManifest.versions.filter(entry=>entry.status==='adapter-required').length,0);
});

test('os 39 exports integrados ou preservados mantêm os mesmos bytes do Studio',async()=>{
  const entries=battleVfxManifest.versions.filter(entry=>entry.status==='integrated');
  assert.equal(entries.filter(entry=>entry.champion==='mago').length,14);
  assert.equal(entries.filter(entry=>entry.champion==='guerreiro').length,11);
  assert.equal(entries.filter(entry=>entry.champion==='arqueiro').length,11);
  const local=battleVfxManifest.versions.filter(entry=>entry.localDirectory);
  assert.equal(local.length,39);
  for(const entry of local){
    assert(entry.localDirectory&&entry.originBlobs);
    for(const [key,file] of Object.entries(entry.files)){
      const filename=file.split('/').at(-1);
      const path=new URL('../client/battle-vfx/'+entry.localDirectory+'/'+filename,import.meta.url);
      const data=await readFile(path);
      const hash=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
      assert.equal(hash,entry.originBlobs[key as keyof typeof entry.originBlobs],path.pathname);
    }
  }
});

test('exports incorporados funcionam no build e respeitam movimento reduzido e fallback clássico',async()=>{
  const visual=async()=>{};
  const registry=createVfxRegistry({'mago:bola_fogo@3':async()=>visual});
  const setting={development:false,search:'',quality:'high'} as const;
  assert.equal(await registry.renderer('mago:bola_fogo','cast',setting),visual);
  assert.equal(registry.renderer('mago:bola_fogo','cast',{...setting,search:'?battle-vfx=legacy'}),undefined);
  assert.equal(registry.renderer('mago:bola_fogo','cast',{...setting,quality:'reduced'}),undefined);
});

test('o carregador registra versões integradas também na build e ignora versões históricas',async()=>{
  const dev={development:true,search:'?battle-vfx=studio',quality:'standard'} as const;
  let calls=0;
  const visual=async()=>{};
  const registry=createVfxRegistry({
    'arqueiro:special@1':async()=>assert.fail('versão histórica'),
    'arqueiro:special@2':async()=>{calls++;return visual;},
    'guerreiro:golpe_giratorio@2':async()=>visual,
    'local-mago-nevasca@1':async()=>assert.fail('sem habilidade vinculada'),
    'mago:bola_fogo@1':async()=>assert.fail('Bola de Fogo substituída'),
    'mago:bola_fogo@3':async()=>visual,
    'mago:explosao_arcana@1':async()=>assert.fail('Ira dos Deuses substituída'),
    'mago:explosao_arcana@2':async()=>visual,
    'arqueiro:special@activation@2':async()=>assert.fail('Ativação substituída'),
    'arqueiro:special@activation@3':async()=>visual,
    'guerreiro:corte_duplo@1':async()=>visual,
    'mago:attack@1':async()=>visual,
  });
  assert.equal(await registry.renderer('arqueiro:special','cast',{...dev,development:false}),visual);
  assert.equal(await registry.renderer('arqueiro:special','cast',{...dev,search:''}),visual);
  assert.equal(registry.renderer('arqueiro:special','cast',{...dev,quality:'reduced'}),undefined);
  assert.equal(await registry.renderer('arqueiro:special','activation',dev),visual);
  assert.equal(await registry.renderer('guerreiro:golpe_giratorio','cast',dev),visual);
  assert.equal(await registry.renderer('mago:bola_fogo','cast',dev),visual);
  assert.equal(await registry.renderer('mago:explosao_arcana','cast',dev),visual);
  assert.equal(await registry.renderer('guerreiro:corte_duplo','cast',dev),visual);
  assert.equal(await registry.renderer('mago:attack','cast',dev),visual);
  assert.equal(registry.renderer('local-mago-nevasca','cast',dev),undefined);
  assert.equal(calls,1);
  const first=registry.renderer('arqueiro:special','cast',dev);
  assert.equal(first,registry.renderer('arqueiro:special','cast',dev));
  assert.equal(await first,visual);
  assert.equal(calls,1);

  const retry=createVfxRegistry({'arqueiro:special@2':async()=>{
    if(calls++===1) throw new Error('Falha simulada no carregamento');
    return visual;
  }});
  assert.equal(await retry.renderer('arqueiro:special','cast',dev),undefined);
  assert.equal(await retry.renderer('arqueiro:special','cast',dev),visual);
});

test('um efeito só sinaliza impactos autorizados e cancela sem repetir impactos',()=>{
  const feedback:TurnFeedback[]=[
    {target:'foe',enemy:2,amount:80,kind:'hit'},
    {target:'foe',enemy:4,amount:0,kind:'miss'},
    {target:'hero',amount:27,kind:'hit'},
    {target:'foe',enemy:4,amount:5,kind:'hit',effect:'burn'},
  ];
  const impacts=visualImpacts(feedback,[0,1,1,8]);
  assert.deepEqual(impacts,[
    {feedbackIndex:0,target:'enemy:2',kind:'hit'},
    {feedbackIndex:1,target:'enemy:4',kind:'miss'},
  ]);
  assert.equal(visualImpacts(feedback,[2],()=> 'opponent')[0].target,'opponent');
  const controller=new AbortController();
  const seen:(string|number)[]=[];
  const cues=presentationCues(impacts,controller.signal,()=>seen.push('release'),index=>seen.push(index));
  cues.release();
  cues.impact(3);
  cues.impact(0);
  cues.impact(0);
  cues.finish();
  cues.finish();
  assert.deepEqual(seen,['release',0,1]);

  controller.abort();
  const cancelled=presentationCues(impacts,controller.signal,()=>assert.fail('cancelado'),()=>assert.fail('cancelado'));
  cancelled.impact(1);
  cancelled.finish();
});
