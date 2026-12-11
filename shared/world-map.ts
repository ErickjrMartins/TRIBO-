import {enlarged,enlargedArea,fromMapV3,mapScale} from './map-scale.js';
import {footprint,regionalBuildings,villageProps} from './map-scenery.js';
import {creatureSpawns,landscapeAt,regionAt,regionalSpawns,mapRegions,regionServices,spot,arrival} from './regions.js';
import type {Point} from './game.js';

type Area = {x:number;y:number;width:number;height:number;name:string;terrain:'forest'|'ruins'};
export const areas:Area[]=[
  {x:4,y:-8,width:9,height:9,name:'Ruínas do Freixo',terrain:'ruins'},
  {x:4,y:1,width:4,height:2,name:'Ruínas do Freixo',terrain:'ruins'},
  {x:-8,y:4,width:8,height:9,name:'Bosque Ocidental',terrain:'forest'},
  {x:-11,y:7,width:3,height:4,name:'Bosque Ocidental',terrain:'forest'},
  {x:0,y:0,width:11,height:13,name:'Vale do Freixo',terrain:'forest'},
  {x:-3,y:7,width:14,height:16,name:'Vila do Freixo',terrain:'forest'},
].map(area=>enlargedArea(area as Area));
const treeSites:Point[]=([
  {x:1,y:2},{x:3,y:1},{x:1,y:6},{x:2,y:5},{x:8,y:2},{x:8,y:3},{x:9,y:6},
  {x:7,y:8},{x:9,y:10},{x:1,y:11},{x:2,y:8},{x:7,y:4},{x:4,y:3},
  {x:-1,y:5},{x:-2,y:6},{x:-4,y:5},{x:-5,y:7},{x:-7,y:5},{x:-8,y:7},
  {x:-9,y:10},{x:-6,y:10},{x:-3,y:10},{x:-1,y:11},{x:-8,y:12},{x:-5,y:12},
  {x:-2,y:14},{x:8,y:15},{x:10,y:13},{x:0,y:19},{x:2,y:21},{x:9,y:22},
]).map(enlarged);
const oldWalls:Point[]=[
  {x:4,y:-1},{x:7,y:-1},{x:8,y:-1},{x:9,y:-1},{x:10,y:-1},{x:11,y:-1},{x:12,y:-1},
  {x:4,y:-4},{x:5,y:-4},{x:6,y:-4},{x:8,y:-4},{x:9,y:-4},{x:10,y:-4},{x:12,y:-4},
  {x:6,y:-6},{x:7,y:-6},{x:8,y:-6},{x:10,y:-7},{x:10,y:-6},
];
export const walls=oldWalls.flatMap(point=>{
  const p=enlarged(point);
  return [p,{x:p.x+1,y:p.y}];
});
const riverStart=fromMapV3({x:0,y:7}).y;
const riverEnd=fromMapV3({x:0,y:27}).y;
export const river=Array.from({length:riverEnd-riverStart},(_,i)=>{
  const west=fromMapV3({x:-12+Math.round(Math.sin(i/6)),y:0}).x;
  return Array.from({length:mapScale},(_,col)=>({x:west+col,y:riverStart+i}));
}).flat();
export const bridge=fromMapV3({x:-10,y:16});
export const crossing=(p:Point)=>Math.abs(p.y-bridge.y)<=1&&Math.abs(p.x-bridge.x)<=mapScale;
export const houses=villageProps.filter(prop=>prop.art==='casa');
const outskirts:Area=enlargedArea({x:-36,y:-28,width:340,height:104,name:'Campos do Freixo',terrain:'forest'});
export const worldBounds={
  left:outskirts.x,top:outskirts.y,right:outskirts.x+outskirts.width,
  bottom:Math.max(...mapRegions.map(region=>region.y+region.height)),
};
const contains=(area:Area,p:Point)=>p.x>=area.x&&p.y>=area.y&&p.x<area.x+area.width&&p.y<area.y+area.height;
const key=(p:Point)=>p.x+','+p.y;
const riverCells=new Set(river.map(key));
export const freixoWater=(x:number,y:number)=>riverCells.has(x+','+y);
export const trees=treeSites.filter(({x,y})=>!freixoWater(x,y));
const villageBases=villageProps.flatMap(footprint);
const obstacles=new Set([...trees,...walls,...villageBases,...river.filter(p=>!crossing(p))].map(key));
const regionalBases=new Set(mapRegions.flatMap(region=>regionalBuildings(region).flatMap(footprint)).map(key));
const regionalServices=new Set(mapRegions.flatMap(region=>[arrival(region),...regionServices(region).map(id=>spot(region,id))]).map(key));
export const areaAt=(p:Point)=>regionAt(p)??areas.find(a=>contains(a,p))??(contains(outskirts,p)?outskirts:undefined);
const regionalEncounters=new Set([...regionalSpawns,...creatureSpawns].map(key));
export const terrainAt=(p:Point)=>regionAt(p)?.id??areas.find(a=>contains(a,p))?.terrain??(contains(outskirts,p)?'forest':undefined);

export function walkable(p:Point){
  if(!Number.isSafeInteger(p.x)||!Number.isSafeInteger(p.y)||!areaAt(p)) return false;
  const region=regionAt(p);
  const id=key(p);
  if(!region) return !obstacles.has(id)&&!regionalBases.has(id);
  if(regionalServices.has(id)||regionalEncounters.has(id)) return true;
  if(regionalBases.has(id)) return false;
  const land=landscapeAt(region,p.x,p.y);
  return land!=='rock'&&land!=='water'&&land!=='vegetation';
}

type RouteNode={point:Point;index:string;steps:number;estimate:number;priority:number};
const before=(a:RouteNode,b:RouteNode)=>a.priority<b.priority||a.priority===b.priority&&a.estimate<b.estimate;

export function route(from:Point,to:Point,canWalk=walkable,alternatives:readonly Point[]=[to]):Point[]{
  if(!canWalk(from)) return [];
  const destinations=alternatives.filter(canWalk);
  const goals=new Set(destinations.map(key));
  if(!goals.size) return [];
  const start=key(from);
  const parents=new Map<string,RouteNode>();
  const reached=new Map([[start,0]]);
  const queue:RouteNode[]=[];
  const put=(point:Point,index:string,steps:number)=>{
    const estimate=Math.min(...destinations.map(goal=>Math.abs(goal.x-point.x)+Math.abs(goal.y-point.y)));
    const entry={point,index,steps,estimate,priority:steps+estimate};
    let cursor=queue.length;
    queue.push(entry);
    while(cursor>0){
      const parent=(cursor-1)>>1;
      if(!before(entry,queue[parent])) break;
      queue[cursor]=queue[parent];
      cursor=parent;
    }
    queue[cursor]=entry;
  };
  put(from,start,0);
  while(queue.length){
    const current=queue[0];
    const last=queue.pop()!;
    if(queue.length){
      let cursor=0;
      for(let child=1;child<queue.length;child=cursor*2+1){
        if(child+1<queue.length&&before(queue[child+1],queue[child])) child++;
        if(!before(queue[child],last)) break;
        queue[cursor]=queue[child];
        cursor=child;
      }
      queue[cursor]=last;
    }
    if(current.steps!==reached.get(current.index)) continue;
    if(goals.has(current.index)){
      const path:Point[]=[];
      for(let step=current;step.index!==start;step=parents.get(step.index)!) path.push(step.point);
      return path.reverse();
    }
    const {x,y}=current.point;
    for(const point of [{x:x+1,y},{x:x-1,y},{x,y:y+1},{x,y:y-1}]){
      const id=key(point);
      if((reached.get(id)??Infinity)<=current.steps+1||!canWalk(point)) continue;
      reached.set(id,current.steps+1);
      parents.set(id,current);
      put(point,id,current.steps+1);
    }
  }
  return [];
}

export function freixoSurface(p:Point){
  if(freixoWater(p.x,p.y)) return 'water';
  if(areas.find(area=>contains(area,p))?.terrain==='ruins') return 'ruins';
  const x=p.x*2/mapScale,y=p.y*2/mapScale;
  if((y>=17&&y<=22&&x>=0&&x<=13)||(x>=5&&x<=7&&y>=12&&y<=36)||
    (y>=27&&y<=29&&x>=-1&&x<=16)||(x>=15&&x<=17&&y>=27&&y<=36)) return 'stone';
  if((Math.abs(y-(18+Math.round(Math.sin(x/5))))<=1&&x>=-20&&x<=22)||
    (Math.abs(x-8)<=1&&y<17)||(Math.abs(x+4)<=1&&y>=17&&y<=40)||
    (Math.abs(y-38)<=1&&x>=-6&&x<=18)) return 'path';
  return 'grass';
}
