import {landmarks} from './adventure.js';
import {mapRegions,spot,type MapRegionId} from './regions.js';
import type {StackId} from './inventory.js';
import type {Item,Point} from './game.js';
import {route} from './world-map.js';

export const dungeonKeys={
  bronze:{name:'Chave de Bronze',description:'Abre baús especiais simples.'},
  prata:{name:'Chave de Prata',description:'Abre baús especiais intermediários.'},
  dourada:{name:'Chave Dourada',description:'Abre baús especiais avançados.'},
} as const;
export type DungeonKey=keyof typeof dungeonKeys;
type MonsterRef={base:number}|{regional:string}|{challenge:string};
type Room={monster:MonsterRef;chest?:'common'|'special';lever?:true;shrine?:true;elite?:true};
type Dungeon={
  name:string;region:MapRegionId|'vale';description:string;level:number;difficulty:string;
  entry:Point;rooms:readonly Room[];key:DungeonKey;cooldown:number;xp:number;gold:number;
  palette:readonly [floor:number,wall:number,edge:number,pool:number];prop:string;
};
const site=(id:MapRegionId)=>spot(mapRegions.find(region=>region.id===id)!,'dungeon');
const regional=(name:string)=>({regional:name});
const challenge=(name:string)=>({challenge:name});

export const dungeonCatalog={
  caverna_ancestrais:{
    name:'Caverna dos Ancestrais',region:'vale',description:'Raízes antigas e cristais cercam o refúgio do Rei da Floresta.',
    level:6,difficulty:'Fácil',entry:{x:landmarks.dungeon.x,y:landmarks.dungeon.y},key:'bronze',cooldown:15*60_000,xp:160,gold:65,
    palette:[0x494938,0x282e25,0x626047,0x1a2221],prop:'vale',
    rooms:[{monster:{base:0},chest:'common'},{monster:challenge('javali-blindado'),chest:'special'},
      {monster:challenge('rei-floresta')}],
  },
  gruta_venenosa:{
    name:'Gruta Venenosa',region:'pantano',description:'Cogumelos e canais escuros escondem o ninho da Hidra.',
    level:18,difficulty:'Moderada',entry:site('pantano'),key:'bronze',cooldown:30*60_000,xp:390,gold:150,
    palette:[0x343e30,0x212e28,0x4d5e3d,0x203e38],prop:'pantano',
    rooms:[{monster:regional('sanguessuga_gigante'),chest:'common'},{monster:regional('sapo_venenoso'),chest:'special',lever:true},
      {monster:challenge('cogumelo-venenoso'),shrine:true},{monster:challenge('hidra-pantano')}],
  },
  tumba_farao:{
    name:'Tumba do Faraó',region:'deserto',description:'Portões de pedra protegem os salões de arenito da antiga tumba.',
    level:24,difficulty:'Moderada',entry:site('deserto'),key:'prata',cooldown:30*60_000,xp:550,gold:220,
    palette:[0x68533b,0x392e25,0x98784c,0x3d3029],prop:'deserto',
    rooms:[{monster:regional('escorpiao_gigante'),chest:'common'},{monster:regional('golem_arenito'),chest:'special',lever:true},
      {monster:challenge('escaravelho-imperial'),shrine:true},{monster:challenge('farao-arenito')}],
  },
  caverna_glacial:{
    name:'Caverna Glacial',region:'gelo',description:'Cristais congelados iluminam a passagem até o Dragão Glacial.',
    level:34,difficulty:'Difícil',entry:site('gelo'),key:'prata',cooldown:45*60_000,xp:880,gold:350,
    palette:[0x3c5867,0x263b4c,0x81a8b7,0x294c66],prop:'gelo',
    rooms:[{monster:regional('lobo_branco'),chest:'common'},{monster:regional('aranha_glacial'),chest:'special',lever:true},
      {monster:regional('elemental_gelo'),shrine:true,elite:true},{monster:challenge('yeti-glacial')},
      {monster:challenge('dragao-glacial')}],
  },
  cripta_condenados:{
    name:'Cripta dos Condenados',region:'cemiterio',description:'Lápides e lamparinas vigiam o trono do Rei dos Mortos.',
    level:35,difficulty:'Difícil',entry:site('cemiterio'),key:'prata',cooldown:45*60_000,xp:940,gold:370,
    palette:[0x464552,0x272734,0x6d697d,0x292733],prop:'cemiterio',
    rooms:[{monster:regional('espadachim_esqueleto'),chest:'common'},{monster:regional('espectro_sombrio'),chest:'special',lever:true},
      {monster:regional('mago_esqueleto'),shrine:true},{monster:challenge('cavaleiro-sem-cabeca')},
      {monster:challenge('rei-mortos')}],
  },
  fortaleza_magma:{
    name:'Fortaleza de Magma',region:'cinza',description:'Salões de obsidiana e canais de lava levam ao Dragão de Magma.',
    level:46,difficulty:'Perigosa',entry:site('cinza'),key:'dourada',cooldown:60*60_000,xp:1500,gold:580,
    palette:[0x483936,0x292326,0x825143,0x9b4024],prop:'cinza',
    rooms:[{monster:regional('gosma_magma'),chest:'common'},{monster:regional('morcego_fogo'),chest:'special',lever:true},
      {monster:regional('cao_obsidiana'),shrine:true},{monster:regional('demonio_basalto'),elite:true},
      {monster:challenge('minotauro-obsidiana')},{monster:challenge('dragao-magma')}],
  },
} as const satisfies Record<string,Dungeon>;

export type DungeonId=keyof typeof dungeonCatalog;
export const dungeonIds=Object.keys(dungeonCatalog) as DungeonId[];
export const dungeonInfo=(id:DungeonId):Dungeon=>dungeonCatalog[id];
export const dungeonForRegion=(region:Dungeon['region'])=>dungeonIds.find(id=>dungeonCatalog[id].region===region);
export const expeditionBalance={
  abandoned:5*60_000,firstCompletion:.5,shrine:.5,commonKey:.24,eliteKey:.42,miniKey:1,
  specialEquipment:.60,
} as const;
export type DungeonRecord={completions:number;firstCompletedAt?:number;lastCompletedAt?:number;availableAt:number};
export type DungeonRun={
  id:DungeonId;attempt:string;teamInstance?:string;room:number;pos:Point;returnPoint:Point;
  cleared:number[];openGates:number[];chests:number[];consumed:Partial<Record<DungeonKey,number>>;
  keyFound?:true;shrineUsed?:true;complete?:true;
  xp:number;gold:number;loot:Record<string,number>;
};
export type DungeonTreasure={title:string;gold:number;items:{name:string;quantity:number;stored:boolean;id?:StackId;item?:Item}[]};
export type DungeonCompletion={name:string;rooms:number;xp:number;gold:number;loot:Record<string,number>;bonusXp:number;bonusGold:number;first:boolean};

export const roomSize={width:9,height:10};
export const roomPoints={
  start:{x:4,y:8},enemy:{x:4,y:4},door:{x:4,y:1},chest:{x:2,y:5},
  lever:{x:6,y:2},shrine:{x:6,y:6},key:{x:2,y:7},exit:{x:4,y:2},
} as const;
export const dungeonRoom=(run:DungeonRun)=>dungeonInfo(run.id).rooms[run.room];
export const gateStatus=(run:DungeonRun)=>run.openGates.includes(run.room)?'open':run.cleared.includes(run.room)?'ready':'closed';
export const dungeonObstacles=(room:number)=>[
  {x:1,y:3},{x:7,y:4},{x:1,y:6},{x:7,y:7},
  {x:room%2===0?3:5,y:6},{x:room%2===0?5:3,y:3},
];
const same=(a:Point,b:Point)=>a.x===b.x&&a.y===b.y;
export function roomTerrain(run:DungeonRun,p:Point){
  if(!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.y<0||p.x>=roomSize.width||p.y>=roomSize.height) return 'void';
  if(same(p,roomPoints.door)&&run.room+1<dungeonInfo(run.id).rooms.length) return 'gate';
  if(p.x===0||p.x===roomSize.width-1||p.y<2||p.y===roomSize.height-1) return 'wall';
  if(dungeonObstacles(run.room).some(obstacle=>same(obstacle,p))) return p.x===1||p.x===7?'pool':'rock';
  return 'floor';
}
export function dungeonWalkable(run:DungeonRun,p:Point){
  const room=dungeonRoom(run);
  const terrain=roomTerrain(run,p);
  if(terrain==='gate') return gateStatus(run)==='open';
  if(terrain!=='floor') return false;
  if(!run.cleared.includes(run.room)&&same(p,roomPoints.enemy)) return false;
  return !(room.chest&&same(p,roomPoints.chest)||room.lever&&same(p,roomPoints.lever)||room.shrine&&same(p,roomPoints.shrine));
}
export const dungeonRoute=(run:DungeonRun,to:Point)=>route(run.pos,to,p=>dungeonWalkable(run,p));
export const dungeonObjective=(run:DungeonRun)=>
  run.complete?'Use o portal para voltar ao mapa.':
  gateStatus(run)==='open'?'Passe pelo portão para avançar.':
  gateStatus(run)==='closed'?'Derrote o inimigo para liberar a passagem.':
  dungeonRoom(run).lever?'Acione a alavanca para abrir o portão.':'Abra o portão para avançar.';

export type DungeonInteract='enemy'|'door'|'chest'|'lever'|'shrine'|'key'|'exit';
export function roomObjects(run:DungeonRun):DungeonInteract[]{
  const room=dungeonRoom(run);
  const objects:DungeonInteract[]=[];
  if(!run.cleared.includes(run.room)) objects.push('enemy');
  if(run.complete) objects.push('exit');
  else if(run.room+1<dungeonInfo(run.id).rooms.length) objects.push('door');
  if(room.chest) objects.push('chest');
  if(room.lever) objects.push('lever');
  if(room.shrine) objects.push('shrine');
  if(run.room===0&&!run.keyFound) objects.push('key');
  return objects;
}
