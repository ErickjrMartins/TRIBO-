import type {Class} from '../shared/game.js';
import bladeIcon from './fury-art/golpe_devastador.png';
import arrowsIcon from './fury-art/chuva_flechas.png';
import meteorIcon from './fury-art/meteoro.png';
import fireball from './battle-art/bola-de-fogo.webp';

const arts={guerreiro:bladeIcon,arqueiro:arrowsIcon,mago:meteorIcon};
type Landing={x:number;y:number};

export function furyIcon(role:Class){
  const icon=new Image();
  icon.src=arts[role];
  icon.alt='';
  icon.className='fury-icon';
  return icon;
}

async function drop(stage:Element,visual:'sword'|'arrow'|'meteor',end:Landing,delay=0,drift=0){
  const sprite=visual==='meteor'?new Image():document.createElement('span');
  if(sprite instanceof HTMLImageElement){
    sprite.src=fireball;
    sprite.alt='';
  }
  sprite.className='fury-drop';
  sprite.dataset.visual=visual;
  sprite.setAttribute('aria-hidden','true');
  stage.append(sprite);
  const angle=visual==='meteor'?'78deg':visual==='arrow'?'-11deg':'0deg';
  const position=(x:number,y:number)=>`translate(${x}px,${y}px) translate(-50%,-96%) rotate(${angle})`;
  try{
    await sprite.animate([
      {transform:position(end.x-drift,-24),opacity:0},
      {opacity:1,offset:.18},
      {transform:position(end.x,end.y),opacity:1},
    ],{duration:visual==='arrow'?330:450,delay,easing:'cubic-bezier(.48,.08,.78,.64)',fill:'both'}).finished;
  }catch{ /* A arena pode ser fechada durante a animação. */ }
  finally{sprite.remove();}
}

function groundBurst(stage:Element,role:Class,point:Landing,center=false){
  const burst=document.createElement('span');
  burst.className='fury-burst';
  burst.dataset.special=role;
  if(center) burst.classList.add('fury-burst-center');
  burst.style.left=point.x+'px';
  burst.style.top=point.y+'px';
  burst.setAttribute('aria-hidden','true');
  for(let i=0;i<7;i++){
    const spark=document.createElement('i');
    spark.style.setProperty('--ray',i*29+183+'deg');
    burst.append(spark);
  }
  stage.append(burst);
  void burst.animate([
    {scale:.22,opacity:1},{scale:1.04,opacity:1,offset:.25},{scale:1.4,opacity:0},
  ],{duration:390,easing:'ease-out',fill:'both'}).finished.catch(()=>{}).finally(()=>burst.remove());
}

export async function animateFury(stage:Element,role:Class,enemies:number[]){
  const rect=stage.getBoundingClientRect();
  const targets=enemies.flatMap(id=>{
    const body=stage.querySelector(`.foe[data-enemy="${id}"] .fighter-body`);
    if(!body) return [];
    const bounds=body.getBoundingClientRect();
    return [{x:bounds.left+bounds.width/2-rect.left,y:bounds.bottom-rect.top}];
  });
  if(!targets.length) return;

  if(role==='arqueiro'){
    await Promise.all(targets.flatMap(point=>Array.from({length:7},(_,index)=>{
      const spread=(index-3)*8;
      return drop(stage,'arrow',{x:point.x+spread,y:point.y-3-Math.abs(spread)*.2},index*19,34);
    })));
  }else{
    const center={x:targets.reduce((sum,point)=>sum+point.x,0)/targets.length,
      y:Math.max(...targets.map(point=>point.y))};
    await drop(stage,role==='guerreiro'?'sword':'meteor',center,0,role==='mago'?28:0);
    if(stage.isConnected&&targets.length>1) groundBurst(stage,role,center,true);
  }
  if(stage.isConnected) for(const point of targets) groundBurst(stage,role,point);
}
