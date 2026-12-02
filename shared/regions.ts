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
  id,name,level,boss,material,enemies,x:100+index*80,y:0,width:52,height:52,
}));
export type Region=typeof regions[number];
export const canEnterRegion=(region:Region,level:number)=>level>=region.level;
export const worldPortal={x:4,y:14};
export const arrival=(r:Region):Point=>({x:r.x+5,y:6});
export const regionAt=(p:Point)=>regions.find(r=>p.x>=r.x&&p.x<r.x+r.width&&p.y>=0&&p.y<r.height);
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
  if(lx===0||y===0||lx===51||y===51) return 'rock';
  if(lx===6||lx===18+r.level/5||lx===40||y===6||y===18||y===34+r.level/10%3||y===45) return 'path';
  // The belt has fixed crossings on all three north–south paths.
  if(y===26+r.level/10%3&&lx>8&&lx<48) return 'water';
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
export type RegionProgress={unlocked?:RegionId[];portals?:RegionId[];bosses?:RegionId[];chests?:string[];resources?:Partial<Record<RegionId,number>>;gathered?:Partial<Record<RegionId,number>>;quests?:Partial<Record<RegionId,{kills:number;claimed:boolean}>>};
