import type {Item,Player} from './game.js';
import {isRetiredEquipmentSlot} from './equipment-cutover.js';

import {artifactSlotNames,isArtifactSlot} from './artifact-slots.js';

export const legacySlots=[
  'Cabeça','Peitoral','Braços','Luvas','Pernas','Botas','Arma principal','Mão secundária','Capa','Anel 1','Anel 2','Amuleto',
] as const;
export type LegacyEquipmentSlot=typeof legacySlots[number];
const savedSlots=[...legacySlots,...artifactSlotNames] as const;
export type EquipmentSlot=typeof savedSlots[number];
export const weaponSlots=['Arma principal','Mão secundária'] as const;
export const activeSlots=[...weaponSlots,...artifactSlotNames] as const;
export {activeSlots as slots};
export const isActiveEquipmentSlot=(slot:unknown):slot is typeof activeSlots[number]=>activeSlots.some(value=>value===slot);
export const isEquipmentSlot=(slot:unknown):slot is EquipmentSlot=>savedSlots.some(value=>value===slot);
export const ringSlots=['Anel 1','Anel 2'] as const;
export const isRingSlot=(slot:EquipmentSlot)=>ringSlots.some(ring=>ring===slot);
export const fitsSlot=(item:Pick<Item,'slot'>,slot:EquipmentSlot)=>item.slot===slot||isRingSlot(item.slot)&&isRingSlot(slot);

export function equippedSlot(equipped:Player['equipped'],item:Pick<Item,'id'|'slot'>){
  return savedSlots.find(slot=>equipped[slot]===item.id&&fitsSlot(item,slot));
}
export function equippedItem(p:Player,slot:EquipmentSlot){
  return p.items.find(item=>item.id===p.equipped[slot]&&equippedSlot(p.equipped,item)===slot);
}
export function preferredSlot(p:Player,item:Item):EquipmentSlot{
  return equippedSlot(p.equipped,item)??(isRingSlot(item.slot)&&p.equipped[item.slot]
    ?ringSlots.find(slot=>!p.equipped[slot])??item.slot:item.slot);
}
export function equipRestriction(p:Player,item:Item,slot:EquipmentSlot){
  if(p.battle) return 'Termine a batalha primeiro.';
  if(isRetiredEquipmentSlot(item.slot)||isRetiredEquipmentSlot(slot)) return 'Este encaixe foi substituído por artefatos.';
  if(!fitsSlot(item,slot)) return 'Equipamento incompatível com este espaço.';
  if(p.level<item.level) return 'Equipamento incompatível. Nível '+item.level+' necessário.';
  if(!isArtifactSlot(slot)&&item.class&&item.class!==p.class) return 'Equipamento incompatível com a classe.';
  if(equippedSlot(p.equipped,item)) return 'Este item já está equipado.';
  if(slot==='Mão secundária'&&equippedItem(p,'Arma principal')?.twoHanded) return 'A arma ocupa as duas mãos.';
  return '';
}
export function equipmentAfterSwap(p:Player,item:Item,slot:EquipmentSlot):Player['equipped']{
  const equipped={...p.equipped,[slot]:item.id};
  if(slot==='Arma principal'&&item.twoHanded) delete equipped['Mão secundária'];
  return equipped;
}
