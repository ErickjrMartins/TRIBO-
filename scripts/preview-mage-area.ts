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
import {weaponCatalog} from '../shared/weapons.js';
import {skillsFor} from '../shared/skills.js';

const warrior=process.argv.includes('guerreiro');
const archer=process.argv.includes('arqueiro');
const role=warrior?'guerreiro':archer?'arqueiro':'mago';
const label=warrior?'Guerreiro e da Guerreira':archer?'Arqueiro e da Arqueira':'Mago e da Maga';
const port=Number(warrior?process.env.TRIBO_WARRIOR_PREVIEW_PORT??45326:
  archer?process.env.TRIBO_ARCHER_PREVIEW_PORT??45327:process.env.TRIBO_MAGE_PREVIEW_PORT??45323);
if(!Number.isSafeInteger(port)||port<1024||port>65535) throw new Error('Porta de prévia inválida.');
if(!existsSync('dist/index.html')) throw new Error('Gere a build com npm run build.');
const reservation=reservePort().listen(0,'127.0.0.1');
await once(reservation,'listening');
const gamePort=(reservation.address() as {port:number}).port;
await new Promise<void>(resolve=>reservation.close(()=>resolve()));
mkdirSync('data',{recursive:true});
const directory=mkdtempSync(resolve('data/'+role+'-preview-'));
const file=resolve(directory,'preview.sqlite');
const base='http://127.0.0.1:'+port;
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
encounters.push(encounters[1]);
const loadouts=warrior?[[0,2,3,4],[1,5,6,7]]:archer?[[0,1,2,5],[3,4,6,7]]:[[0,5,7,11],[8,9,10,7],[11,5,0,10],[1,3,4,6]];
const kits=(warrior?['Guerreiro','Guerreira']:archer?['Arqueiro','Arqueira']:['Mago','Maga']).map((name,index)=>({
  email:name.toLowerCase()+'@tribo.test',name:name+' da prévia',female:index===1,
}));
const availableStaffs=warrior?weaponCatalog.filter(weapon=>weapon.gear.class==='guerreiro'&&weapon.type!=='shield'):
  archer?weaponCatalog.filter(weapon=>weapon.gear.class==='arqueiro'):[...staffs,...legendaryStaffs];
const shields=warrior?weaponCatalog.filter(weapon=>weapon.type==='shield'):[];

async function post(path:string,data:object,token?:string){
  const response=await fetch(backend+'/api/'+path,{method:'POST',headers:{
    'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),
  },body:JSON.stringify(data)});
  if(!response.ok) throw new Error('Não foi possível preparar a conta de demonstração em '+path+'.');
  return response.json();
}

const seeds=new Map<string,{player:Player;token:string}>();
function reset(email:string,encounter:number,loadout:number,staff:string,shield?:string,wounded=false){
  const state=structuredClone(seeds.get(email)!.player);
  const selected=availableStaffs.find(item=>item.gear.definition===staff);
  if(selected){
    const item={...selected.gear,id:randomUUID(),origin:'Prévia local'};
    state.items.push(item);
    state.equipped['Arma principal']=item.id;
  }
  if(warrior&&(shield==='none'||selected?.gear.twoHanded)) delete state.equipped['Mão secundária'];
  else if(warrior&&shield){
    const secondary=shields.find(item=>item.gear.definition===shield);
    if(secondary){
      const item={...secondary.gear,id:randomUUID(),origin:'Prévia local'};
      state.items.push(item);
      state.equipped['Mão secundária']=item.id;
    }
  }
  [state.hp,state.mp]=stats(state);
  if(wounded) state.hp=Math.ceil(state.hp/2);
  state.fury=100;
  state.activeSkills=loadouts[loadout].map(index=>skillsFor[role][index].id);
  const foes=encounterParty(encounters[encounter]).map(spawn=>{
    const foe:BattleEnemy={spawn,hp:0,poison:0};
    foe.hp=battleEncounter(foe).hp;
    return foe;
  });
  state.battle={...foes[0],companions:foes.slice(1)};
  if(encounter===3) state.battle.hp=1;
  const db=new DatabaseSync(file);
  try{
    db.prepare('UPDATE characters SET state=?, revision=revision+1 WHERE owner=(SELECT owner FROM accounts WHERE email=?)')
      .run(JSON.stringify(state),email);
  }finally{db.close();}
}

const panels=readFileSync(new URL('./preview-mage-area.html',import.meta.url),'utf8');
const gearOptions=(list:typeof weaponCatalog)=>list.map(({gear})=>
  `<option value="${gear.definition}">${gear.name}</option>`).join('');
const panel=warrior?panels
  .replace('Mago e da Maga',label).replace('>Mago<','>Guerreiro<').replace('>Maga<','>Guerreira<')
  .replace(/<select name="loadout">.*?<\/select>/s,`<select name="loadout">
    <option value="0">Poderoso, Escudo, Giratório e Sangrento</option>
    <option value="1">Corte Duplo, Fúria, Postura e Devastador</option>
  </select>`)
  .replace(/<label>Cajado.*?<\/label>/s,`<label>Arma<select name="staff">
    <option value="">Inicial</option>${gearOptions(availableStaffs)}</select></label>
    <label>Escudo<select name="shield"><option value="">Inicial</option><option value="none">Sem escudo</option>
    ${gearOptions(shields)}</select></label>`):archer?panels
  .replace('Mago e da Maga',label).replace('>Mago<','>Arqueiro<').replace('>Maga<','>Arqueira<')
  .replace(/<select name="loadout">.*?<\/select>/s,`<select name="loadout">
    <option value="0">Tiro Preciso, Tiro Duplo, Venenosa e Chuva de Flechas</option>
    <option value="1">Flamejante, Congelante, Perfurante e Disparo Fatal</option></select>`)
  .replace(/<label>Cajado.*?<\/label>/s,`<label>Arma<select name="staff">
    <option value="">Inicial</option>${gearOptions(availableStaffs)}</select></label>`):panels;
const gateway=createServer(async(incoming,outgoing)=>{
  if(incoming.url==='/laboratorio'&&incoming.method==='GET'){
    outgoing.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(panel);
    return;
  }
  if(incoming.url==='/__preview/reset'){
    if(incoming.method!=='POST'||incoming.headers.origin!==base&&incoming.headers.origin!=='http://localhost:'+port){
      outgoing.writeHead(403).end();return;
    }
    try{
      let raw='';
      for await(const chunk of incoming){
        raw+=chunk;
        if(raw.length>1024){outgoing.writeHead(413).end();return;}
      }
      const {hero,encounter,loadout,staff,shield,wounded=false}=JSON.parse(raw);
      const kit=kits[hero];
      if(!Number.isInteger(hero)||!Number.isInteger(encounter)||!Number.isInteger(loadout)||
        !kit||encounters[encounter]===undefined||!loadouts[loadout]||typeof wounded!=='boolean'||
        staff!==''&&!availableStaffs.some(item=>item.gear.definition===staff)||
        shield&&!warrior||shield&&shield!=='none'&&!shields.some(item=>item.gear.definition===shield)){
        outgoing.writeHead(400).end();return;
      }
      reset(kit.email,encounter,loadout,staff,shield,wounded);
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
    const {save:{state}}=await post('player',{name:kit.name,class:role,female:kit.female},token);
    state.level=50;
    state.learnedSkills=skillsFor[role].filter(skill=>skill.mode==='book').map(skill=>skill.id);
    seeds.set(kit.email,{player:state,token});
    reset(kit.email,index+1,role==='mago'?index+1:index,role==='mago'?index?'staff-glacial':'staff-ice':'');
  }
  gateway.listen(port,'127.0.0.1');
  await once(gateway,'listening');
  console.log('\nPrévia do '+label+' em '+base+'/laboratorio');
  console.log('Acesse a prévia pelo painel local. O painel recupera HP, mana e Fúria ao reiniciar a batalha.');
  console.log('O banco temporário será apagado ao encerrar a prévia com Ctrl+C.\n');
  await closed;
}finally{
  gateway.close();
  if(server.exitCode===null&&!server.signalCode) server.kill();
  try{await closed;}
  finally{rmSync(directory,{recursive:true,force:true});}
}
