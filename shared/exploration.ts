import {enlarged} from './map-scale.js';
import type {Point} from './game.js';
import type {StackId} from './inventory.js';
import {mapRegions,type MapRegionId} from './regions.js';
import type {MissionRegion} from './missions.js';

export const gatheringBalance={
  herbs:{time:2_000,respawn:120_000},wood:{time:3_000,respawn:180_000},
  ore:{time:4_000,respawn:300_000},crystal:{time:4_000,respawn:480_000},
} as const;
type ResourceType=keyof typeof gatheringBalance;
const deposit={
  herb:['Erva medicinal','erva_medicinal','gather:erva_medicinal','herbs'],
  flower:['Flor de mana','flor_mana','gather:flor_mana','herbs'],
  wood:['Madeira caída','madeira_caida','gather:madeira','wood'],
  dryWood:['Madeira seca','madeira_caida','gather:madeira','wood'],
  iron:['Depósito de ferro','deposito_ferro','material:goblin','ore'],
  copper:['Depósito de cobre','deposito_cobre','gather:minerio_cobre','ore'],
  magic:['Depósito de cristal mágico','deposito_cristal','gather:cristal_magico','crystal'],
  glacial:['Cristais glaciais','cristais_glaciais','region:gelo','crystal'],
  fungus:['Cogumelo do pântano','cogumelo_pantano','gather:cogumelo_pantano','herbs'],
  cactus:['Fruto de cacto','planta_cacto','gather:fruto_cacto','herbs'],
  spectral:['Erva espectral','erva_espectral','gather:erva_espectral','herbs'],
  obsidian:['Depósito de obsidiana','deposito_obsidiana','region:cinza','crystal'],
  magma:['Depósito de magma','deposito_magma','gather:minerio_magma','crystal'],
} as const satisfies Record<string,readonly [string,string,StackId,ResourceType]>;
type Site={id:string;name:string;region:MissionRegion;position:Point};
export type ResourcePoint=Site & {kind:'resource';art:string;stack:StackId;quantity:number;time:number;respawn:number};
export type ExploreChest=Site & {kind:'chest';gold:number;respawn?:number;items:readonly (readonly [StackId,number])[];level?:number;book?:number};
export type Discovery=Site & {kind:'discovery';description:string;xp:number};
export type ExplorePoint=ResourcePoint|ExploreChest|Discovery;
export type ExplorationProgress={
  stock?:Partial<Record<import('./natural-materials.js').NaturalMaterial,number>>;
  resources?:Record<string,number>;
  chests?:Record<string,number>;
  discoveries?:Record<string,number>;
  pending?:{id:string;readyAt:number};
};
const origins=new Map(mapRegions.map(region=>[region.id,region]));
function location(region:MissionRegion,x:number,y:number):Point{
  const area=region==='vale'?undefined:origins.get(region as MapRegionId);
  const point=enlarged({x,y});
  return {x:point.x+(area?.x??0),y:point.y+(area?.y??0)};
}
function resource(region:MissionRegion,id:string,x:number,y:number,key:keyof typeof deposit,quantity=1):ResourcePoint{
  const [name,art,stack,type]=deposit[key];
  return {kind:'resource',id,region,position:location(region,x,y),name,art,stack,quantity,...gatheringBalance[type]};
}
function chest(region:MissionRegion,id:string,name:string,x:number,y:number,prize:Omit<ExploreChest,keyof Site|'kind'>):ExploreChest{
  return {kind:'chest',id,region,position:location(region,x,y),name,...prize};
}
function discovery(region:MissionRegion,id:string,name:string,x:number,y:number,description:string,xp:number):Discovery{
  return {kind:'discovery',id,region,position:location(region,x,y),name,description,xp};
}

export const resourcePoints=[
  resource('vale','vale-erva-bosque',-4,4,'herb',2),resource('vale','vale-flor-margem',-5,11,'flower'),
  resource('vale','vale-madeira-trilha',0,11,'wood',2),resource('vale','vale-ferro-pedreira',5,5,'iron',2),
  resource('vale','vale-erva-caminho',8,13,'herb',2),resource('vale','vale-flor-norte',2,4,'flower'),
  resource('vale','vale-madeira-vila',6,18,'wood',2),resource('vale','vale-ferro-passagem',9,8,'iron',2),
  resource('esmeralda','esmeralda-madeira',9,15,'wood',2),resource('esmeralda','esmeralda-cobre',19,16,'copper'),
  resource('pantano','pantano-cogumelo',10,15,'fungus',2),resource('pantano','pantano-erva',19,16,'herb',2),
  resource('pantano','pantano-madeira',27,17,'wood',2),
  resource('deserto','deserto-cacto',10,15,'cactus',2),resource('deserto','deserto-cobre',19,16,'copper',2),
  resource('deserto','deserto-madeira',26,17,'dryWood',2),
  resource('gelo','gelo-cristal',10,16,'glacial',2),resource('gelo','gelo-ferro',19,16,'iron',2),
  resource('gelo','gelo-magico',27,17,'magic',2),resource('gelo','gelo-cristal-vale',15,25,'glacial',2),
  resource('cemiterio','cemiterio-erva',10,15,'spectral',2),resource('cemiterio','cemiterio-cristal',19,16,'magic',2),
  resource('cinza','cinza-obsidiana',10,15,'obsidian',2),resource('cinza','cinza-magma',18,16,'magma',2),
  resource('cinza','cinza-cristal',27,17,'magic',2),resource('cinza','cinza-magma-fenda',15,25,'magma'),
  resource('sombras','sombras-cristal',10,15,'magic',2),resource('sombras','sombras-obsidiana',19,16,'obsidian'),
] as const;
export const explorationChests=[
  chest('vale','bau-ponte','Baú oculto do Bosque',-10,7,{gold:30,items:[['supply:health',2],['gather:madeira',2]],level:1}),
  chest('vale','bau-colina','Baú da Colina',1,20,{gold:14,items:[['supply:mana',1],['material:goblin',1]],respawn:18*60_000}),
  chest('esmeralda','bau-esmeralda','Baú do Carvalho',27,28,{gold:48,items:[['gather:madeira',3],['supply:healthMedium',1]],level:10}),
  chest('pantano','bau-juncos','Baú dos Juncos',15,25,{gold:38,items:[['supply:antidote',2],['gather:cogumelo_pantano',2]],respawn:25*60_000}),
  chest('deserto','bau-caravana','Baú da Caravana',27,27,{gold:95,items:[['gather:minerio_cobre',2]],level:20,book:20}),
  chest('gelo','bau-montanha','Baú dos Guardiões',27,28,{gold:125,items:[['region:gelo',2]],level:30,book:30}),
  chest('cemiterio','bau-lapides','Baú das Lápides',15,25,{gold:82,items:[['gather:erva_espectral',2],['supply:healthMedium',1]],respawn:35*60_000}),
  chest('cinza','bau-obsidiana','Baú de Obsidiana',27,28,{gold:175,items:[['gather:minerio_magma',2],['key:dourada',1]],level:40,book:40}),
  chest('sombras','bau-abismo','Baú do Abismo',27,27,{gold:205,items:[['gather:cristal_magico',3]],level:50,book:50}),
] as const;
export const discoveries=[
  discovery('vale','ruina-freixo','Marco das Ruínas do Freixo',8,-2,'A pedra conserva o símbolo de uma das antigas tribos de Eldrath.',30),
  discovery('vale','ponte-velha','Margem da Ponte Velha',-4,16,'A trilha seguia pela ponte quando o Bosque ainda fazia parte da rota dos guardiões.',20),
  discovery('pantano','marco-da-hidra','Monumento do Pântano',27,28,'O relevo mostra a Hidra sob um selo marcado por obsidiana.',70),
  discovery('deserto','marco-caravana','Marco da Caravana',28,21,'As inscrições apontam a rota dos mensageiros para a Tumba do Faraó.',95),
  discovery('gelo','pedra-guardioes','Pedra dos Guardiões',28,21,'Alguns nomes foram apagados do registro de vigia da montanha.',125),
  discovery('cemiterio','marco-das-almas','Memorial das Almas',27,28,'O memorial guarda a lembrança das famílias do cemitério.',125),
  discovery('cinza','fenda-da-ruptura','Fenda da Ruptura',28,21,'As marcas ligam a rocha à antiga forja descrita por Selene.',165),
] as const;
export const explorePoints:readonly ExplorePoint[]=[...resourcePoints,...explorationChests,...discoveries];
const pointsById=new Map(explorePoints.map(point=>[point.id,point]));
export const explorePoint=(id:unknown)=>typeof id==='string'?pointsById.get(id):undefined;

export const potionRecipes=[
  {id:'health',ingredients:[['gather:erva_medicinal',2]]},
  {id:'mana',ingredients:[['gather:flor_mana',2]]},
  {id:'antidote',ingredients:[['gather:erva_medicinal',1],['gather:cogumelo_pantano',1]]},
  {id:'healthMedium',ingredients:[['gather:erva_medicinal',2],['gather:erva_espectral',1]]},
  {id:'manaMedium',ingredients:[['gather:flor_mana',1],['gather:fruto_cacto',2]]},
] as const satisfies readonly {id:import('./consumables.js').Supply;ingredients:readonly (readonly [StackId,number])[]}[];

export const gatheringForgeRecipes=[
  [['material:goblin',1],['gather:madeira',2]],
  [['material:goblin',2],['gather:minerio_cobre',2],['gather:madeira',1]],
  [['material:goblin',3],['gather:minerio_cobre',2],['gather:cristal_magico',1]],
  [['gather:cristal_magico',3],['region:cinza',2]],
  [['gather:cristal_magico',4],['region:cinza',2],['gather:minerio_magma',2]],
] as const satisfies readonly (readonly (readonly [StackId,number])[])[];
