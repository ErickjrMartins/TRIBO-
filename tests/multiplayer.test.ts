import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as sleep} from 'node:timers/promises';
import test,{type TestContext} from 'node:test';
import {encounter,encounterParty,home,spawns,stats,type Class,type Player,type Point} from '../shared/game.js';
import {dungeonInfo,roomPoints} from '../shared/dungeons.js';
import {arrival,regions,worldPortal} from '../shared/regions.js';
import {multiplayer,type SocialView} from '../shared/social.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {movement} from '../shared/movement.js';
import {skillDefinition} from '../shared/skills.js';

type Session={email:string;token:string;id:string};
type Response={status:number;body:any};
async function start(t:TestContext,conditions:Record<string,string>={}){
  const root=await mkdtemp(join(tmpdir(),'tribo20-'));
  const reservation=createServer();
  reservation.listen(0,'127.0.0.1');
  await once(reservation,'listening');
  const port=(reservation.address() as {port:number}).port;
  await new Promise<void>(resolve=>reservation.close(()=>resolve()));
  const database=join(root,'social.sqlite');
  const env={...process.env,PORT:String(port),TRIBO_HOST:'127.0.0.1',TRIBO_DB:database,TRIBO_MULTIPLAYER:'1',
    SUPABASE_URL:'',SUPABASE_PUBLIC_KEY:'',DATABASE_URL:'',...conditions};
  const child=spawn(process.execPath,['--import','tsx','server/index.ts'],{env,stdio:['ignore','pipe','inherit']});
  t.after(async()=>{
    if(child.exitCode===null&&child.signalCode===null){child.kill();await once(child,'exit');}
    await rm(root,{recursive:true,force:true});
  });
  const call=async(path:string,session?:Session,data?:object,method=data?'POST':'GET'):Promise<Response>=>{
    const response=await fetch('http://127.0.0.1:'+port+'/api'+path,{
      method,headers:{'content-type':'application/json',...(session?{authorization:'Bearer '+session.token}:{})},
      body:data?JSON.stringify(data):undefined,
    });
    return {status:response.status,body:await response.json()};
  };
  let active=false;
  for(let i=0;i<80&&!active;i++){
    await sleep(100);
    try{active=(await call('/config')).body.multiplayer===true;}catch{}
  }
  assert.ok(active,'Servidor de teste pronto.');
  const register=async(name:string,role:Class):Promise<Session>=>{
    const email=name.toLowerCase()+'@tribo.test';
    const auth=await call('/auth/register',undefined,{email,password:'Senha-local-tribo-20'});
    assert.equal(auth.status,200);
    const session={email,token:auth.body.token,id:''};
    assert.equal((await call('/player',session,{name,class:role,female:false})).status,200);
    session.id=(await view(session)).self;
    return session;
  };
  const get=async(session:Session)=>(await call('/player',session)).body.save as {revision:number;state:Player};
  const endpoint='/player/multiplayer';
  const view=async(session:Session):Promise<SocialView>=>{
    const result=await call(endpoint,session);
    assert.equal(result.status,200,JSON.stringify(result.body));
    return result.body.social;
  };
  const action=async(session:Session,op:string,data:object={},status=200)=>{
    const result=await call(endpoint,session,{op,...data});
    assert.equal(result.status,status,JSON.stringify({op,...result.body}));
    return result.body.social as SocialView;
  };
  const chat=(session:Session,channel:string,target='')=>
    call(endpoint+'?kind=chat&channel='+channel+'&target='+target,session);
  const update=(session:Session,edit:(p:Player)=>void)=>{
    const db=new DatabaseSync(database);
    try{
      const row=db.prepare('SELECT state FROM characters WHERE owner=?').get(session.id)!;
      const state=JSON.parse(String(row.state)) as Player;
      edit(state);
      db.prepare('UPDATE characters SET state=?,revision=revision+1 WHERE owner=?').run(JSON.stringify(state),session.id);
    }finally{db.close();}
  };
  const place=(session:Session,pos:Point,level=22)=>update(session,p=>{p.pos={...pos};p.level=level;[p.hp,p.mp]=stats(p);});
  const solo=async(session:Session,action:string,data:object={})=>{
    const {revision}=await get(session);
    return call('/player/action',session,{action,revision,...data});
  };
  const walk=async(session:Session,pos:Point)=>{
    const old=await get(session);
    const current=old.state.dungeon?.run?.pos??old.state.pos;
    if(current.x===pos.x&&current.y===pos.y) return;
    const result=await solo(session,'move',pos);
    assert.equal(result.status,200,JSON.stringify(result.body));
    await sleep(result.body.result.path.length*movement.tileMs+35);
  };
  const invite=async(from:Session,to:Session,kind:'team'|'duel',accept=true)=>{
    await action(from,kind+'-invite',{target:to.id});
    const pending=(await view(to)).invitations.find(invitation=>invitation.kind===kind&&invitation.from===from.id)!;
    assert.ok(pending);
    return action(to,accept?'invite-accept':'invite-refuse',{id:pending.id});
  };
  const fight=async(sessions:Session[],additionalDefenses=0)=>{
    let terminal:SocialView|undefined;
    let limit=0;
    for(;limit<100;limit++){
      const state=await view(sessions[0]);
      if(!state.combat){terminal=state;break;}
      const actor=sessions.find(session=>session.id===state.combat!.actor)!;
      assert.ok(actor);
      await action(actor,'turn',{id:state.combat.id,turn:state.combat.turn,action:limit<additionalDefenses?'defend':'attack'});
    }
    assert.ok(terminal&&limit<100,'A batalha termina no servidor.');
    return terminal.result!;
  };
  return {call,register,get,view,action,chat,update,place,solo,walk,invite,fight};
}

test('três contas compartilham presença, equipe e chat com acesso restrito e bloqueios',{timeout:45_000},async t=>{
  const api=await start(t);
  const a=await api.register('Ana','mago');
  const b=await api.register('Bento','guerreiro');
  const c=await api.register('Cora','arqueiro');
  assert.deepEqual((await api.call('/player/nearby',a)).body.players,[]);
  const observed=(await api.call('/player/nearby',b)).body.players;
  assert.equal(observed[0].id,a.id);
  assert.equal(observed[0].direction,'down');
  api.place(c,arrival(regions[0]));
  await api.call('/player/nearby',c);
  assert.ok(!(await api.call('/player/nearby',a)).body.players.some((peer:any)=>peer.id===c.id));
  await api.walk(b,{x:home.x+2,y:home.y});
  await api.call('/player/nearby',b);
  const moved=(await api.call('/player/nearby',a)).body.players.find((peer:any)=>peer.id===b.id);
  assert.deepEqual(moved.pos,{x:home.x+2,y:home.y});
  assert.equal(moved.direction,'right');
  await api.action(a,'friend-request',{target:b.id});
  await api.action(a,'friend-request',{target:b.id},400);
  await api.action(b,'friend-accept',{target:a.id});
  assert.equal((await api.view(a)).friends[0].state,'friend');
  await api.action(a,'friend-request',{target:c.id});
  await api.action(c,'friend-refuse',{target:a.id});
  await api.action(a,'friend-request',{target:c.id});
  await api.action(a,'friend-cancel',{target:c.id});
  await api.action(a,'chat-send',{channel:'region',text:'Olá do Vale!'});
  assert.equal((await api.chat(c,'region')).body.social.messages.length,0);
  assert.equal((await api.chat(b,'region')).body.social.messages[0].text,'Olá do Vale!');
  await api.action(b,'chat-send',{channel:'private',target:a.id,text:'<b>Mensagem literal</b>'});
  const inbox=await api.chat(a,'private',b.id);
  assert.equal(inbox.body.social.messages[0].text,'<b>Mensagem literal</b>');
  assert.equal((await api.chat(c,'private',a.id)).status,400);
  await api.action(b,'chat-send',{channel:'private',target:a.id,text:'Repetida'},400);
  await api.action(a,'team-create');
  await api.invite(a,b,'team',false);
  await api.invite(a,b,'team');
  await api.invite(a,c,'team');
  assert.equal((await api.view(a)).team?.members.length,3);
  await api.action(c,'chat-send',{channel:'team',text:'Equipe a postos.'});
  assert.equal((await api.chat(a,'team')).body.social.messages[0].text,'Equipe a postos.');
  await api.action(a,'team-leader',{target:b.id});
  assert.equal((await api.view(c)).team?.leader,b.id);
  await api.action(c,'team-leave');
  assert.equal((await api.chat(c,'team')).status,400);
  await api.action(b,'team-leave');
  await api.action(a,'team-leave');
  await api.action(a,'block',{target:b.id});
  await api.action(a,'report',{target:b.id,reason:'Mensagem ofensiva',message:inbox.body.social.messages[0].id});
  assert.equal((await api.chat(b,'private',a.id)).status,400);
  assert.ok(!(await api.call('/player/nearby',a)).body.players.some((peer:any)=>peer.id===b.id));
  assert.equal((await api.call('/player/multiplayer')).status,401);
});

test('cooperação com dois e três aliados, masmorra, recompensas únicas e ranking PvP',{timeout:95_000},async t=>{
  const api=await start(t);
  const a=await api.register('Alda','mago');
  const b=await api.register('Bruno','guerreiro');
  const c=await api.register('Ciro','arqueiro');
  api.place(a,worldPortal);
  assert.equal((await api.solo(a,'travel',{region:'esmeralda'})).status,400);
  await api.action(a,'team-create');
  await api.invite(a,b,'team');
  for(const size of [2,3]){
    const group=size===2?[a,b]:[a,b,c];
    if(size===3) await api.invite(a,c,'team');
    const spawnId=size-2;
    const target=spawnPosition((await api.get(a)).state,spawnId);
    for(const member of group) api.place(member,{x:target.x,y:target.y+1});
    api.place(b,home);
    await api.action(a,'propose-fight',{spawn:spawnId});
    let proposal=(await api.view(a)).proposal!;
    await api.action(a,'proposal-cancel',{id:proposal.id});
    await api.action(a,'propose-fight',{spawn:spawnId});
    proposal=(await api.view(a)).proposal!;
    if(size===3) await api.action(c,'proposal-accept',{id:proposal.id});
    await api.action(b,'proposal-accept',{id:proposal.id},400);
    api.place(b,{x:target.x,y:target.y+1});
    await api.action(b,'proposal-accept',{id:proposal.id});
    const started=(await api.view(a)).combat!;
    assert.equal(started.fighters.length,size);
    const base=spawns[spawnId];
    assert.equal(started.maxLife[spawnId],Math.round(encounter(spawnId).hp*multiplayer.factors[size-1].life));
    assert.ok(base);
    const other=group.find(member=>member.id!==started.actor)!;
    await api.action(other,'turn',{id:started.id,turn:0,action:'attack'},400);
    assert.equal((await api.solo(a,'attack')).status,400);
    const actor=group.find(member=>member.id===started.actor)!;
    await api.action(actor,'turn',{id:started.id,turn:0,action:'skill',skill:99},400);
    const gold=(await api.get(a)).state.gold;
    const result=await api.fight(group,size);
    assert.equal(result.victory,true);
    for(const member of group) assert.ok((await api.view(member)).result?.reward);
    const got=(await api.get(a)).state.gold;
    assert.ok(got>gold);
    await api.action(actor,'turn',{id:started.id,turn:0,action:'attack'},400);
    assert.equal((await api.get(a)).state.gold,got);
  }
  const info=dungeonInfo('caverna_ancestrais');
  for(const member of [a,b,c]) api.place(member,info.entry,30);
  await api.action(a,'propose-dungeon',{dungeon:'caverna_ancestrais'});
  await api.action(c,'proposal-accept',{id:(await api.view(c)).proposal!.id});
  await api.action(b,'proposal-accept',{id:(await api.view(b)).proposal!.id});
  const instance=(await api.get(a)).state.dungeon?.run?.teamInstance;
  assert.ok(instance);
  assert.equal((await api.get(b)).state.dungeon?.run?.teamInstance,instance);
  for(let room=0;room<info.rooms.length;room++){
    const members=room===0?[a,b,c]:[a,b];
    for(const member of members) await api.walk(member,{x:roomPoints.enemy.x,y:roomPoints.enemy.y+1});
    assert.equal((await api.solo(a,'expeditionFight')).status,400);
    await api.action(a,'propose-room');
    if(room===0) await api.action(c,'proposal-accept',{id:(await api.view(c)).proposal!.id});
    await api.action(b,'proposal-accept',{id:(await api.view(b)).proposal!.id});
    if(room===0){
      for(let turn=0;turn<3;turn++){
        const active=(await api.view(a)).combat!;
        const actor=members.find(member=>member.id===active.actor)!;
        await api.action(actor,'turn',{id:active.id,turn:active.turn,action:actor===c?'flee':'defend'});
        if(actor===c) break;
      }
      assert.equal((await api.get(c)).state.dungeon?.run,undefined);
    }
    assert.equal((await api.fight([a,b],2)).victory,true);
    if(room+1===info.rooms.length) continue;
    const lever=info.rooms[room].lever;
    for(const member of [a,b]){
      const gate=lever?{x:roomPoints.lever.x,y:roomPoints.lever.y+1}:{x:roomPoints.door.x,y:roomPoints.door.y+1};
      await api.walk(member,gate);
      assert.equal((await api.solo(member,'expeditionGate',{open:true})).status,200);
      await api.walk(member,{x:roomPoints.door.x,y:roomPoints.door.y+1});
      assert.equal((await api.solo(member,'expeditionGate')).status,200);
    }
  }
  for(const member of [a,b]){
    const save=(await api.get(member)).state;
    assert.equal(save.dungeonLog?.caverna_ancestrais?.completions,1);
    assert.equal(save.challengeLog?.['rei-floresta']?.wins,1);
    assert.ok(save.world?.fastTravel?.includes('esmeralda'));
    await api.walk(member,{x:roomPoints.exit.x,y:roomPoints.exit.y+1});
    assert.equal((await api.solo(member,'expeditionExit')).status,200);
    api.place(member,home,15);
  }
  await api.invite(a,b,'duel');
  const scores=[(await api.get(a)).state,(await api.get(b)).state];
  assert.equal((await api.fight([a,b])).points,0);
  await api.action(a,'queue-join');
  await api.action(b,'queue-join');
  assert.equal((await api.view(a)).combat?.mode,'ranked');
  const terminal=await api.fight([a,b]);
  assert.equal(Math.abs(terminal.points),20);
  for(const [index,member] of [a,b].entries()){
    const fresh=(await api.get(member)).state;
    assert.deepEqual([fresh.hp,fresh.mp,fresh.gold,fresh.items,fresh.potions],
      [scores[index].hp,scores[index].mp,scores[index].gold,scores[index].items,scores[index].potions]);
  }
  const ranking=(await api.call('/player/multiplayer?kind=ranking&category=pvp&page=0',a)).body.social;
  assert.equal(ranking.rows[0].value,1020);
  assert.ok(ranking.rows.every((row:any)=>!Object.hasOwn(row,'email')));
  await api.action(a,'queue-join');await api.action(b,'queue-join');
  assert.equal((await api.view(a)).combat,undefined);
});

for(const [role,id] of [['mago','mago:ira_thor'],['guerreiro','guerreiro:golpe_giratorio']] as const)
test(id+' transmite os impactos do turno na cooperação e no duelo',{timeout:30_000},async t=>{
  const api=await start(t);
  const champion=await api.register('Ivo',role);
  const ally=await api.register('Lia','arqueiro');
  const players=[champion,ally];
  const spell=skillDefinition(id)!;
  const spawn=spawns.findIndex(entry=>!entry.region&&entry.groupSize===4);
  api.place(champion,home,50);
  const target=spawnPosition((await api.get(champion)).state,spawn);
  for(const player of players) api.place(player,{x:target.x,y:target.y+1},50);
  api.update(champion,p=>{
    p.learnedSkills=[spell.id];
    p.activeSkills=[spell.id];
  });

  const championTurn=async()=>{
    const match=(await api.view(champion)).combat!;
    if(match.actor===champion.id) return match;
    await api.action(ally,'turn',{id:match.id,turn:match.turn,action:'defend'});
    const next=(await api.view(champion)).combat!;
    assert.equal(next.actor,champion.id);
    return next;
  };
  const cast=async()=>{
    const current=await championTurn();
    const mana=current.selfBattle?.mp??(await api.get(champion)).state.mp;
    const result=await api.action(champion,'turn',{id:current.id,turn:current.turn,action:'skill',skill:spell.index});
    const last=(await api.view(ally)).combat?.last??(await api.view(ally)).result?.last;
    assert.equal(last?.areaCast?.skillId,spell.id);
    assert.equal(last?.actor,champion.id);
    assert.equal(result.combat?.turn??result.result?.turns,current.turn+1);
    assert.equal(result.combat?.selfBattle?.mp??(await api.get(champion)).state.mp,mana-spell.cost);
    return last!.areaCast!.impactIndices.map(index=>last!.feedback[index]);
  };

  await api.action(champion,'team-create');
  await api.invite(champion,ally,'team');
  const proposed=await api.action(champion,'propose-fight',{spawn});
  await api.action(ally,'proposal-accept',{id:proposed.proposal!.id});
  await championTurn();
  const before=(await api.get(ally)).state.hp;
  assert.deepEqual((await cast()).map(impact=>impact.enemy).sort((a,b)=>a!-b!),
    encounterParty(spawn).sort((a,b)=>a-b));
  assert.equal((await api.get(ally)).state.hp,before);
  for(const viewer of players){
    const match=(await api.view(viewer)).combat;
    if(!match) break;
    const actor=players.find(player=>player.id===match.actor)!;
    await api.action(actor,'turn',{id:match.id,turn:match.turn,action:'flee'});
  }

  for(const player of players) api.place(player,home,50);
  await api.invite(champion,ally,'duel');
  const duel=await championTurn();
  const rivalBefore=duel.enemy!.hp;
  const [impact,...other]=await cast();
  assert.equal(impact.enemy,0);
  assert.equal(other.length,0);
  const after=(await api.view(champion)).combat!;
  assert.equal(after.enemy!.hp,rivalBefore-impact.amount);
  assert(impact.amount<=Math.floor(duel.enemy!.maxHp*multiplayer.pvpStrikeCap));
});

test('turno expirado defende sem gastar poções e reconexão preserva a sessão',{timeout:30_000},async t=>{
  const api=await start(t,{TRIBO_TURN_MS:'1600',TRIBO_RECONNECT_MS:'5600'});
  const a=await api.register('Aron','guerreiro');
  const b=await api.register('Bia','arqueiro');
  await api.invite(a,b,'duel');
  const initial=(await api.view(a)).combat!;
  let after=initial;
  for(let attempt=0;attempt<20&&after.turn===0;attempt++){
    await sleep(250);
    after=(await api.view(a)).combat!;
  }
  assert.equal(after.id,initial.id);
  assert.ok(after.turn>0);
  assert.ok(after.last?.events.some(event=>event.includes('Tempo encerrado.')));
  assert.equal(after.selfBattle?.potions,1);
  assert.equal((await api.call('/player/session',b,undefined,'DELETE')).status,200);
  const login=await api.call('/auth/login',undefined,{email:b.email,password:'Senha-local-tribo-20'});
  assert.equal(login.status,200);
  b.token=login.body.token;
  const rejoined=(await api.view(b)).combat!;
  assert.equal(rejoined.id,initial.id);
  assert.ok(rejoined.turn>=after.turn);
  await api.action(b,'turn',{id:initial.id,turn:0,action:'potion'},400);
});

test('Drenagem de Vida transmite dano e cura separados na cooperação e no duelo',{timeout:40_000},async t=>{
  const api=await start(t);
  const caster=await api.register('Alva','mago');
  const ally=await api.register('Nilo','arqueiro');
  const drain=skillDefinition('mago:drenagem_vida')!;
  const spawn=spawns.findIndex(entry=>!entry.region&&entry.groupSize===4);
  api.place(caster,home,50);
  const position=spawnPosition((await api.get(caster)).state,spawn);
  for(const player of [caster,ally]) api.place(player,{x:position.x,y:position.y+1},50);
  api.update(caster,p=>{
    p.hp=Math.floor(p.hp/2);
    p.learnedSkills=[drain.id];
    p.activeSkills=[drain.id];
  });
  const activate=async(mode:'coop'|'duel')=>{
    for(let attempt=0;attempt<4;attempt++){
      const current=(await api.view(caster)).combat!;
      if(current.actor===ally.id){
        await api.action(ally,'turn',{id:current.id,turn:current.turn,action:mode==='duel'?'attack':'defend'});
      }
      const before=(await api.view(caster)).combat!;
      assert.equal(before.actor,caster.id);
      const own=before.fighters.find(fighter=>fighter.id===caster.id)!;
      const turn=await api.action(caster,'turn',{id:before.id,turn:before.turn,action:'skill',skill:drain.index});
      const observation=(await api.view(ally)).combat?.last??(await api.view(ally)).result?.last;
      assert.equal(observation?.actor,caster.id);
      const timeline=observation!.feedback;
      const damage=timeline.find(event=>event.target==='foe'&&event.kind==='hit'&&!event.effect);
      const heals=timeline.filter(event=>event.target==='hero'&&event.kind==='heal');
      assert(heals.length<=1);
      if(!damage?.amount||!heals.length) continue;
      const [heal]=heals;
      assert(timeline.indexOf(damage)<timeline.indexOf(heal));
      assert(heal.amount<=Math.max(1,Math.round(damage.amount*.30)));
      assert.equal(turn.combat?.fighters.find(fighter=>fighter.id===caster.id)?.mp,own.mp-drain.cost);
      if(mode==='duel'){
        assert.equal(turn.combat?.selfBattle?.hp,own.hp+heal.amount);
        assert.equal(turn.combat?.enemy?.hp,before.enemy!.hp-damage.amount);
      }else{
        const response=timeline.findIndex(event=>event.phase==='response');
        if(response>=0) assert(response>timeline.indexOf(heal));
      }
      return;
    }
    assert.fail('A Drenagem deve produzir dano e cura autorizados em '+mode);
  };
  await api.action(caster,'team-create');
  await api.invite(caster,ally,'team');
  const proposed=await api.action(caster,'propose-fight',{spawn});
  await api.action(ally,'proposal-accept',{id:proposed.proposal!.id});
  await activate('coop');
  for(const player of [caster,ally]){
    const match=(await api.view(player)).combat;
    if(!match) break;
    const actor=match.actor===caster.id?caster:ally;
    await api.action(actor,'turn',{id:match.id,turn:match.turn,action:'flee'});
  }

  for(const player of [caster,ally]) api.place(player,home,50);
  await api.invite(caster,ally,'duel');
  await activate('duel');
});
