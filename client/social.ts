import type {CombatResult,Message,Profile,Proposal,RankCategory,RankRow,SocialView} from '../shared/social.js';
import type {Reward} from '../shared/adventure.js';
import type {Point} from '../shared/game.js';
import {dungeonInfo} from '../shared/dungeons.js';
import {classes} from '../shared/game.js';

type Widgets={
  request:<T>(params?:Record<string,string|number>,data?:object)=>Promise<T>;
  show:(title:string,contents:HTMLElement[])=>void;
  heading:()=>string|undefined;
  inform:(message:string)=>void;
  accept:(view:SocialView)=>Promise<void>;
  travel:(point:Point,kind?:Proposal['kind'])=>void;
  rewards:(reward:Reward)=>HTMLElement;
};
const files=import.meta.glob<string>('./social-art/*.png',{eager:true,import:'default',query:'?url'});
export function socialIcon(name:string){
  const image=new Image();
  image.src=files['./social-art/'+name+'.png'];
  image.className='social-icon';
  image.alt='';
  return image;
}
const create=(tag:string,value='',className='')=>{
  const el=document.createElement(tag);
  el.textContent=value;
  el.className=className;
  return el;
};
const button=(label:string,task:()=>void,icon?:string)=>{
  const control=document.createElement('button');
  control.type='button';
  control.textContent=label;
  if(icon) control.prepend(socialIcon(icon));
  control.className='secondary social-button';
  control.onclick=task;
  return control;
};
const name=(person:Profile)=>person.name+' · '+(person.female?classes[person.class].feminine:classes[person.class].name)+' · Nv. '+person.level;
const online=(person:Profile)=>person.online?'Online':'Offline';
const labels:Record<RankCategory,string>={level:'Nível do campeão',pvp:'Pontuação PvP',bosses:'Chefões derrotados',dungeons:'Masmorras concluídas'};

export class SocialPanel{
  view?:SocialView;
  enabled=false;
  private pending=false;
  private reading?:Promise<void>;
  private inboxKey='';
  private chat?:{channel:Message['channel'];target?:Profile;list:HTMLElement;older:HTMLButtonElement;cursor?:number;shown:Set<number>};

  constructor(private ui:Widgets){}

  reset(){
    this.view=undefined;
    this.chat=undefined;
    this.inboxKey='';
    this.pending=false;
  }

  private async receive(view:SocialView){
    this.view=view;
    const inbox=[...(view.proposal?[view.proposal.id]:[]),...view.invitations.map(entry=>entry.id)].join('/');
    if(inbox&&inbox!==this.inboxKey&&!view.combat) this.ui.inform('Você recebeu um convite multiplayer. Abra Multiplayer para responder.');
    this.inboxKey=inbox;
    await this.ui.accept(view);
  }

  poll(){
    if(!this.enabled||this.pending) return Promise.resolve();
    if(this.reading) return this.reading;
    this.reading=(async()=>{
      await this.receive(await this.ui.request<SocialView>());
      const chat=this.chat;
      if(chat&&this.ui.heading()==='Chat') await this.fetchChat(chat);
      else this.chat=undefined;
    })().finally(()=>{this.reading=undefined;});
    return this.reading;
  }

  private report(error:unknown){this.ui.inform((error as Error).message);}

  async command(op:string,data:object={},next?:()=>void){
    if(!this.enabled||this.pending) return;
    this.pending=true;
    try{
      await this.reading?.catch(()=>{});
      const previous=this.view?.result?.id;
      await this.receive(await this.ui.request<SocialView>(undefined,{op,...data}));
      if(!this.view?.combat&&(!this.view?.result||this.view.result.id===previous)) next?.();
    }catch(error){this.report(error);}
    finally{this.pending=false;}
  }

  offer(op:string, data:object){
    void this.command(op,data,()=>this.menu());
  }

  menu(){
    if(!this.enabled){
      this.ui.show('Multiplayer',[create('p','O multiplayer está indisponível neste servidor. Entre em um servidor com multiplayer habilitado.')]);
      return;
    }
    const view=this.view;
    const titles=create('div','','social-menu');
    titles.append(
      button('Amigos',()=>this.friends(),'perfil_masculino'),button('Minha equipe',()=>this.team(),'equipe'),
      button('Chat'+(view?.unread?' · '+view.unread+' novas':''),()=>this.openChat(),'chat'),
      button('Arena PvP',()=>this.arena(),'duelo'),button('Masmorras',()=>this.dungeons(),'masmorra'),
      button('Ranking',()=>void this.rank(),'ranking'),
    );
    const rows:HTMLElement[]=[titles];
    if(view?.proposal) rows.push(this.proposal(view.proposal));
    for(const invite of view?.invitations??[]){
      const card=create('article','','social-card');
      card.append(create('strong',invite.kind==='duel'?'Desafio de duelo':'Convite de equipe'),create('p',name(invite.other)),
        button('Aceitar',()=>void this.command('invite-accept',{id:invite.id},()=>this.menu()),'convite'),
        button('Recusar',()=>void this.command('invite-refuse',{id:invite.id},()=>this.menu())));
      rows.push(card);
    }
    if(view?.result) rows.push(button('Ver resultado mais recente',()=>this.result(view.result!),'trofeu'));
    this.ui.show('Multiplayer',rows);
    if(!view) void this.poll().then(()=>{if(this.ui.heading()==='Multiplayer') this.menu();}).catch(error=>this.report(error));
  }
  private proposal(proposal:NonNullable<SocialView['proposal']>){
    const card=create('article','','social-card');
    const view=this.view!;
    card.append(create('strong',proposal.name+' · Nv. '+proposal.level),create('p',proposal.difficulty),
      create('p','Confirmações · '+proposal.yes.length+'/'+proposal.members.length));
    for(const member of view.team?.members.filter(member=>proposal.members.includes(member.id))??[]){
      card.append(create('small',member.name+' · '+(proposal.yes.includes(member.id)?'Confirmado':'Aguardando')));
    }
    if(!proposal.yes.includes(view.self)) card.append(button('Aceitar encontro',
      ()=>void this.command('proposal-accept',{id:proposal.id},()=>this.menu())));
    if(proposal.position) card.append(button('Ir até o encontro',()=>this.ui.travel(proposal.position!,proposal.kind)));
    const organizer=view.team?.leader===view.self||proposal.members[0]===view.self;
    card.append(button(organizer?'Cancelar encontro':'Recusar encontro',()=>void this.command(
      organizer?'proposal-cancel':'proposal-refuse',{id:proposal.id},()=>this.menu())));
    return card;
  }
  profile(person:Profile){
    const detail=create('div','','social-profile');
    detail.append(socialIcon(person.female?'perfil_feminino':'perfil_masculino'),
      create('p',name(person)),create('small',online(person)));
    if(person.title) detail.append(create('small',person.title,'journey-title'));
    const relation=this.view?.friends.find(entry=>entry.profile.id===person.id);
    const run=(label:string,op:string,icon?:string)=>button(label,()=>void this.command(op,{target:person.id},()=>this.friends()),icon);
    const contents:HTMLElement[]=[detail];
    if(relation?.state==='received') contents.push(run('Aceitar amizade','friend-accept'),run('Recusar amizade','friend-refuse'));
    else if(relation?.state==='sent') contents.push(run('Cancelar solicitação','friend-cancel'));
    else if(relation?.state==='friend') contents.push(button('Enviar mensagem',()=>this.openChat('private',person),'chat'),
      run('Remover amigo','friend-remove'));
    else contents.push(run('Adicionar amigo','friend-request','convite'));
    if(this.view?.team?.leader===this.view?.self&&this.view?.team) contents.push(run('Convidar para equipe','team-invite','equipe'));
    contents.push(run('Desafiar para duelo','duel-invite','duelo'),run('Bloquear jogador','block','bloqueio'),
      button('Denunciar jogador',()=>this.denounce(person)),button('Voltar ao multiplayer',()=>this.menu()));
    this.ui.show('Perfil do jogador',contents);
  }
  private denounce(person:Profile,message?:number){
    const reason=document.createElement('textarea');
    reason.setAttribute('aria-label','Motivo da denúncia');
    reason.maxLength=160;
    this.ui.show('Denunciar jogador',[create('p',person.name),reason,button('Enviar denúncia',
      ()=>void this.command('report',{target:person.id,reason:reason.value,message},()=>this.menu()))]);
  }
  friends(){
    const input=document.createElement('input');
    input.type='search';input.maxLength=22;input.placeholder='Nome do campeão';input.setAttribute('aria-label','Nome do campeão');
    const result=create('div','','social-results');
    const submit=async()=>{
      try{
        const players=await this.ui.request<Profile[]>({kind:'search',name:input.value});
        result.replaceChildren(...(players.length?players.map(person=>button(name(person)+' · '+online(person),()=>this.profile(person))):
          [create('p','Nenhum campeão encontrado.')]));
      }catch(error){this.report(error);}
    };
    input.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();void submit();}};
    const rows:HTMLElement[]=[input,button('Buscar jogadores',()=>void submit()),result];
    for(const entry of this.view?.friends??[]){
      rows.push(button(name(entry.profile)+' · '+(entry.state==='friend'?online(entry.profile):entry.state==='sent'?'Pedido enviado':'Pedido recebido'),
        ()=>this.profile(entry.profile),entry.profile.online?'online':undefined));
    }
    for(const person of this.view?.blocked??[]) rows.push(button('Desbloquear '+person.name,
      ()=>void this.command('unblock',{target:person.id},()=>this.friends()),'bloqueio'));
    rows.push(button('Atualizar amigos',()=>void this.poll().then(()=>this.friends()).catch(error=>this.report(error))),
      button('Voltar ao multiplayer',()=>this.menu()));
    this.ui.show('Amigos',rows);
  }
  team(){
    const team=this.view?.team;
    const rows:HTMLElement[]=team?[]:[create('p','Você pode jogar com até dois aliados.'),
      button('Criar equipe',()=>void this.command('team-create',{},()=>this.team()),'equipe')];
    if(team) for(const member of team.members){
      const card=create('article','','social-card');
      card.append(create('strong',name(member)+(member.id===team.leader?' · Líder':'')),
        create('small',online(member)+' · '+member.region+(member.room!==undefined?' · Sala '+(member.room+1):'')),
        create('p','HP '+member.hp+'/'+member.maxHp+' · MP '+member.mp+'/'+member.maxMp));
      if(team.leader===this.view?.self&&member.id!==team.leader){
        card.append(button('Transferir liderança',()=>void this.command('team-leader',{target:member.id},()=>this.team())),
          button('Expulsar '+member.name,()=>void this.command('team-kick',{target:member.id},()=>this.team())));
      }
      rows.push(card);
    }
    if(team) rows.push(button('Buscar jogador para convidar',()=>this.friends(),'convite'),
      button('Sair da equipe',()=>void this.command('team-leave',{},()=>this.team())));
    if(this.view?.proposal) rows.push(this.proposal(this.view.proposal));
    rows.push(button('Voltar ao multiplayer',()=>this.menu()));
    this.ui.show('Minha equipe',rows);
  }
  openChat(channel:Message['channel']='region',target?:Profile){
    const list=create('div','','social-messages');
    list.setAttribute('aria-live','polite');
    const older=button('Mensagens anteriores',()=>{if(this.chat) void this.fetchChat(this.chat,true).catch(error=>this.report(error));});
    older.hidden=true;
    const chat=this.chat={channel,target,list,older,shown:new Set<number>()};
    const input=document.createElement('input');
    input.maxLength=240;input.setAttribute('aria-label','Mensagem');input.placeholder='Escreva uma mensagem';
    const send=()=>{
      const submitted=input.value;
      if(submitted.trim()) void this.command('chat-send',{channel,target:target?.id,text:submitted},()=>{
        if(input.value===submitted) input.value='';
        void this.fetchChat(chat).catch(error=>this.report(error));
      });
    };
    input.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();send();}};
    const tools=create('div','','social-menu');
    tools.append(button('Regional',()=>this.openChat('region')),button('Equipe',()=>this.openChat('team')),
      button('Privado',()=>this.friends()));
    this.ui.show('Chat',[tools,create('small',channel==='region'?'Canal regional':channel==='team'?'Canal de equipe':target?.name),
      older,list,input,button('Enviar mensagem',send,'chat'),button('Voltar ao multiplayer',()=>this.menu())]);
    void this.fetchChat(chat).catch(error=>this.report(error));
  }
  private async fetchChat(chat:NonNullable<SocialPanel['chat']>,older=false){
    const {channel,target}=chat;
    const result=await this.ui.request<{messages:Message[];more:boolean}>({
      kind:'chat',channel,...(target?{target:target.id}:{}),...(older&&chat.cursor?{before:chat.cursor}:{}),
    });
    if(this.chat!==chat||this.ui.heading()!=='Chat') return;
    const fresh=result.messages.filter(message=>!chat.shown.has(message.id));
    const rows=fresh.map(message=>{
      chat.shown.add(message.id);
      const row=create('article','','social-message');
      row.append(create('strong',message.name+' · '+new Intl.DateTimeFormat('pt-BR',{timeStyle:'short'}).format(message.time)),
        create('p',message.text));
      if(message.sender!==this.view?.self){
        const user:Profile={id:message.sender,name:message.name,class:'guerreiro',female:false,level:1,online:false};
        row.append(button('Denunciar mensagem',()=>this.denounce(user,message.id)));
      }
      return row;
    });
    if(older) chat.list.prepend(...rows);else chat.list.append(...rows);
    if(result.messages.length){
      chat.cursor=Math.min(chat.cursor??Infinity,result.messages[0].id);
      chat.older.hidden=!result.more;
    }
    if(!older&&fresh.some(message=>message.sender!==this.view?.self)){
      await this.ui.request<SocialView>(undefined,{op:'chat-read',channel,target:target?.id});
      chat.list.scrollTop=chat.list.scrollHeight;
    }
  }
  arena(){
    const waiting=Boolean(this.view?.queue);
    const rows=[create('p',waiting?'Procurando um adversário de nível próximo.':'Entre na fila para disputar uma partida ranqueada. Duelos amistosos são enviados pelo perfil.'),
      button(waiting?'Sair da fila':'Buscar adversário',()=>void this.command(waiting?'queue-leave':'queue-join',{},()=>this.arena()),'duelo'),
      button('Voltar ao multiplayer',()=>this.menu())];
    this.ui.show('Arena PvP',rows);
  }
  dungeons(){
    const rows=(this.view?.dungeons??[]).map(entry=>{
      const card=create('article','','social-card');
      card.append(create('strong',entry.name+' · Nv. '+entry.level),
        create('small',entry.ready?'Disponível para o campeão':'Nível ou recarga pendente'),
        button('Ir até a entrada',()=>this.ui.travel(dungeonInfo(entry.id).entry)));
      if(this.view?.team?.leader===this.view?.self&&this.view?.team){
        const propose=button('Convidar equipe',()=>this.offer('propose-dungeon',{dungeon:entry.id}),'convite');
        propose.disabled=!entry.ready;
        card.append(propose);
      }
      return card;
    });
    this.ui.show('Masmorras multiplayer',[...rows,button('Voltar ao multiplayer',()=>this.menu())]);
  }
  async rank(category:RankCategory='level',page=0){
    try{
      const result=await this.ui.request<{rows:RankRow[];self?:RankRow;more:boolean}>({kind:'ranking',category,page});
      const filters=create('div','','social-menu');
      for(const id of Object.keys(labels) as RankCategory[]) filters.append(button(labels[id],()=>void this.rank(id)));
      const row=(player:RankRow)=>create('p',player.position+'º · '+name({...player,online:false})+' · '+player.value);
      const rows:HTMLElement[]=[filters,create('h3',labels[category]),...(result.rows.length?result.rows.map(row):[create('p','Nenhum campeão nesta página.')])];
      if(result.self) rows.push(create('strong','Sua posição · '+result.self.position+'º · '+result.self.value));
      if(page>0) rows.push(button('Página anterior',()=>void this.rank(category,page-1)));
      if(result.more) rows.push(button('Próxima página',()=>void this.rank(category,page+1)));
      rows.push(button('Voltar ao multiplayer',()=>this.menu()));
      this.ui.show('Ranking',rows);
    }catch(error){this.report(error);}
  }
  result(result:CombatResult){
    const winner=result.fighters.find(member=>member.id===result.winner);
    const loser=result.fighters.find(member=>member.id===result.loser);
    const rows=[create('p',result.reason),create('p','Turnos realizados · '+result.turns)];
    if(winner) rows.push(create('p','Vencedor · '+winner.name));
    if(loser) rows.push(create('p','Derrotado · '+loser.name));
    for(const person of result.fighters) rows.push(create('p',person.name+' · '+person.damage+' de dano'));
    if(result.mode==='ranked') rows.push(create('p','Pontuação na arena · '+(result.points>0?'+':'')+result.points));
    if(result.reward) rows.push(create('h3','Sua recompensa'),this.ui.rewards(result.reward));
    rows.push(button('Continuar',()=>void this.command('result-read',{id:result.id},()=>this.menu())));
    this.ui.show(result.mode==='coop'?(result.victory?'Vitória cooperativa':'Batalha encerrada'):'Resultado da arena',rows);
  }
}
