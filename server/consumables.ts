import {boostDuration,returnPoints,supplies,supplyId,supplyRestriction,type Supply} from '../shared/consumables.js';
import {stats,walkable,type Player} from '../shared/game.js';
import type {TurnFeedback} from '../shared/adventure.js';
import {stackDefinition,stackQuantity} from '../shared/inventory.js';
import {inventoryState,writeStackQuantity} from './inventory.js';

export function migrateSupplyEffects(p:Player,now=Date.now()){
  if(!p.boostExpires) return;
  for(const key of ['strength','defense'] as const){
    const old=p.boostExpires[key];
    if(old===undefined) continue;
    const effect=supplies[key].effect;
    if(p.battle&&old>now&&effect.kind==='boost'){
      (p.battle.potionEffects??={})[key]??={ratio:effect.ratio,turns:effect.turns};
    }
    delete p.boostExpires[key];
  }
}

export function useSupply(p:Player,key:Supply,confirmed:unknown,now:number,result:{events:string[];feedback:TurnFeedback[]}){
  const product=supplies[key];
  const {effect}=product;
  const stack=stackDefinition(supplyId(key))!;
  const quantity=stackQuantity(p,stack);
  const tops=stats(p,now);
  const restriction=supplyRestriction(p,key,quantity,tops,now);
  if(restriction) throw new Error(restriction);
  if(effect.kind==='return'){
    if(confirmed!==true) throw new Error('Confirme o retorno ao acampamento.');
    const destination=returnPoints[effect.destination];
    if(!walkable(destination.position)) throw new Error('Ponto de retorno indisponível.');
    p.pos={...destination.position};
    result.events.push('Retorno ao '+destination.name+'.');
  }else if(effect.kind==='restore'||effect.kind==='full'){
    const hp=effect.kind==='full'||effect.resource==='hp'
      ?Math.min(tops[0]-p.hp,effect.kind==='full'?tops[0]:effect.amount):0;
    const mp=effect.kind==='full'||effect.resource==='mp'
      ?Math.min(tops[1]-p.mp,effect.kind==='full'?tops[1]:effect.amount):0;
    p.hp=Math.min(tops[0],p.hp+Math.max(0,hp));
    p.mp=Math.min(tops[1],p.mp+Math.max(0,mp));
    if(hp>0&&p.battle) result.feedback.push({target:'hero',amount:hp,kind:'heal'});
    result.events.push(product.name+' · '+[...(hp>0?['+'+hp+' HP']:[]),...(mp>0?['+'+mp+' MP']:[])].join(' · '));
  }else if(effect.kind==='cure'){
    delete p.battle!.heroPoison;
    result.events.push('Veneno removido com Antídoto.');
  }else if(effect.kind==='boost'){
    (p.battle!.potionEffects??={})[effect.attribute]={turns:effect.turns,ratio:effect.ratio};
    result.events.push(product.name+' ativa.');
  }else if(effect.kind==='legacy'){
    (p.boostExpires??={})[effect.attribute]=now+boostDuration;
    result.events.push(product.name+' ativa por 3 minutos.');
  }else{
    p.xpVictories=effect.victories;
    result.events.push('Bônus de experiência ativo por cinco vitórias.');
  }
  writeStackQuantity(p,stack,quantity-1);
  if(quantity===1){
    const bag=inventoryState(p);
    delete bag.stackDates[stack.id];
    bag.favorites=bag.favorites.filter(id=>id!==stack.id);
  }
}
