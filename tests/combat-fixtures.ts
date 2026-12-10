import {apply,newPlayer} from '../server/rules.js';
import {creditItem} from '../server/inventory.js';
import {classes,stats,type Class,type Item,type Player} from '../shared/game.js';
import {shopGear} from '../shared/shop.js';
import {activeSkills,skillsFor} from '../shared/skills.js';
import {stackDefinition,stackQuantity} from '../shared/inventory.js';
import {supplies,type Supply} from '../shared/consumables.js';
import {slots} from '../shared/equipment.js';

export function prepareChampion(role:Class,level:number,upgrade=1){
  const p=newPlayer('Expedição',role,false);
  p.level=level;
  for(const slot of slots){
    if(slot==='Mão secundária'&&p.items.some(item=>item.id===p.equipped['Arma principal']&&item.twoHanded)) continue;
    const power=role==='mago'?3:2;
    const score=(item:Pick<Item,'stat'|'bonus'|'modifiers'>)=>item.stat===undefined?0:
      (item.stat===power?item.bonus*1.55:item.stat===4||item.stat===5?item.bonus:item.stat===0?item.bonus*.5:item.bonus*.3)+
      (item.modifiers?.[power]??0)*1.5;
    const best=shopGear.filter(({gear})=>gear.level<=level&&gear.slot===slot&&(!gear.class||gear.class===role)&&
      gear.rarity!=='Lendário').sort((a,b)=>score(b.gear)-score(a.gear))[0];
    if(!best) continue;
    const gear=best.gear;
    p.items.push({...gear,id:slot,origin:'Teste',forgeBase:gear.bonus,upgrade});
    p.equipped[slot]=slot;
    if(gear.twoHanded) delete p.equipped['Mão secundária'];
  }
  p.learnedSkills=skillsFor[role].filter(s=>s.mode==='book'&&s.level<=level).map(s=>s.id);
  const techniques=skillsFor[role].filter(s=>s.mode!=='fury'&&s.level<=level&&s.hits)
    .sort((a,b)=>b.hits*b.multiplier-a.hits*a.multiplier).slice(0,3);
  p.activeSkills=[...new Set([...techniques.map(s=>s.id),skillsFor[role][0].id])];
  [p.hp,p.mp]=stats(p);
  p.potions=6;
  const potions:Supply[]=level>=25?['healthMedium','healthLarge','manaMedium']:level>=10?['healthMedium','manaMedium']:['mana'];
  for(const supply of potions) creditItem(p,{kind:'stack',id:`supply:${supply}`,quantity:9},0);
  return p;
}

export function fightPrepared(p:Player,random:()=>number,now=10_000,limit=65){
  let outcome='';
  const hpPotions:Supply[]=p.level>=25?['healthLarge','healthMedium']:p.level>=10?['healthMedium']:['health'];
  const top=stats(p);
  for(let turn=0;turn<limit&&p.battle;turn++){
    const potion=hpPotions.find(key=>{
      const found=supplies[key].effect;
      return found.kind==='restore'&&stackQuantity(p,stackDefinition(`supply:${key}`)!)>0&&
        p.hp<=top[0]*.62&&top[0]-p.hp>=found.amount*.8;
    });
    const skill=activeSkills(p).find(item=>item.cost<=p.mp&&item.hits>0);
    const mana:Supply=p.level>=10?'manaMedium':'mana';
    const useMana=!skill&&p.mp<top[1]/2&&p.hp>top[0]*.55&&stackQuantity(p,stackDefinition(`supply:${mana}`)!)>0;
    const action=p.battle.pendingSkill!==undefined?{action:'defend'}:potion?{action:'useSupply',supply:potion}:
      p.fury===100?{action:'special'}:skill?{action:'skill',skill:skill.index}:
      useMana?{action:'useSupply',supply:mana}:{action:'attack'};
    outcome=apply(p,action,random,now+turn).outcome;
  }
  return outcome;
}
export const championClasses=Object.keys(classes) as Class[];
