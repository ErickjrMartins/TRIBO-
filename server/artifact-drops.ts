import {createHash,randomUUID} from 'node:crypto';
import {artifactCatalog} from '../shared/artifacts.js';
import type {ArtifactSlotId} from '../shared/artifact-slots.js';
import type {Item} from '../shared/game.js';
import {displayRarityRank} from '../shared/rarity.js';

const clothingSlots:Partial<Record<Item['slot'],readonly ArtifactSlotId[]>>={
  Cabeça:['tiara'],
  Peitoral:['orb','tesseract'],
  Braços:['rune'],
  Luvas:['stone','ring'],
  Pernas:['talisman'],
  Botas:['stone','ring'],
  Capa:['necklace'],
};

export function artifactDropRate(value=process.env.TRIBO_ARTIFACT_DROP_RATE){
  if(!value||!/^\d{1,3}$/.test(value)) return 0;
  const rate=Number(value);
  return rate<=100?rate:0;
}

function rarityCeiling(rank:number,level:number,boss:boolean,roll:number){
  // Epic is the highest rarity in the current clothing catalog.
  const highLevelBoss=boss&&level>=50;
  if(rank>=4&&highLevelBoss){
    if(roll<.01) return 7;
    if(roll<.05) return 6;
    if(roll<.20) return 5;
  }
  const epicThreshold=highLevelBoss ? .36 : .20;
  if(rank===4&&roll>=epicThreshold) return 3;
  return rank;
}

// Derive independent rolls from the UUID of the existing loot. Other rewards keep their rolls.
export function standardArtifactBonus(item:Item,level:number,boss:boolean,rate=artifactDropRate()):Item|undefined{
  const legacySlot=item.legacyEquipment?.slot;
  const slots=legacySlot&&clothingSlots[legacySlot];
  if(!slots||rate<=0) return;
  const hash=createHash('sha256').update(item.id).digest();
  const scale=2**32;
  if(hash.readUInt32BE(0)/scale*100>=rate) return;
  const rank=Math.max(0,displayRarityRank(item.rarity));
  const ceiling=rarityCeiling(rank,level,boss,hash.readUInt32BE(4)/scale);
  const eligible=artifactCatalog.filter(({slotId,gear})=>slots.includes(slotId)&&gear.level<=level&&gear.artifact.tier<=ceiling);
  const tier=Math.max(...eligible.map(({gear})=>gear.artifact.tier));
  const choices=eligible.filter(({gear})=>gear.artifact.tier===tier);
  const definition=choices[Math.floor(hash.readUInt32BE(8)/scale*choices.length)];
  if(!definition) return;
  return {...definition.gear,id:randomUUID(),origin:item.origin};
}
