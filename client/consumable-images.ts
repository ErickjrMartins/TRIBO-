import {supplies,type Supply} from '../shared/consumables.js';
import {explorationIcon} from './exploration-art.js';
const images=import.meta.glob<string>('./consumable-art/*/*.png',{eager:true,query:'?url',import:'default'});
const current:Partial<Record<Supply,string>>={
  experience:'pocoes/pocao_experiencia',
  critical:'originais/pocao_critico',arcane:'originais/pocao_arcana',
};
export function supplyIcon(key:Supply){
  const path=current[key];
  if(path) return explorationIcon(path,'item-icon consumable-icon');
  const image=new Image();
  image.src=images['./consumable-art/'+supplies[key].image];
  image.alt='';
  image.className='item-icon consumable-icon';
  return image;
}
