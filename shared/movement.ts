import {distance,encounterParty,spawns,type Player,type Point} from './game.js';
import {regionAt} from './regions.js';
import {spawnPosition} from './spawn-locations.js';
import {route} from './world-map.js';

export const movement={tileMs:150,interactionTiles:1,frames:6,frameMs:125,keyboardTiles:4,keyboardLead:2} as const;
export type Walking={path:Point[];startedAt:number;keyboard?:Direction};
export type Direction='up'|'down'|'left'|'right';
export const directionOffsets={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}} as const;
export const isDirection=(value:unknown):value is Direction=>typeof value==='string'&&Object.hasOwn(directionOffsets,value);

export const cardinal=(point:Point):Point[]=>[
  {x:point.x+1,y:point.y},{x:point.x-1,y:point.y},{x:point.x,y:point.y+1},{x:point.x,y:point.y-1},
];
export const directionBetween=(from:Point,to:Point):Direction=>
  to.x!==from.x?(to.x>from.x?'right':'left'):(to.y>from.y?'down':'up');
export const encounterAvailable=(p:Player,id:number,now:number)=>
  Boolean(spawns[id]&&!spawns[id].dungeonOnly&&encounterParty(id).every(member=>(p.respawn[member]??0)<=now));
export const inRange=(position:Point,enemy:Point)=>distance(position,enemy)<=movement.interactionTiles;
export const nearEncounter=(p:Player,id:number)=>{
  const enemy=spawnPosition(p,id);
  return regionAt(p.pos)===regionAt(enemy)&&inRange(p.pos,enemy);
};
export function approachEncounter(p:Player,id:number){
  const enemy=spawnPosition(p,id);
  const region=regionAt(enemy);
  const candidates=cardinal(enemy).filter(point=>regionAt(point)===region);
  return route(p.pos,enemy,undefined,candidates);
}
