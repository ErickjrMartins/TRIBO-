import {creatureSpawns,isExpansion,landscapeAt,regionAt,regionalSpawns,services} from './regions.js';
import type {Point} from './game.js';

type Area = {x:number;y:number;width:number;height:number;name:string;terrain:'forest'|'ruins'};
export const areas:Area[]=[
  {x:4,y:-8,width:9,height:9,name:'Ruínas do Freixo',terrain:'ruins'},
  {x:4,y:1,width:4,height:2,name:'Ruínas do Freixo',terrain:'ruins'},
  {x:-8,y:4,width:8,height:9,name:'Bosque Ocidental',terrain:'forest'},
  {x:-11,y:7,width:3,height:4,name:'Bosque Ocidental',terrain:'forest'},
  {x:0,y:0,width:11,height:13,name:'Vale do Freixo',terrain:'forest'},
  {x:-3,y:13,width:14,height:10,name:'Vila do Freixo',terrain:'forest'},
];
export const trees:Point[]=[
  {x:1,y:2},{x:3,y:1},{x:1,y:6},{x:2,y:5},{x:8,y:2},{x:8,y:3},{x:9,y:6},
  {x:7,y:8},{x:9,y:10},{x:1,y:11},{x:6,y:11},{x:2,y:8},{x:7,y:4},{x:4,y:3},
  {x:-1,y:5},{x:-2,y:6},{x:-4,y:5},{x:-5,y:7},{x:-7,y:5},{x:-8,y:7},
  {x:-9,y:10},{x:-6,y:10},{x:-3,y:10},{x:-1,y:11},{x:-8,y:12},{x:-5,y:12},
  {x:-2,y:14},{x:0,y:14},{x:2,y:16},{x:8,y:15},{x:10,y:13},{x:7,y:18},{x:0,y:19},{x:2,y:21},{x:9,y:22},
];
export const walls:Point[]=[
  {x:4,y:-1},{x:7,y:-1},{x:8,y:-1},{x:9,y:-1},{x:10,y:-1},{x:11,y:-1},{x:12,y:-1},
  {x:4,y:-4},{x:5,y:-4},{x:6,y:-4},{x:8,y:-4},{x:9,y:-4},{x:10,y:-4},{x:12,y:-4},
  {x:6,y:-6},{x:7,y:-6},{x:8,y:-6},{x:10,y:-7},{x:10,y:-6},
];
export const river=Array.from({length:9},(_,i)=>({x:-6,y:i+4}));
export const bridge={x:-6,y:8};
export const houses:Point[]=[{x:1,y:17},{x:6,y:16},{x:8,y:20}];
const outskirts:Area={x:-36,y:-28,width:340,height:104,name:'Campos do Freixo',terrain:'forest'};
const contains=(area:Area,p:Point)=>p.x>=area.x&&p.y>=area.y&&p.x<area.x+area.width&&p.y<area.y+area.height;
const key=(p:Point)=>p.x+','+p.y;
const obstacles=new Set([...trees,...walls,...houses,...river.filter(p=>p.y!==bridge.y)].map(key));
export const areaAt=(p:Point)=>regionAt(p)??areas.find(a=>contains(a,p))??(contains(outskirts,p)?outskirts:undefined);
const regionalEncounters=new Set([...regionalSpawns,...creatureSpawns].map(key));
const localReserved=new Set(Object.values(services).map(key));
export const terrainAt=(p:Point)=>regionAt(p)?.id??areas.find(a=>contains(a,p))?.terrain??(contains(outskirts,p)?'forest':undefined);

export function walkable(p:Point){
  if(!Number.isSafeInteger(p.x)||!Number.isSafeInteger(p.y)||!areaAt(p)) return false;
  const region=regionAt(p);
  if(!region) return !obstacles.has(key(p));
  if(!isExpansion(region)&&(localReserved.has(key({x:p.x-region.x,y:p.y}))||regionalEncounters.has(key(p)))) return true;
  const land=landscapeAt(region,p.x,p.y);
  return land!=='rock'&&land!=='water'&&land!=='vegetation';
}

export function route(from:Point,to:Point,canWalk=walkable,alternatives:readonly Point[]=[to]):Point[]{
  if(!canWalk(from)) return [];
  const goals=new Set(alternatives.filter(canWalk).map(key));
  if(!goals.size) return [];
  const start=key(from);
  const queue=[from];
  const parent=new Map<string,Point|null>([[start,null]]);
  for(let index=0;index<queue.length;index++){
    const p=queue[index];
    if(goals.has(key(p))){
      const path:Point[]=[];
      for(let step=p;key(step)!==start;step=parent.get(key(step))!) path.push(step);
      return path.reverse();
    }
    for(const next of [{x:p.x+1,y:p.y},{x:p.x-1,y:p.y},{x:p.x,y:p.y+1},{x:p.x,y:p.y-1}]){
      const id=key(next);
      if(parent.has(id)||!canWalk(next)) continue;
      parent.set(id,p);
      queue.push(next);
    }
  }
  return [];
}
