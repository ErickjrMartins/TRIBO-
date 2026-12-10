import type Phaser from 'phaser';
import type {Direction} from '../shared/movement.js';
import type {Class} from '../shared/game.js';
import manifest from './champion-motion/manifest.json' with {type:'json'};

export type ChampionState='idle'|'run'|'battle-idle'|'attack'|'skill'|'fury'|'hit'|'victory'|'defeat';
const art=import.meta.glob<string>('./champion-motion/*.png',{eager:true,query:'?url',import:'default'});
const url=(key:string)=>art['./champion-motion/'+key+'.png'];
const requested=new WeakMap<Phaser.Scene,Set<string>>();
const poses:Record<string,(typeof manifest.poses)[keyof typeof manifest.poses]>=manifest.poses;

export function championMotion(scene:Phaser.Scene,champion:string,state:'idle'|'run',direction:Direction,elapsed:number){
  const name=champion+'-'+state;
  const entry=poses[name];
  if(!entry) return;
  const key='champion-motion-'+name;
  if(!scene.textures.exists(key)){
    let queued=requested.get(scene);
    if(!queued){queued=new Set();requested.set(scene,queued);}
    if(!queued.has(key)){
      queued.add(key);
      scene.load.spritesheet(key,url(name),{frameWidth:entry.frameWidth,frameHeight:entry.frameHeight});
      if(!scene.load.isLoading()) scene.load.start();
    }
    return;
  }
  const side=direction==='left'||direction==='right';
  const row=side?1:direction==='up'?2:0;
  const frame=Math.floor(elapsed%entry.cycleMs/entry.cycleMs*entry.framesPerDirection);
  return {key,index:row*entry.framesPerDirection+frame,frame,flip:side&&direction!==entry.directions[1],
    origin:entry.anchor,scale:entry.displayScale};
}

export function furyMotion(role:Class){
  return {...manifest.effects[role],url:url('fury-'+role)};
}

export function battlePose(stage:Element,pose:ChampionState){
  const figure=stage.querySelector<HTMLElement>('.hero');
  if(figure) figure.dataset.animation=pose;
}
