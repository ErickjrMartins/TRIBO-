import './style.css';
import {classes,distance,monsters,maxSkillRank,skill,skillPoints,skillUpgradeRequirement,spawns,stats,terrainAt,xpRequired,type Class,type Player,type Point} from '../shared/game.js';
import {figure,mountWorld,World} from './world.js';
import {heroBattleArt} from './battle-art.js';
import {areaAt} from '../shared/world-map.js';

const screen=document.querySelector<HTMLElement>('#screen')!;
const controls=document.querySelector<HTMLElement>('#controls')!;
const arena=document.querySelector<HTMLElement>('#battle')!;
const shell=document.querySelector<HTMLElement>('.shell')!;
const board=document.querySelector<HTMLElement>('#world')!;
const notice=document.querySelector<HTMLElement>('#notice')!;
const modal=document.querySelector<HTMLDialogElement>('#modal')!;
const mode=document.querySelector<HTMLElement>('#mode')!;
type Save={revision:number;state:Player};
type Reply={save?:Save|null;token?:string;message?:string;online?:boolean;result?:{path:Point[];events:string[];outcome:string}};
let save:Save|null=null;
let token=sessionStorage.getItem('tribo.session')??'';
let working=false;
let scene:World|undefined;
let mapGame:ReturnType<typeof mountWorld>|undefined;
let ready=false;
let respawnTimer:number|undefined;
let battleHero:{key:string;element:HTMLPictureElement|HTMLImageElement}|undefined;
type Layout='portrait'|'landscape';
const physicalLayout=window.matchMedia('(orientation: landscape)');
let layoutPreference=sessionStorage.getItem('tribo.layout') as Layout|null;

function refreshLayout(){
  const layout=layoutPreference??(physicalLayout.matches?'landscape':'portrait');
  document.documentElement.dataset.layout=layout;
  for(const toggle of document.querySelectorAll<HTMLButtonElement>('.orientation-toggle')){
    toggle.textContent=layout==='portrait'?'Girar para horizontal':'Girar para vertical';
  }
  requestAnimationFrame(()=>{if(ready) scene?.scale.refresh();});
}

function orientationButton(){
  const layout=document.documentElement.dataset.layout;
  return button(layout==='portrait'?'Girar para horizontal':'Girar para vertical',()=>{
    layoutPreference=document.documentElement.dataset.layout==='portrait'?'landscape':'portrait';
    sessionStorage.setItem('tribo.layout',layoutPreference);
    refreshLayout();
    const orientation=window.screen.orientation as ScreenOrientation & {lock?:(mode:Layout)=>Promise<void>};
    if(navigator.maxTouchPoints>0&&orientation?.lock){
      const selected=layoutPreference;
      const enterFullscreen=document.fullscreenElement?Promise.resolve():document.documentElement.requestFullscreen?.();
      void enterFullscreen?.then(()=>orientation.lock!(selected)).catch(()=>{ /* O modo de interface já foi aplicado. */ });
    }
  },'secondary orientation-toggle');
}
physicalLayout.addEventListener('change',refreshLayout);
refreshLayout();
document.querySelector('header')!.append(orientationButton());

async function api(path:string,method='GET',body?:object):Promise<Reply>{
  const response=await fetch('/api'+path,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:body?JSON.stringify(body):undefined});
  const data=await response.json();
  if(response.status===401&&path.startsWith('/player')){
    token='';
    sessionStorage.removeItem('tribo.session');
    save=null;
    render();
  }
  if(!response.ok){
    if(response.status===409 && data.save){
      save=data.save;
      render();
    }
    throw new Error(data.error||'Servidor indisponível.');
  }
  return data;
}

function button(label:string,run:()=>void,style=''){
  const b=document.createElement('button');
  b.type='button';
  b.textContent=label;
  b.className=style;
  b.onclick=run;
  return b;
}
function text(tag:string,value:string,style=''){
  const el=document.createElement(tag);
  el.textContent=value;
  el.className=style;
  return el;
}
function inform(message:string){
  notice.textContent=message;
  const battleLog=arena.querySelector('.battle-log');
  if(battleLog) battleLog.textContent=message;
}
function show(title:string,content:HTMLElement[]){
  if(modal.open) modal.close();
  modal.replaceChildren(text('h2',title),...content,button('Fechar',()=>modal.close(),'secondary'));
  modal.showModal();
}
async function run(action:()=>Promise<void>){
  if(working) return;
  working=true;
  try{await action();}
  catch(error){inform((error as Error).message);}
  finally{working=false;}
}
async function act(action:string,data:object={},after?:()=>void){
  await run(async()=>{
    const reply=await api('/player/action','POST',{action,revision:save!.revision,...data});
    const result=reply.result!;
    if(action==='attack'||action==='skill'){
      await strike(false);
    }
    save=reply.save!;
    if(action==='fight'||action==='move') inform('');
    render(result.path);
    if(action==='fight'&&result.events.length) void strike(true);
    if(result.events.length) inform(result.events.join(' '));
    if(result.outcome) show(result.outcome,result.events.map(event=>text('p',event)));
    after?.();
  });
}
function logout(){
  void run(async()=>{
    await api('/player/session','DELETE');
    token='';
    sessionStorage.removeItem('tribo.session');
    save=null;
    inform('');
    render();
  });
}
function login(){
  screen.innerHTML=`
    <section class="entry">
      <div class="landscape" aria-hidden="true"><span>✦</span><i></i><b></b></div>
      <h1>Entre no Vale</h1>
      <p>Explore a floresta, enfrente criaturas e encontre o seu próximo equipamento.</p>
      <form>
        <label>E-mail<input name="email" type="email" autocomplete="email" required placeholder="seu@email.com"></label>
        <label>Senha<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required placeholder="Mínimo de 8 caracteres"></label>
        <div class="row"><button type="submit" value="login">Entrar</button><button type="submit" value="register" class="secondary">Criar conta</button></div>
      </form>
    </section>`;
  const form=screen.querySelector('form')!;
  form.onsubmit=event=>{
    event.preventDefault();
    const which=(event as SubmitEvent).submitter as HTMLButtonElement;
    void run(async()=>{
      const reply=await api('/auth/'+(which?.value??'login'),'POST',Object.fromEntries(new FormData(form)));
      if(!reply.token){inform(reply.message??'Cadastro recebido.');return;}
      token=reply.token;
      sessionStorage.setItem('tribo.session',token);
      save=(await api('/player')).save??null;
      inform('');
      render();
    });
  };
}
function choose(){
  screen.replaceChildren(text('h1','Escolha seu personagem'),text('p','Escolha a aparência e a classe. As duas versões de cada classe têm os mesmos atributos.'));
  const name=document.createElement('input');
  name.placeholder='Nome do personagem';
  name.maxLength=22;
  name.setAttribute('aria-label','Nome do personagem');
  screen.append(name);
  const grid=text('div','','choices');
  let selected:{class:Class;female:boolean}|undefined;
  const cards:HTMLButtonElement[]=[];
  for(const job of Object.keys(classes) as Class[]) for(const female of [false,true]){
    const c=classes[job];
    const card=button('',()=>{
      selected={class:job,female};
      for(const other of cards) other.setAttribute('aria-pressed',String(card===other));
    },'choice '+job);
    card.setAttribute('aria-pressed','false');
    const portrait=figure(job,female);
    portrait.className='portrait';
    portrait.setAttribute('aria-hidden','true');
    card.append(portrait,text('strong',female?c.feminine:c.name),text('small',c.skills[0]));
    cards.push(card);
    grid.append(card);
  }
  screen.append(grid,button('Entrar no mapa',()=>void run(async()=>{
    if(!selected){inform('Escolha um personagem.');return;}
    const reply=await api('/player','POST',{name:name.value,...selected});
    save=reply.save!;
    inform('Toque no terreno para andar. Toque em um monstro para vê-lo.');
    render();
  })),button('Sair',logout,'secondary'));
}
function meter(label:string,current:number,max:number,style:string){
  const wrap=text('div','','meter '+style);
  const bar=document.createElement('progress');
  bar.max=max;
  bar.value=current;
  bar.setAttribute('aria-label',label);
  bar.setAttribute('aria-valuetext',current+' de '+max);
  wrap.append(text('span',label+' '+current+'/'+max),bar);
  return wrap;
}
function inventory(){
  const p=save!.state;
  const items=p.items.map(item=>{
    const equipped=p.equipped[item.slot]===item.id;
    const row=text('div','','loot');
    const stat=['HP','MP','ATK','MAG','DEF','RES','AGI','CRIT'][item.stat??0];
    row.append(text('strong',item.name),text('small',item.slot+' · '+item.rarity+' · Nv. '+item.level+' · +'+item.bonus+' '+stat));
    const equip=button(equipped?'Equipado':'Equipar',()=>{modal.close();void act('equip',{id:item.id});},'secondary');
    equip.disabled=equipped||p.level<item.level;
    row.append(equip);
    return row;
  });
  show('Inventário',[text('p',p.items.length+'/24 equipamentos · '+p.potions+' poções'),...items]);
}
function openSkillTree(){
  const p=save!.state;
  const branch=text('div','','skill-tree');
  for(const index of [0,1,2]){
    const rank=p.skillRanks?.[index]??0;
    const s=skill(p.class,index,rank);
    const requirement=skillUpgradeRequirement(p,index);
    const node=text('article','','skill-node');
    node.append(
      text('strong',s.name),
      text('small','Nv. '+s.level+' · '+s.cost+' MP · Grau '+rank+'/'+maxSkillRank),
      text('p',rank?'Bônus de dano: +'+rank*10+'%':'Dano base'),
    );
    const upgrade=button(requirement||'Aprimorar · 1 ponto',()=>void act('upgradeSkill',{skill:index},openSkillTree),'secondary');
    upgrade.disabled=Boolean(requirement);
    node.append(upgrade);
    branch.append(node);
  }
  show('Árvore de habilidades',[text('p','Pontos disponíveis: '+skillPoints(p),'skill-points'),branch]);
}
function inspect(id:number){
  if(!save||working) return;
  const spawn=spawns[id];
  const m=monsters[spawn.kind];
  const gap=distance(save.state.pos,spawn);
  const fight=button(gap<=1?'Enfrentar':'Aproximar-se',()=>{
    modal.close();
    if(gap<=1) void act('fight',{spawn:id});
    else void act('move',{x:spawn.x,y:spawn.y}).then(()=>inspect(id));
  });
  const portrait=figure(spawn.kind);
  portrait.className='portrait';
  const boss='boss' in m;
  show(m.name+' · Nv. '+m.level,[portrait,text('p',boss?'Chefão':m.level>save.state.level+2?'Encontro difícil':'Encontro comum'),text('p',m.xp+' XP · '+m.gold+' ouro · '+(boss?'equipamento garantido':'possibilidade de equipamento')),fight]);
}
function battleButton(label:string,symbol:string,run:()=>void,primary=false){
  const action=button(label,run,'battle-action'+(primary?' primary':''));
  const icon=text('span',symbol,'battle-icon');
  icon.setAttribute('aria-hidden','true');
  action.prepend(icon);
  return action;
}
async function strike(enemy:boolean){
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sprite=arena.querySelector(enemy?'.foe .fighter-art':'.hero .fighter-art');
  if(sprite) await sprite.animate([
    {translate:'0 0'},
    {translate:(enemy?'-18px':'18px')+' -6px',offset:.45},
    {translate:'0 0'},
  ],{duration:190,easing:'ease-out'}).finished.catch(()=>{});
}
function renderBattle(p:Player,battle:NonNullable<Player['battle']>){
  const spawn=spawns[battle.spawn];
  const {kind}=spawn;
  arena.dataset.terrain=terrainAt(spawn)??'forest';
  const foe=monsters[kind];
  const boss='boss' in foe;
  const a=stats(p);
  const content=text('div','','battle-content');
  const top=text('div','','battle-top');
  const tools=text('div','','battle-tools');
  tools.append(orientationButton());
  top.append(tools);
  if(boss){
    top.append(text('span','Chefão · Nv. '+foe.level,'battle-tag'),
      text('h1',foe.name),meter('Vida do chefão',battle.hp,foe.hp,'hp boss-health'));
  }
  const stage=text('div','','battle-stage');
  const hero=text('div','','fighter hero');
  const opponent=text('div','','fighter foe'+(boss?' boss':''));
  const heroKey=p.class+':'+p.female;
  if(battleHero?.key!==heroKey) battleHero={key:heroKey,element:heroBattleArt(p)};
  const heroArt=battleHero.element;
  const heroSprite=heroArt instanceof HTMLPictureElement?heroArt.querySelector('img')!:heroArt;
  const foeArt=figure(kind);
  heroSprite.className=foeArt.className='fighter-art';
  heroArt.setAttribute('aria-hidden','true');
  foeArt.setAttribute('aria-hidden','true');
  const heroBody=text('div','','fighter-body');
  const foeBody=text('div','','fighter-body');
  heroBody.append(heroArt);
  foeBody.append(foeArt);
  hero.append(heroBody,text('strong',p.name+' · Nv. '+p.level),meter('HP',p.hp,a[0],'hp'),meter('MP',p.mp,a[1],'mp'));
  opponent.append(foeBody);
  if(!boss) opponent.append(text('strong',foe.name+' · Nv. '+foe.level),meter('HP do inimigo',battle.hp,foe.hp,'hp'));
  if(battle.poison>0) opponent.append(text('small','Envenenado · '+battle.poison,'poison'));
  stage.append(hero,opponent);
  const log=text('p',notice.textContent??'','battle-log');
  log.setAttribute('role','status');
  const actions=document.createElement('nav');
  actions.className='battle-actions';
  actions.setAttribute('aria-label','Ações de batalha');
  actions.append(
    battleButton('Atacar','⚔',()=>void act('attack'),true),
    battleButton('Habilidades','✦',()=>{
      const abilities=[0,1,2].map(index=>{
        const rank=p.skillRanks?.[index]??0;
        const s=skill(p.class,index,rank);
        const b=button(s.name+(rank?' · Grau '+rank:'')+' · '+s.cost+' MP'+(p.level<s.level?' · Nv. '+s.level:p.mp<s.cost?' · Mana insuficiente':''),()=>{modal.close();void act('skill',{skill:index});},'secondary');
        b.disabled=p.level<s.level||p.mp<s.cost;
        return b;
      });
      show('Habilidades',abilities);
    }),
    battleButton('Defender','◈',()=>void act('defend')),
    battleButton('Itens','✚',()=>show('Itens',[button('Poção de vida ×'+p.potions,()=>{modal.close();void act('potion');},'secondary')])),
    battleButton('Fugir','➜',()=>void act('flee')),
  );
  content.append(top,log,stage,actions);
  arena.replaceChildren(content);
}
function openMapMenu(){
  show('Menu do mapa',[
    button('Árvore de habilidades',openSkillTree,'secondary'),
    button('Inventário',inventory,'secondary'),
    button('Descansar',()=>{modal.close();void act('rest');},'secondary'),
    button('Sair',()=>{modal.close();logout();},'secondary'),
  ]);
}
function render(path:Point[]=[]){
  clearTimeout(respawnTimer);
  const wasBattling=!arena.hidden;
  const boardWasHidden=board.hidden;
  const battling=Boolean(save?.state.battle);
  arena.hidden=!battling;
  shell.inert=battling;
  document.body.classList.toggle('in-battle',battling);
  document.body.classList.toggle('in-world',Boolean(save)&&!battling);
  if(save?.state.battle){
    renderBattle(save.state,save.state.battle);
    return;
  }
  if(wasBattling){
    battleHero=undefined;
    arena.replaceChildren();
  }
  screen.hidden=false;
  board.hidden=!save;
  controls.hidden=!save;
  if(!save&&mapGame){
    mapGame.destroy(true);
    mapGame=undefined;
    scene=undefined;
    ready=false;
  }
  if(!token){login();return;}
  if(!save){choose();return;}
  const p=save.state;
  const heading=text('div','','summary');
  const role=classes[p.class];
  const identity=text('div','','map-identity');
  identity.append(text('strong',p.name+' · Nv. '+p.level),
    text('small',(p.female?role.feminine:role.name)+' · '+(areaAt(p.pos)?.name??'Vale do Freixo')));
  heading.append(identity,text('span','◈ '+p.gold+' ouro'));
  screen.replaceChildren(heading,p.level<50?meter('XP',p.xp,xpRequired(p.level),'xp'):text('small','Nível máximo'));
  if(!scene){
    board.setAttribute('aria-busy','true');
    scene=new World();
    scene.onMove=pt=>{
      if(!areaAt(pt)){inform('Área ainda não desbloqueada.');return;}
      if(save&&distance(save.state.pos,pt)) void act('move',pt);
    };
    scene.onMonster=inspect;
    scene.onRest=()=>void act('rest');
    scene.onWalk=moving=>{board.dataset.walking=String(moving);};
    scene.onReady=()=>{
      ready=true;
      if(save&&!save.state.battle) scene?.updateState(save.state);
      board.setAttribute('aria-busy','false');
      scene?.scale.refresh();
    };
    mapGame=mountWorld(scene);
  }else if(ready){
    if(wasBattling||boardWasHidden) scene.scale.refresh();
    scene.updateState(p,path);
  }
  const respawns=Object.values(p.respawn).filter(t=>t>Date.now());
  if(respawns.length&&!p.battle) respawnTimer=window.setTimeout(()=>{if(save?.state===p&&!working) render();else if(save?.state===p) respawnTimer=window.setTimeout(()=>{if(save?.state===p) render();},250);},Math.min(...respawns)-Date.now()+25);
  const zoom=button('+',()=>scene?.zoom(1.28),'secondary');
  zoom.setAttribute('aria-label','Aproximar mapa');
  const unzoom=button('−',()=>scene?.zoom(1/1.28),'secondary');
  unzoom.setAttribute('aria-label','Afastar mapa');
  const center=button('⌖',()=>scene?.recenter(),'secondary');
  center.setAttribute('aria-label','Centralizar no personagem');
  const camera=text('div','','map-camera');
  camera.append(unzoom,center,zoom);
  controls.replaceChildren(button('Menu',openMapMenu,'secondary'),camera);
}
void run(async()=>{
  const cfg=await api('/config');
  mode.textContent=cfg.online?'Online':'Modo de teste';
  if(token) save=(await api('/player')).save??null;
  render();
});
render();
