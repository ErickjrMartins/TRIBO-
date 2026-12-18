import assert from 'node:assert/strict';
import {mkdtemp,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {backup,DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {cutoverLocalFile,cutoverSQLite,needsEquipmentCutover,planEquipmentCutover} from '../server/equipment-cutover.js';
import {apply,newPlayer} from '../server/rules.js';
import {artifactSlots,isArtifactSlot} from '../shared/artifact-slots.js';
import {artifactDefinition} from '../shared/artifacts.js';
import {armorCatalog} from '../shared/armors.js';
import {accessoryCatalog} from '../shared/accessories.js';
import {activeSlots} from '../shared/equipment.js';
import {equivalentArtifact,equipmentCutoverVersion,isRetiredEquipmentSlot} from '../shared/equipment-cutover.js';
import {canSocket,canUpgrade} from '../shared/enhancements.js';
import {equipmentStats,itemStats,type Item,type Player} from '../shared/game.js';
import {bagUsed,equipmentKey} from '../shared/inventory.js';
import {gearResale,legacyShopGear,shopGear,shopGearProduct} from '../shared/shop.js';

const plate:Item={...armorCatalog.find(({gear})=>gear.definition==='armaduras04-guerreiro-aco-peitoral')!.gear,
  id:'armadura',origin:'Masmorra',upgrade:3,forgeBase:18,socket:'rubi',acquiredAt:77};
const converted=(item:Item)=>JSON.parse(JSON.stringify(equivalentArtifact(item))) as Item;

test('todo vestuário e acessório vira artefato equivalente, conservando preços, requisitos e regras de forja',()=>{
  assert.equal(activeSlots.length,10);
  for(const gear of [...armorCatalog.map(entry=>entry.gear),...accessoryCatalog.map(entry=>entry.gear),
    ...legacyShopGear.map(entry=>entry.gear)].filter(item=>isRetiredEquipmentSlot(item.slot))){
    const item={...gear,id:'copia',origin:'Teste'};
    const next=equivalentArtifact(item);
    assert.ok(isArtifactSlot(next.slot));
    assert.equal(next.id,item.id);
    assert.equal(next.level,item.level);
    assert.equal(next.rarity,item.rarity);
    assert.equal(next.price,item.price);
    assert.equal(gearResale(next),gearResale(item));
    assert.deepEqual(itemStats(next),itemStats(item));
    assert.equal(canUpgrade(next),canUpgrade(item));
    assert.equal(canSocket(next),canSocket(item));
    assert.equal(equivalentArtifact(next),next);
  }
  assert.ok(shopGear.every(({gear})=>activeSlots.some(slot=>slot===gear.slot)));
  assert.ok(shopGear.some(({gear})=>gear.definition==='exp03-artefato-rubi-forca-1'));
  for(const {gear,cost} of legacyShopGear){
    const replacement=shopGearProduct(gear.definition)!;
    assert.equal(replacement.cost,cost);
    if(!isRetiredEquipmentSlot(gear.slot)) assert.equal(replacement.gear,gear);
  }
  assert.ok(newPlayer('Nilo','guerreiro',false).items.every(item=>!isRetiredEquipmentSlot(item.slot)));
});

test('equipamento convertido conserva o vetor da instância, seus favoritos e o vínculo sem colisão',()=>{
  const p=newPlayer('Nilo','guerreiro',false);
  p.level=40;
  p.items.push(plate);
  p.equipped.Peitoral=plate.id;
  p.backpack!.favorites.push(equipmentKey(plate));
  p.backpack!.recovery.push({kind:'equipment',item:{...plate,id:'caixa'}});
  const before=structuredClone(p);
  assert.throws(()=>apply(structuredClone(p),{action:'equip',id:plate.id}),/substituído|inválido/);
  const plan=planEquipmentCutover(p)!;
  assert.deepEqual(p,before);
  assert.deepEqual(equipmentStats(plan.state),equipmentStats(p));
  assert.deepEqual(plan.state.items.find(item=>item.id===plate.id),equivalentArtifact(plate));
  assert.equal(plan.state.equipped.Tesseracto,plate.id);
  assert.equal(plan.state.equipped.Peitoral,undefined);
  assert.equal(plan.state.backpack?.recovery[0].kind,'equipment');
  const box=plan.state.backpack!.recovery[0];
  assert.deepEqual(box.kind==='equipment'&&box.item,equivalentArtifact({...plate,id:'caixa'}));
  assert.deepEqual(plan.state.backpack?.favorites,[equipmentKey(plate)]);
  assert.equal(planEquipmentCutover(plan.state),undefined);
});

test('colisão conserva o artefato equipado e encaminha equivalentes à mochila ou à recuperação',()=>{
  const p=newPlayer('Nilo','guerreiro',false);
  p.level=40;
  const {gear}=artifactDefinition('exp03-artefato-tesseracto-azul-1')!;
  const modern={...gear,id:'moderno',origin:'Teste'};
  p.items.push(plate,modern);
  p.equipped.Peitoral=plate.id;
  p.equipped.Tesseracto=modern.id;
  p.backpack!.favorites.push(equipmentKey(plate));
  const space=planEquipmentCutover(p)!;
  assert.equal(space.displaced,1);
  assert.equal(space.toRecovery,0);
  assert.equal(space.state.items.at(-2)?.id,plate.id);
  p.items.push(...Array.from({length:40-bagUsed(p)},(_,index)=>({...p.items[0],id:'reserva-'+index})));
  assert.equal(bagUsed(p),40);
  const full=planEquipmentCutover(p)!;
  assert.equal(full.displaced,1);
  assert.equal(full.toRecovery,1);
  assert.equal(full.state.equipped[artifactSlots.tesseract],modern.id);
  assert.equal(bagUsed(full.state),40);
  assert.deepEqual(full.state.backpack?.recovery,[{kind:'equipment',item:equivalentArtifact(plate)}]);
  assert.deepEqual(full.state.backpack?.favorites,[equipmentKey(plate)]);
  assert.equal(full.state.items.some(item=>item.id===plate.id),false);
  assert.equal(needsEquipmentCutover(full.state),false);
});

test('SQLite guarda a versão anterior, aplica uma vez e reverte todo o lote em falha',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'tribo-equipamento-'));
  const db=new DatabaseSync(join(dir,'test.sqlite'));
  let external:DatabaseSync|undefined;
  try{
    db.exec('PRAGMA journal_mode=WAL; CREATE TABLE characters (owner text PRIMARY KEY, revision integer NOT NULL, state text NOT NULL)');
    const p=newPlayer('Nilo','guerreiro',false);
    p.items.push(plate);
    p.equipped.Peitoral=plate.id;
    const old=JSON.stringify(p);
    const insert=db.prepare('INSERT INTO characters VALUES(?,?,?)');
    insert.run('a',7,old);
    insert.run('b',8,old);
    await backup(db,join(dir,'backup.sqlite'));
    external=new DatabaseSync(join(dir,'backup.sqlite'),{readOnly:true});
    assert.equal(external.prepare('SELECT state FROM characters WHERE owner=?').get('a')?.state,old);
    db.exec(`CREATE TRIGGER simulate_conflict BEFORE UPDATE ON characters WHEN old.owner='b'
      BEGIN SELECT RAISE(ABORT,'falha injetada'); END;`);
    assert.throws(()=>cutoverSQLite(db),/falha injetada/);
    assert.equal(db.prepare('SELECT state FROM characters WHERE owner=?').get('a')?.state,old);
    assert.equal(db.prepare('SELECT count(*) n FROM tribo_equipment_backups').get()?.n,0);
    db.exec('DROP TRIGGER simulate_conflict');
    assert.equal(cutoverSQLite(db),2);
    assert.equal(cutoverSQLite(db),0);
    assert.equal(db.prepare('SELECT count(*) n FROM tribo_equipment_backups').get()?.n,2);
    assert.equal(db.prepare('SELECT revision FROM characters WHERE owner=?').get('a')?.revision,8);
    const saved=JSON.parse(String(db.prepare('SELECT state FROM characters WHERE owner=?').get('a')?.state)) as Player;
    assert.deepEqual(saved.items.find(item=>item.id===plate.id),converted(plate));
    const archived=db.prepare('SELECT migration,preimage FROM tribo_equipment_backups WHERE owner=?').get('a');
    assert.equal(archived?.migration,equipmentCutoverVersion);
    assert.equal(archived?.preimage,old);
  }finally{external?.close();db.close();await rm(dir,{recursive:true,force:true});}
});

test('o arquivo local recebe um backup externo restaurável antes da substituição',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'tribo-copia-'));
  const db=new DatabaseSync(join(dir,'test.sqlite'));
  let copy:DatabaseSync|undefined;
  try{
    db.exec('PRAGMA journal_mode=WAL; CREATE TABLE characters (owner text PRIMARY KEY,revision integer,state text)');
    const p=newPlayer('Nilo','guerreiro',false);
    p.items.push(plate);
    const raw=JSON.stringify(p);
    db.prepare('INSERT INTO characters VALUES(?,?,?)').run('dono',14,raw);
    assert.equal(await cutoverLocalFile(db),1);
    assert.equal(await cutoverLocalFile(db),0);
    const archives=(await readdir(dir)).filter(name=>name.startsWith('test.sqlite.antes-equipamentos-'));
    assert.equal(archives.length,1);
    copy=new DatabaseSync(join(dir,archives[0]),{readOnly:true});
    assert.deepEqual({...copy.prepare('SELECT revision,state FROM characters').get()},{revision:14,state:raw});
    assert.equal(db.prepare('SELECT revision FROM characters').get()?.revision,15);
  }finally{copy?.close();db.close();await rm(dir,{recursive:true,force:true});}
});

test('o plano recusa vínculos inconsistentes e partidas ativas sem converter o original',()=>{
  const p=newPlayer('Nilo','guerreiro',false);
  p.items.push(plate);
  const duplicate=structuredClone(p);
  duplicate.items.push(plate);
  assert.throws(()=>planEquipmentCutover(duplicate),/repetida/);
  assert.throws(()=>planEquipmentCutover({...p,equipped:{...p.equipped,Peitoral:'ausente'}}),/inconsistente/);
  assert.throws(()=>planEquipmentCutover({...p,multiplayerMatch:'ativa'}),/partida multiplayer/);
  assert.equal(p.items.at(-1)?.slot,'Peitoral');
});
