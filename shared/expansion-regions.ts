import {enlargedArea,mapScale} from './map-scale.js';
import type {Point} from './game.js';

type DecorationStyle={size:number;solid?:true;offset?:number};
const swampArt={
  arvore_musgo:{size:61,solid:true},
  arvore_retorcida:{size:58,solid:true},
  rocha_musgo:{size:39,solid:true},
  juncos:{size:32},
  cogumelos:{size:26},
  arco_ruinas:{size:65},
  ponte_madeira:{size:110,offset:1},
} as const satisfies Record<string,DecorationStyle>;
const cemeteryArt={
  arvore_morta:{size:59,solid:true},
  cerca_ferro:{size:45,solid:true},
  cruz_pedra:{size:37,solid:true},
  lapide:{size:36,solid:true},
  estatua_ruinas:{size:51,solid:true},
  lampiao_cemiterio:{size:38},
  pilha_cranios:{size:30},
} as const satisfies Record<string,DecorationStyle>;

type Placement=readonly [asset:string,x:number,y:number];
const swampProps=[
  ['arco_ruinas',7,2],['juncos',4,3],['cogumelos',9,4],['rocha_musgo',13,9],
  ['ponte_madeira',22,12],['ponte_madeira',22,25],['arco_ruinas',30,25],['arco_ruinas',34,28],
  ['juncos',20,10],['juncos',24,14],['juncos',20,23],['juncos',24,27],
  ['arvore_musgo',16,14],['arvore_retorcida',25,11],['cogumelos',16,26],
] as const satisfies readonly Placement[];
const cemeteryProps=[
  ['lampiao_cemiterio',6,3],['lampiao_cemiterio',8,3],['estatua_ruinas',12,4],
  ['lampiao_cemiterio',17,7],['cruz_pedra',29,9],['cruz_pedra',33,9],
  ['lampiao_cemiterio',29,25],['lampiao_cemiterio',33,25],['pilha_cranios',34,29],
] as const satisfies readonly Placement[];

type Biome='pantano'|'cemiterio';
type ExpansionRegion={
  id:Biome;name:string;level:number;levelRange:string;x:number;y:number;width:number;height:number;
  assetDirectory:string;palette:readonly [ground:string,path:string,variation:string,stone:string,water:string];
  artwork:Readonly<Record<string,DecorationStyle>>;placements:readonly Placement[];
};
const originalRegions:readonly ExpansionRegion[]=[
  {id:'pantano',name:'Pântano Sombrio',level:15,levelRange:'15 a 20',x:23,y:76,width:40,height:36,
    assetDirectory:'pantano_sombrio',palette:['#344a33','#827053','#495537','#6d7453','#253c32'],
    artwork:swampArt,placements:swampProps},
  {id:'cemiterio',name:'Cemitério das Almas',level:30,levelRange:'30 a 40',x:133,y:76,width:40,height:36,
    assetDirectory:'cemiterio_almas',palette:['#343638','#747674','#454744','#a4a7a0','#293337'],
    artwork:cemeteryArt,placements:cemeteryProps},
];

export const expansionRegions=originalRegions.map(enlargedArea);

export const expansionSites={
  portal:{x:7,y:4},shop:{x:11,y:6},forge:{x:15,y:6},inn:{x:19,y:6},
  quest:{x:10,y:10},dungeon:{x:31,y:27},boss:{x:32,y:31},
} as const;
export const expansionArrival={x:8,y:4};
export const expansionEntrances=[{x:7,y:0},{x:31,y:0}] as const;
export const expansionEncounters=[{x:7,y:16},{x:15,y:21},{x:31,y:16},{x:13,y:28},{x:34,y:29}] as const;
export const expansionGate=(region:ExpansionRegion)=>({x:region.x+expansionEntrances[0].x*mapScale,y:region.y});

export function containsExpansion(region:ExpansionRegion,x:number,y:number){
  const localX=x-region.x;
  const localY=y-region.y;
  if(localX<0||localX>=region.width||localY<0||localY>=region.height) return false;
  if(localY===0) return expansionEntrances.some(gate=>Math.abs(gate.x*mapScale-localX)<=mapScale);
  if(localX<2||localX>=region.width-2) return localY>=5&&localY<region.height-4;
  return localY<region.height-2||localX>=4&&localX<region.width-4;
}

const stationTiles=[expansionArrival,...Object.values(expansionSites)];
const bridgeRows=[12,25];
export const isSwampBridge=(x:number,y:number)=>x>=21*mapScale&&x<=23*mapScale&&bridgeRows.some(row=>Math.abs(y-row*mapScale)<=1);
function expansionLayout(region:ExpansionRegion,x:number,y:number){
  const crossing=bridgeRows.some(row=>Math.abs(y-row)<=2*mapScale);
  const crossingX=x,crossingY=y;
  x/=mapScale;
  y/=mapScale;
  const shore=Math.max(21,22+(crossing?0:Math.round(2*Math.sin((y-12)/4))));
  if(region.id==='pantano'&&Math.abs(x-shore)<=1&&!isSwampBridge(crossingX,crossingY)) return 'water';
  if(stationTiles.some(site=>site.x===x&&site.y===y)||
    expansionEncounters.some(site=>Math.abs(site.x-x)<=1&&Math.abs(site.y-y)<=1)) return 'path';
  if(region.id==='cemiterio'&&x>=16&&x<=22&&Math.abs(y-16)<=.5) return 'path';
  if(Math.abs(x-7)<=.5||Math.abs(x-31)<=.5||(x>=7&&x<=34&&bridgeRows.some(row=>Math.abs(y-row)<=.5))||(Math.abs(y-6)<=.5&&x>=5&&x<=19)||
    (y===16&&x>=7&&x<=15)||(y===28&&x>=7&&x<=15)||(y===31&&x>=31&&x<=32)) return 'path';
  return 'ground';
}

type ExpansionDecoration={asset:string} & DecorationStyle;
const fixed=new Map(expansionRegions.map(region=>[
  region.id,new Map(region.placements.map(([asset,x,y])=>[x*mapScale+','+y*mapScale,asset])),
]));

export function expansionDecorationAt(region:ExpansionRegion,x:number,y:number):ExpansionDecoration|undefined{
  const placed=fixed.get(region.id)?.get(x+','+y);
  if(placed) return {asset:placed,...region.artwork[placed]};
  const lx=x/mapScale,ly=y/mapScale;
  if(expansionLayout(region,x,y)!=='ground'||(lx>=4&&lx<=21&&ly<=10)) return;
  const n=(x*71+y*137+x*y*23)%101;
  if(region.id==='pantano'){
    const choices=['arvore_musgo','arvore_retorcida','rocha_musgo','juncos','cogumelos'];
    const asset=choices[n];
    if(n<choices.length) return {asset,...region.artwork[asset]};
    return;
  }
  if(lx>=9&&lx<=27&&ly>=15&&ly<=23&&x%7===1&&y%(2*mapScale)===0){
    const asset=(x+y)%3===0?'cruz_pedra':'lapide';
    return {asset,...region.artwork[asset]};
  }
  if(ly===14&&lx>=9&&lx<=27&&Math.abs(lx-15)>1&&x%4===1)
    return {asset:'cerca_ferro',...cemeteryArt.cerca_ferro};
  const choices=['arvore_morta','pilha_cranios','lampiao_cemiterio'];
  const asset=choices[n];
  if(n<choices.length) return {asset,...region.artwork[asset]};
}

export function expansionTerrainAt(region:ExpansionRegion,x:number,y:number){
  const base=expansionLayout(region,x,y);
  return base==='ground'&&expansionDecorationAt(region,x,y)?.solid?'rock':base;
}

export function expansionApproaches(region:ExpansionRegion):Point[]{
  return expansionEntrances.map(gate=>({x:region.x+gate.x*mapScale,y:region.y-29*mapScale}));
}
