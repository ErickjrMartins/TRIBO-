import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {createServer,request} from 'node:http';
import {createServer as reservePort} from 'node:net';
import {resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as pause} from 'node:timers/promises';
import {battleEncounter,encounterParty,spawns,stats,type BattleEnemy,type Player} from '../shared/game.js';
import {legendaryStaffs,staffs} from '../shared/shop.js';
import {skillsFor} from '../shared/skills.js';

const requestedPort=process.env.TRIBO_MAGE_PREVIEW_PORT;
const port=Number(requestedPort??45323);
if(!Number.isSafeInteger(port)||port<1024||port>65535) throw new Error('Porta de prévia inválida.');
if(!existsSync('dist/index.html')) throw new Error('Gere a build com npm run build.');
const reservation=reservePort().listen(0,'127.0.0.1');
await once(reservation,'listening');
const gamePort=(reservation.address() as {port:number}).port;
await new Promise<void>(resolve=>reservation.close(()=>resolve()));
mkdirSync('data',{recursive:true});
const directory=mkdtempSync(resolve('data/mage-area-preview-'));
const file=resolve(directory,'preview.sqlite');
let localOrigins:ReadonlySet<string>=new Set();
const backend='http://127.0.0.1:'+gamePort;
const server=spawn(process.execPath,['--import','tsx','server/index.ts'],{stdio:['ignore','pipe','inherit'],env:{
  ...process.env,PORT:String(gamePort),TRIBO_HOST:'127.0.0.1',TRIBO_DB:file,TRIBO_MULTIPLAYER:'0',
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
const password='Tribo-area-local-2026';
const encounters=[
  spawns.findIndex(spawn=>!spawn.pack&&spawn.region==='gelo'&&!spawn.dungeonOnly),
  spawns.findIndex(spawn=>spawn.region==='gelo'&&spawn.groupSize===4),
  spawns.findIndex(spawn=>spawn.challenge?.id==='dragao-glacial'),
];
const loadouts=[[0,5,7,11],[8,9,10,7],[11,5,0,10]];
const kits=[
  {email:'mago@tribo.test',name:'Mago da prévia',female:false},
  {email:'maga@tribo.test',name:'Maga da prévia',female:true},
] as const;
const availableStaffs=[...staffs,...legendaryStaffs];

async function post(path:string,data:object,token?:string){
  const response=await fetch(backend+'/api/'+path,{method:'POST',headers:{
    'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),
  },body:JSON.stringify(data)});
  if(!response.ok) throw new Error('Não foi possível preparar a conta de demonstração em '+path+'.');
  return response.json();
}

const seeds=new Map<string,{player:Player;token:string}>();
function reset(email:string,encounter:number,loadout:number,staff:string){
  const state=structuredClone(seeds.get(email)!.player);
  const selected=availableStaffs.find(item=>item.gear.definition===staff);
  if(selected){
    const item={...selected.gear,id:randomUUID(),origin:'Prévia local'};
    state.items.push(item);
    state.equipped['Arma principal']=item.id;
  }
  [state.hp,state.mp]=stats(state);
  state.fury=100;
  state.activeSkills=loadouts[loadout].map(index=>skillsFor.mago[index].id);
  const foes=encounterParty(encounters[encounter]).map(spawn=>{
    const foe:BattleEnemy={spawn,hp:0,poison:0};
    foe.hp=battleEncounter(foe).hp;
    return foe;
  });
  state.battle={...foes[0],companions:foes.slice(1)};
  const db=new DatabaseSync(file);
  try{
    db.prepare('UPDATE characters SET state=?, revision=revision+1 WHERE owner=(SELECT owner FROM accounts WHERE email=?)')
      .run(JSON.stringify(state),email);
  }finally{db.close();}
}

const panel=readFileSync(new URL('./preview-mage-area.html',import.meta.url));
const gateway=createServer(async(incoming,outgoing)=>{
  const path=incoming.url?.split('?',1)[0];
  if(path==='/laboratorio'&&incoming.method==='GET'){
    outgoing.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(panel);
    return;
  }
  if(path==='/__preview/reset'){
    const origin=incoming.headers.origin;
    if(incoming.method!=='POST'||!origin||!localOrigins.has(origin)){
      outgoing.writeHead(403).end();return;
    }
    try{
      let raw='';
      for await(const chunk of incoming){
        raw+=chunk;
        if(raw.length>1024){outgoing.writeHead(413).end();return;}
      }
      const {hero,encounter,loadout,staff}=JSON.parse(raw);
      const kit=kits[hero];
      if(!Number.isInteger(hero)||!Number.isInteger(encounter)||!Number.isInteger(loadout)||
        !kit||encounters[encounter]===undefined||!loadouts[loadout]||
        staff!==''&&!availableStaffs.some(item=>item.gear.definition===staff)){
        outgoing.writeHead(400).end();return;
      }
      reset(kit.email,encounter,loadout,staff);
      const {token}=seeds.get(kit.email)!;
      outgoing.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({token}));
    }catch{
      outgoing.writeHead(500).end();
    }
    return;
  }
  const upstream=request({host:'127.0.0.1',port:gamePort,path:incoming.url,method:incoming.method,headers:incoming.headers},response=>{
    outgoing.writeHead(response.statusCode??502,response.headers);
    response.pipe(outgoing);
  });
  upstream.on('error',()=>outgoing.writeHead(502).end());
  incoming.pipe(upstream);
});
for(const signal of ['SIGINT','SIGTERM'] as const) process.once(signal,()=>server.kill());

try{
  const started=await Promise.race([ready,closed.then(()=>false),pause(12_000,false,{ref:false})]);
  if(!started) throw new Error('O servidor da prévia não iniciou nesta porta.');
  const config=await fetch(backend+'/api/config').then(response=>response.json());
  if(config.game!=='tribo'||config.online!==false) throw new Error('A prévia exige o servidor local do TRIBO.');
  for(const [index,kit] of kits.entries()){
    const {token}=await post('auth/register',{email:kit.email,password});
    const {save:{state}}=await post('player',{name:kit.name,class:'mago',female:kit.female},token);
    state.level=50;
    state.learnedSkills=skillsFor.mago.filter(skill=>skill.mode==='book').map(skill=>skill.id);
    seeds.set(kit.email,{player:state,token});
    reset(kit.email,index+1,index+1,index?'staff-glacial':'staff-ice');
  }
  async function listen(preferred:number){
    gateway.listen(preferred,'127.0.0.1');
    await once(gateway,'listening');
  }
  try{
    await listen(port);
  }catch(error){
    if(requestedPort!==undefined||(error as NodeJS.ErrnoException).code!=='EADDRINUSE') throw error;
    await listen(0);
  }
  const actualPort=(gateway.address() as {port:number}).port;
  const base='http://127.0.0.1:'+actualPort;
  localOrigins=new Set([base,'http://localhost:'+actualPort]);
  const preview=base+'/laboratorio';
  console.log('\nPrévia do Mago e da Maga em '+preview);
  if(process.platform==='win32'&&process.env.TRIBO_MAGE_PREVIEW_OPEN_BROWSER==='1'){
    const browser=spawn('rundll32.exe',['url.dll,FileProtocolHandler',preview],{stdio:'ignore',windowsHide:true});
    browser.on('error',()=>console.warn('Abra a prévia no navegador em '+preview));
    browser.unref();
  }
  console.log('Acesse a prévia pelo painel local. O painel recupera HP, mana e Fúria ao reiniciar a batalha.');
  console.log('O banco temporário será apagado ao encerrar a prévia com Ctrl+C.\n');
  await closed;
}finally{
  gateway.close();
  if(server.exitCode===null&&!server.signalCode) server.kill();
  try{await closed;}
  finally{rmSync(directory,{recursive:true,force:true});}
}
