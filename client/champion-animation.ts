import type Phaser from 'phaser';
import type {Direction} from '../shared/movement.js';
import type {Class} from '../shared/game.js';
import manifest from './champion-motion/manifest.json' with {type:'json'};
import {movementFrame} from './champion-frame.js';

export type ChampionState='idle'|'run'|'battle-idle'|'attack'|'skill'|'fury'|'hit'|'victory'|'defeat';
const art=import.meta.glob<string>('./champion-motion/*.png',{eager:true,query:'?url',import:'default'});
const url=(key:string)=>art['./champion-motion/'+key+'.png'];
const requested=new WeakMap<Phaser.Scene,Set<string>>();
export function championMotion(scene:Phaser.Scene,champion:string,state:'idle'|'run',direction:Direction,elapsed:number){
  const motion=movementFrame(champion,state,direction,elapsed);
  if(!motion) return;
  const {name,entry,index,frame,flip,origin,scale}=motion;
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
  return {key,index,frame,flip,origin,scale};
}

export function furyMotion(role:Class){
  return {...manifest.effects[role],url:url('fury-'+role)};
}

export function battlePose(stage:Element,pose:ChampionState){
  const figure=stage.querySelector<HTMLElement>('.hero');
  if(figure) figure.dataset.animation=pose;
}
