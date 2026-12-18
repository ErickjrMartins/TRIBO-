import {equivalentArtifact} from '../shared/equipment-cutover.js';
import {randomUUID} from 'node:crypto';
import {accessoryCatalog} from '../shared/accessories.js';
import {armorCatalog} from '../shared/armors.js';
import {challengeBalance} from '../shared/challenges.js';
import {rarityRank} from '../shared/rarity.js';
import {weaponCatalog} from '../shared/weapons.js';
import type {Class,Item} from '../shared/game.js';

const equipment=[...weaponCatalog,...armorCatalog,...accessoryCatalog];

export function challengeEquipment(role:Class,level:number,category:'boss'|'miniboss',origin:string,random:()=>number,roll=random()):Item|undefined{
  const balance=challengeBalance[category];
  if(roll>=balance.gear) return;
  const desired=roll<balance.legendary?4:roll<balance.legendary+balance.epic?3:2;
  const eligible=equipment.map(({gear})=>gear).filter(gear=>
    gear.level<=level&&(!gear.class||gear.class===role)&&rarityRank(gear.rarity)<=desired);
  const best=eligible.reduce((rank,gear)=>Math.max(rank,rarityRank(gear.rarity)),0);
  const rarity=eligible.filter(gear=>rarityRank(gear.rarity)===best);
  const top=rarity.reduce((highest,gear)=>Math.max(highest,gear.level),0);
  const choices=rarity.filter(gear=>gear.level>=Math.min(top,level-10));
  if(!choices.length) return;
  return equivalentArtifact({...choices[Math.floor(random()*choices.length)],id:randomUUID(),origin});
}
