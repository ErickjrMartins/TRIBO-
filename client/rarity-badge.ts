import {effectURL} from './visual-effects.js';
import {rarityRule} from '../shared/rarity.js';
import {accessoryImage} from './item-icon.js';

export function applyRarity(element:HTMLElement,name:string){
  const rule=rarityRule(name);
  if(!rule) return;
  element.dataset.rarity=rule.name;
  element.style.setProperty('--rarity-border',rule.border);
  element.style.setProperty('--rarity-color',rule.color);
  if(rule.name==='Raro'||rule.name==='Épico'||rule.name==='Lendário'){
    element.style.setProperty('--rarity-glow','url('+effectURL(rule.name==='Lendário'?'brilho_lendario':'brilho_raro')+')');
  }
}

export function rarityBadge(name:string,showName=true){
  const badge=document.createElement('span');
  badge.className='rarity-badge';
  applyRarity(badge,name);
  const rule=rarityRule(name);
  if(rule) badge.append(accessoryImage('raridades/'+rule.file,'rarity-icon'));
  if(showName) badge.append(name);
  else badge.setAttribute('aria-hidden','true');
  badge.title=name;
  return badge;
}
