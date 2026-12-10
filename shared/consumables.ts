import {economy} from './economy.js';
import {enlarged} from './map-scale.js';
import type {Player} from './game.js';
import type {Rarity} from './rarity.js';

type DropSource='common'|'elite'|'boss'|'dungeon'|'quest'|'chest';
export const battleBoosts={strength:2,defense:4,magic:3} as const;
export type BattleBoost=keyof typeof battleBoosts;
export const legacyBoosts={critical:{stat:7,bonus:12},arcane:{stat:10,bonus:20}} as const;
export const boostDuration=180_000;
export const poisonBite={chance:.25,turns:3,damageRatio:.05} as const;
export const returnPoints={freixo:{name:'Hospedaria do Freixo',position:enlarged({x:0,y:14})}} as const;

type Effect=
  | {kind:'restore';resource:'hp'|'mp';amount:number}
  | {kind:'full'}
  | {kind:'cure'}
  | {kind:'return';destination:keyof typeof returnPoints}
  | {kind:'boost';attribute:BattleBoost;ratio:number;turns:number}
  | {kind:'legacy';attribute:keyof typeof legacyBoosts}
  | {kind:'xp';ratio:number;victories:number};
type Consumable={
  name:string;level:number;cost:number;price:number;rarity:Rarity;description:string;short:string;effect:Effect;
  category:'consumables';sources:readonly ('merchant'|'alchemist'|DropSource)[];image?:string;
};
export const supplySources={
  merchant:{name:'Mercador',available:true},alchemist:{name:'Alquimista',available:false},
  common:{name:'Monstros comuns',available:true},elite:{name:'Elites',available:true},boss:{name:'Chefões',available:true},
  dungeon:{name:'Masmorras',available:true},quest:{name:'Missões e expedições',available:true},chest:{name:'Baús',available:true},
} as const;

function item(name:string,level:number,cost:number,rarity:Rarity,effect:Effect,short:string,description:string,
  file?:string,sources:DropSource[]=[]):Consumable{
  return {name,level,cost,price:Math.floor(cost*economy.merchant.supplyResale),rarity,description,short,effect,category:'consumables',
    sources:['merchant','alchemist',...sources],image:file};
}
function restore(resource:'hp'|'mp',size:string,amount:number,level:number,cost:number,rarity:Rarity,file:string,sources:DropSource[]){
  const unit=resource.toUpperCase();
  const name='Poção de '+(resource==='hp'?'vida':'mana')+' '+size;
  return item(name,level,cost,rarity,{kind:'restore',resource,amount},'Até +'+amount+' '+unit,
    'Recupera até '+amount+' '+unit+', respeitando o máximo do campeão.','pocoes/'+file+'.png',sources);
}
const turnRatio=.20;
const turnDuration=3;
function boost(attribute:BattleBoost,kind:string,label:string,file:string){
  const clock=attribute==='defense'?'do inimigo':'do campeão';
  const bonus=(turnRatio*100)+'%';
  return item('Poção de '+kind,15,economy.potion.boost,'Incomum',{kind:'boost',attribute,ratio:turnRatio,turns:turnDuration},
    '+'+bonus+' '+label+' · '+turnDuration+' turnos',
    'Aumenta '+label+' em '+bonus+' por '+turnDuration+' turnos de ação '+clock+'. Uso em batalha.',
    'pocoes/'+file+'.png',['elite','boss','chest']);
}

export const supplies={
  health:restore('hp','pequena',40,1,economy.potion.health,'Comum','vida_pequena',['common','quest']),
  healthMedium:restore('hp','média',120,10,35,'Incomum','vida_media',['common','elite','quest','chest']),
  healthLarge:restore('hp','grande',300,25,85,'Raro','vida_grande',['elite','boss','dungeon']),
  mana:restore('mp','pequena',30,1,economy.potion.mana,'Comum','mana_pequena',['common','chest']),
  manaMedium:restore('mp','média',80,10,40,'Incomum','mana_media',['common','elite','chest']),
  manaLarge:restore('mp','grande',200,25,95,'Raro','mana_grande',['elite','boss','dungeon']),
  antidote:item('Antídoto',1,economy.potion.antidote,'Comum',{kind:'cure'},'Remove veneno','Remove o envenenamento ativo do campeão.',
    'pocoes/antidoto.png',['common','chest']),
  strength:boost('strength','força','ATQ','forca'),
  defense:boost('defense','defesa','DEF','defesa'),
  magic:boost('magic','poder mágico','MAG','poder_magico'),
  full:item('Elixir completo',30,250,'Épico',{kind:'full'},'HP e MP completos','Recupera a vida e a mana por completo.',
    'elixires/elixir_completo.png',['boss','dungeon']),
  return:item('Pergaminho de retorno',1,50,'Incomum',{kind:'return',destination:'freixo'},'Retorno ao Freixo',
    'Leva ao Acampamento do Freixo. Use fora de batalhas e de masmorras.','pergaminhos/pergaminho_retorno.png',['quest','chest']),
  critical:item('Poção de crítico',1,90,'Incomum',{kind:'legacy',attribute:'critical'},'+12 p.p. de crítico',
    '+12 pontos percentuais de crítico por três minutos.'),
  arcane:item('Poção de poder arcano',1,120,'Raro',{kind:'legacy',attribute:'arcane'},'+20% de habilidade mágica',
    '+20% de dano com habilidades mágicas e Ira dos Deuses por três minutos. Exclusiva para magos.'),
  experience:item('Elixir de experiência',1,40,'Incomum',{kind:'xp',ratio:.25,victories:5},'+25% de XP · 5 vitórias',
    'Garante +25% de XP nas próximas cinco vitórias. Use fora de batalha.'),
} as const;
export type Supply=keyof typeof supplies;
export type SavedBoost='strength'|'defense'|keyof typeof legacyBoosts;
export const usesBoostStock=(key:Supply):key is SavedBoost=>
  key==='strength'||key==='defense'||key==='critical'||key==='arcane';
export const supplyKeys=Object.keys(supplies) as Supply[];
export const supplyId=(key:Supply)=>`supply:${key}` as const;
export const supplyKey=(value:unknown):Supply|undefined=>
  typeof value==='string'&&Object.hasOwn(supplies,value)?value as Supply:undefined;

export function purchaseSupplyRestriction(p:Player,key:Supply){
  if(key==='arcane'&&p.class!=='mago') return 'Apenas magos podem comprar esta poção.';
  if(p.level<supplies[key].level) return 'Disponível para compra no nível '+supplies[key].level+'.';
  return '';
}

export function supplyRestriction(p:Player,key:Supply,quantity:number,tops:readonly number[],now=Date.now()){
  const {effect,level}=supplies[key];
  if(quantity<1) return 'Você precisa ter o item na mochila.';
  if(p.level<level) return 'Nível '+level+' necessário.';
  if(p.hp<=0) return 'O campeão está derrotado.';
  switch(effect.kind){
    case 'restore': return p[effect.resource]>=tops[effect.resource==='hp'?0:1]?'O recurso já está cheio.':'';
    case 'full': return p.hp>=tops[0]&&p.mp>=tops[1]?'Vida e mana já estão cheias.':'';
    case 'cure': return p.battle?.heroPoison?'':'O campeão não está envenenado.';
    case 'return': return p.battle?'Termine a batalha primeiro.':p.dungeon?'Saia da masmorra primeiro.':'';
    case 'boost': return !p.battle?'Use durante uma batalha.':
      p.battle.potionEffects?.[effect.attribute]?'Este efeito ainda está ativo.':'';
    case 'legacy': return key==='arcane'&&p.class!=='mago'?'Apenas magos podem usar esta poção.':
      (p.boostExpires?.[effect.attribute]??0)>now?'Este efeito ainda está ativo.':'';
    case 'xp': return p.battle?'Termine a batalha primeiro.':p.level>=50?'Nível máximo.':
      p.xpVictories?'O bônus já está ativo.':'';
  }
}

export const smallHealthDropChance=.12;
export const supplyDropChance={common:.12,elite:.22,boss:.35,dungeon:.50,quest:1,chest:1} as const;
export function supplyDrop(source:DropSource,level:number,random:()=>number){
  const candidates=supplyKeys.filter(key=>key!=='health'&&supplies[key].level<=level&&supplies[key].sources.includes(source));
  if(!candidates.length||random()>=supplyDropChance[source]) return;
  return candidates[Math.floor(random()*candidates.length)];
}
