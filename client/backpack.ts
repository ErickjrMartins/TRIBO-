import {isArtifactSlot} from '../shared/artifact-slots.js';
import {artifactMaterials} from '../shared/artifacts.js';
import artifacts from './artifact-art/reliquia_dourada.png';
import {itemName} from '../shared/enhancements.js';
import {equippedSlot,equipRestriction,fitsSlot,type EquipmentSlot} from '../shared/equipment.js';
import {artifactRarity,displayRarityRank} from '../shared/rarity.js';
import type {Item,Player} from '../shared/game.js';
import {backpackCategories,bagCapacity,bagUsed,equipmentCategory,equipmentKey,isFavorite,nextBagTier,stacks,stackQuantity,type BackpackCategory,type StackDefinition} from '../shared/inventory.js';
import {equipmentIcon} from './item-icon.js';
import {applyRarity,rarityBadge} from './rarity-badge.js';
import {bookSkill} from '../shared/books.js';
import {supplies} from '../shared/consumables.js';
import accessories from './inventory-art/acessorios.png';
import armor from './inventory-art/armaduras.png';
import weapons from './inventory-art/armas.png';
import favorites from './inventory-art/favoritos.png';
import books from './inventory-art/livros.png';
import materials from './inventory-art/materiais.png';
import all from './inventory-art/mochila.png';
import gold from './exploration-art/icones_atualizados/ouro.png';
import consumables from './inventory-art/pocoes.png';

const icons={all,weapons,armor,accessories,artifacts,consumables,books,materials,favorites,gold};
const orderLabels={name:'Nome',rarity:'Raridade',level:'Nível',recent:'Mais recentes'} as const;
let category:BackpackCategory='all';
let sort:keyof typeof orderLabels='name';

function control(label:string,click:()=>void,className:string){
  const button=document.createElement('button');
  button.type='button';
  button.className=className;
  button.textContent=label;
  button.onclick=click;
  return button;
}
function icon(name:keyof typeof icons){
  const image=new Image();
  image.src=icons[name];
  image.alt='';
  image.className='bag-icon';
  return image;
}
function label(value:string,className?:string){
  const span=document.createElement('span');
  span.textContent=value;
  if(className) span.className=className;
  return span;
}

type BackpackActions={
  slot?:EquipmentSlot;
  equipment:(item:Item)=>void;
  stack:(stack:StackDefinition)=>void;
  stackIcon:(stack:StackDefinition)=>HTMLElement;
  recovery:()=>void;
  equipped:()=>void;
  expand:()=>void;
};

export function backpackView(p:Player,actions:BackpackActions){
  const view=document.createElement('section');
  view.className='bag-view';
  const capacity=bagCapacity(p);
  const used=bagUsed(p);
  const header=document.createElement('div');
  header.className='bag-status';
  const balance=label(p.gold.toLocaleString('pt-BR')+' ouro','bag-balance');
  balance.prepend(icon('gold'));
  header.append(icon('all'),label(used+'/'+capacity+' ocupados'),label(Math.max(0,capacity-used)+' disponíveis'),balance);
  const next=nextBagTier(p);
  const buttons=document.createElement('div');
  buttons.className='bag-actions';
  if(next){
    const expand=control('Ampliar para '+next.capacity+' · '+next.cost.toLocaleString('pt-BR')+' ouro',actions.expand,'secondary');
    expand.prepend(icon('gold'));
    expand.disabled=p.gold<next.cost;
    buttons.append(expand);
  }
  const equipped=control('Ver equipados',actions.equipped,'secondary');
  buttons.append(equipped);
  if(p.backpack?.recovery.length){
    buttons.append(control('Caixa de recuperação · '+p.backpack.recovery.length,actions.recovery,'secondary'));
  }

  const filters=document.createElement('div');
  filters.className='bag-filters';
  filters.setAttribute('role','group');
  filters.setAttribute('aria-label','Filtrar mochila');
  const grid=document.createElement('div');
  grid.className='bag-grid';
  grid.setAttribute('aria-label','Espaços da mochila');
  const selection=document.createElement('select');
  selection.setAttribute('aria-label','Ordenar mochila');
  for(const [key,name] of Object.entries(orderLabels)) selection.add(new Option(name,key));
  selection.value=sort;

  const slot=actions.slot;
  const entries=[
    ...p.items.flatMap((item,index)=>equippedSlot(p.equipped,item)||slot&&(isArtifactSlot(slot)?!fitsSlot(item,slot):equipRestriction(p,item,slot))?[]:[{
      key:equipmentKey(item),category:equipmentCategory(item),name:itemName(item),rarity:item.rarity,rarityId:item.artifact?.rarityId,level:item.level,
      recent:item.acquiredAt??0,index,quantity:1,icon:()=>equipmentIcon(item),open:()=>actions.equipment(item),
    }]),
    ...(slot?[]:stacks).flatMap((stack,index)=>{
      const quantity=stackQuantity(p,stack);
      const rarityId=stack.kind==='artifactMaterial'?artifactMaterials[stack.key].rarityId:undefined;
      return quantity<=0?[]:[{
        key:stack.id,category:stack.kind==='book'?'books':stack.kind==='supply'?'consumables':'materials',name:stack.name,
        rarityId,rarity:rarityId?artifactRarity(rarityId).name:stack.kind==='book'?stack.book.rarity:stack.kind==='supply'?supplies[stack.key].rarity:stack.upgrade?.rarity??'Comum',
        level:stack.kind==='book'?bookSkill(stack.book).level:stack.kind==='supply'?supplies[stack.key].level:1,
        recent:p.backpack?.stackDates[stack.id]??0,index:p.items.length+index,quantity,
        icon:()=>actions.stackIcon(stack),open:()=>actions.stack(stack),
      }];
    }),
  ];
  function draw(){
    for(const filter of filters.querySelectorAll('button')){
      filter.setAttribute('aria-pressed',String(filter.dataset.category===category));
    }
    const visible=entries.filter(entry=>slot||category==='all'||entry.category===category||
      category==='favorites'&&isFavorite(p,entry.key));
    visible.sort((a,b)=>{
      if(sort==='rarity') return displayRarityRank(b.rarity)-displayRarityRank(a.rarity)||a.name.localeCompare(b.name,'pt-BR');
      if(sort==='level') return b.level-a.level||a.name.localeCompare(b.name,'pt-BR');
      if(sort==='recent') return b.recent-a.recent||b.index-a.index;
      return a.name.localeCompare(b.name,'pt-BR');
    });
    grid.replaceChildren(...visible.map(entry=>{
      const item=control('',entry.open,'inventory-item bag-card');
      applyRarity(item,entry.rarity,entry.rarityId);
      item.setAttribute('aria-label',entry.name+(entry.quantity>1?' ×'+entry.quantity:''));
      item.append(entry.icon(),label(entry.name,'bag-name'),rarityBadge(entry.rarity,false,entry.rarityId));
      if(entry.quantity>1) item.append(label('×'+entry.quantity,'bag-count'));
      if(isFavorite(p,entry.key)){
        const star=label('★','bag-star');
        star.setAttribute('aria-label','Favorito');
        item.append(star);
      }
      return item;
    }));
    if(!slot&&category==='all'){
      for(let i=used;i<capacity;i++){
        const empty=document.createElement('div');
        empty.className='bag-empty';
        empty.setAttribute('aria-hidden','true');
        grid.append(empty);
      }
    }else if(!visible.length) grid.append(label(slot?'Nenhum equipamento compatível para '+slot.toLowerCase()+'.':'Nenhum item nesta categoria.','bag-no-items'));
  }

  for(const [key,title] of Object.entries(backpackCategories) as [BackpackCategory,string][]){
    const button=control(title,()=>{category=key;draw();},'secondary');
    button.dataset.category=key;
    button.prepend(icon(key));
    filters.append(button);
  }
  selection.onchange=()=>{sort=selection.value as typeof sort;draw();};
  draw();
  const sidebar=document.createElement('div');
  sidebar.className='bag-sidebar';
  sidebar.append(buttons);
  if(!slot) sidebar.append(filters);
  const contents=document.createElement('div');
  contents.className='bag-contents';
  contents.append(selection,grid);
  const body=document.createElement('div');
  body.className='bag-body';
  body.append(sidebar,contents);
  view.append(header,body);
  return view;
}
