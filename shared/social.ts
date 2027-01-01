import type {Battle,Class,Player,Point} from './game.js';
import type {AreaCast,Reward,TurnFeedback} from './adventure.js';
import type {Direction} from './movement.js';
import type {DungeonId} from './dungeons.js';
import type {EquipmentAppearance} from './paper-doll.js';

export const multiplayer={
  teamSize:3,turnMs:30_000,reconnectMs:60_000,presenceMs:12_000,pollMs:1_500,
  proposalMs:90_000,nearby:20,visible:32,groupGap:8,chatLength:240,chatGap:1_000,
  history:40,pageSize:20,startRating:1000,ratingChange:20,rankedPairMs:24*3_600_000,
  levelGap:3,maxLevelGap:5,widenAfterMs:45_000,pvpStrikeCap:.32,maxTurns:180,
  factors:[{life:1,damage:1},{life:1.75,damage:1.15},{life:2.45,damage:1.30}],
} as const;
export type Profile={id:string;name:string;class:Class;female:boolean;level:number;online:boolean;title?:string};
export type Presence=Profile&{pos:Point;direction:Direction;moving:boolean;battling:boolean;staff?:string;equipment?:EquipmentAppearance};
export type Relationship={from:string;to:string;accepted:boolean};
export type Team={id:string;leader:string;members:string[];instance?:{id:string;dungeon:DungeonId}};
export type Invitation={id:string;kind:'team'|'duel';from:string;to:string;expires:number};
export type Proposal={id:string;team:string;kind:'fight'|'dungeon'|'room';members:string[];yes:string[];
  expires:number;spawn?:number;dungeon?:DungeonId;position?:Point;name:string;level:number;difficulty:string};
export type CombatMode='coop'|'duel'|'ranked';
export type Fighter=Profile&{hp:number;mp:number;maxHp:number;maxMp:number;damage:number;actions:number;staff?:string;equipment?:EquipmentAppearance;fury?:number;guard?:number;power?:number;weapon?:string;shield?:string};
export type CombatResult={
  id:string;mode:CombatMode;winner:string|null;loser?:string;victory?:boolean;reason:string;
  turns:number;fighters:Fighter[];last?:CombatView['last'];points:number;reward?:Reward;opening?:boolean;
};
export type CombatView={
  id:string;mode:CombatMode;turn:number;actor:string;deadline:number;phase:number;
  fighters:Fighter[];battle:Battle;maxLife:Record<number,number>;enemy?:Fighter;last?:{
    actor:string;action:string;skill?:number;feedback:TurnFeedback[];events:string[];bossEnraged?:true;areaCast?:AreaCast;
  };selfBattle?:Pick<Player,'hp'|'mp'|'fury'|'battle'|'potions'|'manaPotions'|'consumables'>;
};
export type Message={id:number;sender:string;name:string;text:string;time:number;channel:'region'|'team'|'private';key:string};
export type RankCategory='level'|'pvp'|'bosses'|'dungeons';
export type RankRow=Omit<Profile,'online'>&{position:number;value:number};
export type SocialView={
  self:string;team?:Omit<Team,'members'>&{members:(Fighter&{region:string;room?:number})[]};
  friends:{profile:Profile;state:'friend'|'sent'|'received'}[];blocked:Profile[];
  invitations:(Invitation&{other:Profile})[];proposal?:Proposal;combat?:CombatView;result?:CombatResult;
  queue?:number;unread:number;dungeons:{id:DungeonId;name:string;level:number;ready:boolean}[];
};
