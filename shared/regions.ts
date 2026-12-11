import {enlarged,enlargedArea,mapScale} from './map-scale.js';
import {containsExpansion,expansionArrival,expansionGate,expansionRegions,expansionSites,expansionTerrainAt} from './expansion-regions.js';
import {creatures as c} from './creatures.js';
import type {Point} from './game.js';

const definitions=[
  ['esmeralda','Floresta Esmeralda',10,'Guardião Ancestral','Madeira encantada',[c.monsterRat,c.redGoblin,c.monsterTree,c.oneEyedMonkey,c.cockroach]],
  ['deserto','Floresta do Esquecimento',20,'Imperador Escorpião','Minério de arenito',[c.redEagle,c.monsterSnake,c.giantWorm,c.monsterInsect,c.giantSpider]],
  ['gelo','Montanhas do Gelo Eterno',30,'Dragão Glacial','Cristal glacial',[c.threeEyedCrow,c.blueGoblin,c.hippogriff,c.whiteMonkey,c.whiteWolf]],
  ['cinza','Terras da Cinza',40,'Titã das Chamas','Obsidiana vulcânica',[c.blackEagle,c.skullBoar,c.skullBear,c.stoneMan,c.monsterElf]],
  ['sombras','Reino das Sombras',50,'Senhor do Abismo','Cristal abissal',[c.cyclops,c.zombieDeer,c.skeletonMage,c.threeEyedCrow,c.giantSpider,c.monsterSnake]],
] as const;
export type RegionId=typeof definitions[number][0];
export const regions=definitions.map(([id,name,level,boss,material,roster],index)=>enlargedArea({
  id,name,level,boss,material,roster,x:11+index*52,y:0,width:52,height:52,
}));
export type EncounterRegion=typeof regions[number];
export type Region=EncounterRegion|typeof expansionRegions[number];
export type MapRegionId=Region['id'];
export const isExpansion=(region:Region):region is typeof expansionRegions[number]=>'assetDirectory' in region;
export const mapRegions:readonly Region[]=[...regions,...expansionRegions].sort((a,b)=>a.level-b.level);
export const recommendedRange=(region:Region)=>isExpansion(region)?region.levelRange:String(region.level);
export const mapEntrance=(region:Region)=>isExpansion(region)?expansionGate(region):arrival(region);
export {worldMapVersion} from './map-scale.js';
export const coastMargin=3*mapScale;
const seam=(y:number)=>Math.round(2*Math.sin(y/7)+Math.sin(y/3));
const roadY=(x:number)=>9+Math.round(2*Math.sin((x-11)/9)+Math.sin((x-11)/4));
export function containsRegion(r:Region,x:number,y:number){
  if(isExpansion(r)) return containsExpansion(r,x,y);
  if(x<r.x-coastMargin||x>=r.x+r.width+coastMargin||y<0||y>=r.height) return false;
  const west=r===regions[0]?r.x:r.x+mapScale*seam(y/mapScale);
  const east=r.x+r.width+mapScale*seam(y/mapScale);
  const axis=x*2/mapScale;
  const north=mapScale*(2+Math.round(Math.sin(axis/22)+Math.sin(axis/10)));
  const south=r.height+mapScale*(-3+Math.round(Math.sin(axis/18)+Math.sin(axis/10)));
  return x>=west&&x<east&&y>=north&&y<south;
}
export function migrateWorldPosition(pos:Point):Point{
  const index=Math.floor((pos.x-100)/80);
  const region=regions[index];
  const lx=pos.x-(100+index*80);
  if(!region||lx<0||lx>=52||pos.y<0||pos.y>=52) return enlarged(pos);
  const next={x:region.x+lx*mapScale,y:pos.y*mapScale};
  return containsRegion(region,next.x,next.y)?next:arrival(region);
}
export const worldPortal=enlarged({x:8,y:16});
export const arrival=(r:Region):Point=>
  regionPoint(r, isExpansion(r)?expansionArrival:{x:5,y:6});
export const regionPoint=(r:Region,p:Point):Point=>({x:r.x+p.x*mapScale,y:r.y+p.y*mapScale});
export const regionAt=(p:Point)=>mapRegions.find(r=>containsRegion(r,p.x,p.y));
export const services={
  portal:{x:4,y:6,label:'Portal'},
  shop:{x:8,y:4,label:'Loja'},
  forge:{x:12,y:4,label:'Ferreiro'},
  inn:{x:16,y:4,label:'Hospedaria'},
  quest:{x:10,y:8,label:'Expedição'},
  collect:{x:14,y:20,label:'Coleta'},
  chest:{x:36,y:37,label:'Baú'},
  secret:{x:9,y:44,label:'Santuário oculto'},
  dungeon:{x:40,y:18,label:'Masmorra'},
  boss:{x:45,y:45,label:'Chefe'},
} as const;
export type Service=keyof typeof services;
export function spot(r:Region,id:Service):Point{
  const point=isExpansion(r)&&id in expansionSites?expansionSites[id as keyof typeof expansionSites]:services[id];
  return regionPoint(r,point);
}
export const regionServices=(r:Region)=>(isExpansion(r)?Object.keys(expansionSites):Object.keys(services)) as Service[];

export function landscapeAt(r:Region,x:number,y:number){
  const lx=x-r.x;
  if(isExpansion(r)) return expansionTerrainAt(r,lx,y-r.y);
  const localX=lx/mapScale,localY=y/mapScale;
  const groundX=Math.round(localX),groundY=Math.round(localY);
  if(Object.values(services).some(p=>p.x===localX&&p.y===localY)||encounterPoints.some(p=>p.x===localX&&p.y===localY)) return 'ground';
  if(Math.abs(localY-roadY(x/mapScale))<=1) return 'path';
  const nearTown=localX>=3&&localX<=19&&localY>=3&&localY<=8;
  if(nearTown||Math.abs(localX-6-Math.round(Math.sin(localY/5)))<1||
    Math.abs(localX-40-Math.round(2*Math.sin(localY/6)))<1||Math.abs(localY-18-Math.round(2*Math.sin(localX/7)))<1||
    Math.abs(localY-37-Math.round(3*Math.sin(localX/8)))<1) return 'path';
  const stream=26+r.level/10%3+Math.round(2*Math.sin(localX/8));
  if(Math.abs(localY-stream)<=.5&&localX>8&&localX<48&&Math.abs(localX-21)>1) return 'water';
  if(localY<11&&localX<20) return 'ground';
  const legacy=Number.isInteger(localX)&&Number.isInteger(localY);
  const grove=Math.sin(groundX*.73)+Math.cos(groundY*.52);
  const nx=legacy?localX:lx,ny=legacy?localY:y;
  const n=((nx*137+ny*71+nx*ny*17+r.level*53)%149+149)%149;
  const wooded=legacy?7:grove>0?14:5;
  const vegetation=r.id==='deserto'?Math.ceil(wooded*.65):wooded;
  if(n<vegetation) return 'vegetation';
  if(n<vegetation+3) return 'rock';
  return 'ground';
}

const encounterPoints=[{x:18,y:12},{x:34,y:14},{x:12,y:34},{x:30,y:40},{x:47,y:30},services.boss] as const;
export const regionalSpawns=regions.flatMap(region=>encounterPoints.map((p,index)=>({
  ...regionPoint(region,p),kind:index===5?'guardian' as const:'wolf' as const,
  region:region.id,index,creature:index===5?undefined:region.roster[index],
})));

const valleyPositions=[
  [{x:-4,y:8}],
  [{x:4,y:17},{x:5,y:17}],
  [{x:-1,y:18},{x:0,y:18},{x:1,y:18}],
  [{x:4,y:20},{x:5,y:20},{x:6,y:20},{x:7,y:20}],
];
const valleyPacks=[
  {kind:'goblin',creature:c.cockroach},{kind:'wolf',creature:c.grayWolf},{kind:'slime'},{kind:'goblin'},
] as const;
const regionalPositions=[
  [{x:12,y:12}],
  [{x:24,y:11},{x:25,y:11}],
  [{x:29,y:23},{x:30,y:23},{x:31,y:23}],
  [{x:37,y:40},{x:38,y:40},{x:39,y:40},{x:40,y:40}],
];
export const creatureSpawns=[
  ...valleyPositions.flatMap((cells,group)=>cells.map(point=>({
    ...enlarged(point),...valleyPacks[group],pack:'0-'+group,level:1+group*2,groupSize:cells.length,
  }))),
  ...regions.flatMap((region,zone)=>regionalPositions.flatMap((cells,group)=>cells.map((point,index)=>({
    ...regionPoint(region,point),kind:'wolf' as const,region:region.id,
    creature:region.roster[(group*(group+1)/2+index)%region.roster.length],
    pack:(zone+1)+'-'+group,level:region.level+group*2,groupSize:cells.length,
  })))),
];
export const regionalDungeon=(r:EncounterRegion)=>[0,1,2,4,5].map(i=>10+regions.indexOf(r)*6+i);
export type RegionProgress={fastTravel?:MapRegionId[];unlocked?:MapRegionId[];portals?:MapRegionId[];mapVersion?:number;bosses?:RegionId[];chests?:string[];resources?:Partial<Record<RegionId,number>>;gathered?:Partial<Record<RegionId,number>>;quests?:Partial<Record<RegionId,{kills:number;claimed:boolean}>>};
