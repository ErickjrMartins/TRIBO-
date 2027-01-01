import {spawn} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as pause} from 'node:timers/promises';
import {battleEncounter,encounterParty,spawns,stats,type BattleEnemy} from '../shared/game.js';
import {skillsFor} from '../shared/skills.js';

const port=Number(process.env.TRIBO_MAGE_PREVIEW_PORT??45321);
if(!Number.isSafeInteger(port)||port<1024||port>65535) throw new Error('Porta de prévia inválida.');
if(!existsSync('dist/index.html')) throw new Error('Gere a build com npm run build.');
mkdirSync('data',{recursive:true});
const directory=mkdtempSync(resolve('data/mage-area-preview-'));
const file=resolve(directory,'preview.sqlite');
const base='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['--import','tsx','server/index.ts'],{stdio:['ignore','pipe','inherit'],env:{
  ...process.env,PORT:String(port),TRIBO_HOST:'127.0.0.1',TRIBO_DB:file,TRIBO_MULTIPLAYER:'0',
  SUPABASE_URL:'',SUPABASE_PUBLIC_KEY:'',DATABASE_URL:'',TRIBO_EQUIPMENT_CUTOVER:'0',
}});
const closed=new Promise<void>((done,reject)=>{
  server.once('error',reject);
  server.once('close',()=>done());
});
const ready=new Promise<boolean>(resolveReady=>{
  let pending='';
  server.stdout.setEncoding('utf8').on('data',(chunk:string)=>{
    process.stdout.write(chunk);
    pending+=chunk;
    if(pending.includes('TRIBO · desenvolvimento local (SQLite)')) resolveReady(true);
    pending=pending.slice(pending.lastIndexOf('\n')+1);
  });
});
for(const signal of ['SIGINT','SIGTERM'] as const) process.once(signal,()=>server.kill());
const password='Tribo-area-local-2026';
const party=spawns.findIndex(spawn=>!spawn.region&&spawn.groupSize===4);
const boss=spawns.findIndex(spawn=>spawn.challenge?.id==='dragao-glacial');
const kits=[
  {email:'mago@tribo.test',name:'Mago da prévia',female:false,spawn:party,skills:[8,9,10,7]},
  {email:'maga@tribo.test',name:'Maga da prévia',female:true,spawn:boss,skills:[11,7,9,10]},
] as const;

async function post(path:string,data:object,token?:string){
  const response=await fetch(base+'/api/'+path,{method:'POST',headers:{
    'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),
  },body:JSON.stringify(data)});
  if(!response.ok) throw new Error('Não foi possível preparar a conta de demonstração em '+path+'.');
  return response.json();
}

try{
  const started=await Promise.race([ready,closed.then(()=>false),pause(12_000,false,{ref:false})]);
  if(!started) throw new Error('O servidor da prévia não iniciou nesta porta.');
  const config=await fetch(base+'/api/config').then(response=>response.json());
  if(config.game!=='tribo'||config.online!==false) throw new Error('A prévia exige o servidor local do TRIBO.');
  for(const kit of kits){
    const {token}=await post('auth/register',{email:kit.email,password});
    const {save:{state}}=await post('player',{name:kit.name,class:'mago',female:kit.female},token);
    state.level=50;
    [state.hp,state.mp]=stats(state);
    state.learnedSkills=skillsFor.mago.filter(skill=>skill.area).map(skill=>skill.id);
    state.activeSkills=kit.skills.map(index=>skillsFor.mago[index].id);
    state.fury=100;
    const opponents:BattleEnemy[]=encounterParty(kit.spawn).map(spawn=>{
      const foe:BattleEnemy={spawn,hp:0,poison:0};
      foe.hp=kit.female?battleEncounter(foe).hp:900;
      return foe;
    });
    const [leader,...companions]=opponents;
    state.battle={...leader,companions};
    const db=new DatabaseSync(file);
    try{
      db.prepare('UPDATE characters SET state=?, revision=revision+1 WHERE owner=(SELECT owner FROM accounts WHERE email=?)')
        .run(JSON.stringify(state),kit.email);
    }finally{db.close();}
  }
  console.log('\nPrévia das magias de área em '+base);
  console.log('mago@tribo.test — formação de quatro · maga@tribo.test — Dragão Glacial');
  console.log('Senha local das duas contas: '+password);
  console.log('O banco temporário será apagado ao encerrar a prévia com Ctrl+C.\n');
  await closed;
}finally{
  if(server.exitCode===null&&!server.signalCode) server.kill();
  try{await closed;}
  finally{rmSync(directory,{recursive:true,force:true});}
}
