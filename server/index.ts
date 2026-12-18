import {cutoverPostgres,cutoverLocalFile,EquipmentCutoverError,needsEquipmentCutover} from './equipment-cutover.js';
import {fusionEnabled,fusionReplay,parseFusionRequest} from './artifact-fusion.js';
import type {FusionRequest} from '../shared/artifact-fusion.js';
import {advanceWalking,applyTimedAction} from './walking.js';
import {syncPortals} from '../shared/portals.js';
import {tutorialProgress} from '../shared/tutorial.js';
import {syncMissionDay} from '../shared/missions.js';
import {migrateFury} from '../shared/game.js';
import {migrateSupplyEffects} from './consumables.js';
import 'dotenv/config';
import {createSocial} from './social.js';
import {SocialConflict,type Save} from './social-store.js';
import express from 'express';
import {createHash,randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {mkdirSync, readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createClient} from '@supabase/supabase-js';
import pg from 'pg';
import {classes, type Class, type Player} from '../shared/game.js';
import {inventoryState} from './inventory.js';
import {migrateLearnedSkills} from '../shared/skills.js';
import {insist, migratePlayerMap, newPlayer} from './rules.js';
import {festival} from './journey.js';
import {readSupabasePublicKey,supabaseAuthFailure} from './supabase-auth.js';
import application from '../package.json' with {type:'json'};

const {SUPABASE_URL,DATABASE_URL}=process.env;
const SUPABASE_PUBLIC_KEY=readSupabasePublicKey(process.env.SUPABASE_PUBLIC_KEY);
const online=Boolean(SUPABASE_URL&&SUPABASE_PUBLIC_KEY&&DATABASE_URL);
if(!online && (SUPABASE_URL||SUPABASE_PUBLIC_KEY||DATABASE_URL)) throw new Error('Configure as três variáveis do Supabase ou remova todas para iniciar o modo local.');
const multiplayer=online||process.env.TRIBO_MULTIPLAYER==='1';
const postgres=online?new pg.Pool({connectionString:DATABASE_URL}):null;
const authClient=()=>createClient(SUPABASE_URL!,SUPABASE_PUBLIC_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
let sqlite:DatabaseSync|undefined;
if(postgres){
  await postgres.query(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
}else{
  const file=resolve(process.env.TRIBO_DB||'data/tribo.sqlite');
  mkdirSync(dirname(file),{recursive:true});
  sqlite=new DatabaseSync(file);
  sqlite.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS accounts (owner TEXT PRIMARY KEY,email TEXT UNIQUE,salt TEXT,hash TEXT);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY,owner TEXT,expires INTEGER);
    CREATE TABLE IF NOT EXISTS characters (owner TEXT PRIMARY KEY,revision INTEGER NOT NULL DEFAULT 0,state TEXT NOT NULL);
  `);
}
const allowCutover=process.env.TRIBO_EQUIPMENT_CUTOVER==='1';
if(postgres) await cutoverPostgres(postgres,allowCutover);
else await cutoverLocalFile(sqlite!);
function hydrate(save:Save){
  if(needsEquipmentCutover(save.state)) throw new EquipmentCutoverError('Equipamento legado aguardando migração.');
  migratePlayerMap(save.state);
  syncPortals(save.state);
  migrateFury(save.state);
  migrateLearnedSkills(save.state);
  migrateSupplyEffects(save.state);
  inventoryState(save.state);
  syncMissionDay(save.state,Date.now());
  return save;
}
const social=multiplayer?await createSocial(postgres,sqlite,hydrate):undefined;
async function load(owner:string):Promise<Save|null>{
  const save=postgres?(await postgres.query<Save>('SELECT revision,state FROM characters WHERE owner=$1',[owner])).rows[0]:
    (()=>{const row=sqlite!.prepare('SELECT revision,state FROM characters WHERE owner=?').get(owner);
      return row?{revision:Number(row.revision),state:JSON.parse(String(row.state)) as Player}:null;
    })();
  if(!save) return null;
  if(needsEquipmentCutover(save.state)){
    if(postgres) await cutoverPostgres(postgres,allowCutover,owner);
    else await cutoverLocalFile(sqlite!,owner);
    return load(owner);
  }
  return hydrate(save);
}
const tokenHash=(token:string)=>createHash('sha256').update(token).digest('hex');
const passwordProof=promisify(scrypt);
const internalError=(error:unknown)=>error instanceof TypeError||error instanceof RangeError||
  (error instanceof Error&&'code' in error);
const api=express();
api.disable('x-powered-by');
api.use('/api',(_req,res,next)=>{
  res.set('Cache-Control','no-store');
  next();
});
api.use((_req,res,next)=>{
  res.set('X-Content-Type-Options','nosniff');
  res.set('Referrer-Policy','same-origin');
  next();
});
api.use(express.json({limit:'8kb'}));
api.get('/api/config',(_req,res)=>{res.json({online,multiplayer,festival,artifactFusion:fusionEnabled(),game:'tribo',version:application.version,windows:process.env.TRIBO_WINDOWS==='1',windowsBuild:process.env.TRIBO_WINDOWS_BUILD});});
const attempts=new Map<string,{count:number;until:number}>();
const cleanup=setInterval(()=>{
  for(const [ip,entry] of attempts) if(entry.until<Date.now()) attempts.delete(ip);
  sqlite?.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
},60_000);
cleanup.unref();

api.post('/api/auth/:mode',async(req,res)=>{
  const key=req.ip??'local';
  const stamp=Date.now();
  const limit=attempts.get(key);
  const entry=limit&&limit.until>stamp?limit:{count:0,until:stamp+60_000};
  attempts.set(key,entry);
  if(++entry.count>15){res.status(429).json({error:'Aguarde um minuto para tentar de novo.'});return;}
  const mode=req.params.mode;
  const email=typeof req.body?.email==='string'?req.body.email.trim().toLowerCase():'';
  const password=req.body?.password;
  if(!['register','login'].includes(mode)||email.length>254||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<8||password.length>128){
    res.status(400).json({error:'Informe um e-mail válido e uma senha de 8 a 128 caracteres.'});return;
  }
  if(online){
    const auth=authClient();
    const response=mode==='register'?await auth.auth.signUp({email,password}):await auth.auth.signInWithPassword({email,password});
    if(response.error){
      const failure=supabaseAuthFailure(response.error);
      if(failure.issue) console.warn('Falha na autenticação Supabase:',failure.issue);
      res.status(failure.status).json({error:failure.error});
      return;
    }
    res.json({token:response.data.session?.access_token,message:'Confirme seu e-mail e entre com sua senha.'});
    return;
  }
  const db=sqlite!;
  let owner:string;
  if(mode==='register'){
    const salt=randomBytes(16).toString('hex');
    const hash=(await passwordProof(password,salt,64) as Buffer).toString('hex');
    owner=randomBytes(16).toString('hex');
    const added=db.prepare('INSERT OR IGNORE INTO accounts VALUES(?,?,?,?)').run(owner,email,salt,hash);
    if(!added.changes){res.status(409).json({error:'Já existe uma conta com este e-mail.'});return;}
  }else{
    const account=db.prepare('SELECT owner,salt,hash FROM accounts WHERE email=?').get(email);
    const proof=await passwordProof(password,String(account?.salt??'fallback'),64) as Buffer;
    if(!account||!timingSafeEqual(proof,Buffer.from(String(account.hash),'hex'))){
      res.status(401).json({error:'E-mail ou senha inválidos.'});return;
    }
    owner=String(account.owner);
  }
  const token=randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(tokenHash(token),owner,Date.now()+7*86400_000);
  res.json({token});
});
api.use('/api/player',async(req,res,next)=>{
  const token=req.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if(token){
    if(online){
      const response=await authClient().auth.getUser(token);
      res.locals.owner=response.data.user?.id;
    }else{
      res.locals.owner=sqlite!.prepare('SELECT owner FROM sessions WHERE token=? AND expires>?').get(tokenHash(token),Date.now())?.owner;
    }
  }
  if(!res.locals.owner){res.status(401).json({error:'Entre novamente para continuar.'});return;}
  next();
});
api.get('/api/player',async(_req,res)=>{
  const save=await load(res.locals.owner);
  const now=Date.now();
  const result=save?advanceWalking(save.state,now):undefined;
  res.json({save,result:result?{...result,path:[]}:undefined,serverNow:now});
});
api.get('/api/player/nearby',async(_req,res)=>{
  res.json({players:social?await social.nearby(res.locals.owner):[]});
});
api.get('/api/player/multiplayer',async(req,res)=>{
  if(!social){res.status(503).json({error:'Conecte-se a um servidor multiplayer para usar este menu.'});return;}
  try{
    res.json({social:await social.read(res.locals.owner,req.query),serverNow:Date.now()});
  }catch(error){if(internalError(error)) throw error;res.status(400).json({error:(error as Error).message});}
});
api.post('/api/player/multiplayer',async(req,res)=>{
  if(!social){res.status(503).json({error:'Conecte-se a um servidor multiplayer para usar este menu.'});return;}
  if(!req.body||typeof req.body!=='object'){res.status(400).json({error:'Operação inválida.'});return;}
  try{
    res.json({social:await social.action(res.locals.owner,req.body),serverNow:Date.now()});
  }catch(error){
    if(internalError(error)) throw error;
    res.status(error instanceof SocialConflict?409:400).json({error:(error as Error).message});
  }
});
api.delete('/api/player/session',async(req,res)=>{
  social?.disconnect(res.locals.owner);
  const token=req.get('authorization')!.slice(7);
  if(sqlite) sqlite.prepare('DELETE FROM sessions WHERE token=?').run(tokenHash(token));
  if(online) await authClient().auth.admin.signOut(token,'local');
  res.json({});
});
api.post('/api/player',async(req,res)=>{
  const {name,class:job,female}=req.body??{};
  if(typeof name!=='string'||name.trim().length<2||name.trim().length>22||typeof job!=='string'||!Object.hasOwn(classes,job)||typeof female!=='boolean'){
    res.status(400).json({error:'Escolha um personagem e um nome de 2 a 22 caracteres.'});return;
  }
  const owner=res.locals.owner;
  const player=newPlayer(name.trim(),job as Class,female);
  player.tutorial=tutorialProgress('offered');
  syncMissionDay(player,Date.now());
  const raw=JSON.stringify(player);
  const inserted=postgres?
    (await postgres.query('INSERT INTO characters(owner,state) VALUES($1,$2) ON CONFLICT DO NOTHING',[owner,raw])).rowCount:
    sqlite!.prepare('INSERT OR IGNORE INTO characters(owner,state) VALUES(?,?)').run(owner,raw).changes;
  if(!inserted){res.status(409).json({error:'A conta já tem um personagem.'});return;}
  res.json({save:{revision:0,state:player},serverNow:Date.now()});
});
api.post('/api/player/action',async(req,res)=>{
  const owner=res.locals.owner;
  const save=await load(owner);
  let fusionRequest:FusionRequest|undefined;
  if(req.body?.action==='fuseArtifacts'){
    try{fusionRequest=parseFusionRequest(req.body);}
    catch(error){res.status(400).json({error:(error as Error).message});return;}
  }
  const replay=(current:Save|null)=>{
    const previous=fusionRequest&&current&&fusionReplay(current.state,fusionRequest);
    if(!previous) return false;
    if(previous.same){
      res.json({save:current,result:{path:[],events:[],outcome:'',feedback:[],fusion:previous.receipt},serverNow:Date.now()});
    }else res.status(409).json({error:'Identificador já utilizado em outra fusão.',save:current});
    return true;
  };
  if(replay(save)) return;
  if(!save||!req.body||req.body.revision!==save.revision){res.status(409).json({error:'O progresso mudou. Atualizando personagem.',save});return;}
  let result;
  try{
    insist(typeof req.body.action==='string','Ação inválida.');
    insist(!save.state.multiplayerMatch,'Controle esta batalha pelo multiplayer.');
    if(save.state.dungeon?.run?.teamInstance){
      insist(req.body.action!=='expeditionFight','Confirme esta batalha com a sua equipe.');
    }
    result=applyTimedAction(save.state,req.body);
  }catch(error){if(internalError(error)) throw error;res.status(400).json({error:(error as Error).message});return;}
  const raw=JSON.stringify(save.state);
  const updated=postgres?
    (await postgres.query('UPDATE characters SET state=$1,revision=revision+1 WHERE owner=$2 AND revision=$3',[raw,owner,save.revision])).rowCount:
    sqlite!.prepare('UPDATE characters SET state=?,revision=revision+1 WHERE owner=? AND revision=?').run(raw,owner,save.revision).changes;
  if(!updated){
    const current=await load(owner);
    if(!replay(current)) res.status(409).json({error:'O progresso mudou. Atualizando personagem.',save:current});
    return;
  }
  res.json({save:{revision:save.revision+1,state:save.state},result,serverNow:Date.now()});
});
api.use('/api',(_req,res)=>{res.status(404).json({error:'Rota inexistente.'});});
api.use(express.static(resolve('dist')));
const handleError:express.ErrorRequestHandler=(error,_req,res,_next)=>{
  if(error.status===400||error.status===413){
    res.status(error.status).json({error:'Corpo da requisição inválido.'});
    return;
  }
  console.error('Falha no servidor:',error.name??'Erro',typeof error.code==='string'?error.code:'');
  res.status(500).json({error:'O servidor encontrou um erro. Tente novamente.'});
};
api.use(handleError);
api.listen(Number(process.env.PORT||3001),process.env.TRIBO_HOST||'127.0.0.1',error=>{
  if(error){
    console.error('Não foi possível iniciar TRIBO:',error.message);
    process.exitCode=1;
    postgres?.end();
    return;
  }
  console.log(online?'TRIBO · Supabase':'TRIBO · desenvolvimento local (SQLite)');
});
