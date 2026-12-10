import {achievements,equippedTitle,journeyGoals,type AchievementId,type Festival} from '../shared/journey.js';
import type {Player} from '../shared/game.js';
import {stackDefinition} from '../shared/inventory.js';

const art=import.meta.glob<string>('./journey-art/*.png',{eager:true,query:'?url',import:'default'});
const node=(tag:string,value='',style='')=>{
  const item=document.createElement(tag);
  item.className=style;
  item.textContent=value;
  return item;
};
const icon=(name:string)=>{
  const image=new Image();
  image.src=art['./journey-art/'+name+'.png'];
  image.alt='';
  image.className='journey-icon';
  return image;
};
type Action=(action:string,data:object)=>void;
const button=(name:string,click:()=>void)=>{
  const control=node('button',name,'secondary') as HTMLButtonElement;
  control.type='button';
  control.onclick=click;
  return control;
};
const tabs=['Conquistas','Diárias','Semanais','Eventos'] as const;
export type JourneyTab=typeof tabs[number];

export function rewardCount(player:Player,now:number,festival?:Festival){
  return journeyGoals(player,now,festival).filter(goal=>goal.amount>=goal.target&&!goal.claimed).length+
    Object.entries(achievements).filter(([id,goal])=>goal.measure(player)>=goal.target&&!player.journey?.claimed['achievement/'+id]).length;
}

export function journeyView(player:Player,now:number,festival:Festival|undefined,tab:JourneyTab,
  open:(tab:JourneyTab)=>void,act:Action,daily:()=>void){
  const nav=node('nav','','journey-tabs');
  nav.setAttribute('aria-label','Jornada');
  for(const name of tabs){
    const control=button(name,()=>open(name));
    control.setAttribute('aria-pressed',String(name===tab));
    nav.append(control);
  }
  const cards=node('div','','bodywide-list journey-list');
  const box=(entry:{name:string;description:string;art:string;target:number;prize:{xp:number;gold:number;stack:Parameters<typeof stackDefinition>[0];quantity:number}},
    progress:number,key:string,claimed:boolean)=>{
    const card=node('article','','journey-card');
    const title=node('h3',entry.name);
    title.prepend(icon(entry.art));
    const completion=node('progress') as HTMLProgressElement;
    completion.max=entry.target;
    completion.value=Math.min(progress,entry.target);
    completion.setAttribute('aria-label',entry.name);
    const reward=entry.prize;
    card.append(title,node('p',entry.description),completion,node('small',Math.min(progress,entry.target)+'/'+entry.target),
      node('p',reward.gold+' ouro · '+reward.xp+' XP · '+reward.quantity+' × '+stackDefinition(reward.stack)?.name));
    if(claimed) card.append(node('small','Baú resgatado'));
    else if(progress>=entry.target){
      const claim=button('Abrir baú',()=>act('journeyClaim',{id:key}));
      claim.prepend(icon('bau_especial'));
      claim.setAttribute('aria-label','Abrir baú de '+entry.name);
      card.append(claim);
    }
    return card;
  };
  if(tab==='Conquistas'){
    for(const [id,entry] of Object.entries(achievements)){
      const value=entry.measure(player);
      const key='achievement/'+id;
      const card=box(entry,value,key,Boolean(player.journey?.claimed[key]));
      if(value>=entry.target||player.journey?.earned[id as AchievementId]!==undefined){
        const wearing=player.journey?.title===id;
        card.append(button(wearing?'Remover título':'Equipar '+entry.title,()=>act('journeyTitle',{id:wearing?null:id})));
      }
      cards.append(card);
    }
    return [nav,node('p',equippedTitle(player)?'Título equipado · '+equippedTitle(player):'Conquiste e escolha seu título.'),cards];
  }
  const kind=tab==='Diárias'?'daily':tab==='Semanais'?'week':'festival';
  const goals=journeyGoals(player,now,festival).filter(goal=>goal.key.startsWith(kind+'/'));
  for(const goal of goals) cards.append(box(goal,goal.amount,goal.key,goal.claimed));
  const intro=tab==='Diárias'?button('Ver missões diárias',daily):
    node('p',tab==='Semanais'?'Os objetivos semanais renovam na segunda-feira, à meia-noite UTC.':
      festival&&now<festival.end?'Período do festival · '+new Date(festival.start).toLocaleDateString('pt-BR',{timeZone:'UTC'})+
        ' a '+new Date(festival.end).toLocaleDateString('pt-BR',{timeZone:'UTC'})+' (UTC).':'Nenhum evento ativo.');
  return [nav,intro,cards];
}

export const beginnerGuideIcon=()=>icon('guia_iniciante');
