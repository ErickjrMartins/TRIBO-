import type {EnemyCategory} from './enemy-categories.js';

type Scale=readonly [hp:number,attack:number,defense:number];
export const combatBalance={
  criticalCap:50,criticalMultiplier:1.5,defendMultiplier:.5,furyMultiplier:3.8,
  health:[[1,40],[3,76],[4,110],[6,175],[7,220],[8,306],[9,350],[12,510],[15,655],
    [20,850],[30,1080],[40,1400],[50,1750],[75,2650]],
  attack:[[1,8],[3,15],[6,24],[8,29],[12,43],[15,62],[20,79],[30,108],[40,136],[50,170],[75,232]],
  categories:{common:[1,1,1],rare:[1.25,1.10,1.05],elite:[1.8,1.20,1.15],miniboss:[2.5,1.35,1.25],boss:[4,1.60,1.35]},
  novice:{miniboss:[1.72,1.15,1.13],boss:[2.35,1.17,1.22],final:[2.65,1.17,1.24]},
  dungeon:{common:[1.42,1.13,1.08],elite:[1.96,1.24,1.16],miniboss:[2.65,1.38,1.27],boss:[5,1.70,1.40]},
  durable:{crocodile:1.10,cockroach:1.06},
  group:{hp:.65,attack:.62},
} as const;

// Applies only to the new mage area spells and the matching damage element.
export const mageAreaResistance={
  multiplier:1.30,
  affinities:{
    elemental_gelo:'ice','dragao-glacial':'ice',
    gosma_magma:'fire',morcego_fogo:'fire','dragao-magma':'fire',
  } as Readonly<Record<string,'fire'|'ice'|'lightning'>>,
};

export function curve(level:number,knots:readonly (readonly [number,number])[]){
  const next=knots.findIndex(([at])=>level<=at);
  if(next===0) return knots[0][1];
  const end=next<0?knots.length-1:next;
  const [x0,y0]=knots[end-1], [x1,y1]=knots[end];
  return y0+(y1-y0)*(level-x0)/(x1-x0);
}

export function monsterAttributes(level:number,category:EnemyCategory,
  {depth,novice=false,group=false,sturdy=false,caster=false,agilityBonus=0}:
  {depth?:number;novice?:boolean;group?:boolean;sturdy?:boolean;caster?:boolean;agilityBonus?:number}={}){
  const profile:Scale=novice&&category==='boss'?(depth===undefined?combatBalance.novice.boss:combatBalance.novice.final):
    novice&&category==='miniboss'?combatBalance.novice.miniboss:
    depth===undefined?combatBalance.categories[category]:category==='rare'?[1.56,1.2,1.12]:combatBalance.dungeon[category];
  const [hpRate,atkRate,defRate]=profile;
  const room=depth!==undefined&&category==='common'?1+Math.min(.20,depth*.065):1;
  const health=curve(level,combatBalance.health);
  const attack=curve(level,combatBalance.attack);
  return {
    hp:Math.round(health*hpRate*room*(group?combatBalance.group.hp:1)*(sturdy?1.12:1)),
    atk:Math.round(attack*atkRate*(group?combatBalance.group.attack:1)*(caster?.86:1)),
    magic:Math.round(attack*atkRate*(group?combatBalance.group.attack:1)*(caster?1.04:.94)),
    def:Math.round((3+level*2.1)*defRate*(sturdy?1.10:1)),
    res:Math.round((3+level*1.85)*defRate*(caster?1.08:1)),
    agi:Math.round((2+level*.73)*({common:1,rare:1.05,elite:1.10,miniboss:1,boss:1}[category])+agilityBonus),
  };
}
