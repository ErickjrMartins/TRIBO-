import {localInn} from '../shared/services.js';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {test} from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {questBook} from '../shared/books.js';
import {landmarks} from '../shared/adventure.js';
import {battleUnits,encounter,encounterParty,home,route,spawns,stats,type Player} from '../shared/game.js';
import {stackDefinition,stackQuantity} from '../shared/inventory.js';
import {activeMissionObjects,dailyRotation,missionIndicator,missionNpc,missionObjects,missionRegions,missionView,
  nextMissionRenewal,permanentMissions,syncMissionDay} from '../shared/missions.js';
import {mapRegions,spot} from '../shared/regions.js';
import {spawnPosition} from '../shared/spawn-locations.js';

const day=Date.parse('2026-12-06T00:00:00Z');
const roll=()=>.5;
const act=(p:Player,action:string,data:object={},now=day)=>apply(p,{action,...data},roll,now);
const view=(p:Player,id:string,now=day)=>missionView(p,id,now)!;
const locate=(p:Player,region:Parameters<typeof missionNpc>[0])=>p.pos={...missionNpc(region).position};
const collect=(p:Player,id:string)=>{
  p.pos={...missionObjects.find(object=>object.id===id)!.position};
  act(p,'missionCollect',{id});
};
function defeat(p:Player,spawn:number){
  p.pos={...spawnPosition(p,spawn)};
  p.hp=100_000;
  act(p,'fight',{spawn});
  const units=battleUnits(p.battle!);
  for(const unit of units.slice(1)) unit.hp=0;
  units[0].hp=1;
  const result=act(p,'attack');
  assert.equal(result.outcome,'Vitória');
  return units.length;
}

test('quatro missões principais liberam em sequência e usam as ações reais do Vale',()=>{
  const p=newPlayer('Lia Teste','guerreiro',false);
  const ids=['primeiros-passos','preparando-campeao','recuperando-forcas','arte-ferreiro'];
  const [first,pack,rest,forge]=ids;
  assert.equal(missionIndicator(p,'vale',day)?.label,'Principal');
  assert.deepEqual(ids.map(id=>view(p,id).state),['available','locked','locked','locked']);
  p.pos={x:6,y:9};
  assert.throws(()=>act(p,'missionAccept',{id:first}),/Aproxime-se/);
  locate(p,'vale');
  assert.throws(()=>act(p,'missionAccept',{id:forge}),/Recuperando as forças/);
  act(p,'missionAccept',{id:first});
  assert.equal(view(p,first).state,'accepted');
  assert.throws(()=>act(p,'missionAbandon',{id:first,confirm:true}),/secundária/);
  const group=spawns.findIndex((spawn,id)=>!spawn.dungeonOnly&&!spawn.region&&!spawn.challenge&&encounterParty(id).length>=3);
  assert.ok(defeat(p,group)>=3);
  assert.deepEqual(view(p,first).progress,[1]);
  assert.throws(()=>act(p,'fight',{spawn:group}),/disponível/);
  defeat(p,0);
  defeat(p,1);
  assert.equal(view(p,first).state,'ready');
  assert.equal(missionIndicator(p,'vale',day)?.label,'Entrega');
  assert.throws(()=>act(p,'missionClaim',{id:first}),/Aproxime-se/);
  locate(p,'vale');
  assert.ok(act(p,'missionClaim',{id:first}).events.some(note=>note.includes('Nova missão')));
  assert.equal(view(p,first).state,'claimed');
  act(p,'missionAccept',{id:pack});
  assert.deepEqual(view(p,pack).progress,[0,1]);
  const startingWeapon=p.equipped['Arma principal']!;
  act(p,'unequip',{id:startingWeapon});
  act(p,'missionBag');
  assert.deepEqual(view(p,pack).progress,[1,0]);
  act(p,'equip',{id:startingWeapon});
  assert.equal(view(p,pack).state,'ready');
  act(p,'missionClaim',{id:pack});
  act(p,'missionAccept',{id:rest});
  act(p,'move',localInn);
  assert.deepEqual(view(p,rest).progress,[1,0]);
  p.hp=1;
  p.mp=1;
  act(p,'rest');
  assert.deepEqual([p.hp,p.mp],stats(p,day).slice(0,2));
  locate(p,'vale');
  act(p,'missionClaim',{id:rest});
  act(p,'missionAccept',{id:forge});
  p.gold=0;
  delete p.materials;
  assert.ok(activeMissionObjects(p).some(entry=>entry.id==='caixa'));
  collect(p,'caixa');
  assert.throws(()=>act(p,'missionCollect',{id:'caixa'}),/indisponível/);
  act(p,'missionVisit',{id:'forge'});
  assert.deepEqual(view(p,forge).progress,[1,0]);
  act(p,'forge',{id:startingWeapon,step:0});
  assert.equal(p.gold,0);
  assert.equal(p.items.find(gear=>gear.id===startingWeapon)?.upgrade,1);
  locate(p,'vale');
  act(p,'missionClaim',{id:forge});
  assert.equal(view(p,forge).state,'claimed');
});

test('objetos protegidos, abandono confirmado e entrega consomem só o necessário',()=>{
  const p=newPlayer('Herbalista','mago',true);
  p.level=32;
  const herbs='ervas-medicinais';
  locate(p,'vale');
  assert.equal(activeMissionObjects(p).length,0);
  act(p,'missionAccept',{id:herbs});
  assert.throws(()=>act(p,'missionCollect',{id:'erva-0'}),/Aproxime/);
  collect(p,'erva-0');
  assert.throws(()=>act(p,'missionCollect',{id:'erva-0'}),/indisponível/);
  assert.throws(()=>act(p,'missionAbandon',{id:herbs}),/Confirme/);
  act(p,'missionTrack',{id:herbs});
  act(p,'missionAbandon',{id:herbs,confirm:true});
  assert.deepEqual(p.missions!.tracked,[]);
  locate(p,'vale');
  act(p,'missionAccept',{id:herbs});
  assert.deepEqual(view(p,herbs).progress,[0]);
  for(let i=0;i<5;i++) collect(p,'erva-'+i);
  const record=p.missions!.records[herbs];
  record.items!.erva_medicinal=8;
  locate(p,'vale');
  act(p,'missionClaim',{id:herbs});
  assert.equal(record.items!.erva_medicinal,3);
  assert.equal(p.potions,6);
  assert.throws(()=>act(p,'missionClaim',{id:herbs}),/indisponível/);
  assert.throws(()=>act(p,'missionAbandon',{id:herbs,confirm:true}),/secundária/);

  act(p,'missionAccept',{id:'mensagem-perdida'});
  collect(p,'carta');
  assert.deepEqual(view(p,'mensagem-perdida').progress,[1,0]);
  locate(p,'vale');
  act(p,'missionClaim',{id:'mensagem-perdida'});
  assert.deepEqual(view(p,'mensagem-perdida').progress,[1,1]);
  locate(p,'cemiterio');
  act(p,'missionAccept',{id:'amuleto-perdido'});
  collect(p,'pingente');
  locate(p,'cemiterio');
  act(p,'missionClaim',{id:'amuleto-perdido'});
  assert.equal(view(p,'amuleto-perdido').state,'claimed');

  const crystal='cristais-congelados';
  p.world={...p.world,resources:{gelo:2}};
  locate(p,'gelo');
  act(p,'missionAccept',{id:crystal});
  assert.equal(p.world.resources!.gelo,2);
  assert.deepEqual(view(p,crystal).progress,[2]);
  assert.throws(()=>act(p,'missionClaim',{id:crystal}),/Faltam 1/);
  p.pos={...spot(mapRegions.find(region=>region.id==='gelo')!,'collect')};
  assert.throws(()=>act(p,'missionCollect',{id:'cristal'}),/indisponível/);
  act(p,'collectRegion');
  assert.throws(()=>act(p,'collectRegion'),/regenerando/);
  p.world.resources!.gelo=6;
  locate(p,'gelo');
  act(p,'missionClaim',{id:crystal});
  assert.equal(p.world.resources!.gelo,3);
});

test('recompensa de classe é persistida na recuperação com a mochila lotada',()=>{
  for(const role of ['guerreiro','mago','arqueiro'] as const){
    const p=newPlayer('Caçador',role,false);
    p.level=20;
    locate(p,'deserto');
    const id='mapa-antigo';
    act(p,'missionAccept',{id});
    collect(p,'mapa');
    const starter=p.items[0];
    p.items.push(...Array.from({length:40},(_,i)=>({...starter,id:'ocupado-'+i})));
    locate(p,'deserto');
    const result=act(p,'missionClaim',{id});
    assert.match(result.events.join(' '),/Mochila cheia/);
    const book=questBook(role,20)!;
    assert.ok(p.backpack!.recovery.some(entry=>entry.kind==='stack'&&entry.id===book.id&&entry.quantity===1));
    const restored:Player=JSON.parse(JSON.stringify(p));
    assert.equal(view(restored,id).state,'claimed');
    assert.throws(()=>act(restored,'missionClaim',{id}),/indisponível/);
    const gold=restored.gold;
    restored.items.splice(-2);
    act(restored,'claimRecovery',{id:book.id});
    assert.equal(stackQuantity(restored,stackDefinition(book.id)!),1);
    assert.equal(restored.gold,gold);
  }
});

test('rotação diária à meia-noite conserva resgates, encerra pendentes e rejeita chaves alternativas',()=>{
  const p=newPlayer('Iara','mago',true);
  locate(p,'vale');
  const rotation=syncMissionDay(p,day).daily!;
  assert.equal(rotation.ids.length,3);
  const keys=rotation.ids.map(id=>rotation.period+'/'+id);
  assert.equal(new Set(keys).size,3);
  for(const key of keys){
    const missing=key+'/outra';
    assert.throws(()=>act(p,'missionAccept',{id:missing}),/indisponível/);
    assert.equal(view(p,key).mission.level,1);
    act(p,'missionAccept',{id:key},day+4);
    act(p,'missionTrack',{id:key},day+5);
  }
  act(p,'missionTracker',{minimized:true});
  assert.equal(p.missions!.minimized,true);
  act(p,'missionAccept',{id:'ervas-medicinais'});
  assert.throws(()=>act(p,'missionTrack',{id:'ervas-medicinais'}),/três/);
  const innMission=keys.find(key=>key.endsWith('descanso')||key.endsWith('ronda'))!;
  assert.ok(innMission);
  p.pos={...localInn};
  act(p,'rest',{},day+30);
  locate(p,'vale');
  assert.equal(view(p,innMission).state,'ready');
  const expired=keys.find(key=>view(p,key).state==='accepted')!;
  const midnight=nextMissionRenewal(day+30);
  assert.equal(midnight,day+86_400_000);
  const restored:Player=JSON.parse(JSON.stringify(p));
  assert.deepEqual(dailyRotation(restored,midnight-1),rotation);
  assert.notDeepEqual(dailyRotation(restored,midnight),rotation);
  assert.equal(view(restored,innMission,midnight).state,'ready');
  assert.equal(missionView(restored,expired,midnight),undefined);
  act(restored,'missionClaim',{id:innMission},midnight+10);
  assert.equal(view(restored,innMission,midnight).state,'claimed');
  assert.ok(!restored.missions!.records[expired]);
  assert.throws(()=>act(restored,'missionClaim',{id:innMission},midnight+100),/indisponível/);
  const oldDay=nextMissionRenewal(midnight);
  syncMissionDay(restored,oldDay);
  assert.equal(view(restored,innMission,oldDay).state,'claimed');
});

test('visita regional, monstros e um chefão dão progresso apenas nas missões apropriadas',()=>{
  const p=newPlayer('Exploradora','arqueiro',true);
  p.level=50;
  const daily=Array.from({length:45},(_,i)=>day+i*86_400_000).map(now=>({now,entry:dailyRotation(p,now)}))
    .find(({entry})=>entry.ids.includes('visita-esmeralda'))!;
  assert.ok(daily);
  const visit=daily.entry.period+'/visita-esmeralda';
  act(p,'missionAccept',{id:visit},daily.now);
  assert.equal(view(p,visit,daily.now).state,'accepted');
  act(p,'move',missionNpc('esmeralda').position,daily.now);
  assert.equal(view(p,visit,daily.now).state,'ready');
  p.missions=undefined;
  locate(p,'vale');
  act(p,'missionAccept',{id:'ameaca-floresta'});
  locate(p,'pantano');
  act(p,'missionAccept',{id:'criaturas-pantano'});
  const monster=spawns.findIndex(spawn=>!spawn.inside&&spawn.regional?.region==='pantano');
  defeat(p,monster);
  assert.deepEqual(view(p,'criaturas-pantano').progress,[encounterParty(monster).length]);
  const boss=spawns.findIndex(spawn=>!spawn.inside&&spawn.challenge?.id==='rei-floresta');
  assert.equal(encounter(boss).name,'Rei da Floresta');
  defeat(p,boss);
  assert.equal(view(p,'ameaca-floresta').state,'ready');
  assert.equal(view(p,'criaturas-pantano').state,'active');
});

test('missões, artes e pontos de interação cadastrados são válidos',async()=>{
  assert.equal(permanentMissions.length,33);
  assert.equal(new Set(permanentMissions.map(mission=>mission.id)).size,33);
  for(const region of missionRegions){
    assert.ok(route(home,missionNpc(region).position).length,region);
    assert.ok(permanentMissions.some(mission=>mission.region===region),region);
  }
  for(const object of missionObjects){
    assert.ok(route(home,object.position).length,object.id);
    assert.ok(!spawns.some((spawn,i)=>!spawn.dungeonOnly&&spawnPosition({},i).x===object.position.x&&
      spawnPosition({},i).y===object.position.y),object.id);
  }
  for(const folder of ['indicadores','objetos']){
    const location=new URL('../client/quest-art/'+folder+'/',import.meta.url);
    const files=await readdir(location);
    assert.equal(files.length,6);
    for(const file of files){
      const png=await readFile(new URL(file,location));
      assert.equal(png.subarray(1,4).toString(),'PNG');
      assert.equal(png[25],6,file);
    }
  }
});
