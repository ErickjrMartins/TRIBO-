import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {artifactDropRate,replaceClothingDrop} from '../server/artifact-drops.js';
import {deliverReward} from '../server/inventory.js';
import {apply,newPlayer} from '../server/rules.js';
import {artifactSlots,isArtifactSlot} from '../shared/artifact-slots.js';
import {artifactCatalog,artifactDefinition,artifactMaterials,artifactUtility} from '../shared/artifacts.js';
import {landmarks} from '../shared/adventure.js';
import {canSocket,canUpgrade} from '../shared/enhancements.js';
import {equipmentAfterSwap,legacySlots} from '../shared/equipment.js';
import {classes,equipmentStats,itemStats,playerCombat,spawns,type Class,type Item,type Player} from '../shared/game.js';
import {bagUsed,stackDefinition,stackQuantity} from '../shared/inventory.js';
import {artifactRarityRules} from '../shared/rarity.js';
import {shopGear} from '../shared/shop.js';

function artifact(key:string,tier:number,id=key):Item{
  const {gear}=artifactDefinition('exp03-artefato-'+key+'-'+tier)!;
  return {...gear,id,origin:'Teste'};
}

test('catálogo de artefatos tem oito slots, oito raridades e 16 PNGs com transparência',()=>{
  assert.equal(new Set(artifactCatalog.map(entry=>entry.gear.definition)).size,112);
  assert.equal(new Set(artifactCatalog.map(entry=>entry.gear.slot)).size,8);
  assert.equal(artifactRarityRules.length,8);
  assert.ok(artifactCatalog.every(({gear})=>!('class' in gear)&&gear.level<=50&&!canSocket(gear)&&!canUpgrade(gear)));
  const images=new Set([...artifactCatalog,...Object.values(artifactMaterials)].map(entry=>entry.image));
  assert.equal(images.size,16);
  for(const image of images){
    const png=readFileSync(new URL('../client/artifact-art/'+image,import.meta.url));
    assert.equal(png.readUInt32BE(16),264);
    assert.equal(png.readUInt32BE(20),264);
    assert.equal(png[25],6);
  }
});

test('as seis variantes equipam os oito artefatos e recebem os mesmos bônus sobre as bases de classe',()=>{
  for(const role of Object.keys(classes) as Class[]){
    for(const female of [false,true]){
      const p=newPlayer('Teste',role,female);
      p.level=50;
      const before=equipmentStats(p);
      const expected=[...before];
      for(const slotId of Object.keys(artifactSlots)){
        const {gear}=artifactCatalog.find(entry=>entry.slotId===slotId&&entry.gear.artifact.tier===7)!;
        const item={...gear,id:slotId,origin:'Teste'};
        p.items.push(item);
        apply(p,{action:'equip',id:item.id});
        for(const [index,amount] of itemStats(item)) expected[index]+=amount;
      }
      const after=equipmentStats(p);
      after.forEach((actual,index)=>assert.ok(Math.abs(actual-expected[index])<1e-9));
      assert.equal(p.items.length,Object.keys(artifactSlots).length+(role==='guerreiro'?2:1));
      assert.equal(p.equipped['Arma principal'],p.items[0].id);
      const combat=playerCombat(p);
      const baseCombat=playerCombat(p,before);
      assert.ok(combat.critical>baseCombat.critical&&combat.critical<=50);
      assert.ok(combat.evasion>baseCombat.evasion);
      assert.ok(combat.accuracy>baseCombat.accuracy);
    }
  }
  const archer=newPlayer('Arqueiro','arqueiro',false);
  archer.level=15;
  const before=equipmentStats(archer);
  const sapphire=artifact('safira-agilidade',2);
  archer.items.push(sapphire);
  apply(archer,{action:'equip',id:sapphire.id});
  assert.equal(equipmentStats(archer)[2],before[2]);
  assert.ok(equipmentStats(archer)[6]>before[6]);
  assert.match(artifactUtility(sapphire,'arqueiro'),/Força/);
});

test('troca aplica somente o novo bônus com mochila cheia e mantém itens excedentes na recuperação',()=>{
  const p=newPlayer('Mago','mago',false);
  p.level=15;
  const current=artifact('gema-vitalidade',2);
  const candidate=artifact('rubi-forca',2);
  const extra=artifact('rubi-forca',2,'extra');
  p.items.push(current,candidate,...Array.from({length:38},(_,index)=>({...p.items[0],id:'legacy-'+index})));
  p.equipped.Pedra=current.id;
  assert.equal(bagUsed(p),40);
  p.hp=equipmentStats(p)[0];
  const expected=equipmentStats(p,equipmentAfterSwap(p,candidate,'Pedra'));
  assert.equal(deliverReward(p,{kind:'equipment',item:extra},42),false);
  assert.throws(()=>apply(p,{action:'unequip',id:current.id}),/Mochila cheia/);
  assert.throws(()=>apply(p,{action:'claimRecovery',id:'equipment:extra'}),/Mochila cheia/);
  apply(p,{action:'equip',id:candidate.id});
  assert.equal(p.equipped.Pedra,candidate.id);
  assert.deepEqual(equipmentStats(p),expected);
  assert.equal(p.hp,expected[0]);
  assert.equal(bagUsed(p),40);
  p.pos={...landmarks.merchant};
  assert.throws(()=>apply(p,{action:'sell',id:candidate.id}),/precisa estar na mochila/);
  apply(p,{action:'sell',id:current.id});
  apply(p,{action:'claimRecovery',id:'equipment:extra'});
  assert.throws(()=>apply(p,{action:'claimRecovery',id:'equipment:extra'}));
  assert.equal(p.items.filter(item=>item.id===extra.id).length,1);
  const material=stackDefinition('artifact-material:essencia-fogo')!;
  assert.equal(deliverReward(p,{kind:'stack',id:material.id,quantity:2},42),false);
  assert.equal(deliverReward(p,{kind:'stack',id:material.id,quantity:3},42),false);
  apply(p,{action:'sell',id:extra.id});
  apply(p,{action:'claimRecovery',id:material.id});
  assert.equal(stackQuantity(p,material),5);
});

test('rollout gradual substitui somente saques de roupas com o mesmo ID e origem',()=>{
  for(const value of ['-1','abc','101','1.5','']) assert.equal(artifactDropRate(value),0);
  assert.equal(artifactDropRate('35'),35);
  assert.equal(artifactDropRate('100'),100);
  const weapon=newPlayer('Teste','mago',false).items[0];
  const changedSlots=new Set<string>();
  for(const slot of legacySlots){
    const convertible=['Cabeça','Peitoral','Braços','Luvas','Pernas','Botas','Capa'].includes(slot);
    for(let index=0;index<50;index++){
      const legacy={...weapon,id:slot+index,slot,rarity:'Lendário'};
      assert.equal(replaceClothingDrop(legacy,50,true,0),legacy);
      const result=replaceClothingDrop(legacy,50,true,100);
      assert.equal(result===legacy,!convertible);
      const levelOne=replaceClothingDrop(legacy,1,false,100);
      assert.equal(levelOne===legacy,!convertible);
      if(!convertible) continue;
      assert.ok(isArtifactSlot(result.slot));
      changedSlots.add(result.slot);
      assert.equal(result.id,legacy.id);
      assert.equal(result.origin,legacy.origin);
      assert.equal(levelOne.level,1);
    }
  }
  assert.equal(changedSlots.size,8);
  const group=Array.from({length:1000},(_,index)=>({...weapon,id:'drop-'+index,slot:'Peitoral' as const,rarity:'Lendário'}));
  const count=group.filter(item=>replaceClothingDrop(item,70,true,30)!==item).length;
  assert.ok(count>=250&&count<=350);
  const epicClothing=group.map(item=>({...item,rarity:'Épico'}));
  const bossRarities=new Set(epicClothing.map(item=>replaceClothingDrop(item,75,true,100).rarity));
  assert.deepEqual([...bossRarities].sort(),['Divino','Lendário','Muito raro','Mítico','Épico'].sort());
  assert.ok(epicClothing.every(item=>['Muito raro','Épico'].includes(replaceClothingDrop(item,75,false,100).rarity)));
  assert.ok(epicClothing.every(item=>replaceClothingDrop(item,49,true,100).level<=49));
});

test('fluxo de vitória mantém XP, ouro, quantidade e sorteios ao trocar roupas por artefatos',()=>{
  const spawnId=spawns.findIndex(entry=>entry.kind==='wolf'&&!entry.region);
  assert.notEqual(spawnId,-1);
  const p=newPlayer('Teste','guerreiro',false);
  p.level=15;
  p.battle={spawn:spawnId,hp:0,poison:0};
  const unmodified=structuredClone(p);
  const draws:number[]=[];
  for(const [player,rate] of [[p,'0'],[unmodified,'100']] as const){
    const previous=process.env.TRIBO_ARTIFACT_DROP_RATE;
    process.env.TRIBO_ARTIFACT_DROP_RATE=rate;
    try{
      let count=0;
      const result=apply(player,{action:'defend'},()=>{count++;return .02;},Date.now(),undefined,{settle:true});
      draws.push(count);
      assert.ok(result.reward?.items?.length);
      if(rate==='100') assert.ok(result.reward.items.some(item=>isArtifactSlot(item.slot)));
      else assert.ok(result.reward.items.some(item=>item.slot==='Capa'));
    }finally{
      if(previous===undefined) delete process.env.TRIBO_ARTIFACT_DROP_RATE;
      else process.env.TRIBO_ARTIFACT_DROP_RATE=previous;
    }
  }
  assert.equal(p.gold,unmodified.gold);
  assert.equal(p.xp,unmodified.xp);
  assert.equal(p.items.length,unmodified.items.length);
  assert.equal(draws[0],draws[1]);
});

test('API protege posse, nível, slot e concorrência e restaura o artefato após reiniciar', {timeout:30_000}, async()=>{
  const dir=mkdtempSync(join(tmpdir(),'tribo-artefatos-'));
  const dbPath=join(dir,'players.sqlite');
  const socket=createServer().listen(0,'127.0.0.1');
  await once(socket,'listening');
  const port=(socket.address() as {port:number}).port;
  await new Promise<void>(resolve=>socket.close(()=>resolve()));
  let server:ReturnType<typeof spawn>|undefined;
  const start=async()=>{
    server=spawn(process.execPath,['--import','tsx','server/index.ts'],{env:{
      ...process.env,PORT:String(port),TRIBO_HOST:'127.0.0.1',TRIBO_DB:dbPath,
      SUPABASE_URL:'',SUPABASE_PUBLIC_KEY:'',DATABASE_URL:'',
    },stdio:['ignore','pipe','inherit']});
    await Promise.race([
      once(server.stdout!,'data'),
      once(server,'exit').then(()=>{throw new Error('O servidor de artefatos não iniciou.');}),
    ]);
  };
  const stop=async()=>{
    if(!server||server.exitCode!==null||server.signalCode!==null) return;
    const exit=once(server,'exit');
    server.kill();
    await exit;
  };
  const api=async(path:string,token='',body?:object)=>{
    const reply=await fetch('http://127.0.0.1:'+port+'/api'+path,{
      method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,
    });
    return {status:reply.status,data:await reply.json()};
  };
  const account=async(email:string)=>{
    const auth=await api('/auth/register','',{email,password:'artefato-local'});
    assert.equal(auth.status,200);
    const token:string=auth.data.token;
    assert.equal((await api('/player',token,{name:'Iara',class:'mago',female:true})).status,200);
    return token;
  };
  try{
    await start();
    const email='artefato-proprietario@example.test';
    const owner=await account(email);
    const outsider=await account('sem-artefato@example.test');
    const ring=artifact('anel-ametista',1);
    const locked=artifact('anel-ametista',7,'anel-divino');
    const robe={...shopGear.find(({gear})=>gear.definition==='robe-traveler')!.gear,id:'roupa-legada',origin:'Legado'};
    await stop();
    const db=new DatabaseSync(dbPath);
    try{
      const row=db.prepare('SELECT state,owner FROM characters JOIN accounts USING(owner) WHERE email=?').get(email)!;
      const state=JSON.parse(String(row.state)) as Player;
      state.level=5;
      state.items.push(ring,locked,robe);
      state.equipped[robe.slot]=robe.id;
      delete state.backpack;
      db.prepare('UPDATE characters SET state=? WHERE owner=?').run(JSON.stringify(state),row.owner);
    }finally{db.close();}
    await start();
    const equip=(token:string,id:string,slot:string,revision=0)=>api('/player/action',token,{action:'equip',id,slot,revision,bonus:99999});
    assert.equal((await equip(outsider,ring.id,'Anel')).status,400);
    assert.match((await equip(owner,locked.id,'Anel')).data.error,/Nível 50/);
    assert.match((await equip(owner,ring.id,'Anel 1')).data.error,/incompatível com este espaço/);
    const concurrent=await Promise.all([equip(owner,ring.id,'Anel'),equip(owner,ring.id,'Anel')]);
    assert.deepEqual(concurrent.map(reply=>reply.status).sort(),[200,409]);
    const state=concurrent.find(reply=>reply.status===200)!.data.save.state as Player;
    assert.equal(state.equipped.Anel,ring.id);
    assert.deepEqual(state.items.find(item=>item.id===ring.id),ring);
    await stop();
    await start();
    const loaded=(await api('/player',owner)).data.save.state as Player;
    assert.equal(loaded.equipped.Anel,ring.id);
    assert.equal(loaded.equipped[robe.slot],robe.id);
    assert.deepEqual(loaded.items.find(item=>item.id===robe.id),JSON.parse(JSON.stringify(robe)));
    assert.deepEqual(equipmentStats(loaded),equipmentStats(state));
    assert.match((await equip(owner,ring.id,'Anel',1)).data.error,/já está equipado/);
  }finally{
    await stop();
    rmSync(dir,{recursive:true,force:true});
  }
});
