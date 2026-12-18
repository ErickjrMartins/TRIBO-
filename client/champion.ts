import {artifactSlotNames,isArtifactSlot} from '../shared/artifact-slots.js';
import {itemName} from '../shared/enhancements.js';
import {equippedItem,equipmentAfterSwap,type EquipmentSlot,type LegacyEquipmentSlot} from '../shared/equipment.js';
import {championStats,classes,equipmentStats,itemStats,playerCombat,type Item,type Player} from '../shared/game.js';
import {artifactSlotIcon,equipmentIcon} from './item-icon.js';
import {applyRarity,rarityBadge} from './rarity-badge.js';
import {figure} from './world-art.js';
import {inspectPaperDoll,observePaperDoll} from './paper-doll-inspector.js';
import amulet from './equipment-art/amuleto.png';
import ringOne from './equipment-art/anel_1.png';
import ringTwo from './equipment-art/anel_2.png';
import weapon from './equipment-art/arma_principal.png';
import boots from './equipment-art/botas.png';
import arms from './equipment-art/bracos.png';
import head from './equipment-art/cabeca.png';
import cape from './equipment-art/capa.png';
import gloves from './equipment-art/luvas.png';
import offhand from './equipment-art/mao_secundaria.png';
import chest from './equipment-art/peitoral.png';
import legs from './equipment-art/pernas.png';

const slotArt={
  'Anel 1':{area:'ring1',src:ringOne},'Cabeça':{area:'head',src:head},'Anel 2':{area:'ring2',src:ringTwo},
  'Braços':{area:'arms',src:arms},'Capa':{area:'cape',src:cape},'Luvas':{area:'gloves',src:gloves},
  'Arma principal':{area:'weapon',src:weapon},'Peitoral':{area:'chest',src:chest},'Mão secundária':{area:'offhand',src:offhand},
  'Pernas':{area:'legs',src:legs},'Botas':{area:'boots',src:boots},'Amuleto':{area:'amulet',src:amulet},
} satisfies Record<LegacyEquipmentSlot,{area:string;src:string}>;

const attributeNames=['Vida máxima','Mana máxima','Força física','Poder mágico','Defesa física',
  'Resistência mágica','Agilidade','Chance de crítico','Bônus de precisão','Bônus de esquiva','Dano de habilidade mágica'];
const numeric=(amount:number)=>amount.toLocaleString('pt-BR',{maximumFractionDigits:2});
const unit=(index:number)=>[7,10].includes(index)?'%':index===8||index===9?' p.p.':'';

function element<K extends keyof HTMLElementTagNameMap>(tag:K,content='',className=''){
  const el=document.createElement(tag);
  el.textContent=content;
  el.className=className;
  return el;
}
export function championView(p:Player,xp:HTMLElement,skills:HTMLElement,select:(slot:EquipmentSlot,item?:Item)=>void){
  const view=element('section','','champion-view');
  const identity=element('div','','champion-identity');
  identity.append(element('strong',p.name),
    element('small',(p.female?classes[p.class].feminine:classes[p.class].name)+' · Nível '+p.level),xp);
  const panel=element('div','','paper-doll');
  if(import.meta.env.DEV&&inspectPaperDoll) observePaperDoll(panel,p);
  panel.setAttribute('role','group');
  panel.setAttribute('aria-label','Espaços de equipamento');
  const portrait=figure(p.class,p.female);
  portrait.className='paper-doll-art';
  portrait.alt=p.name;
  panel.append(portrait);
  const slotButton=(slot:EquipmentSlot,placeholder:()=>HTMLImageElement)=>{
    const item=equippedItem(p,slot);
    const cell=element('button','','equipment-slot');
    cell.type='button';
    cell.dataset.slot=slot;
    cell.setAttribute('aria-label',slot+' · '+(item?itemName(item):'Vazio'));
    cell.title=item?itemName(item)+' · Nível '+item.level:slot+' · Vazio';
    cell.onclick=()=>select(slot,item);
    if(item){
      applyRarity(cell,item.rarity,item.artifact?.rarityId);
      cell.append(equipmentIcon(item),rarityBadge(item.rarity,false,item.artifact?.rarityId));
    }else{
      const image=placeholder();
      image.classList.add('item-icon','slot-placeholder');
      cell.append(image);
    }
    cell.append(element('span',item?.upgrade?slot+' +'+item.upgrade:slot));
    return cell;
  };
  for(const [slot,{area,src}] of Object.entries(slotArt) as [LegacyEquipmentSlot,{area:string;src:string}][]){
    const cell=slotButton(slot,()=>{
      const image=new Image();
      image.src=src;
      image.alt='';
      return image;
    });
    cell.style.gridArea=area;
    panel.append(cell);
  }
  const artifacts=element('section','','champion-artifacts');
  const artifactGrid=element('div','','champion-artifact-grid');
  artifactGrid.setAttribute('role','group');
  artifactGrid.setAttribute('aria-label','Espaços de artefatos');
  for(const slot of artifactSlotNames) artifactGrid.append(slotButton(slot,()=>artifactSlotIcon(slot)));
  artifacts.append(element('h3','Artefatos'),artifactGrid);
  const values=championStats(p);
  const attributes=element('dl','','champion-attributes');
  for(const [index,natural] of values.slice(0,8).entries()){
    const line=element('div');
    const result=element('dd',numeric(natural)+unit(index));
    result.dataset.stat=String(index);
    line.append(element('dt',attributeNames[index]),result);
    attributes.append(line);
  }
  const more=element('details','','champion-more');
  const combat=playerCombat(p,equipmentStats(p));
  more.append(element('summary','Outros atributos'),
    element('p','Precisão '+Math.round(combat.accuracy)+' · Esquiva '+Math.round(combat.evasion)+'% · Habilidade mágica +'+values[10]+'%'));
  const side=element('div','','champion-summary');
  side.append(artifacts,attributes,more,skills);
  const equipment=element('div','','champion-body');
  equipment.append(panel,side);
  view.append(identity,equipment);
  return view;
}

export function equipmentComparison(p:Player,item:Item,slot:EquipmentSlot){
  const section=element('section','','equipment-comparison');
  const equipped=equippedItem(p,slot);
  const proposed=equipmentAfterSwap(p,item,slot);
  const before=championStats(p);
  const candidate=p.items.some(entry=>entry.id===item.id)?p:{...p,items:[...p.items,item]};
  const after=championStats(candidate,proposed);
  const artifact=isArtifactSlot(slot);
  const comparedStats=new Set<number>();
  if(artifact){
    for(const [index] of [...itemStats(item),...(equipped?itemStats(equipped):[])]){
      comparedStats.add(index);
    }
    if(comparedStats.has(6)){
      comparedStats.add(8);
      comparedStats.add(9);
    }
    const currentCombat=playerCombat(p,equipmentStats(p));
    const nextCombat=playerCombat(candidate,equipmentStats(candidate,proposed));
    before[8]=currentCombat.accuracy;
    after[8]=nextCombat.accuracy;
    before[9]=currentCombat.evasion;
    after[9]=nextCombat.evasion;
  }
  const current=element('p','Em uso: '+(equipped?itemName(equipped):'espaço vazio'));
  if(equipped) current.prepend(equipmentIcon(equipped),rarityBadge(equipped.rarity,false,equipped.artifact?.rarityId),' ');
  section.append(element('h3','Comparar · '+slot),current);
  if(p.equipped['Mão secundária']&&!proposed['Mão secundária']){
    section.append(element('p','A peça da mão secundária volta para a mochila.'));
  }
  const table=element('table');
  const top=table.createTHead().insertRow();
  for(const name of ['Atributo','Atual','Novo','Diferença']){
    const heading=element('th',name);
    heading.scope='col';
    if(name==='Novo') heading.prepend(rarityBadge(item.rarity,false,item.artifact?.rarityId),' ');
    top.append(heading);
  }
  const body=table.createTBody();
  for(const [index,current] of before.entries()){
    const next=after[index];
    const diff=Number((next-current).toFixed(2));
    if(artifact?!comparedStats.has(index):index>=8&&diff===0) continue;
    const row=body.insertRow();
    const name=artifact&&index===8?'Precisão':artifact&&index===9?'Esquiva':attributeNames[index];
    const stat=element('th',name);
    stat.scope='row';
    const delta=(diff>0?'+':'')+numeric(diff)+(index===7||index===10?' p.p.':unit(index));
    const totalUnit=artifact&&index===8?'':artifact&&index===9?'%':unit(index);
    row.append(stat,element('td',numeric(current)+totalUnit),element('td',numeric(next)+totalUnit),
      element('td',delta,diff>0?'gain':diff<0?'loss':'comparison-neutral'));
  }
  section.append(table);
  return section;
}
