import type {TurnFeedback} from '../../shared/adventure.js';

export function impactLedger(feedback:readonly TurnFeedback[]){
  const delivered=new Set<number>();
  return {
    has:(index:number)=>delivered.has(index),
    present(index:number,show:(event:TurnFeedback)=>void){
      const event=feedback[index];
      if(!event||delivered.has(index)) return;
      delivered.add(index);
      show(event);
    },
  };
}

export function impactMeterValue(current:number,max:number,event:TurnFeedback){
  if(event.kind==='miss'||event.kind==='status') return current;
  return Math.max(0,Math.min(max,current+(event.kind==='heal'?event.amount:-event.amount)));
}

export function impactPhases(feedback:readonly TurnFeedback[],defendingDuel:boolean,areaIndices?:readonly number[]){
  const direct:number[]=[], effects:number[]=[], response:number[]=[];
  const authorized=areaIndices&&new Set(areaIndices);
  for(const [index,event] of feedback.entries()){
    const strike=event.kind==='hit'||event.kind==='miss';
    if(event.phase==='response'||(!defendingDuel&&event.target==='hero'&&event.enemy!==undefined&&
      strike&&!event.effect)){
      response.push(index);
    }else if(authorized?authorized.has(index):
      event.target===(defendingDuel?'hero':'foe')&&strike&&!event.effect){
      direct.push(index);
    }else effects.push(index);
  }
  return {direct,effects,response};
}

// Use the animation's timeline, so the presentation remains aligned under a slow frame.
export function atBattleCue(element:Element,animation:Animation,at:number,show:()=>void){
  return new Promise<void>(resolve=>{
    let frame=0;
    let done=false;
    const finish=(present:boolean)=>{
      if(done) return;
      done=true;
      cancelAnimationFrame(frame);
      try{if(present&&element.isConnected) show();}
      finally{resolve();}
    };
    const poll=()=>{
      if(!element.isConnected||animation.playState==='idle'){finish(false);return;}
      if(Number(animation.currentTime)>=at||animation.playState==='finished') finish(true);
      else frame=requestAnimationFrame(poll);
    };
    void animation.finished.then(()=>finish(true),()=>finish(false));
    poll();
  });
}
