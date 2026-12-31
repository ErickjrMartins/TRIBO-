import type {TurnFeedback} from '../../shared/adventure.js';
import {isFuryAction,type Class} from '../../shared/game.js';
import {skillsFor} from '../../shared/skills.js';

export type VfxQuality='reduced'|'standard'|'high';
export type VfxPhase='cast'|'activation';
export type VfxTarget='caster'|'opponent'|`enemy:${number}`;
export type VfxPoint={x:number;y:number};
export type VfxBox=VfxPoint&{width:number;height:number};
export type VfxAnchor='leftHand'|'rightHand'|'weaponGrip'|'weaponTip'|'head'|'torso'|'feet'|'center';
export type VfxRig={
  box:VfxBox;
  facing:'left'|'right';
  anchors:Partial<Record<VfxAnchor,VfxPoint>>;
};
// Character, outfit and weapon are owned by the fighter renderer.
export const vfxLayers=['ground','behind','skinAura','furyAura','shield','cast','projectile','impact','particles'] as const;
export type VfxLayer=typeof vfxLayers[number];
export type VfxSurface=(name:VfxLayer)=>CanvasRenderingContext2D;
export type VfxImpact={
  feedbackIndex:number;target:VfxTarget;kind:TurnFeedback['kind'];
};
export type VfxContext={
  role:Class;female:boolean;weaponId?:string;
  actionId:string;phase:VfxPhase;quality:VfxQuality;particleBudget:number;
  impacts:readonly VfxImpact[];
  rig:(target:VfxTarget)=>VfxRig|undefined;
  surface:VfxSurface;signal:AbortSignal;
  release:()=>void;impact:(feedbackIndex:number)=>void;
  frame:(draw:(time:number)=>void)=>void;
  track:(animation:Animation)=>void;
};
export type VfxRenderer=(context:VfxContext)=>Promise<void>;

export function vfxActionId(role:Class,action:string,skillIndex?:number){
  if(isFuryAction(role,action,skillIndex)) return role==='mago'?'mago:explosao_arcana':role+':special';
  if(action==='attack') return role+':attack';
  if(action==='skill'&&skillIndex!==undefined) return skillsFor[role][skillIndex]?.id;
  return;
}

// The scene supplies only the indices that belong to the actor's delivery.
// A duel can override the presentation-side target without changing the authoritative outcome.
export function visualImpacts(feedback:readonly TurnFeedback[],indices:readonly number[],
  targetOf:(event:TurnFeedback)=>VfxTarget|undefined=event=>event.target==='hero'?'caster':
    event.enemy===undefined?undefined:`enemy:${event.enemy}`):VfxImpact[]{
  return [...new Set(indices)].flatMap(feedbackIndex=>{
    const event=feedback[feedbackIndex];
    if(!event) return [];
    const target=targetOf(event);
    return target===undefined?[]:[{feedbackIndex,target,kind:event.kind}];
  });
}
