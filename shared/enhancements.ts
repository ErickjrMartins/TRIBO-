import {isArtifactSlot} from './artifact-slots.js';
import {economy} from './economy.js';
import type {Item} from './game.js';
import type {StackId} from './inventory.js';

export const forgeLevels=[
  {percent:10,gold:economy.forge.steps[0],material:'material:goblin',count:2},
  {percent:20,gold:economy.forge.steps[1],material:'material:goblin',count:4},
  {percent:30,gold:economy.forge.steps[2],material:'material:goblin',count:6},
  {percent:40,gold:economy.forge.steps[3],material:'gem:cristal_aprimoramento',count:2},
  {percent:50,gold:economy.forge.steps[4],material:'gem:cristal_dourado',count:2},
] as const satisfies readonly {percent:number;gold:number;material:StackId;count:number}[];

export const socketPrice=economy.forge.socket;
export const socketBonuses={
  rubi:{stat:2,bonus:5},safira:{stat:3,bonus:5},esmeralda:{stat:6,bonus:3},ametista:{stat:5,bonus:5},
  topazio:{stat:7,bonus:2},diamante:{stat:4,bonus:5},onix:{stat:0,bonus:30},
} as const;
export type SocketGem=keyof typeof socketBonuses;
export const socketKeys=Object.keys(socketBonuses) as SocketGem[];
export const isSocketGem=(value:unknown):value is SocketGem=>typeof value==='string'&&Object.hasOwn(socketBonuses,value);
type ForgeItem=Pick<Item,'slot'|'legacyEquipment'>;
const forgeSlot=(item:ForgeItem)=>item.legacyEquipment?.slot??item.slot;
export const canSocket=(item:ForgeItem)=>{
  const slot=forgeSlot(item);
  return slot==='Arma principal'||slot==='Peitoral'||isAccessory({slot});
};
export const canUpgrade=(item:ForgeItem&Pick<Item,'stat'|'bonus'>)=>{
  const slot=forgeSlot(item);
  return !isArtifactSlot(slot)&&!isAccessory({slot})&&item.stat!==undefined&&item.bonus>0;
};

function isAccessory(item:Pick<Item,'slot'>){
  return item.slot==='Anel 1'||item.slot==='Anel 2'||item.slot==='Amuleto';
}

type Enhancement=Pick<Item,'stat'|'bonus'|'upgrade'|'forgeBase'|'socket'>;
export const upgradeLevel=(item:Pick<Item,'upgrade'>)=>
  Number.isInteger(item.upgrade)&&item.upgrade!>0?Math.min(item.upgrade!,forgeLevels.length):0;

// Earlier regional forges applied +2 directly to the saved main attribute.
export function upgradeNumbers(item:Enhancement,level=upgradeLevel(item)){
  const base=item.forgeBase??Math.max(0,item.bonus-2*upgradeLevel(item));
  const previous=item.bonus-base;
  const percent=forgeLevels[level-1]?.percent??0;
  const improvement=item.forgeBase===undefined&&level===upgradeLevel(item)
    ?previous:Math.max(previous,Math.round(base*percent/100));
  return {base,improvement,total:base+improvement};
}
export const socketBonus=(item:Pick<Item,'socket'>)=>isSocketGem(item.socket)?socketBonuses[item.socket]:undefined;
export const itemName=(item:Pick<Item,'name'|'upgrade'>)=>item.name+(upgradeLevel(item)?' +'+upgradeLevel(item):'');
