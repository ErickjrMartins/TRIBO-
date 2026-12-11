import {explorePoints} from './exploration.js';
import {npcIds,npcDefinition} from './npcs.js';
import {activeMissionObjects} from './missions.js';
import {landmarks} from './adventure.js';
import {distance,home,spawns,walkable,type Player,type Point} from './game.js';
import {landscapeAt,mapRegions,regionAt,regionServices,spot,worldPortal} from './regions.js';
import {areaAt,bridge,freixoWater} from './world-map.js';

const key=(point:Point)=>point.x+','+point.y;
const territory=(point:Point)=>regionAt(point)?.id??areaAt(point)?.name;
const fixed=(id:number)=>spawns[id].dungeonOnly||spawns[id].challenge||spawns[id].kind==='guardian';
const reserved=[
  home,worldPortal,bridge,...Object.values(landmarks),
  ...mapRegions.flatMap(region=>regionServices(region).map(service=>spot(region,service))),
  ...spawns.flatMap((spawn,id)=>fixed(id)&&!spawn.inside?[spawn]:[]),
];

function roamTiles(zones:Set<string>){
  const seen=new Set([key(home)]);
  const points:Point[]=[home];
  const tiles=new Map<string,Point[]>();
  for(const p of points){
    const zone=territory(p);
    const region=regionAt(p);
    const land=region?landscapeAt(region,p.x,p.y):freixoWater(p.x,p.y)?'water':'ground';
    if(zone&&zones.has(zone)&&(land==='ground'||land==='path')&&reserved.every(site=>distance(p,site)>1)){
      const choices=tiles.get(zone)??[];
      choices.push(p);
      tiles.set(zone,choices);
    }
    for(const next of [{x:p.x+1,y:p.y},{x:p.x-1,y:p.y},{x:p.x,y:p.y+1},{x:p.x,y:p.y-1}]){
      const id=key(next);
      if(seen.has(id)) continue;
      seen.add(id);
      if(walkable(next)) points.push(next);
    }
  }
  return tiles;
}

type Group={leader:number;origin:Point;members:number[];zone:string;extra:boolean;sites:Point[]};
const groups=new Map<string,Group>();
const perEnemy=new Map<number,Group>();
for(const [id,spawn] of spawns.entries()){
  if(fixed(id)) continue;
  const pack=spawn.pack??String(id);
  const group=groups.get(pack)??{leader:id,origin:spawn,members:[],zone:territory(spawn)!,extra:spawn.copyOf!==undefined,sites:[]};
  group.members.push(id);
  groups.set(pack,group);
  perEnemy.set(id,group);
}
const tileSets=roamTiles(new Set([...groups.values()].map(group=>group.zone)));
const bind=(id:number,group:Group,anchor:Point):Point=>({
  x:anchor.x+spawns[id].x-group.origin.x,y:anchor.y+spawns[id].y-group.origin.y,
});
const usable=new Map([...tileSets].map(([zone,tiles])=>[zone,new Set(tiles.map(key))]));
for(const group of groups.values()){
  group.sites=(tileSets.get(group.zone)??[]).filter(anchor=>
    group.members.every(id=>usable.get(group.zone)?.has(key(bind(id,group,anchor)))));
}

const defaults=new Map<number,Point>();
const containsCell=(cells:Set<string>,point:Point,spacing:boolean)=>(
  cells.has(key(point))||spacing&&(
    cells.has(key({x:point.x-1,y:point.y}))||cells.has(key({x:point.x+1,y:point.y}))||
    cells.has(key({x:point.x,y:point.y-1}))||cells.has(key({x:point.x,y:point.y+1}))
  )
);
const isAvailable=(group:Group,anchor:Point,cells:Set<string>,spacing:boolean)=>
  group.members.every(id=>!containsCell(cells,bind(id,group,anchor),spacing));

const occupied=new Set(spawns.flatMap((spawn,id)=>!spawn.inside&&!perEnemy.get(id)?.extra?[key(spawn)]:[]));
for(const group of groups.values()){
  if(!group.extra) continue;
  const pick=group.sites.filter(point=>isAvailable(group,point,occupied,true));
  const choices=pick.length?pick:group.sites.filter(point=>isAvailable(group,point,occupied,false));
  if(!choices.length) throw Error('Sem local para reforço na área '+group.zone);
  const anchor=choices[(Math.imul(group.leader,2654435761)>>>0)%choices.length];
  defaults.set(group.leader,anchor);
  for(const id of group.members) occupied.add(key(bind(id,group,anchor)));
}

// Each encounter keeps two unoccupied alternatives of its own, so a crowded map can still
// put a defeated group somewhere different without moving any neighboring creatures.
const reservations=new Set<string>();
const fallbackSites=new Map<Group,Point[]>();
for(const group of [...groups.values()].sort((a,b)=>b.members.length-a.members.length)){
  const alternatives:Point[]=[];
  while(alternatives.length<2){
    const valid=group.sites.filter(anchor=>isAvailable(group,anchor,occupied,false));
    if(!valid.length) throw Error('Sem ponto de retorno na área '+group.zone);
    const index=(Math.imul(group.leader+alternatives.length+1,2246822519)>>>0)%valid.length;
    const anchor=valid[index];
    alternatives.push(anchor);
    for(const id of group.members){
      const cell=key(bind(id,group,anchor));
      occupied.add(cell);
      reservations.add(cell);
    }
  }
  fallbackSites.set(group,alternatives);
}

export function spawnPosition(p:Pick<Player,'spawnSites'>,id:number):Point{
  const group=perEnemy.get(id);
  if(!group) return spawns[id];
  const anchor=p.spawnSites?.[group.leader]??defaults.get(group.leader)??group.origin;
  return bind(id,group,anchor);
}

export function relocateEncounter(p:Player,id:number,random:()=>number){
  const group=perEnemy.get(id);
  if(!group) return;
  const taken=new Set(spawns.flatMap((spawn,index)=>spawn.inside||perEnemy.get(index)===group?[]:[key(spawnPosition(p,index))]));
  taken.add(key(p.pos));
  for(const object of activeMissionObjects(p)) taken.add(key(object.position));
  for(const id of npcIds) taken.add(key(npcDefinition(id).position));
  for(const point of explorePoints) taken.add(key(point.position));
  const previous=new Set(group.members.map(member=>key(spawnPosition(p,member))));
  const disjoint=(anchor:Point)=>group.members.every(member=>!previous.has(key(bind(member,group,anchor))));
  const valid=group.sites.filter(anchor=>disjoint(anchor)&&isAvailable(group,anchor,taken,false)&&group.members.every(member=>{
    return !reservations.has(key(bind(member,group,anchor)));
  }));
  valid.push(...fallbackSites.get(group)!.filter(anchor=>disjoint(anchor)&&isAvailable(group,anchor,taken,false)));
  const separated=valid.filter(anchor=>isAvailable(group,anchor,taken,true));
  const choices=separated.length?separated:valid;
  const next=choices.length?choices[Math.floor(random()*choices.length)]:
    fallbackSites.get(group)!.find(disjoint)!;
  (p.spawnSites??={})[group.leader]={...next};
}
