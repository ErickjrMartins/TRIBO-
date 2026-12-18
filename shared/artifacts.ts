import {artifactSlots,type ArtifactSlotId} from './artifact-slots.js';
import type {Class,Item} from './game.js';
import {artifactRarity,type ArtifactRarityId} from './rarity.js';

export const artifactVersion=1;
export type ArtifactSnapshot={version:typeof artifactVersion;tier:number;rarityId:ArtifactRarityId};
export type ArtifactMaterialId=keyof typeof artifactMaterials;

// Indices of the existing equipment vector. Unsupported attributes are reserved.
export const artifactAttributes={
  vitality:{index:0,unit:'points'},
  mana:{index:1,unit:'points'},
  strength:{index:2,unit:'points'},
  intelligence:{index:3,unit:'points'},
  physical_resistance:{index:4,unit:'points'},
  magic_resistance:{index:5,unit:'points'},
  agility:{index:6,unit:'points'},
  crit_chance:{index:7,unit:'percentage_points'},
  accuracy:{index:8,unit:'percentage_points'},
  dodge:{index:9,unit:'percentage_points'},
  crit_damage:null,
  physical_penetration:null,
  magic_penetration:null,
  health_regeneration:null,
  initiative:null,
} as const;
type Attribute={[Key in keyof typeof artifactAttributes]:
  typeof artifactAttributes[Key] extends null?never:Key
}[keyof typeof artifactAttributes];
type Bonus={attribute:Attribute;scale:number};

export const artifactMaterials={
  'essencia-luz':{name:'Essência de Luz',image:'essencia_luz.png',description:'Material de fusão obtido ao vencer chefões no mundo a partir do nível 20.',rarityId:'rare'},
  'essencia-fogo':{name:'Essência de Fogo',image:'essencia_fogo.png',description:'Material arcano empilhável.',rarityId:'rare'},
  'fragmento-celestial':{name:'Fragmento Celestial',image:'fragmento_celestial.png',description:'Material celestial empilhável.',rarityId:'epic'},
} as const satisfies Record<string,{name:string;image:string;description:string;rarityId:ArtifactRarityId}>;

const bases=[
  {key:'rubi-forca',name:'Rubi da Força',image:'rubi_forca.png',slotId:'stone',main:{attribute:'strength',scale:1}},
  {key:'safira-agilidade',name:'Safira da Agilidade',image:'safira_agilidade.png',slotId:'stone',main:{attribute:'agility',scale:.8}},
  {key:'gema-inteligencia',name:'Gema da Inteligência',image:'gema_inteligencia.png',slotId:'stone',main:{attribute:'intelligence',scale:1}},
  {key:'gema-vitalidade',name:'Gema da Vitalidade',image:'gema_vitalidade.png',slotId:'stone',main:{attribute:'vitality',scale:5}},
  {key:'colar-safira',name:'Colar de Safira',image:'colar_safira.png',slotId:'necklace',main:{attribute:'mana',scale:3},secondary:{attribute:'accuracy',scale:.12}},
  {key:'tiara-lunar',name:'Tiara Lunar',image:'tiara_lunar.png',slotId:'tiara',main:{attribute:'magic_resistance',scale:.9},secondary:{attribute:'mana',scale:1.4}},
  {key:'tesseracto-azul',name:'Tesseracto Azul',image:'tesseracto_azul.png',slotId:'tesseract',main:{attribute:'intelligence',scale:.72},secondary:{attribute:'physical_resistance',scale:.62}},
  {key:'anel-ametista',name:'Anel de Ametista',image:'anel_ametista.png',slotId:'ring',main:{attribute:'crit_chance',scale:.2},secondary:{attribute:'accuracy',scale:.1}},
  {key:'runa-resistencia',name:'Runa da Resistência',image:'runa_resistencia.png',slotId:'rune',main:{attribute:'physical_resistance',scale:1},secondary:{attribute:'magic_resistance',scale:.55}},
  {key:'orbe-violeta',name:'Orbe Violeta',image:'orbe_violeta.png',slotId:'orb',main:{attribute:'intelligence',scale:.85},secondary:{attribute:'mana',scale:1}},
  {key:'talisma-verde',name:'Talismã Verde',image:'talisma_verde.png',slotId:'talisman',main:{attribute:'dodge',scale:.13},secondary:{attribute:'vitality',scale:2.8}},
  {key:'cristal-ciano',name:'Cristal Ciano',image:'cristal_ciano.png',slotId:'stone',main:{attribute:'accuracy',scale:.18},secondary:{attribute:'agility',scale:.45}},
  {key:'reliquia-dourada',name:'Relíquia Dourada',image:'reliquia_dourada.png',slotId:'orb',main:{attribute:'vitality',scale:4},secondary:{attribute:'magic_resistance',scale:.6}},
  {key:'amuleto-sombrio',name:'Amuleto Sombrio',image:'amuleto_sombrio.png',slotId:'necklace',main:{attribute:'strength',scale:.7},secondary:{attribute:'dodge',scale:.12}},
] satisfies {key:string;name:string;image:string;slotId:ArtifactSlotId;main:Bonus;secondary?:Bonus}[];

const tiers=[
  {tier:0,level:1,value:2,price:12,rarityId:'common'},
  {tier:1,level:5,value:5,price:24,rarityId:'uncommon'},
  {tier:2,level:15,value:12,price:54,rarityId:'rare'},
  {tier:3,level:25,value:18,price:90,rarityId:'very_rare'},
  {tier:4,level:35,value:24,price:150,rarityId:'epic'},
  {tier:5,level:45,value:30,price:240,rarityId:'legendary'},
  {tier:6,level:50,value:33,price:330,rarityId:'mythic'},
  {tier:7,level:50,value:36,price:450,rarityId:'divine'},
] as const satisfies readonly {tier:number;level:number;value:number;price:number;rarityId:ArtifactRarityId}[];

function bonusValue(bonus:Bonus,value:number){
  const unit=artifactAttributes[bonus.attribute].unit;
  return unit==='points'?Math.max(1,Math.round(value*bonus.scale)):Math.round(value*bonus.scale*100)/100;
}

export const artifactCatalog=bases.flatMap(base=>tiers.map(tier=>{
  const {slotId,main,secondary}=base;
  const slot=artifactSlots[slotId];
  const gear={
    definition:'exp03-artefato-'+base.key+'-'+tier.tier,
    name:base.name+' · '+artifactRarity(tier.rarityId).name,
    slot,level:tier.level,stat:artifactAttributes[main.attribute].index,bonus:bonusValue(main,tier.value),
    ...(secondary?{modifiers:{[artifactAttributes[secondary.attribute].index]:bonusValue(secondary,tier.value)}}:{}),
    rarity:artifactRarity(tier.rarityId).name,price:tier.price,
    description:base.name+' ocupa o espaço '+slot+'. Seus bônus ficam ativos enquanto estiver equipado.',
    artifact:{version:artifactVersion,tier:tier.tier,rarityId:tier.rarityId},
  } satisfies Omit<Item,'id'|'origin'>;
  const image=base.key==='rubi-forca'&&tier.tier===2?'rubi_forca_ii.png':base.image;
  return {gear,slotId,image,family:base.key,label:base.name};
}));
type ArtifactDefinition={gear:Omit<Item,'id'|'origin'> & {artifact:ArtifactSnapshot};slotId:ArtifactSlotId;image:string};
const hybridArtifacts=[
  {slotId:'tesseract',image:'tesseracto_guardiao.png',gear:{
    definition:'exp03-artefato-tesseracto-guardiao',name:'Tesseracto do Guardião',slot:artifactSlots.tesseract,
    level:25,stat:artifactAttributes.physical_resistance.index,bonus:18,
    modifiers:{[artifactAttributes.strength.index]:12,[artifactAttributes.vitality.index]:60},
    rarity:artifactRarity('very_rare').name,price:115,
    description:'Um núcleo rúnico que reforça vida, força e defesa física.',
    artifact:{version:artifactVersion,tier:3,rarityId:'very_rare'},
  }},
  {slotId:'orb',image:'orbe_violeta.png',gear:{
    definition:'exp03-artefato-orbe-alvorecer',name:'Orbe do Alvorecer',slot:artifactSlots.orb,
    level:35,stat:artifactAttributes.intelligence.index,bonus:21,
    modifiers:{[artifactAttributes.magic_resistance.index]:14,[artifactAttributes.mana.index]:35},
    rarity:artifactRarity('epic').name,price:175,
    description:'Essência luminosa concentrada para ampliar poder mágico, mana e resistência mágica.',
    artifact:{version:artifactVersion,tier:4,rarityId:'epic'},
  }},
] as const satisfies readonly ArtifactDefinition[];
const definitions=new Map<string,ArtifactDefinition>([...artifactCatalog,...hybridArtifacts].map(entry=>[entry.gear.definition,entry]));
export const artifactDefinition=(id:string)=>definitions.get(id);
export function artifactUtility(item:Pick<Item,'stat'|'modifiers'>,role:Class){
  if(role==='mago'&&(item.stat===2||item.modifiers?.[2])){
    return 'Força física não aumenta o dano dos golpes mágicos do Mago.';
  }
  if(role!=='mago'&&(item.stat===3||item.modifiers?.[3])){
    return 'Poder mágico não aumenta o dano dos golpes físicos desta classe.';
  }
  if(role==='arqueiro'&&(item.stat===6||item.modifiers?.[6])){
    return 'Agilidade melhora precisão e esquiva. Seus golpes físicos usam Força.';
  }
  return '';
}
