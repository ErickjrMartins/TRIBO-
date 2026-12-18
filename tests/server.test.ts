import {equivalentArtifact} from '../shared/equipment-cutover.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {victoryPayout} from '../shared/economy.js';
import {stackDefinition} from '../shared/inventory.js';
import {innCost,localInn} from '../shared/services.js';
import {forgeLevels,socketPrice} from '../shared/enhancements.js';
import {landmarks} from '../shared/adventure.js';
import {movement} from '../shared/movement.js';
import {tutorialGold,tutorialSteps} from '../shared/tutorial.js';
import {resourcePoints} from '../shared/exploration.js';
import {npcDefinition} from '../shared/npcs.js';
import {missionNpc,missionObjects} from '../shared/missions.js';
import {dungeonInfo} from '../shared/dungeons.js';
import {mapEntrance,spot} from '../shared/regions.js';
import {expansionRegions} from '../shared/expansion-regions.js';
import assert from 'node:assert/strict';
import {spawn,type ChildProcess} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {battleEncounter,equipmentStats,spawns,stats,xpRequired,type Player} from '../shared/game.js';
import {legendaryStaffs,legacyShopGear,staffs,staffStyle} from '../shared/shop.js';
import {equippedSetCount} from '../shared/armors.js';
import {DatabaseSync} from 'node:sqlite';

test('API protege ações concorrentes e restaura o progresso após reiniciar',{timeout:330_000},async()=>{
  const dir=await mkdtemp(join(tmpdir(),'tribo-integration-'));
  const reservation=createServer();
  reservation.listen(0,'127.0.0.1');
  await once(reservation,'listening');
  const port=(reservation.address() as {port:number}).port;
  await new Promise<void>(resolve=>reservation.close(()=>resolve()));
  let server:ChildProcess|undefined;
  const start=async()=>{
    server=spawn(process.execPath,['--import','tsx','server/index.ts'],{env:{
      ...process.env,PORT:String(port),TRIBO_HOST:'127.0.0.1',TRIBO_DB:join(dir,'character.sqlite'),SUPABASE_URL:'',SUPABASE_PUBLIC_KEY:'',DATABASE_URL:'',
    },stdio:['ignore','pipe','inherit']});
    await Promise.race([
      once(server.stdout!,'data'),
      once(server,'exit').then(()=>{throw new Error('O servidor de teste encerrou antes de iniciar.');}),
    ]);
  };
  const stop=async()=>{
    if(server && server.exitCode===null && server.signalCode===null){
      const stopped=once(server,'exit');
      server.kill();
      await stopped;
    }
  };
  let token='';
  async function call(path:string,method='GET',body?:object){
    const response=await fetch('http://127.0.0.1:'+port+'/api'+path,{
      method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,
    });
    return {status:response.status,data:await response.json()};
  }
  try{
    await start();
    assert.equal((await call('/player')).status,401);
    const credentials={email:'iara@example.test',password:'segredo-de-teste'};
    const registration=await call('/auth/register','POST',credentials);
    assert.equal(registration.status,200);
    token=registration.data.token;
    const player=await call('/player','POST',{name:'Iara',class:'mago',female:true});
    assert.equal(player.status,200);
    const starter=player.data.save.state.items[0];
    const legacy=player.data.save.state;
    delete legacy.backpack;
    delete legacy.missions;
    legacy.quest={kills:2,claimed:false};
    legacy.world.quests={esmeralda:{kills:1,claimed:false}};
    legacy.items.push(...Array.from({length:40},(_,index)=>({...starter,id:'legado-'+index})));
    legacy.items[0]={...staffs[0].gear,id:starter.id,origin:'Loja'};
    const legendary={...legendaryStaffs[0].gear,id:'legado-39',origin:'Loja'};
    legacy.items[40]=legendary;
    const oldRobe={...legacyShopGear.find(entry=>entry.gear.definition==='robe-traveler')!.gear,id:'legado-38',origin:'Loja'};
    delete oldRobe.modifiers;
    legacy.items[39]=oldRobe;
    legacy.gold=650;
    legacy.materials={goblin:5};
    legacy.gems={rubi:3};
    await stop();
    const database=new DatabaseSync(join(dir,'character.sqlite'));
    database.prepare('UPDATE characters SET state=?').run(JSON.stringify(legacy));
    database.close();
    await start();
    const migratedSave=(await call('/player')).data.save;
    const migrated=migratedSave.state;
    assert.equal(migratedSave.revision,1);
    assert.equal(migrated.backpack.tier,0);
    assert.equal(migrated.items.length,41);
    assert.deepEqual(migrated.equipped,legacy.equipped);
    assert.deepEqual(migrated.materials,{goblin:5});
    assert.deepEqual(migrated.gems,{rubi:3});
    assert.equal(migrated.potions,3);
    assert.equal(migrated.gold,650);
    assert.deepEqual(migrated.quest,{kills:2,claimed:false});
    assert.deepEqual(migrated.world.quests,{esmeralda:{kills:1,claimed:false}});
    assert.equal(migrated.missions.daily.ids.length,3);

    const act=async(body:object)=>{
      const response=await call('/player/action','POST',body);
      if(response.status!==200||!('action' in body)||body.action!=='move') return response;
      const walking=response.data.save.state.walking;
      if(!walking) return response;
      const remaining=walking.startedAt+walking.path.length*movement.tileMs-Date.now();
      await new Promise(resolve=>setTimeout(resolve,Math.max(0,remaining)+25));
      const arrived=await call('/player');
      assert.equal(arrived.data.save.state.walking,undefined);
      response.data.save=arrived.data.save;
      response.data.result.events.push(...(arrived.data.result?.events??[]));
      return response;
    };
    assert.equal((await act({action:'move',...spawnPosition(migrated,0),revision:migratedSave.revision})).status,200);
    assert.equal((await act({action:'fight',spawn:0,revision:migratedSave.revision+1})).status,200);
    let revision=migratedSave.revision+2;
    let victory;
    for(let attempt=0;attempt<5&&!victory;attempt++){
      const turn={action:'skill',skill:0,revision};
      const combined=await Promise.all([act(turn),act(turn)]);
      assert.deepEqual(combined.map(r=>r.status).sort(),[200,409]);
      const accepted=combined.find(r=>r.status===200)!;
      revision=accepted.data.save.revision;
      victory=accepted.data.result.reward;
    }
    assert.ok(victory);
    const expansion={action:'expandBag',revision};
    const charged=await Promise.all([act(expansion),act(expansion)]);
    assert.deepEqual(charged.map(r=>r.status).sort(),[200,409]);
    revision++;
    assert.equal((await act({action:'favoriteItem',id:'equipment:'+starter.id,favorite:true,revision:revision++})).status,200);
    assert.equal((await act({action:'move',...landmarks.merchant,revision:revision++})).status,200);
    const rings:string[]=[];
    for(let copy=0;copy<2;copy++){
      const bought=await act({action:'purchase',id:'ring-guard',revision:revision++});
      assert.equal(bought.status,200);
      const item=bought.data.save.state.items.at(-1);
      rings.push(item.id);
      assert.equal((await act({action:'equip',slot:'Anel',id:item.id,revision:revision++})).status,200);
    }
    const bookPurchase=await act({action:'purchase',id:'armas03-grimorio-aprendiz',revision:revision++});
    assert.equal(bookPurchase.status,200);
    const book=bookPurchase.data.save.state.items.at(-1);
    assert.equal((await act({action:'equip',id:book.id,revision:revision++})).status,200);
    const armorPurchase=await act({action:'purchase',id:'armaduras04-mago-aprendiz-tunica',revision:revision++});
    assert.equal(armorPurchase.status,200);
    const newRobe=armorPurchase.data.save.state.items.at(-1);
    assert.equal((await act({action:'equip',id:newRobe.id,revision:revision++})).status,200);
    const accessoryPurchase=await act({action:'purchase',id:'acessorios05-aneis-ferro',revision:revision++});
    assert.equal(accessoryPurchase.status,200);
    const accessory=accessoryPurchase.data.save.state.items.at(-1);
    assert.equal((await act({action:'sellMaterial',id:'gem:rubi',quantity:1,revision:revision++})).status,200);

    await stop();
    await start();
    const login=await call('/auth/login','POST',credentials);
    assert.equal(login.status,200);
    token=login.data.token;
    const save=(await call('/player')).data.save;
    assert.equal(save.revision,revision);
    assert.equal(save.state.name,'Iara');
    const costs=['ring-guard','ring-guard','armas03-grimorio-aprendiz','armaduras04-mago-aprendiz-tunica','acessorios05-aneis-ferro']
      .map(id=>legacyShopGear.find(product=>product.gear.definition===id)!.cost);
    assert.equal(save.state.gold,650+victory.gold-500-costs.reduce((sum,cost)=>sum+cost,0)+stackDefinition('gem:rubi')!.upgrade!.price);
    assert.equal(save.state.xp,25);
    assert.equal(save.state.battle,null);
    assert.equal(save.state.items.length,46);
    assert.deepEqual(save.state.items.find((item:{id:string})=>item.id===accessory.id),accessory);
    assert.deepEqual(save.state.gems,{rubi:2});
    assert.equal(save.state.materials.goblin,5);
    assert.equal(save.state.equipped.Tesseracto,newRobe.id);
    assert.equal(equippedSetCount(save.state,'mago-aprendiz'),1);
    assert.deepEqual(save.state.items.find((item:{id:string})=>item.id===newRobe.id),newRobe);
    assert.deepEqual(save.state.items.find((item:{id:string})=>item.id===oldRobe.id),JSON.parse(JSON.stringify(equivalentArtifact(oldRobe))));
    assert.equal(save.state.equipped['Mão secundária'],book.id);
    assert.deepEqual(save.state.items.find((item:{id:string})=>item.id===book.id),book);
    assert.deepEqual(save.state.items.find((item:{id:string})=>item.id===legendary.id),legendary);
    assert.equal(staffStyle(save.state),'staff-red');
    assert.equal(save.state.items.some((item:{id:string})=>item.id===rings[0]),true);
    assert.equal(save.state.equipped.Anel,rings[1]);
    assert.equal(equipmentStats(save.state)[4],11);
    assert.equal(save.state.backpack.tier,1);
    assert.deepEqual(save.state.backpack.favorites,['equipment:'+starter.id]);
    assert.ok(save.state.backpack.recovery.some((entry:{id?:string})=>entry.id==='material:slime'));
    const claim={action:'claimRecovery',id:'material:slime',revision};
    const claimed=await Promise.all([act(claim),act(claim)]);
    assert.deepEqual(claimed.map(r=>r.status).sort(),[200,409]);
    const after=(await call('/player')).data.save.state;
    assert.equal(after.materials.slime,1);
    assert.equal(after.backpack.recovery.some((entry:{id?:string})=>entry.id==='material:slime'),false);

    const lesson='mago:raio_eletrico';
    const manual='book:'+lesson;
    after.level=15;
    after.skillRanks=[1,0,1];
    after.books={[manual]:2};
    await stop();
    const savedBooks=new DatabaseSync(join(dir,'character.sqlite'));
    savedBooks.prepare('UPDATE characters SET state=?').run(JSON.stringify(after));
    savedBooks.close();
    await start();
    const learn={action:'learnSkill',id:manual,revision:++revision};
    const learned=await Promise.all([act(learn),act(learn)]);
    assert.deepEqual(learned.map(r=>r.status).sort(),[200,409]);
    const current=learned.find(r=>r.status===200)!.data.save;
    assert.equal(current.state.books[manual],1);
    assert.deepEqual(current.state.learnedSkills,[lesson]);
    assert.equal(current.state.activeSkills,undefined);
    revision=current.revision;
    assert.equal((await act({...learn,revision})).status,400);
    assert.equal((await act({action:'setActiveSkill',id:lesson,active:true,revision:revision++})).status,200);
    assert.equal((await act({action:'upgradeSkill',skill:3,revision:revision++})).status,200);
    await stop();
    await start();
    const library=(await call('/player')).data.save;
    assert.equal(library.revision,revision);
    assert.deepEqual(library.state.books,{[manual]:1});
    assert.deepEqual(library.state.learnedSkills,[lesson]);
    assert.deepEqual(library.state.skillRanks,[1,0,1,1]);
    assert.ok(library.state.activeSkills.includes(lesson));
    assert.equal(library.state.equipped['Mão secundária'],book.id);

    library.state.gold=500;
    library.state.level=30;
    library.state.pos={...landmarks.merchant};
    library.state.hp=3;
    library.state.manaPotions=6;
    await stop();
    const savedConsumables=new DatabaseSync(join(dir,'character.sqlite'));
    savedConsumables.prepare('UPDATE characters SET state=?').run(JSON.stringify(library.state));
    savedConsumables.close();
    await start();
    const buy={action:'purchase',id:'healthMedium',quantity:3,revision};
    const purchases=await Promise.all([act(buy),act(buy)]);
    assert.deepEqual(purchases.map(r=>r.status).sort(),[200,409]);
    const bought=purchases.find(r=>r.status===200)!.data.save;
    assert.equal(bought.state.gold,395);
    assert.equal(bought.state.consumables.healthMedium,3);
    const consume={action:'useSupply',supply:'healthMedium',revision:bought.revision};
    const consumed=await Promise.all([act(consume),act(consume)]);
    assert.deepEqual(consumed.map(r=>r.status).sort(),[200,409]);
    const healed=consumed.find(r=>r.status===200)!.data.save;
    assert.equal((await act({action:'purchase',id:'return',revision:healed.revision})).status,200);
    const scroll={action:'useSupply',supply:'return',revision:healed.revision+1};
    assert.equal((await act(scroll)).status,400);
    assert.equal((await act({...scroll,confirm:true})).status,200);
    await stop();
    await start();
    const restored=(await call('/player')).data.save;
    assert.equal(restored.revision,healed.revision+2);
    assert.equal(restored.state.hp,123);
    assert.equal(restored.state.gold,345);
    assert.deepEqual(restored.state.pos,localInn);
    assert.deepEqual(restored.state.consumables,{healthMedium:2,return:0});
    assert.equal(restored.state.potions,library.state.potions);
    assert.equal(restored.state.manaPotions,6);

    const oldCombat=restored.state;
    delete oldCombat.fury;
    oldCombat.battle={spawn:0,hp:80,poison:0,fury:50};
    oldCombat.materials.goblin=6;
    oldCombat.gems.rubi=1;
    await stop();
    const legacyCombat=new DatabaseSync(join(dir,'character.sqlite'));
    legacyCombat.prepare('UPDATE characters SET state=?').run(JSON.stringify(oldCombat));
    legacyCombat.close();
    await start();
    const withFury=(await call('/player')).data.save;
    assert.equal(withFury.state.fury,50);
    assert.equal(withFury.state.battle.fury,undefined);
    assert.equal((await act({action:'flee',revision:withFury.revision})).status,200);
    assert.equal((await act({action:'move',...landmarks.forge,revision:withFury.revision+1})).status,200);
    const improve={action:'forge',id:starter.id,step:0,revision:withFury.revision+2};
    const upgraded=await Promise.all([act(improve),act(improve)]);
    assert.deepEqual(upgraded.map(result=>result.status).sort(),[200,409]);
    const forgeSave=upgraded.find(result=>result.status===200)!.data.save;
    const socket={action:'socketGem',id:starter.id,gem:'rubi',revision:forgeSave.revision};
    const inserted=await Promise.all([act(socket),act(socket)]);
    assert.deepEqual(inserted.map(result=>result.status).sort(),[200,409]);
    await stop();
    await start();
    const final=(await call('/player')).data.save;
    assert.equal(final.revision,forgeSave.revision+1);
    assert.equal(final.state.fury,50);
    assert.equal(final.state.gold,345-forgeLevels[0].gold-socketPrice);
    assert.equal(final.state.materials.goblin,4);
    assert.equal(final.state.gems.rubi,0);
    assert.equal(final.state.equipped['Arma principal'],starter.id);
    const enhanced=final.state.items.find((item:{id:string})=>item.id===starter.id);
    assert.equal(enhanced.upgrade,1);
    assert.equal(enhanced.socket,'rubi');

    const swamp=expansionRegions[0];
    let continued=final.revision;
    const arrived=await act({action:'move',...mapEntrance(swamp),revision:continued++});
    assert.equal(arrived.status,200);
    assert.ok(arrived.data.result.events.some((event:string)=>event.includes('Pântano Sombrio')));
    const inn=spot(swamp,'inn');
    const walked=await act({action:'move',...inn,revision:continued++});
    assert.equal(walked.status,200);
    assert.equal((await act({action:'rest',revision:continued++})).status,200);
    await stop();
    await start();
    const expanded=(await call('/player')).data.save;
    assert.equal(expanded.revision,continued);
    assert.deepEqual(expanded.state.pos,inn);
    assert.equal(expanded.state.fury,50);
    assert.equal(expanded.state.gold,final.state.gold-innCost({...final.state,pos:inn}));
    assert.deepEqual(expanded.state.equipped,final.state.equipped);

    const spawn=spawns.findIndex(entry=>entry.regional?.id==='sanguessuga_gigante');
    const target=spawns[spawn];
    const experienced=expanded.state as Player;
    experienced.level=25;
    experienced.fury=100;
    [experienced.hp,experienced.mp]=stats(experienced);
    await stop();
    const regionalSave=new DatabaseSync(join(dir,'character.sqlite'));
    regionalSave.prepare('UPDATE characters SET state=?').run(JSON.stringify(experienced));
    regionalSave.close();
    await start();
    assert.equal((await act({action:'move',x:target.x-1,y:target.y,revision:continued++})).status,200);
    const encounter=await act({action:'fight',spawn,revision:continued++});
    assert.equal(encounter.status,200);
    const unit=encounter.data.save.state.battle;
    const enemy=battleEncounter(unit);
    const expected=victoryPayout(experienced.level,enemy.level,enemy.xp,enemy.gold,xpRequired(experienced.level),enemy.category==='boss');
    await stop();
    await start();
    const visiting=(await call('/player')).data.save;
    assert.deepEqual(visiting.state.battle,unit);

    // The normal accuracy cap can produce a miss. Retry a missed special with basic attacks.
    let victoryResult;
    for(let attempt=0;attempt<9&&!victoryResult;attempt++){
      const action={action:attempt===0?'special':'attack',revision:continued++};
      const duplicate=await Promise.all([act(action),act(action)]);
      assert.deepEqual(duplicate.map(reply=>reply.status).sort(),[200,409]);
      victoryResult=duplicate.find(reply=>reply.status===200)!.data.result.reward;
    }
    assert.equal(victoryResult?.xp,expected.xp);
    assert.equal(victoryResult?.gold,expected.gold);
    assert.equal((await act({action:'attack',revision:continued})).status,400);
    await stop();
    await start();
    const savedVictory=(await call('/player')).data.save;
    assert.equal(savedVictory.revision,continued);
    assert.equal(savedVictory.state.battle,null);
    assert.equal(savedVictory.state.gold,experienced.gold+expected.gold);
    assert.ok(savedVictory.state.respawn[spawn]>0);
    assert.ok(savedVictory.state.spawnSites[spawn]);

    const boss=spawns.findIndex(entry=>entry.challenge?.id==='rei-floresta');
    const base=spawns[boss];
    const bossReady=savedVictory.state as Player;
    bossReady.fury=100;
    [bossReady.hp,bossReady.mp]=stats(bossReady);
    await stop();
    const readyBoss=new DatabaseSync(join(dir,'character.sqlite'));
    readyBoss.prepare('UPDATE characters SET state=?').run(JSON.stringify(bossReady));
    readyBoss.close();
    await start();
    assert.equal((await act({action:'move',x:base.x,y:base.y,revision:continued++})).status,200);
    assert.equal((await act({action:'fight',spawn:boss,revision:continued++})).status,200);
    let bossReward;
    for(let attempt=0;attempt<8&&!bossReward;attempt++){
      const action={action:attempt===0?'special':'attack',revision:continued++};
      const duplicate=await Promise.all([act(action),act(action)]);
      assert.deepEqual(duplicate.map(reply=>reply.status).sort(),[200,409]);
      bossReward=duplicate.find(reply=>reply.status===200)!.data.result.reward;
    }
    assert.equal(bossReward?.firstBossVictory,true);
    await stop();
    await start();
    const persisted=(await call('/player')).data.save.state;
    const record=persisted.challengeLog['rei-floresta'];
    assert.equal(record.wins,1);
    assert.ok(persisted.world.fastTravel.includes('esmeralda'));
    assert.equal(record.firstVictory,record.lastDefeated);
    assert.equal(record.availableAt-record.lastDefeated,30*60_000);
    assert.equal(persisted.respawn[boss],record.availableAt);
    assert.equal((await act({action:'fight',spawn:boss,revision:continued})).status,400);

    const id='caverna_ancestrais';
    const entry=dungeonInfo(id).entry;
    assert.equal((await act({action:'move',...entry,revision:continued++})).status,200);
    const enteredDungeon=await act({action:'enterExpedition',id,revision:continued++});
    assert.equal(enteredDungeon.status,200);
    const dungeonAttempt=enteredDungeon.data.save.state.dungeon.run.attempt;
    assert.equal((await act({action:'move',x:2,y:6,revision:continued++})).status,200);
    const chestAction={action:'expeditionChest',revision:continued++};
    const chests=await Promise.all([act(chestAction),act(chestAction)]);
    assert.deepEqual(chests.map(reply=>reply.status).sort(),[200,409]);
    const opened=chests.find(reply=>reply.status===200)!.data;
    assert.deepEqual(opened.save.state.dungeon.run.chests,[0]);
    assert.ok(opened.result.treasure.gold>0);
    assert.equal((await act({action:'expeditionChest',revision:continued})).status,400);

    assert.equal((await act({action:'move',x:4,y:5,revision:continued++})).status,200);
    const dungeonFight=await act({action:'expeditionFight',revision:continued++});
    assert.equal(dungeonFight.status,200);
    await stop();
    await start();
    const reloaded=(await call('/player')).data.save;
    assert.equal(reloaded.state.dungeon.run.attempt,dungeonAttempt);
    assert.deepEqual(reloaded.state.dungeon.run.pos,{x:4,y:5});
    assert.deepEqual(reloaded.state.dungeon.run.chests,[0]);
    assert.deepEqual(reloaded.state.battle,dungeonFight.data.save.state.battle);

    let didWin=false;
    for(let turn=0;turn<5&&!didWin;turn++){
      const response=await act({action:'attack',revision:continued++});
      assert.equal(response.status,200);
      didWin=response.data.result.outcome==='Vitória';
    }
    assert.ok(didWin);
    const exit=await act({action:'leaveDungeon',confirm:true,revision:continued++});
    assert.equal(exit.status,200);
    assert.equal(exit.data.save.state.dungeon,undefined);
    assert.deepEqual(exit.data.save.state.pos,entry);
    assert.equal((await act({action:'enterExpedition',id,revision:continued})).status,400);

    const mission='mensagem-perdida';
    const issuer=missionNpc('vale').position;
    const letter=missionObjects.find(object=>object.id==='carta')!.position;
    assert.equal((await act({action:'move',...issuer,revision:continued++})).status,200);
    assert.equal((await act({action:'missionAccept',id:mission,revision:continued++})).status,200);
    assert.equal((await act({action:'missionTrack',id:mission,revision:continued++})).status,200);
    assert.equal((await act({action:'move',...letter,revision:continued++})).status,200);
    const collect={action:'missionCollect',id:'carta',revision:continued++};
    const picked=await Promise.all([act(collect),act(collect)]);
    assert.deepEqual(picked.map(response=>response.status).sort(),[200,409]);
    assert.equal((await act({action:'move',...issuer,revision:continued++})).status,200);
    await stop();
    await start();
    const beforeDelivery=(await call('/player')).data.save;
    assert.deepEqual(beforeDelivery.state.missions.tracked,[mission]);
    assert.equal(beforeDelivery.state.missions.records[mission].items.carta_selada,1);
    const claimMission={action:'missionClaim',id:mission,revision:continued++};
    const deliveries=await Promise.all([act(claimMission),act(claimMission)]);
    assert.deepEqual(deliveries.map(response=>response.status).sort(),[200,409]);
    const delivered=deliveries.find(response=>response.status===200)!.data.save.state;
    await stop();
    await start();
    const restoredMissions=(await call('/player')).data.save;
    assert.equal(restoredMissions.revision,continued);
    assert.equal(restoredMissions.state.gold,beforeDelivery.state.gold+50);
    assert.equal(restoredMissions.state.xp,delivered.xp);
    assert.equal(restoredMissions.state.missions.records[mission].items.carta_selada,0);
    assert.ok(restoredMissions.state.missions.records[mission].claimedAt);
    assert.equal((await act({...claimMission,revision:continued})).status,400);

    assert.equal((await act({action:'npcTalk',id:'aldren',revision:continued})).status,400);
    assert.equal((await act({action:'move',...npcDefinition('aldren').position,revision:continued++})).status,200);
    assert.equal((await act({action:'npcTalk',id:'aldren',revision:continued++})).status,200);
    await stop();
    await start();
    const met=(await call('/player')).data.save;
    assert.equal(met.revision,continued);
    assert.deepEqual(met.state.npcsMet,['aldren']);
    assert.ok(met.state.missions.records[mission].claimedAt);

    const node=resourcePoints.find(entry=>entry.id==='vale-flor-norte')!;
    assert.equal((await act({action:'move',...node.position,revision:continued++})).status,200);
    assert.equal((await act({action:'gatherStart',id:node.id,revision:continued++})).status,200);
    await stop();
    await start();
    const savedGather=(await call('/player')).data.save;
    assert.equal(savedGather.state.exploration.pending.id,node.id);
    const wait=Math.max(0,savedGather.state.exploration.pending.readyAt-Date.now()+20);
    await new Promise<void>(resolve=>setTimeout(resolve,wait));
    const finishGather={action:'gatherFinish',id:node.id,revision:continued++};
    const collected=await Promise.all([act(finishGather),act(finishGather)]);
    assert.deepEqual(collected.map(response=>response.status).sort(),[200,409]);
    const afterGather=(await call('/player')).data.save;
    assert.equal(afterGather.state.exploration.stock.flor_mana,node.quantity);
    assert.ok(afterGather.state.exploration.resources[node.id]>Date.now());
    assert.equal((await act({action:'gatherStart',id:node.id,revision:continued})).status,400);

    assert.equal((await act({action:'tutorialReplay',confirm:true,revision:continued++})).status,200);
    for(const step of tutorialSteps.slice(0,-1)){
      assert.equal((await act({action:'tutorialSkipStep',step,revision:continued++})).status,200);
    }
    const finish={action:'tutorialFinish',revision:continued++};
    const awarded=await Promise.all([act(finish),act(finish)]);
    assert.deepEqual(awarded.map(response=>response.status).sort(),[200,409]);
    await stop();
    await start();
    const tutorial=(await call('/player')).data.save;
    assert.equal(tutorial.revision,continued);
    assert.equal(tutorial.state.tutorial.mode,'complete');
    assert.equal(tutorial.state.tutorial.rewardClaimed,true);
    assert.equal(tutorial.state.gold,afterGather.state.gold+tutorialGold);
    assert.equal((await act({...finish,revision:continued})).status,400);

  }finally{
    await stop();
    await rm(dir,{recursive:true,force:true});
  }
});
