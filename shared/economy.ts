export const economy={
  potion:{health:10,mana:12,antidote:16,boost:60},
  merchant:{starterLevel:3,starterDiscount:.85,gearResale:.50,supplyResale:.40},
  forge:{steps:[60,180,420,900,1800],socket:85},
  inn:{coinsPerTier:3,tierLevels:10,maximum:15},
  victory:{noviceLevel:5,noviceGold:1.20,xpGrace:3,xpPenalty:.085,xpFloor:.12,
    riskMultiplier:1.12,weakGoldFloor:.50,weakGoldPenalty:.045,overlevelShare:.38},
  quest:{firstHuntGold:50,firstGearGold:40,legacyHuntGold:100,regionalGoldPerLevel:10},
  dungeon:{legacyGold:100,regionalGoldPerLevel:5,completionGoldMultiplier:1.10,commonChestBase:8,commonChestPerLevel:2},
  drops:{equipment:.15,catalog:.25,catalogUpgrade:.025,legendaryStaff:.03,legendaryStaffMinimum:71,
    standard:[.60,.85,.95,.99,1],regionalBoss:[.74,.96,1]},
} as const;

export const merchantCost=(listPrice:number,level:number)=>
  level<=economy.merchant.starterLevel?Math.max(1,Math.round(listPrice*economy.merchant.starterDiscount)):listPrice;

export const lodgingCost=(regionLevel:number,gold:number)=>{
  const {coinsPerTier,tierLevels,maximum}=economy.inn;
  return Math.min(Math.floor(Math.max(0,gold)),maximum,Math.ceil(regionLevel/tierLevels)*coinsPerTier);
};

export function victoryPayout(heroLevel:number,enemyLevel:number,xp:number,gold:number,nextLevelXp:number,boss:boolean){
  const rule=economy.victory;
  const gap=heroLevel-enemyLevel;
  const over=Math.max(0,gap-rule.xpGrace);
  const novice=heroLevel<=rule.noviceLevel&&enemyLevel<=rule.noviceLevel&&!boss;
  const earnedXp=gap>=-rule.xpGrace
    ?Math.max(1,Math.floor(xp*Math.max(rule.xpFloor,1-over*rule.xpPenalty)))
    :Math.max(1,Math.min(Math.round(xp*rule.riskMultiplier),Math.floor(nextLevelXp*rule.overlevelShare)));
  return {
    xp:earnedXp,
    gold:Math.max(1,Math.round(gold*(novice?rule.noviceGold:Math.max(rule.weakGoldFloor,1-over*rule.weakGoldPenalty)))),
  };
}
