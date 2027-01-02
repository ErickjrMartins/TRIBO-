import {economy} from './economy.js';
import {enlarged} from './map-scale.js';
import type {DungeonCompletion} from './dungeons.js';
import {supplies} from './consumables.js';
import type {RecoveryEntry,StackId} from './inventory.js';
import type {Item,Player,Point} from './game.js';

export const landmarks = {
  ranger:{...enlarged({x:2,y:10}),name:'Lia, a Patrulheira',label:'Missão',color:0xd6ad61},
  merchant:{...enlarged({x:6,y:11}),name:'Bento, o Mercador',label:'Loja',color:0x77bb9a},
  forge:{...enlarged({x:3,y:16}),name:'Dorian, o Ferreiro',label:'Ferreiro',color:0xd9a974},
  dungeon:{...enlarged({x:5,y:-2}),name:'Cripta do Freixo',label:'Masmorra',color:0xb694db},
} as const;
export type Landmark=keyof typeof landmarks;
export const quest={name:'A infestação de slimes',target:'slime',count:5,xp:150,gold:economy.quest.legacyHuntGold,potions:3} as const;
export const dungeonStages=[0,3,5,9,6] as const;
export const dungeonReward={xp:120,gold:economy.dungeon.legacyGold} as const;
export const potionPrice=supplies.health.cost;
export const materials={
  slime:'Gel de slime',goblin:'Fragmento de ferro',wolf:'Pele de lobo',skeleton:'Osso antigo',guardian:'Cristal do Freixo',
} as const;
export {rarities} from './rarity.js';
export function questStatus(p:Player){
  if(!p.quest) return 'available';
  if(p.quest.claimed) return 'claimed';
  return p.quest.kills>=quest.count?'ready':'active';
}

export type EnemyAttackStyle='physical'|'magic'|'poison'|'chill'|'fire'|'shadow'|'bite'|'breath-ice'|'breath-fire';
export type BattleStatus='burn'|'bleed'|'poison'|'chill'|'curse'|'freeze'|'stun'|'guard';
export type TurnFeedback={target:'hero'|'foe';amount:number;enemy?:number;critical?:boolean;attackStyle?:EnemyAttackStyle;strikeStart?:boolean;blocked?:'physical'|'magic';resource?:'mp';kind:'hit'|'heal'|'miss'|'status';effect?:'burn'|'bleed'|'poison';appliedStatus?:'bleed'|'stun';phase?:'response';statuses?:BattleStatus[];guardTurns?:number};
// Indices refer to the direct, server-resolved results of this cast in the feedback array.
export type AreaCast={skillId:string;impactIndices:number[]};
export type Reward={monster:string;xp:number;gold:number;material:string;materialCount?:number;materialId?:StackId;bossMaterial?:StackId;fusionMaterial?:StackId;runeCoins?:number;firstBossVictory?:boolean;gem?:StackId;book?:StackId;consumable?:StackId;item?:Item;items?:Item[];recovery?:RecoveryEntry[];potions:number;levels:number;questProgress?:number;dungeonStage?:number;dungeonComplete?:boolean;expedition?:DungeonCompletion;dungeonKey?:StackId};
export type Presence=Pick<Player,'name'|'class'|'female'|'level'> & {id:string;pos:Point};
