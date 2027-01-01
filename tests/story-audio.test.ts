import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {test} from 'node:test';
import {championAttackSound,enemyAttackSound,impactSound} from '../client/combat-audio.js';
import {apply,newPlayer} from '../server/rules.js';
import {creatures} from '../shared/creatures.js';
import {home,route,spawns,stats,type Player} from '../shared/game.js';
import {missionIssuers,missionNpc,missionObjects,missionsFor,permanentMissions,storyNpcIndicator} from '../shared/missions.js';
import {npcDefinition,npcIds,type NpcId} from '../shared/npcs.js';
import {regionAt} from '../shared/regions.js';
import {skillsFor} from '../shared/skills.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {storyProgress} from '../shared/story.js';
import {weaponCatalog} from '../shared/weapons.js';

const now=Date.parse('2026-12-07T13:00:00Z');
const act=(p:Player,action:string,data:object={},roll=.5)=>apply(p,{action,...data},()=>roll,now);
const at=(p:Player,id:NpcId)=>{p.pos={...npcDefinition(id).position};};

test('os doze NPCs têm arte, alcance, região e posição própria',async()=>{
  assert.equal(npcIds.length,12);
  const positions=new Set<string>();
  for(const id of npcIds){
    const npc=npcDefinition(id);
    assert.equal(regionAt(npc.position)?.id??'vale',npc.region,id);
    assert.ok(route(home,npc.position).length,id);
    assert.notDeepEqual(npc.position,missionNpc(npc.region).position);
    assert.ok(!missionObjects.some(item=>item.position.x===npc.position.x&&item.position.y===npc.position.y));
    const tile=npc.position.x+'/'+npc.position.y;
    assert.ok(!positions.has(tile));
    positions.add(tile);
    assert.ok(!spawns.some((spawn,i)=>!spawn.dungeonOnly
      &&spawnPosition({},i).x===npc.position.x&&spawnPosition({},i).y===npc.position.y),id);
    const art=await readFile(new URL('../client/npcs/'+id+'.png',import.meta.url));
    assert.equal(art.readUInt32BE(16),264,id);
    assert.equal(art.readUInt32BE(20),264,id);
    assert.equal(art[25],6);
  }
});

test('a conversa respeita a distância e é lembrada; os emissores novos e antigos compartilham a missão',()=>{
  const p=newPlayer('Vale','mago',false);
  assert.equal(p.npcsMet,undefined);
  assert.throws(()=>act(p,'npcTalk',{id:'aldren'}),/Aproxime-se/);
  assert.throws(()=>act(p,'npcTalk',{id:'falso'}),/Aproxime-se/);
  assert.ok(act(p,'move',npcDefinition('aldren').position).path.length>0);
  act(p,'npcTalk',{id:'aldren'});
  act(p,'npcTalk',{id:'aldren'});
  assert.deepEqual(p.npcsMet,['aldren']);
  assert.equal(storyNpcIndicator(missionsFor(p,now),'aldren')?.label,'Principal');
  act(p,'missionAccept',{id:'primeiros-passos'});
  assert.equal(storyNpcIndicator(missionsFor(p,now),'aldren')?.label,'Em andamento');
  p.missions!.records['primeiros-passos'].progress=[3];
  assert.equal(storyNpcIndicator(missionsFor(p,now),'aldren')?.label,'Entrega');
  p.pos={...missionNpc('vale').position};
  act(p,'missionClaim',{id:'primeiros-passos'});
  assert.throws(()=>act(p,'missionClaim',{id:'primeiros-passos'}),/indisponível/);
  const saved:Player=JSON.parse(JSON.stringify(p));
  assert.deepEqual(saved.npcsMet,['aldren']);
  assert.equal(saved.missions?.records['primeiros-passos'].claimedAt,now);
  for(const mission of permanentMissions){
    for(const id of missionIssuers(mission.id)) assert.equal(npcDefinition(id).region,mission.region);
  }
});

test('a história deriva de marcos resgatados e chefões opcionais continuam independentes',()=>{
  const p=newPlayer('Eldrath','guerreiro',true);
  assert.deepEqual(storyProgress(p).map(chapter=>chapter.state),['current','locked','locked','locked','locked','locked']);
  const saved=(id:string)=>({[id]:{progress:[1],acceptedAt:now-1000,claimedAt:now}});
  p.missions={records:saved('criaturas-pantano')};
  assert.equal(storyProgress(p)[1].state,'locked');
  Object.assign(p.missions.records,saved('arte-ferreiro'));
  assert.deepEqual(storyProgress(p).map(chapter=>chapter.state),['complete','complete','current','locked','locked','locked']);
  Object.assign(p.missions.records,saved('mapa-antigo'),saved('sobrevivendo-frio'),saved('amuleto-perdido'));
  assert.equal(storyProgress(p)[5].state,'current');
  Object.assign(p.missions.records,saved('senhor-magma'));
  assert.ok(storyProgress(p).every(chapter=>chapter.state==='complete'));
  assert.equal(p.missions.records['ameaca-hidra'],undefined);
});

test('Elara e Freya usam o estoque correto e Rashan reaproveita a economia existente',()=>{
  const p=newPlayer('Loja','mago',false);
  p.level=30;
  p.gold=10_000;
  const spell='book:mago:raio_eletrico';
  at(p,'elara');
  act(p,'purchase',{id:'health'});
  assert.equal(p.potions,4);
  assert.throws(()=>act(p,'purchase',{id:spell}),/Aproxime-se/);
  at(p,'freya');
  act(p,'purchase',{id:spell});
  assert.equal(p.books?.[spell],1);
  assert.throws(()=>act(p,'purchase',{id:'health'}),/Aproxime-se/);
  act(p,'learnSkill',{id:spell});
  assert.ok(p.learnedSkills?.includes('mago:raio_eletrico'));
  at(p,'rashan');
  act(p,'purchase',{id:'health'});
  assert.equal(p.potions,5);
  act(p,'sellSupply',{id:'supply:health',quantity:1});
  assert.equal(p.potions,4);
});

test('armas, magias, monstros e resultados reais selecionam sons próprios',()=>{
  for(const female of [false,true]){
    const warrior=newPlayer('Som','guerreiro',female);
    const archer=newPlayer('Som','arqueiro',female);
    for(const [job,family,release,impact] of [
      [warrior,'sword','espada_golpe_campeao','espada_impacto'],[warrior,'flail','flail_corrente','flail_impacto'],
      [warrior,'morningStar','morning_star_movimento','morning_star_impacto'],
      [archer,'bow','arco_disparo','flecha_impacto'],[archer,'crossbow','besta_disparo','flecha_impacto'],
    ] as const){
      const gear=weaponCatalog.find(weapon=>weapon.type===family)!.gear;
      job.items[0]={...gear,id:job.items[0].id,origin:'Loja'};
      assert.equal(championAttackSound(job,'attack').release[0],release);
      assert.equal(championAttackSound(job,'attack').impact,impact);
    }
    assert.equal(championAttackSound(archer,'skill',2).release.at(-1),'magia_veneno');
    assert.equal(championAttackSound(archer,'skill',3).release.at(-1),'magia_fogo');
    assert.equal(championAttackSound(archer,'skill',4).release.at(-1),'magia_gelo');
    const mage=newPlayer('Som','mago',female);
    assert.deepEqual(skillsFor.mago.map(skill=>championAttackSound(mage,'skill',skill.index).release[0]),
      ['magia_fogo','magia_gelo','furia_mago','magia_eletrica','magia_fogo','escudo_magico','magia_sombria','magia_gelo',
        'magia_fogo','magia_gelo','magia_eletrica','magia_eletrica']);
    assert.equal(championAttackSound(mage,'attack').release[0],'magia_arcana');
  }

  const wolf=spawns.findIndex(spawn=>spawn.creature===creatures.grayWolf);
  const skeleton=spawns.findIndex(spawn=>spawn.kind==='skeleton');
  const golem=spawns.findIndex(spawn=>spawn.regional?.id==='golem_arenito');
  const scorpion=spawns.findIndex(spawn=>spawn.regional?.id==='escorpiao_gigante');
  const dragon=spawns.findIndex(spawn=>spawn.challenge?.id==='dragao-glacial');
  assert.equal(enemyAttackSound(wolf).impact,'animal_mordida');
  assert.equal(enemyAttackSound(skeleton).release[0],'esqueleto_ossos');
  assert.equal(enemyAttackSound(golem).impact,'pedra_impacto');
  assert.equal(enemyAttackSound(scorpion).impact,'ferrao_venenoso');
  assert.equal(enemyAttackSound(dragon).release[0],'dragao_rugido');

  const p=newPlayer('Escudo','guerreiro',false);
  p.level=50;
  p.hp=stats(p)[0];
  p.battle={spawn:wolf,hp:40,poison:0};
  const guard=act(p,'defend',{},.05).feedback[0];
  assert.equal(guard.blocked,'physical');
  assert.equal(impactSound(guard,'animal_mordida'),'escudo_bloqueio');

  const mage=newPlayer('Barreira','mago',false);
  mage.level=50;
  mage.hp=10_000;
  mage.battle={spawn:dragon,hp:500,poison:0,pendingSkill:0,guard:{ratio:.5,turns:2}};
  const breath=act(mage,'defend',{},.05).feedback[0];
  assert.equal(breath.attackStyle,'breath-ice');
  assert.equal(enemyAttackSound(dragon,breath.attackStyle).release[0],'dragao_sopro');
  assert.equal(enemyAttackSound(dragon,breath.attackStyle).impact,'magia_gelo_impacto');
  assert.equal(impactSound(breath,'magia_gelo_impacto'),'escudo_magico_bloqueio');
  assert.equal(impactSound({target:'hero',amount:0,kind:'miss'},'dano'),'esquiva');
  assert.equal(impactSound({target:'hero',amount:15,kind:'heal'},'dano'),'magia_cura');
});

test('as faixas e efeitos locais têm fallback MP3',async()=>{
  for(const [group,count] of [['musicas',2],['sfx',47]] as const){
    const directory=new URL('../client/audio/'+group+'/',import.meta.url);
    const files=await readdir(directory);
    const originals=files.filter(file=>file.endsWith('.ogg'));
    assert.equal(originals.length,count);
    for(const file of originals){
      assert.equal((await readFile(new URL(file,directory))).subarray(0,4).toString(),'OggS');
      const fallback=await readFile(new URL(file.replace(/\.ogg$/,'.mp3'),directory));
      assert.ok(fallback.subarray(0,3).toString()==='ID3'||fallback[0]===0xff);
    }
  }
  assert.deepEqual(championAttackSound(newPlayer('Ayla','arqueiro',true),'special'),{
    release:['furia_arqueiro_voo'],impact:'furia_arqueiro_impacto',
  });
  for(const female of [false,true]){
    assert.deepEqual(championAttackSound(newPlayer('Eva','guerreiro',female),'special').release,['furia_guerreiro']);
    assert.deepEqual(championAttackSound(newPlayer('Rui','mago',female),'special').release,['furia_mago']);
  }
});
