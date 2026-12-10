import {challenges,legacyBossKey} from '../shared/challenges.js';
import {regions} from '../shared/regions.js';
import {readFileSync} from 'node:fs';
import type {DatabaseSync} from 'node:sqlite';
import type {Pool,PoolClient} from 'pg';
import type {Player} from '../shared/game.js';
import type {RankCategory,RankRow} from '../shared/social.js';
import {multiplayer} from '../shared/social.js';

export type Save={revision:number;state:Player};
export type SocialTransaction<State>={
  state:State;
  get:(id:string)=>Promise<Save|null>;
  write:(id:string,save:Save)=>void;
};

export class SocialConflict extends Error{
  constructor(){super('O progresso mudou. Consulte a sessão e tente novamente.');}
}

export async function socialStore<State>(pg:Pool|null,sqlite:DatabaseSync|undefined,hydrate:(save:Save)=>Save,init:(raw:object)=>State){
  const migration=readFileSync(new URL('./migrations/020-multiplayer.sql',import.meta.url),'utf8');
  if(pg) await pg.query(migration+'\nALTER TABLE tribo_multiplayer ENABLE ROW LEVEL SECURITY; REVOKE ALL ON tribo_multiplayer FROM PUBLIC;');
  else sqlite!.exec(migration);
  const read=async(client?:PoolClient,lock=false)=>{
    const sql='SELECT revision,state FROM tribo_multiplayer WHERE singleton=1';
    const row=client?(await client.query(sql+(lock?' FOR UPDATE':''))).rows[0]:
      pg?(await pg.query(sql)).rows[0]:sqlite!.prepare(sql).get()!;
    return {revision:Number(row.revision),state:init(JSON.parse(String(row.state)))};
  };
  let lane=Promise.resolve();
  async function transaction<T>(op:(transaction:SocialTransaction<State>)=>Promise<T>,mutate=false):Promise<T>{
    const client=pg&&mutate?await pg.connect():undefined;
    const readCharacter=async(id:string):Promise<Save|null>=>{
      const select='SELECT revision,state FROM characters WHERE owner=';
      const row=client?(await client.query(select+'$1',[id])).rows[0]:
        pg?(await pg.query(select+'$1',[id])).rows[0]:sqlite!.prepare(select+'?').get(id);
      if(!row) return null;
      return hydrate({revision:Number(row.revision),state:typeof row.state==='string'?JSON.parse(row.state):row.state});
    };
    const pending=new Map<string,Save>();
    const memo=new Map<string,Promise<Save|null>>();
    let sqliteTransaction=false;
    try{
      if(client) await client.query('BEGIN');
      const snapshot=await read(client,mutate);
      const result=await op({
        state:snapshot.state,
        get:id=>{
          if(!memo.has(id)) memo.set(id,readCharacter(id));
          return memo.get(id)!;
        },
        write:(id,save)=>pending.set(id,save),
      });
      if(!mutate) return result;
      const state=JSON.stringify(snapshot.state);
      if(client){
        for(const [id,{revision,state:save}] of pending){
          const updated=await client.query('UPDATE characters SET state=$1,revision=revision+1 WHERE owner=$2 AND revision=$3',
            [JSON.stringify(save),id,revision]);
          if(updated.rowCount!==1) throw new SocialConflict();
        }
        await client.query('UPDATE tribo_multiplayer SET state=$1,revision=revision+1 WHERE singleton=1',[state]);
        await client.query('COMMIT');
      }else{
        const db=sqlite!;
        db.exec('BEGIN IMMEDIATE');
        sqliteTransaction=true;
        const updated=db.prepare('UPDATE tribo_multiplayer SET state=?,revision=revision+1 WHERE singleton=1 AND revision=?').run(state,snapshot.revision);
        if(updated.changes!==1) throw new SocialConflict();
        for(const [id,save] of pending){
          const updated=db.prepare('UPDATE characters SET state=?,revision=revision+1 WHERE owner=? AND revision=?')
            .run(JSON.stringify(save.state),id,save.revision);
          if(updated.changes!==1) throw new SocialConflict();
        }
        db.exec('COMMIT');
        sqliteTransaction=false;
      }
      for(const save of pending.values()) save.revision++;
      return result;
    }catch(error){
      if(client) await client.query('ROLLBACK');
      if(sqliteTransaction) sqlite!.exec('ROLLBACK');
      throw error;
    }finally{client?.release();}
  }
  function update<T>(op:(transaction:SocialTransaction<State>)=>Promise<T>){
    const pending=lane.then(()=>transaction(op,true));
    lane=pending.then(()=>{},()=>{});
    return pending;
  }
  async function find(name:string){
    const text=pg?"SELECT owner FROM characters WHERE strpos(lower(state->>'name'),lower($1))>0 ORDER BY state->>'name',owner LIMIT 20":
      "SELECT owner FROM characters WHERE instr(lower(json_extract(state,'$.name')),lower(?))>0 ORDER BY json_extract(state,'$.name'),owner LIMIT 20";
    const rows=pg?(await pg.query(text,[name])).rows:sqlite!.prepare(text).all(name);
    return rows.map(row=>String(row.owner));
  }
  const bossKeys=[legacyBossKey(),...regions.map(region=>legacyBossKey(region.id)),
    ...challenges.filter(entry=>entry.category==='boss').map(entry=>entry.id)].map(id=>"'"+id+"'").join(',');
  async function ranking(category:RankCategory,offset:number,self:string):Promise<{rows:RankRow[];self?:RankRow;more:boolean}>{
    const json=(key:string)=>pg?"state->>'"+key+"'":"json_extract(state,'$."+key+"')";
    const rankValue=category==='level'?`CAST(${json('level')} AS integer)`:
      category==='pvp'?`COALESCE(CAST(${json('arenaRating')} AS integer),${multiplayer.startRating})`:
      category==='bosses'?(pg?`(SELECT count(*) FROM jsonb_each(COALESCE(state->'challengeLog','{}'::jsonb)) WHERE (value->>'wins')::integer>0 AND key IN (${bossKeys}))`:
        `(SELECT count(*) FROM json_each(json_extract(state,'$.challengeLog')) WHERE json_extract(value,'$.wins')>0 AND key IN (${bossKeys}))`):
      pg?"(SELECT COALESCE(sum((value->>'completions')::integer),0) FROM jsonb_each(COALESCE(state->'dungeonLog','{}'::jsonb)))":
        "(SELECT COALESCE(sum(json_extract(value,'$.completions')),0) FROM json_each(json_extract(state,'$.dungeonLog')))";
    const query=`WITH scores AS (
      SELECT owner AS id,${json('name')} AS name,${json('class')} AS class,${json('female')} AS female,
        CAST(${json('level')} AS integer) AS level,${rankValue} AS value FROM characters
    ), ranks AS (
      SELECT *,row_number() OVER (ORDER BY value DESC, level DESC, name, id) AS position FROM scores
    ) SELECT * FROM ranks WHERE (position>${pg?'$1':'?'} AND position<=${pg?'$2':'?'}) OR id=${pg?'$3':'?'} ORDER BY position`;
    const params=[offset,offset+multiplayer.pageSize+1,self] as const;
    const result=pg?(await pg.query(query,[...params])).rows:sqlite!.prepare(query).all(...params);
    const rows:RankRow[]=result.map(({id,name,class:role,level,value,position,female})=>
      ({id,name,class:role,level:Number(level),value:Number(value),position:Number(position),female:female==='true'||female===1}));
    return {rows:rows.filter(row=>row.position>offset&&row.position<=offset+multiplayer.pageSize),
      self:rows.find(row=>row.id===self),more:rows.some(row=>row.position===offset+multiplayer.pageSize+1)};
  }
  return {read:<T>(op:(transaction:SocialTransaction<State>)=>Promise<T>)=>transaction(op),update,find,ranking};
}
