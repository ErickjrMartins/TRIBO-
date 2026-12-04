import type {Player} from '../shared/game.js';
import {canAddToBag,recoveryKey,stackDefinition,stackQuantity,type Backpack,type RecoveryEntry} from '../shared/inventory.js';

export const inventoryState=(p:Player):Backpack=>p.backpack??={
  tier:0,favorites:[],recovery:[],stackDates:{},
};

export function creditItem(p:Player,entry:RecoveryEntry,now:number){
  if(entry.kind==='equipment'){
    p.items.push({...entry.item,acquiredAt:now});
    return;
  }
  const stack=stackDefinition(entry.id)!;
  const total=stackQuantity(p,stack)+entry.quantity;
  if(stack.kind==='region'){
    const world=p.world??={};
    (world.resources??={})[stack.key]=total;
  }else if(stack.kind==='material'){
    (p.materials??={})[stack.key]=total;
  }else if(stack.key==='health') p.potions=total;
  else if(stack.key==='mana') p.manaPotions=total;
  else if(stack.key==='experience') p.xpElixirs=total;
  else (p.boostPotions??={})[stack.key]=total;
  inventoryState(p).stackDates[entry.id]=now;
}

export function deliverReward(p:Player,entry:RecoveryEntry,now:number){
  if(canAddToBag(p,entry.kind==='stack'?stackDefinition(entry.id):undefined)){
    creditItem(p,entry,now);
    return true;
  }
  const recovery=inventoryState(p).recovery;
  const previous=recovery.find(saved=>recoveryKey(saved)===recoveryKey(entry));
  if(previous?.kind==='stack'&&entry.kind==='stack') previous.quantity+=entry.quantity;
  else recovery.push({...entry});
  return false;
}
