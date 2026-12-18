import type {Item} from './game.js';
import {artifactSlots,type ArtifactSlot} from './artifact-slots.js';
import {artifactRarityRules} from './rarity.js';

export const equipmentCutoverVersion='exp03-vestuario-v1';
export const replacementSlots={
  Cabeça:artifactSlots.tiara,
  Peitoral:artifactSlots.tesseract,
  Braços:artifactSlots.rune,
  Luvas:artifactSlots.orb,
  Pernas:artifactSlots.talisman,
  Botas:artifactSlots.stone,
  Capa:artifactSlots.necklace,
  'Anel 1':artifactSlots.ring,
  'Anel 2':artifactSlots.ring,
  Amuleto:artifactSlots.necklace,
} as const satisfies Partial<Record<Item['slot'],ArtifactSlot>>;
export type RetiredEquipmentSlot=keyof typeof replacementSlots;
export type EquipmentLegacyOrigin={definition:string;slot:RetiredEquipmentSlot;class?:Item['class']};
export const isRetiredEquipmentSlot=(slot:string):slot is RetiredEquipmentSlot=>Object.hasOwn(replacementSlots,slot);
export const equivalentDefinition=(id:string)=>'exp03-equivalente-'+id;

type Gear=Omit<Item,'id'|'origin'>;
export function equivalentArtifact(item:Item):Item;
export function equivalentArtifact(item:Gear):Gear;
export function equivalentArtifact(item:Gear):Gear{
  if(!isRetiredEquipmentSlot(item.slot)) return item;
  const slot=replacementSlots[item.slot];
  const rank=artifactRarityRules.findIndex(rule=>rule.name===item.rarity);
  const {class:legacyClass,twoHanded:_,...independent}=item;
  return {...independent,definition:equivalentDefinition(item.definition),class:undefined,
    name:slot+' do Acervo · '+item.name,slot,
    description:'Artefato equivalente de '+item.name+'. Conserva os atributos e o valor da peça de origem.',
    artifact:{version:1,tier:Math.max(0,rank),rarityId:artifactRarityRules[rank]?.id??'common'},
    legacyEquipment:{definition:item.definition,slot:item.slot,...(legacyClass?{class:legacyClass}:{})},
  };
}
