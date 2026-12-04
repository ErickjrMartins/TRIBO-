import type {Rarity} from './rarity.js';

export const gems={
  rubi:{name:'Rubi',image:'rubi.png',price:14,rarity:'Incomum',futureUse:'Força física',level:3,source:'common'},
  safira:{name:'Safira',image:'safira.png',price:14,rarity:'Incomum',futureUse:'Poder mágico',level:3,source:'common'},
  esmeralda:{name:'Esmeralda',image:'esmeralda.png',price:16,rarity:'Incomum',futureUse:'Agilidade',level:5,source:'common'},
  ametista:{name:'Ametista',image:'ametista.png',price:19,rarity:'Raro',futureUse:'Resistência mágica',level:8,source:'common'},
  topazio:{name:'Topázio',image:'topazio.png',price:22,rarity:'Raro',futureUse:'Chance de crítico',level:10,source:'common'},
  diamante:{name:'Diamante',image:'diamante.png',price:40,rarity:'Épico',futureUse:'Defesa física',level:20,source:'elite'},
  onix:{name:'Ônix',image:'onix.png',price:38,rarity:'Épico',futureUse:'Vida máxima',level:20,source:'elite'},
  cristal_aprimoramento:{name:'Cristal de aprimoramento',image:'cristal_aprimoramento.png',price:35,rarity:'Raro',futureUse:'Aprimoramento intermediário',level:15,source:'elite'},
  cristal_dourado:{name:'Cristal dourado',image:'cristal_dourado.png',price:90,rarity:'Lendário',futureUse:'Aprimoramento avançado',level:40,source:'boss'},
} as const;
export type Gem=keyof typeof gems;
export const gemKeys=Object.keys(gems) as Gem[];
export const ironFragment={image:'fragmento_ferro.png',price:5,rarity:'Comum',futureUse:'Aprimoramento básico'} as const;

export type UpgradeMaterial={image:string;price:number;rarity:Rarity;futureUse:string};

const dropChance={common:.18,elite:.32,boss:.55} as const;
type EnemyTier=keyof typeof dropChance;
const enemyRank={common:0,elite:1,boss:2} as const;
export function gemDrop(tier:EnemyTier,level:number,random:()=>number){
  const candidates=gemKeys.filter(key=>{
    const gem=gems[key];
    return level>=gem.level&&enemyRank[tier]>=enemyRank[gem.source]&&(level-gem.level<=20||level>=70&&gem.level>=20);
  });
  if(!candidates.length||random()>=dropChance[tier]) return;
  return candidates[Math.floor(random()*candidates.length)];
}
