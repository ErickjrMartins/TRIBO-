import type {Direction} from '../shared/movement.js';
import manifest from './champion-motion/manifest.json' with {type:'json'};

const poses:Record<string,(typeof manifest.poses)[keyof typeof manifest.poses]>=manifest.poses;

export function movementFrame(champion:string,state:'idle'|'run',direction:Direction,elapsed:number){
  const name=champion+'-'+state;
  const entry=poses[name];
  if(!entry) return;
  const side=direction==='left'||direction==='right';
  const row=side?1:direction==='up'?2:0;
  const frame=Math.floor(elapsed%entry.cycleMs/entry.cycleMs*entry.framesPerDirection);
  return {name,entry,index:row*entry.framesPerDirection+frame,frame,flip:side&&direction!==entry.directions[1],
    origin:entry.anchor,scale:entry.displayScale};
}
