import {randomUUID} from 'node:crypto';
import {closeSync,openSync,rmSync} from 'node:fs';
import {backup,DatabaseSync} from 'node:sqlite';
import type {Pool} from 'pg';
import {equivalentArtifact,equipmentCutoverVersion,isRetiredEquipmentSlot,replacementSlots} from '../shared/equipment-cutover.js';
import {fitsSlot,isEquipmentSlot} from '../shared/equipment.js';
import {stats,type Item,type Player} from '../shared/game.js';
import {bagCapacity,bagUsed,type RecoveryEntry} from '../shared/inventory.js';

type Row={owner:string;revision:number;state:Player|string};
const retired=Object.keys(replacementSlots);
export class EquipmentCutoverError extends Error{}

export function needsEquipmentCutover(p:Player){
  return p.items.some(item=>isRetiredEquipmentSlot(item.slot))||
    Boolean(p.backpack?.recovery.some(entry=>entry.kind==='equipment'&&isRetiredEquipmentSlot(entry.item.slot)))||
    Object.keys(p.equipped).some(isRetiredEquipmentSlot);
}

export function planEquipmentCutover(original:Player,now=Date.now()){
  if(!needsEquipmentCutover(original)) return;
  if(original.multiplayerMatch) throw new EquipmentCutoverError('Encerre a partida multiplayer antes de converter o equipamento.');
  const p=structuredClone(original);
  const items=new Map<string,Item>();
  const recovery=p.backpack?.recovery??[];
  for(const item of [...p.items,...recovery.flatMap(entry=>entry.kind==='equipment'?[entry.item]:[])]){
    if(!item.id||items.has(item.id)) throw new EquipmentCutoverError('Instância repetida ou inválida no inventário.');
    if(isRetiredEquipmentSlot(item.slot)&&(!item.definition||!item.name||!Number.isSafeInteger(item.level)||
      item.level<1||!Number.isFinite(item.price)||item.price<0||!Number.isFinite(item.bonus))){
      throw new EquipmentCutoverError('Dados de uma peça legada precisam ser revisados.');
    }
    items.set(item.id,item);
  }
  const previouslyEquipped=new Set<string>();
  const unequipped:Item[]=[];
  const inventory=new Set(p.items.map(item=>item.id));
  // Rings in either old position were compatible. Keep a single binding for every instance.
  for(const [slot,id] of Object.entries(p.equipped)){
    const item=items.get(id);
    if(!isEquipmentSlot(slot)||!item||!inventory.has(id)||!fitsSlot(item,slot)||previouslyEquipped.has(id)){
      throw new EquipmentCutoverError('Vínculo de equipamento inconsistente no salvamento.');
    }
    previouslyEquipped.add(id);
  }
  for(const slot of retired){
    if(!isRetiredEquipmentSlot(slot)) continue;
    const id=p.equipped[slot];
    if(!id) continue;
    delete p.equipped[slot];
    const item=equivalentArtifact(items.get(id)!);
    if(p.equipped[item.slot]) unequipped.push(item);
    else p.equipped[item.slot]=id;
  }
  p.items=p.items.map(item=>equivalentArtifact(item));
  if(p.backpack) p.backpack.recovery=p.backpack.recovery.map(entry=>
    entry.kind==='equipment'?{kind:'equipment',item:equivalentArtifact(entry.item)}:entry);
  const excess=Math.max(0,bagUsed(p)-bagCapacity(p));
  const moved=new Set(unequipped.slice(Math.max(0,unequipped.length-excess)).map(item=>item.id));
  if(moved.size){
    const bag=p.backpack??={tier:0,favorites:[],stackDates:{},recovery:[] as RecoveryEntry[]};
    bag.recovery.push(...p.items.filter(item=>moved.has(item.id)).map(item=>({kind:'equipment' as const,item})));
    p.items=p.items.filter(item=>!moved.has(item.id));
  }
  const [hp,mp]=stats(p,now);
  p.hp=Math.min(p.hp,hp);
  p.mp=Math.min(p.mp,mp);
  return {state:p,displaced:unequipped.length,toRecovery:moved.size};
}

export const equipmentBackupSchema=`CREATE TABLE IF NOT EXISTS tribo_equipment_backups (
  owner text NOT NULL,
  migration text NOT NULL,
  source_revision integer NOT NULL,
  saved_at bigint NOT NULL,
  preimage text NOT NULL,
  PRIMARY KEY (owner,migration,source_revision)
)`;

const applyRow=(row:Row)=>{
  const raw=typeof row.state==='string'?row.state:JSON.stringify(row.state);
  const current=typeof row.state==='string'?JSON.parse(row.state) as Player:row.state;
  const plan=planEquipmentCutover(current);
  return plan&&{raw,state:JSON.stringify(plan.state)};
};

function sqliteRows(db:DatabaseSync,owner?:string){
  return (owner===undefined?db.prepare('SELECT owner,revision,state FROM characters ORDER BY owner').all():
    db.prepare('SELECT owner,revision,state FROM characters WHERE owner=?').all(owner)) as unknown as Row[];
}

export async function cutoverLocalFile(db:DatabaseSync,owner?:string){
  if(!sqliteRows(db,owner).some(row=>needsEquipmentCutover(
    typeof row.state==='string'?JSON.parse(row.state) as Player:row.state))) return 0;
  const location=db.location();
  if(location){
    const destination=location+'.antes-equipamentos-'+randomUUID()+'.sqlite';
    closeSync(openSync(destination,'wx',0o600));
    try{await backup(db,destination);}
    catch(error){rmSync(destination,{force:true});throw error;}
  }
  return cutoverSQLite(db,owner);
}

export function cutoverSQLite(db:DatabaseSync,owner?:string){
  db.exec(equipmentBackupSchema);
  db.exec('BEGIN IMMEDIATE');
  let changed=0;
  try{
    const rows=sqliteRows(db,owner);
    const savePreimage=db.prepare('INSERT INTO tribo_equipment_backups(owner,migration,source_revision,saved_at,preimage) VALUES(?,?,?,?,?)');
    const update=db.prepare('UPDATE characters SET state=?,revision=revision+1 WHERE owner=? AND revision=?');
    for(const row of rows){
      const next=applyRow(row);
      if(!next) continue;
      savePreimage.run(row.owner,equipmentCutoverVersion,row.revision,Date.now(),next.raw);
      if(update.run(next.state,row.owner,row.revision).changes!==1) throw new EquipmentCutoverError('A revisão do personagem mudou.');
      changed++;
    }
    db.exec('COMMIT');
    return changed;
  }catch(error){db.exec('ROLLBACK');throw error;}
}

export async function cutoverPostgres(pool:Pool,allow:boolean,owner?:string){
  const db=await pool.connect();
  try{
    await db.query('BEGIN');
    // Startup is coordinated with the external database backup and a write freeze.
    const statement=`SELECT owner,revision,state FROM characters
      WHERE (
        EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(state->'items','[]')) i WHERE i->>'slot'=ANY($1))
        OR EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(state #> '{backpack,recovery}','[]')) i WHERE i->'item'->>'slot'=ANY($1))
        OR COALESCE(state->'equipped','{}') ?| $1
      )`;
    const rows=(await db.query<Row>(statement+(owner===undefined?'':' AND owner=$2')+' ORDER BY owner FOR UPDATE',
      owner===undefined?[retired]:[retired,owner])).rows;
    if(rows.length&&!allow) throw new EquipmentCutoverError('Faça o backup do banco e habilite TRIBO_EQUIPMENT_CUTOVER=1 na janela de migração.');
    if(rows.length){
      await db.query(equipmentBackupSchema+'; ALTER TABLE tribo_equipment_backups ENABLE ROW LEVEL SECURITY; REVOKE ALL ON tribo_equipment_backups FROM PUBLIC;');
    }
    let changed=0;
    for(const row of rows){
      const next=applyRow(row);
      if(!next) continue;
      await db.query('INSERT INTO tribo_equipment_backups(owner,migration,source_revision,saved_at,preimage) VALUES($1,$2,$3,$4,$5)',
        [row.owner,equipmentCutoverVersion,row.revision,Date.now(),next.raw]);
      const result=await db.query('UPDATE characters SET state=$1,revision=revision+1 WHERE owner=$2 AND revision=$3',
        [next.state,row.owner,row.revision]);
      if(result.rowCount!==1) throw new EquipmentCutoverError('A revisão do personagem mudou.');
      changed++;
    }
    await db.query('COMMIT');
    return changed;
  }catch(error){await db.query('ROLLBACK');throw error;}
  finally{db.release();}
}
