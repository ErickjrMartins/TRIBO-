import {visiblePoint} from '../spell-effects.js';
import type {VfxAnchor,VfxBox,VfxPoint,VfxRig,VfxTarget} from './contracts.js';

type LocalRig=Partial<Record<VfxAnchor,VfxPoint>>;
const defaults:LocalRig={
  head:{x:.5,y:.13},torso:{x:.5,y:.44},feet:{x:.5,y:1},center:{x:.5,y:.5},
};

// Weapon/hand offsets come from the pose or future skin, rather than generic coordinates.
export function battleRig(stage:HTMLElement,target:VfxTarget,fighter:HTMLElement,facing:VfxRig['facing'],
  pose?:LocalRig):VfxRig|undefined{
  let body:Element|null;
  if(target==='caster') body=fighter;
  else if(target==='opponent') body=stage.querySelector('.pvp-foe .fighter-body');
  else{
    const id=target.slice('enemy:'.length);
    body=/^\d+$/.test(id)?stage.querySelector(`.foe[data-enemy="${id}"] .fighter-body`):null;
  }
  const image=body?.querySelector<HTMLImageElement>('img.physical-action-art')??
    body?.querySelector<HTMLImageElement>('img.fighter-art');
  if(!image?.isConnected) return;
  const stageBox=stage.getBoundingClientRect();
  const begin=visiblePoint(image,0,0,stageBox),end=visiblePoint(image,1,1,stageBox);
  const anchors:LocalRig={};
  for(const [key,point] of Object.entries({...defaults,...pose}) as [VfxAnchor,VfxPoint][]){
    anchors[key]=visiblePoint(image,point.x,point.y,stageBox);
  }
  return {box:{...begin,width:end.x-begin.x,height:end.y-begin.y},anchors,facing};
}

export function targetFootprint(targets:readonly VfxBox[]):VfxBox|undefined{
  if(!targets.length) return;
  const left=Math.min(...targets.map(box=>box.x));
  const right=Math.max(...targets.map(box=>box.x+box.width));
  const feet=targets.map(box=>box.y+box.height);
  return {x:left,y:Math.min(...feet),width:right-left,height:Math.max(...feet)-Math.min(...feet)};
}
