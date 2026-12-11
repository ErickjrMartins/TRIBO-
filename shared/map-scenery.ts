import type {Point} from './game.js';
import {spot,type Region} from './regions.js';
import {fromMapV3,outdoorTile} from './map-scale.js';

export const championHeight=40;
export const scenery={
  freixo:{height:160,cover:true},arvore_outono:{height:142,cover:true},pinheiro:{height:140,cover:true},
  banca:{height:70},caixas_barris:{height:26},cerca:{height:22},fonte:{height:67},
  lampiao:{height:46},poco:{height:47},ponte:{height:97},portal:{height:83},
  rocha:{height:41},casa:{height:138,cover:true},alquimista:{height:143,cover:true},
  mercador:{height:147,cover:true},ferreiro:{height:168,cover:true},
  hospedaria:{height:205,cover:true},salao_vila:{height:164,cover:true},
} as const;
export type SceneryArt=keyof typeof scenery;
export type MapProp=Point&{art:SceneryArt;footprint?:readonly [width:number,rows:number];behind?:number;tint?:number};

const prop=(art:SceneryArt,x:number,y:number,footprint?:MapProp['footprint']):MapProp=>({art,x,y,footprint});
export const building=(art:SceneryArt,entrance:Point,width:number,tint?:number):MapProp=>
  ({...entrance,art,footprint:[width,2],behind:1,tint});

// The door tile faces the road. Only the ground footprint behind it is solid.
export function propBase(prop:MapProp):Point{
  return {x:prop.x,y:prop.y-(prop.behind??0)};
}
export function footprint(prop:MapProp):Point[]{
  if(!prop.footprint) return [];
  const [width,rows]=prop.footprint;
  const base=propBase(prop);
  return Array.from({length:width*rows},(_,index)=>({
    x:base.x+index%width-Math.floor(width/2),y:base.y-Math.floor(index/width),
  }));
}

export const villageProps:readonly MapProp[]=[
  building('hospedaria',{x:0,y:28},5),
  building('ferreiro',{x:6,y:32},5),
  building('mercador',{x:12,y:22},5),
  building('alquimista',{x:8,y:26},5),
  building('salao_vila',{x:2,y:16},5),
  building('casa',{x:-5,y:21},3),building('casa',{x:-2,y:39},3),
  building('casa',{x:16,y:38},3),building('casa',{x:18,y:26},3),
  prop('freixo',9,16,[1,1]),prop('fonte',8,20,[1,1]),prop('poco',16,30,[1,1]),
  prop('portal',16,31,[1,1]),prop('ponte',-10,16),prop('banca',4,23,[1,1]),
  prop('arvore_outono',-3,24,[1,1]),prop('arvore_outono',9,35,[1,1]),
  prop('pinheiro',-5,32,[1,1]),prop('pinheiro',20,40,[1,1]),
  prop('caixas_barris',9,32,[1,1]),prop('caixas_barris',-3,28,[1,1]),
  prop('cerca',-5,36,[1,1]),prop('cerca',-3,36,[1,1]),prop('cerca',18,36,[1,1]),
  prop('lampiao',3,19),prop('lampiao',11,19),prop('lampiao',1,31),
  prop('lampiao',12,29),prop('lampiao',18,32),prop('lampiao',-3,19),
  prop('rocha',20,35,[1,1]),
].map(item=>({...item,...fromMapV3(item)}));

const tints={
  esmeralda:0xc2e2ac,pantano:0xa9be85,deserto:0xeac494,gelo:0xc7e2f2,
  cemiterio:0xb5afc9,cinza:0xc7a19a,sombras:0xb6a5cd,
} as const;

export function regionalBuildings(region:Region):MapProp[]{
  const tint=tints[region.id];
  const portal=spot(region,'portal');
  const forge=spot(region,'forge');
  return [
    building('mercador',spot(region,'shop'),3,tint),
    building('hospedaria',spot(region,'inn'),5,tint),
    building('ferreiro',forge,5,tint),
    {...portal,art:'portal',behind:1,tint,footprint:[1,1]},
    prop('lampiao',forge.x-3,forge.y+1),prop('caixas_barris',forge.x+3,forge.y+1,[1,1]),
  ];
}
export const sceneryPixel=(p:Point)=>({x:(p.x+.5)*outdoorTile,y:(p.y+.5)*outdoorTile});

export const constructionArt={
  hospedaria:{width:223,base:204,door:.63},ferreiro:{width:237,base:230,door:.66},
  mercador:{width:248,base:224,door:.69},alquimista:{width:243,base:230,door:.70},
  salao_vila:{width:240,base:230,door:.49},casa:{width:248,base:215,door:.69},
} as const satisfies Partial<Record<SceneryArt,{width:number;base:number;door:number}>>;
type Construction=keyof typeof constructionArt;
export function constructionFrame(art:SceneryArt){
  return Object.hasOwn(constructionArt,art)?constructionArt[art as Construction]:undefined;
}
export function propContact(prop:MapProp){
  const base=sceneryPixel(propBase(prop));
  if(constructionFrame(prop.art)) base.y+=outdoorTile/2-2;
  return base;
}
export function hitsConstruction(prop:MapProp,point:Point){
  const frame=constructionFrame(prop.art);
  if(!frame) return false;
  const {x,y}=propContact(prop);
  const height=scenery[prop.art].height;
  const width=frame.width*height/frame.base;
  const fromDoor=point.x-x;
  return fromDoor>=-width*frame.door&&fromDoor<=width*(1-frame.door)&&point.y>=y-height&&point.y<=y+outdoorTile;
}
