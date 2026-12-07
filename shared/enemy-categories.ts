import type {RegionalRank} from './regional-monsters.js';

export type EnemyCategory=RegionalRank|'miniboss'|'boss';
export const enemyCategories:Record<EnemyCategory,{name:string;icon:string;color:string;size:number}>={
  common:{name:'Comum',icon:'',color:'#f2d98a',size:33},
  rare:{name:'Raro',icon:'◇',color:'#a8d7ff',size:33},
  elite:{name:'Elite',icon:'✦',color:'#ddb1ff',size:34},
  miniboss:{name:'Miniboss',icon:'⬢',color:'#ffc28b',size:40},
  boss:{name:'Chefão',icon:'♛',color:'#f69a92',size:47},
};
export const enemyCategory=(tier:'common'|'elite'|'boss',rank?:RegionalRank,miniboss=false):EnemyCategory=>
  miniboss?'miniboss':rank??tier;
