import opening from './login-art/TRIBO_Login_6_Campeoes_Abertura.mp4?url';
import loop from './login-art/TRIBO_Login_6_Campeoes_Loop.mp4?url';
import preview from './login-art/TRIBO_Login_6_Campeoes_Preview.png?url';
import lastFrame from './login-art/TRIBO_Login_6_Campeoes_Ultimo_Quadro.png?url';

export function loginBackdrop(container:HTMLElement,viewport:HTMLElement){
  const lifetime=new AbortController();
  const signal=lifetime.signal;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const poster=new Image();
  poster.src=preview;
  poster.alt='';
  container.append(poster);
  const finalPoster=new Image();
  finalPoster.alt='';
  finalPoster.hidden=true;
  container.append(finalPoster);
  const video=(repeat:boolean)=>{
    const element=document.createElement('video');
    element.muted=element.defaultMuted=true;
    element.playsInline=true;
    element.loop=repeat;
    element.preload='auto';
    element.disablePictureInPicture=true;
    element.setAttribute('aria-hidden','true');
    container.append(element);
    return element;
  };
  const intro=video(false);
  const idle=video(true);
  let phase:'opening'|'loop'='opening';
  let started=false;
  let active=true;
  const show=(element?:HTMLVideoElement)=>{
    intro.classList.toggle('login-video-visible',element===intro);
    idle.classList.toggle('login-video-visible',element===idle);
    container.dataset.playback=element===intro?'opening':element===idle?'loop':'static';
  };
  const release=(element:HTMLVideoElement)=>{
    element.pause();
    if(element.hasAttribute('src')){
      element.removeAttribute('src');
      element.load();
    }
  };
  const staticView=()=>{
    active=false;
    show();
    release(intro);
    release(idle);
  };
  const displayWhenPlaying=(element:HTMLVideoElement,wanted:typeof phase)=>{
    const reveal=()=>{
      if(!signal.aborted&&active&&phase===wanted&&!element.paused&&!element.ended){
        show(element);
        if(element===idle) release(intro);
      }
    };
    if(typeof element.requestVideoFrameCallback==='function'){
      const id=element.requestVideoFrameCallback(reveal);
      signal.addEventListener('abort',()=>element.cancelVideoFrameCallback(id),{once:true});
    }else reveal();
  };
  const start=(element:HTMLVideoElement,wanted:typeof phase)=>{
    void element.play().then(()=>displayWhenPlaying(element,wanted)).catch(()=>{
      if(!signal.aborted&&active&&phase===wanted) staticView();
    });
  };
  intro.addEventListener('ended',()=>{
    if(!active||phase!=='opening') return;
    phase='loop';
    // The last decoded frame stays visible until its still image is ready.
    const freeze=()=>{
      finalPoster.hidden=false;
      if(container.dataset.playback==='opening'){
        intro.classList.remove('login-video-visible');
        container.dataset.playback='transition';
      }
    };
    if(finalPoster.complete&&finalPoster.naturalWidth) freeze();
    else finalPoster.addEventListener('load',freeze,{once:true,signal});
    if(idle.error) staticView();
    else start(idle,'loop');
  },{signal});
  intro.addEventListener('error',()=>{if(phase==='opening') staticView();},{signal});
  idle.addEventListener('error',()=>{if(phase==='loop') staticView();},{signal});
  const motion=()=>{
    if(reduced.matches){staticView();return;}
    active=true;
    if(started){
      phase='loop';
      idle.src=loop;
      start(idle,'loop');
      return;
    }
    started=true;
    finalPoster.src=lastFrame;
    idle.src=loop;
    intro.src=opening;
    start(intro,'opening');
  };
  reduced.addEventListener('change',motion,{signal});
  const fit=()=>viewport.style.setProperty('--login-visible-height',(window.visualViewport?.height??window.innerHeight)+'px');
  window.visualViewport?.addEventListener('resize',fit,{signal});
  fit();
  show();
  motion();
  return ()=>{
    lifetime.abort();
    staticView();
  };
}
