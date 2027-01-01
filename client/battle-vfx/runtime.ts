import {vfxLayers,type VfxContext,type VfxImpact,type VfxLayer,type VfxQuality,
  type VfxRenderer} from './contracts.js';

const qualityLimits={
  reduced:{particles:0,pixelRatio:1},
  standard:{particles:320,pixelRatio:1.5},
  high:{particles:640,pixelRatio:2},
} as const;
export const vfxLimits=(quality:VfxQuality)=>qualityLimits[quality];

export function vfxBackend(development:boolean,search:string,quality:VfxQuality,hasRenderer:boolean,integrated=false){
  const option=new URLSearchParams(search).get('battle-vfx');
  return quality!=='reduced'&&hasRenderer&&option!=='legacy'&&
    (integrated||development&&option==='studio')?'studio':'legacy';
}

export function presentationCues(impacts:readonly VfxImpact[],signal:AbortSignal,
  onRelease:()=>void,onImpact:(feedbackIndex:number)=>void){
  const pending=new Set(impacts.map(event=>event.feedbackIndex));
  let released=false;
  function release(){
    if(released||signal.aborted) return;
    released=true;
    onRelease();
  }
  function impact(index:number){
    if(signal.aborted||!pending.delete(index)) return;
    onImpact(index);
  }
  return {release,impact,finish(){
    // Flush omitted cues once. Failed visuals never trigger a second game action.
    release();
    for(const index of pending) impact(index);
  }};
}

// Each presentation owns its canvases, callbacks and Web Animations.
export function battleVfxScope(stage:HTMLElement,quality:VfxQuality,scale:Partial<Record<VfxLayer,number>>={}){
  const controller=new AbortController();
  const contexts=new Map<VfxLayer,CanvasRenderingContext2D>();
  const frames=new Set<number>();
  const animations=new Set<Animation>();
  const underlay=document.createElement('div');
  underlay.className='battle-vfx-layers battle-vfx-underlay';
  const overlay=document.createElement('div');
  overlay.className='battle-vfx-layers battle-vfx-overlay';
  for(const layer of [underlay,overlay]) layer.setAttribute('aria-hidden','true');
  stage.prepend(underlay);
  stage.append(overlay);
  stage.classList.add('battle-vfx-stage');
  const ratio=Math.min(window.devicePixelRatio||1,vfxLimits(quality).pixelRatio);
  const resize=()=>{
    const {width,height}=stage.getBoundingClientRect();
    for(const [layer,context] of contexts){
      const canvas=context.canvas;
      const density=ratio*(scale[layer]??1);
      const w=Math.max(1,Math.round(width*density)),h=Math.max(1,Math.round(height*density));
      if(canvas.width===w&&canvas.height===h) continue;
      canvas.width=w;
      canvas.height=h;
      context.setTransform(w/Math.max(1,width),0,0,h/Math.max(1,height),0,0);
    }
  };
  const observer=new ResizeObserver(resize);
  observer.observe(stage);
  const detach=new MutationObserver(()=>{if(!stage.isConnected) cancel();});
  detach.observe(document.documentElement,{childList:true,subtree:true});
  function cancel(){
    if(controller.signal.aborted) return;
    controller.abort();
    observer.disconnect();
    detach.disconnect();
    for(const id of frames) cancelAnimationFrame(id);
    for(const animation of animations) animation.cancel();
    frames.clear();
    animations.clear();
    contexts.clear();
    underlay.remove();
    overlay.remove();
    if(!stage.querySelector('.battle-vfx-layers')) stage.classList.remove('battle-vfx-stage');
  }
  return {
    signal:controller.signal,
    cancel,
    surface(name:VfxLayer){
      if(controller.signal.aborted) throw new Error('Efeito visual encerrado.');
      const existing=contexts.get(name);
      if(existing) return existing;
      const canvas=document.createElement('canvas');
      canvas.dataset.layer=name;
      canvas.style.zIndex=String(vfxLayers.indexOf(name));
      const context=canvas.getContext('2d');
      if(!context) throw new Error('Canvas 2D indisponível.');
      canvas.width=0;
      contexts.set(name,context);
      const container=vfxLayers.indexOf(name)<vfxLayers.indexOf('furyAura')?underlay:overlay;
      container.append(canvas);
      resize();
      return context;
    },
    frame(draw:(time:number)=>void){
      if(controller.signal.aborted) return;
      const id=requestAnimationFrame(time=>{
        frames.delete(id);
        if(stage.isConnected&&!controller.signal.aborted) draw(time);
      });
      frames.add(id);
    },
    track(animation:Animation){
      if(controller.signal.aborted){animation.cancel();return;}
      animations.add(animation);
      void animation.finished.catch(()=>{}).finally(()=>animations.delete(animation));
    },
  };
}

type VfxInput=Omit<VfxContext,'surface'|'signal'|'frame'|'track'|'particleBudget'>;
export async function runBattleVfx(scope:ReturnType<typeof battleVfxScope>,input:VfxInput,render:VfxRenderer){
  const cues=presentationCues(input.impacts,scope.signal,input.release,input.impact);
  if(scope.signal.aborted) return 'cancelled';
  let deadline:ReturnType<typeof setTimeout>|undefined;
  const stopped=new Promise<'cancelled'>(resolve=>{
    scope.signal.addEventListener('abort',()=>resolve('cancelled'),{once:true});
  });
  const timeout=new Promise<'degraded'>(resolve=>{
    deadline=setTimeout(()=>resolve('degraded'),12_000);
  });
  try{
    const effect=Promise.resolve().then(()=>render({...input,...scope,...cues,
      particleBudget:vfxLimits(input.quality).particles})).then(
      ()=>'completed' as const,()=>'degraded' as const);
    return await Promise.race([effect,stopped,timeout]);
  }finally{
    clearTimeout(deadline);
    try{cues.finish();}
    finally{scope.cancel();}
  }
}

export function frameLoop(scope:ReturnType<typeof battleVfxScope>,draw:(elapsed:number)=>boolean){
  return new Promise<void>((resolve,reject)=>{
    let start:number|undefined;
    function frame(now:number){
      start??=now;
      try{
        if(draw(now-start)) scope.frame(frame);
        else resolve();
      }catch(error){reject(error);}
    }
    scope.signal.addEventListener('abort',()=>resolve(),{once:true});
    if(scope.signal.aborted) resolve();
    else scope.frame(frame);
  });
}
