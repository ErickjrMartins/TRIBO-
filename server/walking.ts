import {dungeonRoute,dungeonWalkable} from '../shared/dungeons.js';
import {route,walkable,type Player,type Point} from '../shared/game.js';
import {approachEncounter,directionOffsets,encounterAvailable,isDirection,movement} from '../shared/movement.js';
import {apply,insist} from './rules.js';

export function advanceWalking(p:Player,now:number){
  const walking=p.walking;
  if(!walking) return;
  const arrived=Math.min(walking.path.length,Math.floor((now-walking.startedAt)/movement.tileMs));
  if(arrived<=0) return;
  const completed=walking.path.slice(0,arrived);
  const path=walking.path.slice(arrived);
  if(path.length) p.walking={...walking,path,startedAt:walking.startedAt+arrived*movement.tileMs};
  else delete p.walking;
  const destination=completed[completed.length-1];
  return apply(p,{action:'move',...destination},undefined,now,completed);
}

export function applyTimedAction(p:Player,input:Record<string,unknown>,now=Date.now()){
  const progress=advanceWalking(p,now);
  const events=progress?.events??[];
  if(input.action==='move'||input.action==='moveDirection'){
    insist(!p.battle&&(!p.dungeon||p.dungeon.run),'Termine a batalha ou saia da masmorra primeiro.');
    const {x,y,approach}=input;
    const run=p.dungeon?.run;
    let path:Point[];
    let startedAt=now;
    let keyboard;
    if(input.action==='moveDirection'){
      insist(isDirection(input.direction),'Direção inválida.');
      keyboard=input.direction;
      if(p.walking?.keyboard===keyboard) startedAt=p.walking.startedAt;
      const offset=directionOffsets[keyboard];
      const origin=run?.pos??p.pos;
      path=[];
      for(let tiles=1;tiles<=movement.keyboardTiles;tiles++){
        const point={x:origin.x+tiles*offset.x,y:origin.y+tiles*offset.y};
        if(!(run?dungeonWalkable(run,point):walkable(point))) break;
        path.push(point);
      }
    }else{
      insist(typeof x==='number'&&typeof y==='number','Destino inválido.');
      if(approach!==undefined){
        insist(!run&&typeof approach==='number'&&Number.isInteger(approach)&&encounterAvailable(p,approach,now),
          'O inimigo não está mais disponível.');
        path=approachEncounter(p,approach);
      }else path=run?dungeonRoute(run,{x,y}):route(p.pos,{x,y});
    }
    if(!path.length){
      insist(input.action==='moveDirection'||p.walking||approach!==undefined,'Escolha um destino livre.');
      delete p.walking;
      return {path:[],events,outcome:'',feedback:[]};
    }
    p.walking={path,startedAt,keyboard};
    if(p.exploration?.pending) delete p.exploration.pending;
    return {path,events,outcome:'',feedback:[]};
  }
  if(input.action==='fight'||input.action==='expeditionFight'||input.action==='travel'||input.action==='dungeon'||input.action==='fuseArtifacts'){
    insist(!p.walking,'Aguarde a chegada do campeão antes de interagir.');
  }
  delete p.walking;
  if(input.action==='stopWalk') return {path:[],events,outcome:'',feedback:[]};
  const result=apply(p,input,undefined,now);
  result.events.unshift(...events);
  return result;
}
