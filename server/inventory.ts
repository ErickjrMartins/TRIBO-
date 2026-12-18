import {equivalentArtifact} from '../shared/equipment-cutover.js';
import type {Player} from '../shared/game.js';
import {usesBoostStock} from '../shared/consumables.js';
import {canAddToBag,recoveryKey,stackDefinition,stackQuantity,type Backpack,type RecoveryEntry,type StackDefinition} from '../shared/inventory.js';

export const inventoryState=(p:Player):Backpack=>p.backpack??={
  tier:0,favorites:[],recovery:[],stackDates:{},
};

export function creditItem(p:Player,entry:RecoveryEntry,now:number){
  if(entry.kind==='equipment'){
    p.items.push({...equivalentArtifact(entry.item),acquiredAt:now});
    return;
  }
  const stack=stackDefinition(entry.id)!;
  writeStackQuantity(p,stack,stackQuantity(p,stack)+entry.quantity);
  inventoryState(p).stackDates[entry.id]=now;
}

export function writeStackQuantity(p:Player,stack:StackDefinition,total:number){
  if(stack.kind==='artifactMaterial'){
    (p.artifactMaterials??={})[stack.key]=total;
  }else if(stack.kind==='dungeonKey'){
    (p.dungeonKeys??={})[stack.key]=total;
  }else if(stack.kind==='boss'){
    (p.bossMaterials??={})[stack.key]=total;
  }else if(stack.kind==='region'){
    const world=p.world??={};
    (world.resources??={})[stack.key]=total;
  }else if(stack.kind==='gather'){
    const exploration=p.exploration??={};
    (exploration.stock??={})[stack.key]=total;
  }else if(stack.kind==='material'){
    (p.materials??={})[stack.key]=total;
  }else if(stack.kind==='gem'){
    (p.gems??={})[stack.key]=total;
  }else if(stack.kind==='book'){
    (p.books??={})[stack.key]=total;
  }else if(stack.key==='health') p.potions=total;
  else if(stack.key==='mana') p.manaPotions=total;
  else if(stack.key==='experience') p.xpElixirs=total;
  else if(usesBoostStock(stack.key)) (p.boostPotions??={})[stack.key]=total;
  else (p.consumables??={})[stack.key]=total;
}

export function deliverReward(p:Player,entry:RecoveryEntry,now:number){
  if(entry.kind==='equipment') entry={kind:'equipment',item:equivalentArtifact(entry.item)};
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

export function debitStack(p:Player,stack:StackDefinition,amount:number){
  const remaining=stackQuantity(p,stack)-amount;
  writeStackQuantity(p,stack,remaining);
  if(remaining===0){
    const bag=inventoryState(p);
    delete bag.stackDates[stack.id];
    bag.favorites=bag.favorites.filter(id=>id!==stack.id);
  }
}
