import {socialClock} from './social-clock.js';
import {equippedTitle} from '../shared/journey.js';
import {randomUUID} from 'node:crypto';
import type {Pool} from 'pg';
import type {DatabaseSync} from 'node:sqlite';
import {apply,insist} from './rules.js';
import {socialStore,type Save,type SocialTransaction} from './social-store.js';
import {advanceWalking} from './walking.js';
import {closeExpedition} from './expeditions.js';
import {fighter,playMatch,startMatch,viewMatch,type CombatAccess,type Match} from './social-combat.js';
import {encounter,encounterDifficulty,distance,spawns,dungeonSpawn,type Player} from '../shared/game.js';
import {dungeonIds,dungeonInfo,roomPoints,type DungeonId} from '../shared/dungeons.js';
import {directionBetween,encounterAvailable,nearEncounter,type Direction} from '../shared/movement.js';
import {regionAt} from '../shared/regions.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {staffStyle} from '../shared/shop.js';
import {equipmentAppearance} from '../shared/paper-doll.js';
import {multiplayer,type CombatResult,type Invitation,type Message,type Presence,type Profile,
  type Proposal,type RankCategory,type Relationship,type SocialView,type Team} from '../shared/social.js';

type State={
  friends:Relationship[];blocks:{by:string;target:string}[];teams:Team[];invites:Invitation[];proposals:Proposal[];
  matches:Match[];results:Record<string,CombatResult>;queue:{id:string;since:number}[];rated:Record<string,number>;
  chat:Message[];serial:number;read:Record<string,Record<string,number>>;sent:Record<string,number>;
  reports:{id:string;reporter:string;target:string;reason:string;time:number;message?:Message;resolved?:true}[];
};
const delay=7*86_400_000;
const pair=(a:string,b:string)=>[a,b].sort().join('/');
const zone=(p:Player)=>regionAt(p.pos)?.id??'vale';
const group=(state:State,owner:string)=>state.teams.find(team=>team.members.includes(owner));
const blocked=(state:State,a:string,b:string)=>state.blocks.some(entry=>entry.by===a&&entry.target===b||entry.by===b&&entry.target===a);
const friendship=(state:State,a:string,b:string)=>state.friends.find(entry=>
  entry.from===a&&entry.to===b||entry.from===b&&entry.to===a);
const idValue=(input:unknown)=>typeof input==='string'&&/^(?:[0-9a-f]{32}|[0-9a-f-]{36})$/i.test(input)?input:undefined;
const normalize=(input:unknown,max:number)=>{
  insist(typeof input==='string','Informe um texto válido.');
  const clean=input.normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/gu,' ').trim();
  insist(clean.length>0&&[...clean].length<=max,'Informe até '+max+' caracteres.');
  return clean;
};
const viewerScope=(state:State,owner:string,p:Player,kind:unknown,target?:unknown)=>{
  if(kind==='region') return {channel:kind,key:zone(p)} as const;
  if(kind==='team'){
    const team=group(state,owner);
    insist(team,'Você ainda não tem uma equipe.');
    return {channel:kind,key:team.id} as const;
  }
  insist(kind==='private','Canal inválido.');
  const other=idValue(target);
  insist(other&&other!==owner&&friendship(state,owner,other)?.accepted&&!blocked(state,owner,other),
    'Você pode conversar em privado com amigos.');
  return {channel:kind,key:pair(owner,other)} as const;
};

export async function createSocial(pg:Pool|null,sqlite:DatabaseSync|undefined,hydrate:(save:Save)=>Save){
  const db=await socialStore(pg,sqlite,save=>{
    hydrate(save);
    advanceWalking(save.state,Date.now());
    return save;
  },(raw):State=>Object.assign({
    friends:[],blocks:[],teams:[],invites:[],proposals:[],matches:[],results:{},queue:[],rated:{},
    chat:[],serial:0,read:{},sent:{},reports:[],
  },raw));
  const seen=new Map<string,number>();
  const disconnected=new Set<string>();
  const previous=new Map<string,{presence:Presence;scope:string;until:number}>();
  const online=(id:string,now=Date.now())=>!disconnected.has(id)&&now-(seen.get(id)??0)<multiplayer.presenceMs;
  const touch=(id:string)=>{disconnected.delete(id);seen.set(id,Date.now());};
  const disconnect=(id:string)=>{previous.delete(id);disconnected.add(id);seen.set(id,Date.now());};
  const profile=(id:string,p:Player):Profile=>({id,name:p.name,class:p.class,female:p.female,level:p.level,online:online(id),title:equippedTitle(p)});
  const identity=async(tx:SocialTransaction<State>,id:string)=>{
    const save=await tx.get(id);
    return save?profile(id,save.state):undefined;
  };
  const combat=(tx:SocialTransaction<State>):CombatAccess=>({
    get:tx.get,write:tx.write,online,seen:id=>seen.get(id),
    complete(match,results){
      const state=tx.state;
      if(match.mode==='ranked') state.rated[pair(...match.participants.map(p=>p.id) as [string,string])]=Date.now();
      Object.assign(state.results,results);
      state.matches=state.matches.filter(entry=>entry.id!==match.id);
    },
  });

  async function nearby(owner:string){
    touch(owner);
    return db.read(async tx=>{
      const save=await tx.get(owner);
      const p=save?.state;
      if(!p) return [];
      const run=p.dungeon?.run;
      const scope=run?.teamInstance?run.teamInstance+'/'+run.room:p.dungeon?undefined:zone(p);
      const pos=run?.pos??p.pos;
      if(!scope){previous.delete(owner);return [];}
      const memory=previous.get(owner);
      const next=p.walking?.path[0];
      const prior=memory?.scope===scope?memory.presence:undefined;
      const moved=Boolean(prior&&distance(prior.pos,pos));
      const direction=next?directionBetween(pos,next):moved?directionBetween(prior!.pos,pos):prior?.direction??'down';
      const moving=Boolean(next||moved);
      const presence={...profile(owner,p),pos,direction,moving,battling:Boolean(p.multiplayerMatch||p.battle),
        staff:staffStyle(p),equipment:equipmentAppearance(p)};
      previous.set(owner,{presence,scope,until:Date.now()+multiplayer.presenceMs});
      const people:Presence[]=[];
      for(const [id,entry] of previous){
        if(id===owner||entry.scope!==scope||!online(id)||entry.until<Date.now()||
          distance(pos,entry.presence.pos)>multiplayer.nearby||blocked(tx.state,owner,id)) continue;
        people.push(entry.presence);
        if(people.length>=multiplayer.visible) break;
      }
      return people;
    });
  }
  async function snapshot(owner:string,tx:SocialTransaction<State>):Promise<SocialView>{
    const state=tx.state;
    const p=(await tx.get(owner))?.state;
    insist(p,'Crie um campeão para acessar o multiplayer.');
    const team=group(state,owner);
    const match=state.matches.find(entry=>entry.id===p.multiplayerMatch);
    const allowed=(message:Message)=>!blocked(state,owner,message.sender)&&message.sender!==owner&&
      (message.channel==='region'?message.key===zone(p):message.channel==='team'?message.key===team?.id:
        message.key.split('/').includes(owner)&&friendship(state,owner,message.sender)?.accepted);
    const details=team&&await Promise.all(team.members.map(async id=>{
      const player=(await tx.get(id))!.state;
      return {...fighter(id,player,online(id)),region:regionAt(player.pos)?.name??'Vale do Freixo',room:player.dungeon?.run?.room};
    }));
    const friends=(await Promise.all(state.friends.filter(entry=>entry.from===owner||entry.to===owner).map(async entry=>{
      const found=await identity(tx,entry.from===owner?entry.to:entry.from);
      return found?{profile:found,state:entry.accepted?'friend' as const:entry.from===owner?'sent' as const:'received' as const}:undefined;
    }))).filter(entry=>entry!==undefined);
    const invitations=(await Promise.all(state.invites.filter(invite=>invite.to===owner&&invite.expires>Date.now())
      .map(async invite=>{
        const other=await identity(tx,invite.from);
        return other?{...invite,other}:undefined;
      }))).filter(entry=>entry!==undefined);
    return {self:owner,team:team?{...team,members:details!}:undefined,friends,
      blocked:(await Promise.all(state.blocks.filter(entry=>entry.by===owner).map(entry=>identity(tx,entry.target)))).filter(entry=>entry!==undefined),
      invitations,proposal:state.proposals.find(proposal=>proposal.members.includes(owner)&&proposal.expires>Date.now()),
      combat:match?await viewMatch(combat(tx),match,owner):undefined,result:state.results[owner],
      queue:state.queue.find(entry=>entry.id===owner)?.since,
      unread:state.chat.filter(message=>allowed(message)&&message.id>(state.read[owner]?.[message.channel+'/'+message.key]??0)).length,
      dungeons:dungeonIds.map(id=>{
        const info=dungeonInfo(id);
        return {id,name:info.name,level:info.level,ready:p.level>=info.level&&(p.dungeonLog?.[id]?.availableAt??0)<=Date.now()};
      }),
    };
  }

  async function checkInstance(tx:SocialTransaction<State>,team:Team|undefined){
    if(!team?.instance) return;
    for(const member of team.members){
      if((await tx.get(member))?.state.dungeon?.run?.teamInstance===team.instance.id) return;
    }
    delete team.instance;
  }

  function removeMember(state:State,team:Team,id:string){
    team.members=team.members.filter(member=>member!==id);
    state.proposals=state.proposals.filter(value=>value.team!==team.id);
    if(team.leader===id&&team.members.length) team.leader=team.members.find(member=>online(member))??team.members[0];
    if(!team.members.length) state.teams=state.teams.filter(entry=>entry!==team);
  }

  async function tryMatch(tx:SocialTransaction<State>,now:number){
    const {state}=tx;
    state.queue=state.queue.filter(entry=>online(entry.id,now));
    for(let index=0;index<state.queue.length;index++){
      const a=state.queue[index];
      const p=(await tx.get(a.id))?.state;
      if(!p||p.multiplayerMatch||p.battle||p.dungeon||p.walking) continue;
      for(const b of state.queue.slice(index+1)){
        if(blocked(state,a.id,b.id)||now-(state.rated[pair(a.id,b.id)]??0)<multiplayer.rankedPairMs) continue;
        const q=(await tx.get(b.id))?.state;
        if(!q||q.multiplayerMatch||q.battle||q.dungeon||q.walking) continue;
        const tolerance=now-Math.min(a.since,b.since)>=multiplayer.widenAfterMs&&Math.min(p.level,q.level)>=8?
          multiplayer.maxLevelGap:multiplayer.levelGap;
        if(Math.abs(p.level-q.level)>tolerance) continue;
        state.matches.push(await startMatch(combat(tx),'ranked',[a.id,b.id],now));
        state.queue=state.queue.filter(entry=>entry.id!==a.id&&entry.id!==b.id);
        return;
      }
    }
  }

  let ticking=false;
  const boot=Date.now();
  function due(state:State,now:number){
    return state.matches.some(room=>room.deadline<=now)||state.queue.length>=2||
      state.teams.some(team=>team.members.some(member=>online(member,now))&&
        now-(seen.get(team.leader)??boot)>=socialClock.reconnect);
  }
  async function tick(){
    if(ticking) return;
    ticking=true;
    try{
      if(!await db.read(tx=>Promise.resolve(due(tx.state,Date.now())))) return;
      await db.update(async tx=>{
        const now=Date.now();
        for(const team of tx.state.teams){
          if(now-(seen.get(team.leader)??boot)<socialClock.reconnect) continue;
          const replacement=team.members.find(id=>online(id,now));
          if(replacement) team.leader=replacement;
        }
        for(const match of [...tx.state.matches]){
          if(match.deadline>now) continue;
          const actor=match.participants[match.actor].id;
          await playMatch(combat(tx),match,actor,{id:match.id,turn:match.turn,action:'defend'},now,true);
        }
        if(tx.state.queue.length>=2) await tryMatch(tx,now);
      });
    }finally{ticking=false;}
  }

  async function action(owner:string,input:Record<string,unknown>){
    touch(owner);
    return db.update(async tx=>{
      const {state}=tx;
      const now=Date.now();
      const save=await tx.get(owner);
      insist(save,'Crie um campeão para acessar o multiplayer.');
      const p=save.state;
      const team=group(state,owner);
      await checkInstance(tx,team);
      const mode=input.op;
      const target=idValue(input.target);
      const peer=async()=>{
        const other=target&&await tx.get(target);
        insist(target&&target!==owner&&other,'Jogador inválido.');
        return {id:target,save:other};
      };
      const invite=async(kind:Invitation['kind'])=>{
        const other=await peer();
        insist(online(other.id)&&!p.multiplayerMatch&&!other.save.state.multiplayerMatch&&
          !blocked(state,owner,other.id),'Jogador indisponível.');
        if(kind==='team') insist(team?.leader===owner&&!team.instance&&team.members.length<multiplayer.teamSize&&!group(state,other.id),
          'Somente o líder de uma equipe com vaga pode convidar.');
        insist(state.invites.filter(entry=>entry.from===owner).length<8,'Aguarde os convites pendentes.');
        insist(!state.invites.some(entry=>entry.kind===kind&&entry.from===owner&&entry.to===other.id),'Convite já enviado.');
        state.invites.push({id:randomUUID(),kind,from:owner,to:other.id,expires:now+multiplayer.proposalMs});
      };
      state.invites=state.invites.filter(entry=>entry.expires>now);
      state.proposals=state.proposals.filter(entry=>entry.expires>now);
      switch(mode){
        case 'friend-request':{
          const other=await peer();
          insist(!blocked(state,owner,other.id)&&!friendship(state,owner,other.id),'Solicitação ou amizade indisponível.');
          insist(state.friends.filter(entry=>entry.from===owner||entry.to===owner).length<100,'Limite de amigos e solicitações alcançado.');
          state.friends.push({from:owner,to:other.id,accepted:false});break;
        }
        case 'friend-accept':
        case 'friend-refuse':
        case 'friend-cancel':
        case 'friend-remove':{
          const other=await peer();
          const relation=friendship(state,owner,other.id);
          insist(relation&&!blocked(state,owner,other.id),'Solicitação indisponível.');
          if(mode==='friend-accept'||mode==='friend-refuse') insist(!relation.accepted&&relation.to===owner,'Solicitação indisponível.');
          if(mode==='friend-cancel') insist(!relation.accepted&&relation.from===owner,'Solicitação indisponível.');
          if(mode==='friend-remove') insist(relation.accepted,'Amizade indisponível.');
          if(mode==='friend-accept') relation.accepted=true;
          else state.friends=state.friends.filter(entry=>entry!==relation);
          break;
        }
        case 'block':
        case 'unblock':{
          const other=await peer();
          state.blocks=state.blocks.filter(entry=>entry.by!==owner||entry.target!==other.id);
          if(mode==='block'){
            insist(!team?.members.includes(other.id),'Saia da equipe antes de bloquear um integrante.');
            state.blocks.push({by:owner,target:other.id});
            const relation=friendship(state,owner,other.id);
            state.friends=state.friends.filter(entry=>entry!==relation);
            state.invites=state.invites.filter(entry=>pair(entry.from,entry.to)!==pair(owner,other.id));
          }
          break;
        }
        case 'report':{
          const other=await peer();
          const reason=normalize(input.reason,160);
          insist(!state.reports.some(report=>report.reporter===owner&&report.target===other.id&&now-report.time<60_000),
            'Aguarde antes de enviar outra denúncia.');
          const message=state.chat.find(entry=>entry.id===input.message&&entry.sender===other.id&&
            (entry.channel==='region'?zone(p)===entry.key:entry.channel==='team'?team?.id===entry.key:
              entry.key===pair(owner,other.id)));
          state.reports.push({id:randomUUID(),reporter:owner,target:other.id,reason,time:now,message});
          break;
        }
        case 'chat-send':{
          const scope=viewerScope(state,owner,p,input.channel,input.target);
          const text=normalize(input.text,multiplayer.chatLength);
          insist(!/\b(?:imbecil|idiota|fdp|vtnc)\b/iu.test(text),'Revise a linguagem da mensagem.');
          insist(now-(state.sent[owner]??0)>=multiplayer.chatGap,'Aguarde antes de enviar outra mensagem.');
          state.sent[owner]=now;
          const same=state.chat.filter(entry=>entry.channel===scope.channel&&entry.key===scope.key);
          if(same.length>=160) state.chat=state.chat.filter(entry=>entry!==same[0]);
          state.chat=state.chat.filter(entry=>entry.time>=now-delay).slice(-4999);
          state.chat.push({id:++state.serial,sender:owner,name:p.name,text,time:now,...scope});
          break;
        }
        case 'chat-read':{
          const scope=viewerScope(state,owner,p,input.channel,input.target);
          (state.read[owner]??={})[scope.channel+'/'+scope.key]=state.serial;break;
        }
        case 'team-create':
          insist(!team&&!p.multiplayerMatch&&!p.battle&&!p.dungeon,'Encerre a atividade atual antes de criar uma equipe.');
          state.teams.push({id:randomUUID(),leader:owner,members:[owner]});break;
        case 'team-invite': await invite('team');break;
        case 'duel-invite': await invite('duel');break;
        case 'invite-accept':
        case 'invite-refuse':{
          const entry=state.invites.find(invitation=>invitation.to===owner&&invitation.id===input.id);
          insist(entry&&!blocked(state,entry.from,entry.to),'Convite indisponível.');
          if(mode==='invite-accept'){
            if(entry.kind==='duel'){
              state.matches.push(await startMatch(combat(tx),'duel',[entry.from,owner],now));
              state.queue=state.queue.filter(line=>line.id!==owner&&line.id!==entry.from);
            }else{
              const joining=group(state,entry.from);
              insist(!team&&!p.battle&&!p.multiplayerMatch&&!p.dungeon&&joining?.leader===entry.from&&!joining.instance&&
                joining.members.length<multiplayer.teamSize&&joining.members.every(id=>!blocked(state,id,owner)),
              'Equipe indisponível ou cheia.');
              joining.members.push(owner);
            }
          }
          state.invites=state.invites.filter(invitation=>invitation!==entry);
          break;
        }
        case 'team-leader':
        case 'team-kick':
        case 'team-leave':{
          insist(team,'Você ainda não tem uma equipe.');
          const affected=mode==='team-leave'?owner:target;
          insist(affected&&team.members.includes(affected)&&
            (mode==='team-leave'||team.leader===owner&&affected!==owner),'Operação de equipe inválida.');
          const involved=mode==='team-leave'?[owner]:team.members;
          for(const id of involved) insist(!(await tx.get(id))?.state.multiplayerMatch,'Aguarde o fim da batalha.');
          if(mode==='team-leader') team.leader=affected;
          else{
            const leaving=(await tx.get(affected))!;
            if(leaving.state.dungeon?.run?.teamInstance===team.instance?.id&&leaving.state.dungeon?.run){
              closeExpedition(leaving.state,leaving.state.dungeon.run,now);
              delete leaving.state.walking;
              tx.write(affected,leaving);
            }
            removeMember(state,team,affected);
          }
          break;
        }
        case 'propose-fight':
        case 'propose-dungeon':
        case 'propose-room':{
          insist(team&&!p.multiplayerMatch&&!p.battle,'Você precisa estar livre e em uma equipe.');
          if(mode!=='propose-room') insist(team.leader===owner&&team.members.length>=2,'O líder precisa de pelo menos dois campeões livres.');
          insist(!state.proposals.some(entry=>entry.team===team.id),'Cancele o encontro pendente antes de propor outro.');
          const modeDungeon=mode==='propose-dungeon';
          const dungeon=dungeonIds.find(id=>id===input.dungeon);
          const room=p.dungeon?.run;
          const spawn=mode==='propose-room'&&room?dungeonSpawn(room):input.spawn;
          const kind=modeDungeon?'dungeon':mode==='propose-room'?'room':'fight';
          const encounterId=typeof spawn==='number'&&Number.isSafeInteger(spawn)&&spawns[spawn]?spawn:undefined;
          if(modeDungeon) insist(dungeon&&!team.instance&&!p.dungeon,'Masmorra indisponível para a equipe.');
          else if(kind==='room') insist(room?.teamInstance&&room.teamInstance===team.instance?.id&&!room.complete&&!room.cleared.includes(room.room),'Sala indisponível.');
          else insist(encounterId!==undefined&&!p.dungeon&&encounterAvailable(p,encounterId,now)&&nearEncounter(p,encounterId),
            'Aproxime-se de um inimigo disponível para propor o encontro.');
          const members=[owner,...team.members.filter(id=>id!==owner)];
          if(kind==='room'){
            for(let index=members.length-1;index>0;index--){
              if((await tx.get(members[index]))?.state.dungeon?.run?.teamInstance!==room!.teamInstance) members.splice(index,1);
            }
            if(members.length===1){
              state.matches.push(await startMatch(combat(tx),'coop',members,now,encounterId));
              break;
            }
          }
          const entry=modeDungeon?dungeonInfo(dungeon!):encounter(encounterId!);
          state.proposals.push({id:randomUUID(),team:team.id,kind,members,yes:[owner],expires:now+multiplayer.proposalMs,
            spawn:encounterId,dungeon,name:entry.name,level:entry.level,
            position:kind==='fight'?spawnPosition(p,encounterId!):kind==='dungeon'?dungeonInfo(dungeon!).entry:roomPoints.enemy,
            difficulty:'difficulty' in entry?entry.difficulty:encounterDifficulty(p,[entry])});
          break;
        }
        case 'proposal-accept':
        case 'proposal-refuse':
        case 'proposal-cancel':{
          const proposal=state.proposals.find(entry=>entry.id===input.id&&entry.members.includes(owner));
          insist(proposal&&team?.id===proposal.team,'Encontro indisponível.');
          if(mode==='proposal-cancel') insist(team.leader===owner||proposal.members[0]===owner,'Somente o líder ou o organizador pode cancelar.');
          if(mode==='proposal-accept'){
            if(!proposal.yes.includes(owner)) proposal.yes.push(owner);
            if(proposal.yes.length<proposal.members.length) break;
            if(proposal.kind==='dungeon'){
              const id=proposal.dungeon!;
              const info=dungeonInfo(id);
              const instance=randomUUID();
              for(const member of proposal.members){
                const player=await tx.get(member);
                insist(player&&online(member)&&!player.state.dungeon&&!player.state.multiplayerMatch&&!player.state.walking&&player.state.level>=info.level,
                  'Aguardando integrantes elegíveis, livres e próximos à entrada.');
                apply(player.state,{action:'enterExpedition',id},Math.random,now);
                player.state.dungeon!.run!.teamInstance=instance;
                tx.write(member,player);
              }
              team.instance={id:instance,dungeon:id};
            }else{
              state.matches.push(await startMatch(combat(tx),'coop',proposal.members,now,proposal.spawn));
            }
            state.queue=state.queue.filter(entry=>!proposal.members.includes(entry.id));
          }
          state.proposals=state.proposals.filter(value=>value!==proposal);
          break;
        }
        case 'queue-join':
          insist(!p.multiplayerMatch&&!p.battle&&!p.dungeon&&!p.walking,'Encerre a atividade atual antes de entrar na fila.');
          if(!state.queue.some(entry=>entry.id===owner)) state.queue.push({id:owner,since:now});
          await tryMatch(tx,now);break;
        case 'queue-leave': state.queue=state.queue.filter(entry=>entry.id!==owner);break;
        case 'turn':{
          const match=state.matches.find(entry=>entry.id===p.multiplayerMatch&&entry.id===input.id);
          insist(match,'Batalha indisponível.');
          await playMatch(combat(tx),match,owner,input,now);break;
        }
        case 'result-read': if(state.results[owner]?.id===input.id) delete state.results[owner];break;
        default: throw new Error('Operação multiplayer inválida.');
      }
      await checkInstance(tx,team);
      for(const [key,time] of Object.entries(state.rated)) if(now-time>=multiplayer.rankedPairMs) delete state.rated[key];
      return snapshot(owner,tx);
    });
  }

  async function read(owner:string,query:Record<string,unknown>){
    touch(owner);
    if(query.kind==='search'){
      const name=normalize(query.name,22);
      const ids=await db.find(name);
      return db.read(async tx=>(await Promise.all(ids.filter(id=>id!==owner&&!blocked(tx.state,id,owner)).map(id=>identity(tx,id))))
        .filter(value=>value!==undefined));
    }
    if(query.kind==='ranking'){
      const category=query.category;
      insist(category==='level'||category==='pvp'||category==='bosses'||category==='dungeons','Categoria inválida.');
      const page=Number(query.page??0);
      insist(Number.isSafeInteger(page)&&page>=0&&page<=1000,'Página inválida.');
      return db.ranking(category as RankCategory,page*multiplayer.pageSize,owner);
    }
    if(query.kind==='chat') return db.read(async tx=>{
      const p=(await tx.get(owner))?.state;
      insist(p,'Crie um campeão para acessar o multiplayer.');
      const scope=viewerScope(tx.state,owner,p,query.channel,query.target);
      const before=Number(query.before??Number.MAX_SAFE_INTEGER);
      insist(Number.isSafeInteger(before)&&before>0,'Página inválida.');
      const all=tx.state.chat.filter(entry=>entry.channel===scope.channel&&entry.key===scope.key&&entry.id<before&&
        !blocked(tx.state,owner,entry.sender));
      return {messages:all.slice(-multiplayer.history),more:all.length>multiplayer.history};
    });
    return db.read(tx=>snapshot(owner,tx));
  }

  const timer=setInterval(()=>{
    if(!seen.size) return;
    void tick().catch(()=>{ /* The next tick retries a transient save conflict. */ });
    const now=Date.now();
    for(const [id,stamp] of seen){
      if(now-stamp<10*multiplayer.reconnectMs) continue;
      seen.delete(id);disconnected.delete(id);previous.delete(id);
    }
  },1_000);
  timer.unref();
  return {nearby,read,action,disconnect};
}
