import {effectURL,type Effect} from './visual-effects.js';
import fire from './battle-art/bola-de-fogo.webp';
import ice from './battle-art/lanca-de-gelo.webp';

const spells=[
  {name:'fogo',sprite:fire,duration:350},
  {name:'gelo',sprite:ice,duration:315},
] as const;

let loaded=false;
export function preloadSpells(){
  if(loaded) return;
  loaded=true;
  for(const spell of spells) new Image().src=spell.sprite;
}

export function visiblePoint(image:HTMLImageElement,x:number,y:number,stage:DOMRect){
  const imageBox=image.getBoundingClientRect();
  const ratio=image.naturalWidth/image.naturalHeight||1;
  const height=Math.min(imageBox.height,imageBox.width/ratio);
  const width=height*ratio;
  return {
    x:imageBox.left-stage.left+(imageBox.width-width)/2+width*x,
    y:imageBox.bottom-stage.top-height+height*y,
  };
}

export async function animateSpell(stage:Element,element:Effect,target:HTMLElement,miss:boolean,cue:{release:()=>void;impact:()=>void},body:HTMLElement){
  const spell=element==='bola_fogo'?spells[0]:element==='projetil_gelo'?spells[1]:{name:element,sprite:effectURL(element),duration:290};
  const caster=body.querySelector<HTMLImageElement>('.fighter-art');
  const enemy=target.querySelector<HTMLImageElement>('.fighter-art');
  if(!spell||!caster||!enemy) return false;
  const area=stage.getBoundingClientRect();
  const left=enemy.getBoundingClientRect().left<caster.getBoundingClientRect().left;
  const start=visiblePoint(caster,left?.17:.83,.22,area);
  const end=visiblePoint(enemy,miss?.85:.44,miss?.25:.48,area);
  const ball=new Image();
  ball.src=spell.sprite;
  ball.alt='';
  ball.className='spell-projectile';
  ball.dataset.spell=spell.name;
  stage.append(ball);
  cue?.release();
  const angle=Math.atan2(end.y-start.y,end.x-start.x);
  const position=(x:number,y:number,scale:number)=>`translate(${x}px,${y}px) translate(-50%,-50%) rotate(${angle}rad) scale(${scale})`;
  try{
    await ball.animate([
      {transform:position(start.x,start.y,.55),opacity:.5},
      {opacity:1,offset:.2},
      {transform:position(end.x,end.y,1),opacity:1},
    ],{duration:spell.duration,easing:'ease-in',fill:'both'}).finished;
  }catch{ return true; }
  finally{ ball.remove(); }
  if(!stage.isConnected) return true;
  cue?.impact();
  if(miss) return true;

  const impact=document.createElement('span');
  impact.className='spell-impact';
  impact.dataset.spell=spell.name;
  impact.style.left=end.x+'px';
  impact.style.top=end.y+'px';
  impact.setAttribute('aria-hidden','true');
  for(let i=0;i<8;i++){
    const shard=document.createElement('i');
    shard.style.setProperty('--ray',i*45+12+'deg');
    impact.append(shard);
  }
  stage.append(impact);
  const animation=impact.animate([
    {scale:.3,opacity:1,offset:0},{scale:1.05,opacity:1,offset:.29},{scale:1.4,opacity:0},
  ],{duration:325,easing:'ease-out',fill:'both'});
  await animation.finished.catch(()=>{}).finally(()=>impact.remove());
  return true;
}
