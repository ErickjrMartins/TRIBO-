import {dungeonRoute} from '../shared/dungeons.js';
import {route,type Player} from '../shared/game.js';
import {approachEncounter,encounterAvailable,movement} from '../shared/movement.js';
import {apply,insist} from './rules.js';

export function advanceWalking(p:Player,now:number){
  const walking=p.walking;
  if(!walking) return;
  const arrived=Math.min(walking.path.length,Math.floor((now-walking.startedAt)/movement.tileMs));
  if(arrived<=0) return;
  const completed=walking.path.slice(0,arrived);
  const path=walking.path.slice(arrived);
  if(path.length) p.walking={path,startedAt:walking.startedAt+arrived*movement.tileMs};
  else delete p.walking;
  const destination=completed[completed.length-1];
  return apply(p,{action:'move',...destination},undefined,now,completed);
}

export function applyTimedAction(p:Player,input:Record<string,unknown>,now=Date.now()){
  const progress=advanceWalking(p,now);
  const events=progress?.events??[];
  if(input.action==='move'){
    insist(!p.battle&&(!p.dungeon||p.dungeon.run),'Termine a batalha ou saia da masmorra primeiro.');
    const {x,y,approach}=input;
    insist(typeof x==='number'&&typeof y==='number','Destino inválido.');
    const run=p.dungeon?.run;
    let path;
    if(approach!==undefined){
      insist(!run&&typeof approach==='number'&&Number.isInteger(approach)&&encounterAvailable(p,approach,now),
        'O inimigo não está mais disponível.');
      path=approachEncounter(p,approach);
    }else path=run?dungeonRoute(run,{x,y}):route(p.pos,{x,y});
    if(!path.length){
      insist(p.walking||approach!==undefined,'Escolha um destino livre.');
      delete p.walking;
      return {path:[],events,outcome:'',feedback:[]};
    }
    p.walking={path,startedAt:now};
    if(p.exploration?.pending) delete p.exploration.pending;
    return {path,events,outcome:'',feedback:[]};
  }
  if(input.action==='fight'||input.action==='expeditionFight'||input.action==='travel'||input.action==='dungeon'){
    insist(!p.walking,'Aguarde a chegada do campeão antes de interagir.');
  }
  delete p.walking;
  if(input.action==='stopWalk') return {path:[],events,outcome:'',feedback:[]};
  const result=apply(p,input,undefined,now);
  result.events.unshift(...events);
  return result;
}
