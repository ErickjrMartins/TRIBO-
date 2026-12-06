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
export const regions=definitions.map(([id,name,level,boss,material,roster],index)=>({
  id,name,level,boss,material,roster,x:11+index*52,y:0,width:52,height:52,power:[110,300,500,680,850][index],
}));
export type EncounterRegion=typeof regions[number];
export type Region=EncounterRegion|typeof expansionRegions[number];
export type MapRegionId=Region['id'];
export const isExpansion=(region:Region):region is typeof expansionRegions[number]=>'assetDirectory' in region;
export const mapRegions:readonly Region[]=[...regions,...expansionRegions].sort((a,b)=>a.level-b.level);
export const recommendedRange=(region:Region)=>isExpansion(region)?region.levelRange:String(region.level);
export const mapEntrance=(region:Region)=>isExpansion(region)?expansionGate(region):arrival(region);
export const canUsePortal=(region:Region,level:number,visited?:MapRegionId[])=>level>=region.level||Boolean(visited?.includes(region.id));
export const worldMapVersion=2;
export const coastMargin=3;
const seam=(y:number)=>Math.round(2*Math.sin(y/7)+Math.sin(y/3));
const roadY=(x:number)=>9+Math.round(2*Math.sin((x-11)/9)+Math.sin((x-11)/4));
export function containsRegion(r:Region,x:number,y:number){
  if(isExpansion(r)) return containsExpansion(r,x,y);
  if(x<r.x-coastMargin||x>=r.x+r.width+coastMargin||y<0||y>=r.height) return false;
  const west=r===regions[0]?r.x:r.x+seam(y);
  const east=r.x+r.width+seam(y);
  const north=2+Math.round(Math.sin(x/11)+Math.sin(x/5));
  const south=r.height-3+Math.round(Math.sin(x/9)+Math.sin(x/5));
  return x>=west&&x<east&&y>=north&&y<south;
}
export function migrateWorldPosition(pos:Point):Point{
  const index=Math.floor((pos.x-100)/80);
  const region=regions[index];
  const lx=pos.x-(100+index*80);
  if(!region||lx<0||lx>=52||pos.y<0||pos.y>=52) return pos;
  const x=region.x+lx;
  return containsRegion(region,x,pos.y)?{x,y:pos.y}:arrival(region);
}
export const worldPortal={x:4,y:14};
export const arrival=(r:Region):Point=>isExpansion(r)
  ?{x:r.x+expansionArrival.x,y:r.y+expansionArrival.y}:{x:r.x+5,y:6};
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
  return {x:r.x+point.x,y:r.y+point.y};
}
export const regionServices=(r:Region)=>(isExpansion(r)?Object.keys(expansionSites):Object.keys(services)) as Service[];

export function landscapeAt(r:Region,x:number,y:number){
  const lx=x-r.x;
  if(isExpansion(r)) return expansionTerrainAt(r,lx,y-r.y);
  if(Object.values(services).some(p=>p.x===lx&&p.y===y)||encounterPoints.some(p=>p.x===lx&&p.y===y)) return 'ground';
  if(y===roadY(x)||Math.abs(y-roadY(x))===1) return 'path';
  const nearTown=lx>=4&&lx<=18&&y>=4&&y<=8;
  if(nearTown||Math.abs(lx-6-Math.round(Math.sin(y/5)))<1||
    lx===40+Math.round(2*Math.sin(y/6))||y===18+Math.round(2*Math.sin(lx/7))||
    y===37+Math.round(3*Math.sin(lx/8))) return 'path';
  const stream=26+r.level/10%3+Math.round(2*Math.sin(lx/8));
  if(y===stream&&lx>8&&lx<48&&Math.abs(lx-21)>1) return 'water';
  if(y<11&&lx<20) return 'ground';
  const n=(lx*137+y*71+lx*y*17+r.level*53)%149;
  if(n<7) return 'vegetation';
  if(n<10) return 'rock';
  return 'ground';
}

const encounterPoints=[{x:18,y:12},{x:34,y:14},{x:12,y:34},{x:30,y:40},{x:47,y:30},services.boss] as const;
export const regionalSpawns=regions.flatMap(region=>encounterPoints.map((p,index)=>({
  x:region.x+p.x,y:p.y,kind:index===5?'guardian' as const:'wolf' as const,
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
    ...point,...valleyPacks[group],pack:'0-'+group,level:1+group*2,groupSize:cells.length,
  }))),
  ...regions.flatMap((region,zone)=>regionalPositions.flatMap((cells,group)=>cells.map((point,index)=>({
    x:region.x+point.x,y:point.y,kind:'wolf' as const,region:region.id,
    creature:region.roster[(group*(group+1)/2+index)%region.roster.length],
    pack:(zone+1)+'-'+group,level:region.level+group*2,groupSize:cells.length,
  })))),
];
export const regionalDungeon=(r:EncounterRegion)=>[0,1,2,4,5].map(i=>10+regions.indexOf(r)*6+i);
export type RegionProgress={unlocked?:MapRegionId[];portals?:MapRegionId[];mapVersion?:number;bosses?:RegionId[];chests?:string[];resources?:Partial<Record<RegionId,number>>;gathered?:Partial<Record<RegionId,number>>;quests?:Partial<Record<RegionId,{kills:number;claimed:boolean}>>};
