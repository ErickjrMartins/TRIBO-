import type {Class} from '../shared/game.js';
import {furyMotion} from './champion-animation.js';

const effects=new Map<Class,Promise<HTMLImageElement>>();
export function preloadFury(role:Class){
  let loaded=effects.get(role);
  if(!loaded){
    const image=new Image();
    image.src=furyMotion(role).url;
    loaded=image.decode().then(()=>image);
    effects.set(role,loaded);
    void loaded.catch(()=>effects.delete(role));
  }
  return loaded;
}

export function animateFury(stage:Element,role:Class,targets:Element[],
  start:()=>void,impact:()=>void,progress:(ratio:number)=>void){
  let began=false;
  const begin=()=>{
    if(began) return;
    began=true;
    start();
  };
  let impacted=false;
  const cue=()=>{
    if(impacted) return;
    impacted=true;
    impact();
  };
  return (async()=>{
    if(!targets.length) return;
    const image=await preloadFury(role);
    if(!stage.isConnected||document.hidden) return;
    const data=furyMotion(role);
    const rect=stage.getBoundingClientRect();
    const bounds=targets.map(target=>target.getBoundingClientRect());
    const center=bounds.reduce((sum,box)=>sum+box.left+box.width/2,0)/bounds.length-rect.left;
    const ground=Math.max(...bounds.map(box=>box.bottom))-rect.top;
    const effect=document.createElement('canvas');
    effect.width=data.frameWidth;
    effect.height=data.frameHeight;
    effect.className='fury-sequence';
    effect.dataset.fury=role;
    effect.setAttribute('aria-hidden','true');
    effect.style.left=center+'px';
    effect.style.top=ground+'px';
    stage.append(effect);
    const ctx=effect.getContext('2d')!;
    const started=performance.now();
    const audioStart=role==='guerreiro'?1100:0;
    if(!audioStart) begin();
    try{
      await new Promise<void>(resolve=>{
        const timeout=window.setTimeout(resolve,data.frames*data.intervalMs+150);
        const total=data.frames*data.intervalMs;
        const impactAt=data.impactFrame*data.intervalMs;
        const draw=(time:number)=>{
          if(!effect.isConnected) return;
          const elapsed=time-started;
          if(elapsed>=audioStart) begin();
          const frame=Math.min(data.frames-1,Math.floor(elapsed/data.intervalMs));
          ctx.clearRect(0,0,effect.width,effect.height);
          ctx.globalAlpha=Math.min(1,Math.max(0,(total-elapsed)/200));
          ctx.drawImage(image,frame%data.columns*effect.width,Math.floor(frame/data.columns)*effect.height,
            effect.width,effect.height,0,0,effect.width,effect.height);
          if(elapsed>=impactAt){
            cue();
            progress(Math.min(1,(elapsed-impactAt)/(total-impactAt)));
          }
          if(elapsed>=total){clearTimeout(timeout);resolve();}
          else requestAnimationFrame(draw);
        };
        requestAnimationFrame(draw);
      });
    }finally{
      progress(1);
      effect.remove();
    }
  })().catch(()=>{ /* An unavailable sprite still releases the impact feedback. */ }).finally(()=>{
    begin();
    cue();
    progress(1);
  });
}
