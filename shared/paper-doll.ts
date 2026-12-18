import {equippedItem,legacySlots,type EquipmentSlot} from './equipment.js';
import type {Player} from './game.js';

export type EquipmentAppearance=Partial<Record<EquipmentSlot,string>>;

// Only project the equipment already accepted by the server's equip action.
export function equipmentAppearance(player:Player):EquipmentAppearance|undefined{
  if(player.class!=='guerreiro'||player.female) return;
  const appearance:EquipmentAppearance={};
  for(const slot of legacySlots){
    const item=equippedItem(player,slot);
    if(item) appearance[slot]=item.definition;
  }
  return appearance;
}
