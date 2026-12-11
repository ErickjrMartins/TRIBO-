import type {Direction} from '../shared/movement.js';

const keys:Record<string,Direction>={KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',
  ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right'};
const editable=(target:EventTarget|null)=>target instanceof Element&&
  Boolean(target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role=textbox]'));

type Actions={
  active:()=>boolean;
  busy:()=>boolean;
  move:(direction:Direction)=>Promise<boolean>;
  stop:()=>void;
  interrupt:()=>void;
};

export function movementKeys(actions:Actions){
  const held=new Map<string,Direction>();
  let requested:Direction|undefined;
  let pathOwned=false;
  let pending=false;
  let stopPending=false;
  let pointer:undefined|(()=>void);
  let tick=0;

  const direction=()=>[...held.values()].at(-1);
  function schedule(){
    if(!tick) tick=window.setTimeout(()=>{tick=0;void pump();},25);
  }
  function clear(stop:boolean){
    held.clear();
    requested=undefined;
    if(stop&&pathOwned) stopPending=true;
    pathOwned=false;
    if(stopPending) schedule();
  }
  async function pump(){
    if(pending||actions.busy()){if(pointer||stopPending||requested) schedule();return;}
    if(stopPending){
      stopPending=false;
      actions.stop();
      if(pointer||requested) schedule();
      return;
    }
    if(pointer){
      const walk=pointer;
      pointer=undefined;
      if(actions.active()) walk();
      return;
    }
    const next=requested;
    if(!next||!actions.active()) return;
    requested=undefined;
    pending=true;
    pathOwned=true;
    try{
      const moving=await actions.move(next);
      if(!moving&&!requested&&!stopPending) pathOwned=false;
    }finally{
      pending=false;
      if(pointer||requested||stopPending) schedule();
    }
  }
  function press(event:KeyboardEvent){
    if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||editable(event.target)) return;
    if(event.code==='Escape'&&actions.active()){
      clear(false);
      pointer=undefined;
      stopPending=true;
      void pump();
      return;
    }
    const next=keys[event.code];
    if(!next||!actions.active()) return;
    event.preventDefault();
    if(event.repeat||held.has(event.code)) return;
    const before=direction();
    held.set(event.code,next);
    if(before===next) return;
    requested=next;
    pointer=undefined;
    actions.interrupt();
    void pump();
  }
  function release(event:KeyboardEvent){
    const before=direction();
    if(!held.delete(event.code)) return;
    const next=direction();
    if(next===before) return;
    if(next){requested=next;void pump();}
    else clear(true);
  }
  window.addEventListener('keydown',press);
  window.addEventListener('keyup',release);
  window.addEventListener('blur',()=>{pointer=undefined;clear(true);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pointer=undefined;clear(true);}});
  function continueWalking(){
    const next=direction();
    if(!pathOwned||!next||!actions.active()) return false;
    if(!pending){
      requested=next;
      void pump();
    }
    return true;
  }
  return {
    continueWalking,
    pointer(walk:()=>void){
      if(pathOwned||pending||stopPending||requested){
        clear(false);
        stopPending=false;
        pointer=walk;
        void pump();
      }else walk();
    },
    clear,
  };
}
