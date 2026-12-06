import {canSocket,canUpgrade,forgeLevels,socketPrice,upgradeLevel,type SocketGem} from './enhancements.js';
import type {Item,Player} from './game.js';
import {bagCapacity,bagUsed,stackDefinition,stackQuantity,type StackDefinition} from './inventory.js';

export const forgePlan=(item:Item)=>canUpgrade(item)?forgeLevels[upgradeLevel(item)]:undefined;
export function upgradeRestriction(p:Player,item:Item,material:StackDefinition|undefined){
  if(!canUpgrade(item)) return 'Este equipamento não aceita aprimoramentos.';
  const plan=forgePlan(item);
  if(!plan) return 'Aprimoramento máximo de +'+forgeLevels.length+' alcançado.';
  if(p.gold<plan.gold) return 'Ouro insuficiente.';
  if(!material||stackQuantity(p,material)<plan.count) return 'Materiais insuficientes.';
  return '';
}
export function socketRestriction(p:Player,item:Item,key:SocketGem){
  if(!canSocket(item)) return 'Este equipamento não aceita pedras.';
  if(item.socket===key) return 'Esta pedra já está inserida.';
  const next=stackDefinition('gem:'+key)!;
  const quantity=stackQuantity(p,next);
  if(quantity<1) return 'Pedra indisponível na mochila.';
  if(p.gold<socketPrice) return 'Ouro insuficiente.';
  const previous=item.socket&&stackDefinition('gem:'+item.socket);
  if(previous&&!stackQuantity(p,previous)&&bagUsed(p)-(quantity===1?1:0)>=bagCapacity(p))
    return 'Libere um espaço para receber a pedra anterior.';
  return '';
}
