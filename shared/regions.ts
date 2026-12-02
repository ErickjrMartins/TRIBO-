import type {Point} from './game.js';

const definitions=[
  ['esmeralda','Floresta Esmeralda',10,'Guardião Ancestral','Madeira encantada',['Goblin da mata','Slime venenoso','Lobo selvagem','Aranha gigante','Espírito da floresta']],
  ['deserto','Deserto dos Esquecidos',20,'Imperador Escorpião','Minério de arenito',['Escorpião gigante','Múmia','Serpente','Golem de areia','Esqueleto do deserto']],
  ['gelo','Montanhas do Gelo Eterno',30,'Dragão Glacial','Cristal glacial',['Lobo de gelo','Troll','Elemental de gelo','Golem congelado','Urso selvagem']],
  ['cinza','Terras da Cinza',40,'Titã das Chamas','Obsidiana vulcânica',['Elemental de fogo','Demônio','Golem de magma','Salamandra','Dragão menor']],
  ['sombras','Reino das Sombras',50,'Senhor do Abismo','Cristal abissal',['Cavaleiro amaldiçoado','Espectro','Mago sombrio','Monstro ocular','Demônio abissal']],
] as const;
export type RegionId=typeof definitions[number][0];
export const regions=definitions.map(([id,name,level,boss,material,enemies],index)=>({
  id,name,level,boss,material,enemies,x:11+index*52,y:0,width:52,height:52,power:[110,300,500,680,850][index],
}));
export type Region=typeof regions[number];
export const canUsePortal=(region:Region,level:number,visited?:RegionId[])=>level>=region.level||Boolean(visited?.includes(region.id));
export const worldMapVersion=2;
export const coastMargin=3;
const seam=(y:number)=>Math.round(2*Math.sin(y/7)+Math.sin(y/3));
const roadY=(x:number)=>9+Math.round(2*Math.sin((x-11)/9)+Math.sin((x-11)/4));
export function containsRegion(r:Region,x:number,y:number){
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
export const arrival=(r:Region):Point=>({x:r.x+5,y:6});
export const regionAt=(p:Point)=>regions.find(r=>containsRegion(r,p.x,p.y));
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
export const spot=(r:Region,id:Service):Point=>({x:r.x+services[id].x,y:services[id].y});

export function landscapeAt(r:Region,x:number,y:number){
  const lx=x-r.x;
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

export const regionalKinds=['goblin','slime','wolf','skeleton','goblin','guardian'] as const;
const encounterPoints=[{x:18,y:12},{x:34,y:14},{x:12,y:34},{x:30,y:40},{x:47,y:30},services.boss] as const;
export const regionalSpawns=regions.flatMap(region=>encounterPoints.map((p,i)=>({
  x:region.x+p.x,y:p.y,kind:regionalKinds[i],region:region.id,index:i,
})));
export const regionalDungeon=(r:Region)=>[0,1,2,4,5].map(i=>10+regions.indexOf(r)*6+i);
export type RegionProgress={unlocked?:RegionId[];portals?:RegionId[];mapVersion?:number;bosses?:RegionId[];chests?:string[];resources?:Partial<Record<RegionId,number>>;gathered?:Partial<Record<RegionId,number>>;quests?:Partial<Record<RegionId,{kills:number;claimed:boolean}>>};
