import {artifactCatalog,artifactDefinition,artifactMaterials} from '../shared/artifacts.js';
import {isArtifactSlot,type ArtifactSlot} from '../shared/artifact-slots.js';
import type {LegacyEquipmentSlot} from '../shared/equipment.js';
import type {Item} from '../shared/game.js';
import {catalogDefinition} from '../shared/catalog.js';
import type {StackDefinition} from '../shared/inventory.js';
import {explorationArtUrl,explorationIcon} from './exploration-art.js';
import {dungeonImage} from './dungeon-art.js';
import {bookIcon} from './skill-images.js';
import {supplyIcon} from './consumable-images.js';

const images=import.meta.glob<string>('./{weapon-art,armor-art,accessory-art,artifact-art,equipment-art,inventory-art,staff-icons}/**/*.{png,webp}',
  {eager:true,query:'?url',import:'default'});
function icon(src:string,className='item-icon'){
  const image=new Image();
  image.src=src;
  image.alt='';
  image.className=className;
  return image;
}
const local=(path:string)=>images['./'+path]??explorationArtUrl(path);
export function accessoryImage(path:string,className:string){
  return icon(local('accessory-art/'+path),className);
}

const slots:Record<LegacyEquipmentSlot,string>={
  'Arma principal':'arma_principal','Mão secundária':'mao_secundaria','Cabeça':'cabeca','Peitoral':'peitoral',
  'Luvas':'luvas','Braços':'bracos','Capa':'capa','Pernas':'pernas','Botas':'botas','Amuleto':'amuleto','Anel 1':'anel_1','Anel 2':'anel_2',
};
const legacy:Record<string,string>={
  'guerreiro-iniciante':'weapon-art/guerreiro/espada_treinamento.png',
  'arqueiro-iniciante':'weapon-art/arqueiro/arco_curto.png',
  'mago-iniciante':'weapon-art/mago/cajado_madeira.png',
  'escudo-inicial':'weapon-art/guerreiro/escudo_madeira.png',
  'robe-traveler':'armor-art/mago/arcano/capa.png','armor-iron':'armor-art/guerreiro/ferro/peitoral.png',
  'gloves-runic':'armor-art/mago/arcano/luvas.png','ring-guard':'accessory-art/aneis/ferro.png',
  'ring-wisdom':'icones_atualizados/anel_prata','boots-traveler':'armor-art/guerreiro/couro/botas.png',
  'ring-falcon':'accessory-art/aneis/topazio.png','bracers-scout':'armor-art/arqueiro/patrulheiro/bracadeiras.png',
  'gloves-iron':'armor-art/guerreiro/aco/luvas.png','boots-wind':'armor-art/arqueiro/real/botas.png',
  'ring-precision':'accessory-art/aneis/diamante.png','hood-arcane':'armor-art/arqueiro/sombras/capuz.png',
  'wolf-armor':'originais/capa_lobo','goblin-armor':'armor-art/arqueiro/patrulheiro/colete.png',
  'staff-red':'originais/cajado_vermelho','staff-yellow':'originais/cajado_amarelo','staff-ice':'originais/cajado_gelo',
  'staff-gold':'originais/cajado_ouro','staff-aurora':'originais/cajado_aurora',
};
const byTheme:Record<string,readonly [warrior:string,archer:string,mage:string,armor?:string]>={
  slime:['espada_treinamento','arco_curto','cajado_floresta'],
  skeleton:['espada_ferro','arco_longo','cajado_sombrio'],
  guardian:['espada_aco','arco_reforcado','cajado_arcano'],
  esmeralda:['espada_ferro','arco_floresta','cajado_floresta','arqueiro/patrulheiro/colete'],
  deserto:['espada_bronze','arco_reforcado','cajado_sagrado','guerreiro/bronze/peitoral'],
  gelo:['espada_aco','arco_gelo','cajado_gelo','guerreiro/aco/peitoral'],
  cinza:['espada_aco','arco_flamejante','cajado_fogo','guerreiro/ferro/peitoral'],
  sombras:['espada_dourada','arco_sombras','cajado_sombrio','guerreiro/dourado/peitoral'],
};
function oldDropArt(definition:string){
  const theme=byTheme[definition.split('-')[0]];
  if(!theme) return;
  if(definition.endsWith('-guerreiro')) return 'weapon-art/guerreiro/'+theme[0]+'.png';
  if(definition.endsWith('-arqueiro')) return 'weapon-art/arqueiro/'+theme[1]+'.png';
  if(definition.endsWith('-mago')) return 'weapon-art/mago/'+theme[2]+'.png';
  if(definition.endsWith('-armadura')&&theme[3]) return 'armor-art/'+theme[3]+'.png';
}
function artifactIcon(image?:string){
  return icon((image&&images['./artifact-art/'+image])||local('inventory-art/acessorios.png'),'item-icon artifact-icon');
}
export const fusionIcon=(name:'ouro'|'moedas_runicas'|'cristal_dourado')=>artifactIcon(name+'.png');
export const artifactSlotIcon=(slot:ArtifactSlot)=>artifactIcon(artifactCatalog.find(entry=>entry.gear.slot===slot)?.image);

export function equipmentIcon(item:Pick<Item,'slot'|'definition'>){
  if(isArtifactSlot(item.slot)){
    const definition=artifactDefinition(item.definition);
    return definition?artifactIcon(definition.image):artifactSlotIcon(item.slot);
  }
  const definition=catalogDefinition(item.definition);
  if(definition){
    if('kind' in definition) return accessoryImage(definition.image,'item-icon accessory-icon');
    if('setId' in definition) return icon(local('armor-art/'+definition.image),'item-icon armor-icon');
    return icon(local('weapon-art/'+definition.image),'item-icon weapon-icon');
  }
  const specialStaff=images['./staff-icons/'+item.definition+'.webp'];
  if(specialStaff) return icon(specialStaff,'item-icon legendary-staff-icon');
  const custom=legacy[item.definition]??oldDropArt(item.definition);
  return icon((custom&&local(custom))||local('equipment-art/'+slots[item.slot]+'.png'),'item-icon');
}

const classicMaterial={
  slime:'originais/gel_slime',goblin:'materiais/minerio_ferro',wolf:'originais/pele_lobo',
  guardian:'originais/cristal_freixo',skeleton:'originais/osso_antigo',
} as const;
const regionalMaterial={
  esmeralda:'originais/madeira_encantada',deserto:'originais/minerio_arenito',gelo:'materiais/cristal_glacial',
  cinza:'materiais/obsidiana',sombras:'originais/cristal_abissal',
} as const;

export function inventoryStackIcon(stack:StackDefinition){
  switch(stack.kind){
    case 'artifactMaterial': return artifactIcon(artifactMaterials[stack.key].image);
    case 'book': return bookIcon(stack.book.image);
    case 'dungeonKey': return dungeonImage('interativos/chave_'+stack.key,'item-icon');
    case 'supply': return supplyIcon(stack.key);
    case 'gather': return explorationIcon('materiais/'+stack.key);
    case 'material': return explorationIcon(classicMaterial[stack.key],stack.upgrade?'item-icon gem-icon':'item-icon');
    case 'region': return explorationIcon(regionalMaterial[stack.key]);
    case 'gem': return accessoryImage('pedras/'+stack.upgrade!.image,'item-icon gem-icon');
    case 'boss': return explorationIcon(stack.icon);
  }
}

export function itemIcon(kind:'material'|'gold'|'xp'){
  if(kind==='gold') return explorationIcon('icones_atualizados/ouro');
  if(kind==='xp') return explorationIcon('originais/experiencia');
  return icon(local('inventory-art/materiais.png'));
}
