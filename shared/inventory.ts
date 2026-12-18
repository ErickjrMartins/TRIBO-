import {artifactMaterials,type ArtifactMaterialId} from './artifacts.js';
import {isArtifactSlot} from './artifact-slots.js';
import {naturalMaterials,type NaturalMaterial} from './natural-materials.js';
import {npcIds,npcDefinition,type TradeStock} from './npcs.js';
import {dungeonKeys,type DungeonKey} from './dungeons.js';
import {bossMaterials,type BossMaterial} from './challenges.js';
import {equippedSlot} from './equipment.js';
import {landmarks,materials} from './adventure.js';
import {distance,type Item,type Player} from './game.js';
import {regionAt,regions,spot,type RegionId} from './regions.js';
import {supplies,usesBoostStock,type Supply} from './consumables.js';
import {weaponDefinition} from './weapons.js';
import {gemKeys,gems,ironFragment,type Gem,type UpgradeMaterial} from './gems.js';
import {books,type BookId,type SkillBook} from './books.js';

export const backpackTiers=[
  { capacity:40, cost:0 },
  { capacity:60, cost:500 },
  { capacity:80, cost:1000 },
  { capacity:100, cost:2000 },
] as const;

export const backpackCategories={
  all:'Todos',
  weapons:'Armas',
  armor:'Armaduras e vestimentas',
  accessories:'Acessórios',
  artifacts:'Artefatos',
  consumables:'Poções e consumíveis',
  books:'Livros de habilidades',
  materials:'Materiais',
  favorites:'Favoritos',
} as const;
export type BackpackCategory=keyof typeof backpackCategories;
type Material=keyof typeof materials;
export type StackId=`artifact-material:${ArtifactMaterialId}`|`supply:${Supply}`|`material:${Material}`|`region:${RegionId}`|`gem:${Gem}`|`boss:${BossMaterial}`|`key:${DungeonKey}`|BookId|`gather:${NaturalMaterial}`;
type StackSource=
  | { kind:'artifactMaterial'; key:ArtifactMaterialId }
  | { kind:'supply'; key:Supply }
  | { kind:'material'; key:Material }
  | { kind:'gem'; key:Gem }
  | { kind:'book'; key:BookId; book:SkillBook }
  | { kind:'region'; key:RegionId }
  | { kind:'gather'; key:NaturalMaterial }
  | { kind:'boss'; key:BossMaterial; icon:string }
  | { kind:'dungeonKey'; key:DungeonKey };
export type StackDefinition=StackSource & { id:StackId; name:string; description:string; upgrade?:UpgradeMaterial };

export const stacks:readonly StackDefinition[]=[
  ...(Object.keys(artifactMaterials) as ArtifactMaterialId[]).map(key=>({kind:'artifactMaterial' as const,key,
    id:`artifact-material:${key}` as const,...artifactMaterials[key]})),
  ...(Object.keys(naturalMaterials) as NaturalMaterial[]).map(key=>({kind:'gather' as const,key,id:`gather:${key}` as const,...naturalMaterials[key]})),
  ...(Object.keys(dungeonKeys) as DungeonKey[]).map(key=>({kind:'dungeonKey' as const,key,id:`key:${key}` as const,...dungeonKeys[key]})),
  ...(Object.keys(bossMaterials) as BossMaterial[]).map(key=>({kind:'boss' as const,key,id:`boss:${key}` as const,...bossMaterials[key],
    description:'Material especial de chefão. Reservado para futuras receitas do ferreiro.'})),
  ...(Object.keys(supplies) as Supply[]).map(key=>({kind:'supply' as const,key,id:`supply:${key}` as const,...supplies[key]})),
  ...(Object.keys(materials) as Material[]).map(key=>({kind:'material' as const,key,id:`material:${key}` as const,
    name:materials[key],description:'Material obtido ao derrotar criaturas.',upgrade:key==='goblin'?ironFragment:undefined})),
  ...gemKeys.map(key=>({kind:'gem' as const,key,id:`gem:${key}` as const,
    name:gems[key].name,description:'Material de aprimoramento obtido em batalha.',upgrade:gems[key]})),
  ...books.map(book=>({kind:'book' as const,key:book.id,id:book.id,name:book.name,description:book.description,book})),
  ...regions.map(region=>({kind:'region' as const,key:region.id,id:`region:${region.id}` as const,
    name:region.material,description:'Material de '+region.name+' usado no ferreiro regional.'})),
];
export const stackDefinition=(id:unknown)=>stacks.find(entry=>entry.id===id);
export const equipmentKey=(item:Pick<Item,'id'>)=>'equipment:'+item.id;
export const equipmentCategory=(item:Item):BackpackCategory=>{
  if(isArtifactSlot(item.slot)) return 'artifacts';
  if(item.slot==='Arma principal'||weaponDefinition(item.definition)?.type==='grimoire') return 'weapons';
  return item.slot==='Anel 1'||item.slot==='Anel 2'||item.slot==='Amuleto'?'accessories':'armor';
};

export type RecoveryEntry=
  | {kind:'equipment'; item:Item}
  | {kind:'stack'; id:StackId; quantity:number};
export type Backpack={
  tier:number;
  favorites:string[];
  recovery:RecoveryEntry[];
  stackDates:Partial<Record<StackId,number>>;
};
export const recoveryKey=(entry:RecoveryEntry)=>entry.kind==='equipment'?equipmentKey(entry.item):entry.id;
export const isFavorite=(p:Player,id:string)=>p.backpack?.favorites.includes(id)??false;
export const bagCapacity=(p:Player)=>backpackTiers[p.backpack?.tier??0].capacity;
export const nextBagTier=(p:Player)=>backpackTiers[(p.backpack?.tier??0)+1] as (typeof backpackTiers)[number]|undefined;
export const atMerchant=(p:Player,stock:TradeStock='gear')=>{
  const region=regionAt(p.pos);
  return !p.battle&&!p.dungeon&&(distance(p.pos,region?spot(region,'shop'):landmarks.merchant)<=1||npcIds.some(id=>{
    const npc=npcDefinition(id);
    return (npc.trade==='all'||npc.trade===stock)&&distance(p.pos,npc.position)<=1;
  }));
};
export function stackQuantity(p:Player,entry:StackDefinition){
  if(entry.kind==='artifactMaterial') return p.artifactMaterials?.[entry.key]??0;
  if(entry.kind==='gather') return p.exploration?.stock?.[entry.key]??0;
  if(entry.kind==='material') return p.materials?.[entry.key]??0;
  if(entry.kind==='gem') return p.gems?.[entry.key]??0;
  if(entry.kind==='book') return p.books?.[entry.key]??0;
  if(entry.kind==='dungeonKey') return p.dungeonKeys?.[entry.key]??0;
  if(entry.kind==='boss') return p.bossMaterials?.[entry.key]??0;
  if(entry.kind==='region') return p.world?.resources?.[entry.key]??0;
  if(entry.key==='health') return p.potions;
  if(entry.key==='mana') return p.manaPotions??0;
  if(entry.key==='experience') return p.xpElixirs??0;
  return usesBoostStock(entry.key)?p.boostPotions?.[entry.key]??0:p.consumables?.[entry.key]??0;
}
export function bagUsed(p:Player,equipped=p.equipped){
  return p.items.filter(item=>!equippedSlot(equipped,item)).length+
    stacks.filter(entry=>stackQuantity(p,entry)>0).length;
}
export const canSwapEquipment=(p:Player,equipped:Player['equipped'])=>bagUsed(p,equipped)<=Math.max(bagCapacity(p),bagUsed(p));
export const canAddToBag=(p:Player,stack?:StackDefinition)=>
  Boolean(stack&&stackQuantity(p,stack)>0)||bagUsed(p)<bagCapacity(p);
