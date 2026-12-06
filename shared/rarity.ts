export const rarityRules=[
  {name:'Comum',file:'comum.png',threshold:.60,color:'#deded6',border:'#949795'},
  {name:'Incomum',file:'incomum.png',threshold:.85,color:'#adc98e',border:'#83b478'},
  {name:'Raro',file:'raro.png',threshold:.95,color:'#a4d0f0',border:'#7da7cf'},
  {name:'Épico',file:'epico.png',threshold:.99,color:'#ceb2ef',border:'#a789c8'},
  {name:'Lendário',file:'lendario.png',threshold:1,color:'#ffda92',border:'#e4b058'},
] as const;
export type Rarity=typeof rarityRules[number]['name'];
export const rarities=rarityRules.map(rule=>rule.name);
export const rarityRule=(name:string)=>rarityRules.find(rule=>rule.name===name);
export const rarityRank=(name:string)=>rarityRules.findIndex(rule=>rule.name===name);

export function standardRarityRank(roll:number){
  const rank=rarityRules.findIndex(rule=>roll<rule.threshold);
  return rank<0?rarityRules.length-1:rank;
}

export function regionalRarity(roll:number,boss:boolean){
  const tiers=boss?rarities.slice(2):rarities;
  return tiers[Math.min(tiers.length-1,Math.floor(roll**3*tiers.length))];
}
