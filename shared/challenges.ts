import {enlarged} from './map-scale.js';
import type {EnemyAttackStyle} from './adventure.js';
import {mapRegions,regionPoint,regions,spot,type MapRegionId} from './regions.js';
import type {Point} from './game.js';

export type Technique={
  name:string;kind:'physical'|'magic'|'poison'|'chill'|'guard'|'heal'|'drain'|'curse';power?:number;
  charged?:true;hits?:number;attackStyle?:EnemyAttackStyle;
};
type Challenge={
  id:string;name:string;region:MapRegionId|'vale';level:number;category:'miniboss'|'boss';
  image:string;position:Point;skills:readonly Technique[];fury?:Technique;material?:BossMaterial;
};
const challengePoint=(id:MapRegionId,x:number,y:number)=>{
  const region=mapRegions.find(entry=>entry.id===id)!;
  return regionPoint(region,{x,y});
};
const bossSite=(id:MapRegionId)=>spot(mapRegions.find(r=>r.id===id)!,'boss');
const firstAttack=(name:string,power:number,charged?:true):Technique=>({name,kind:'physical',power,charged});
const magic=(name:string,power:number,charged?:true):Technique=>({name,kind:'magic',power,charged});
const shield=(name:string):Technique=>({name,kind:'guard'});

export const bossMaterials={
  ancestral:{name:'Fragmento Ancestral',icon:'originais/fragmento_ancestral'},
  hydra:{name:'Escama da Hidra',icon:'originais/escama_hidra'},
  pharaoh:{name:'Selo do Faraó',icon:'originais/selo_farao'},
  glacier:{name:'Cristal Glacial',icon:'materiais/cristal_glacial'},
  dark:{name:'Essência Sombria',icon:'originais/essencia_sombria'},
  magma:{name:'Escama de Magma',icon:'originais/escama_magma'},
} as const;
export type BossMaterial=keyof typeof bossMaterials;

export const challenges:readonly Challenge[]=[
  {id:'rei-floresta',name:'Rei da Floresta',category:'boss',region:'vale',level:8,position:enlarged({x:9,y:11}),
    image:'vale_freixo/rei_floresta',material:'ancestral',
    skills:[firstAttack('Investida ancestral',1.48,true),shield('Proteção da floresta')],fury:firstAttack('Fúria da natureza',1.45,true)},
  {id:'javali-blindado',name:'Javali Blindado',category:'miniboss',region:'vale',level:5,position:enlarged({x:0,y:4}),
    image:'vale_freixo/javali_blindado',skills:[firstAttack('Investida brutal',1.35),shield('Couro resistente')]},
  {id:'hidra-pantano',name:'Hidra do Pântano',category:'boss',region:'pantano',level:19,position:bossSite('pantano'),
    image:'pantano_sombrio/hidra_pantano',material:'hydra',
    skills:[{name:'Mordida venenosa',kind:'poison',power:1.1},{name:'Ataque triplo',kind:'physical',power:.53,hits:3,charged:true},{name:'Regeneração',kind:'heal'}]},
  {id:'cogumelo-venenoso',name:'Cogumelo Venenoso Gigante',category:'miniboss',region:'pantano',level:16,position:challengePoint('pantano',18,31),
    image:'pantano_sombrio/cogumelo_venenoso_gigante',skills:[{name:'Esporos tóxicos',kind:'poison',power:.9},{name:'Nuvem venenosa',kind:'poison',power:1.2}]},
  {id:'farao-arenito',name:'Faraó de Arenito',category:'boss',region:'deserto',level:27,position:challengePoint('deserto',40,32),
    image:'deserto_esquecidos/farao_arenito',material:'pharaoh',
    skills:[{name:'Maldição antiga',kind:'curse',power:.9},shield('Armadura de pedra'),firstAttack('Impacto do deserto',1.55,true)]},
  {id:'escaravelho-imperial',name:'Escaravelho Imperial',category:'miniboss',region:'deserto',level:23,position:challengePoint('deserto',18,31),
    image:'deserto_esquecidos/escaravelho_imperial',skills:[firstAttack('Mandíbulas de bronze',1.3),shield('Carapaça reforçada')]},
  {id:'dragao-glacial',name:'Dragão Glacial',category:'boss',region:'gelo',level:39,position:bossSite('gelo'),
    image:'montanhas_congeladas/dragao_glacial',material:'glacier',
    skills:[{name:'Sopro congelante',kind:'chill',power:1.12,charged:true,attackStyle:'breath-ice'},firstAttack('Ataque com garras',1.22),shield('Barreira de gelo')]},
  {id:'yeti-glacial',name:'Yeti Glacial',category:'miniboss',region:'gelo',level:34,position:challengePoint('gelo',28,32),
    image:'montanhas_congeladas/yeti_glacial',skills:[{name:'Golpe congelante',kind:'chill',power:1.05},firstAttack('Fúria das montanhas',1.38)]},
  {id:'rei-mortos',name:'Rei dos Mortos',category:'boss',region:'cemiterio',level:36,position:bossSite('cemiterio'),
    image:'cemiterio_almas/rei_mortos',material:'dark',
    skills:[{...magic('Explosão sombria',1.45,true),attackStyle:'shadow'},{name:'Drenagem de vida',kind:'drain',power:1.12},{name:'Maldição espectral',kind:'curse',power:1.02}]},
  {id:'cavaleiro-sem-cabeca',name:'Cavaleiro Sem Cabeça',category:'miniboss',region:'cemiterio',level:33,position:challengePoint('cemiterio',18,31),
    image:'cemiterio_almas/cavaleiro_sem_cabeca',skills:[{...magic('Espada espectral',1.24),attackStyle:'shadow'},shield('Defesa sombria')]},
  {id:'dragao-magma',name:'Dragão de Magma',category:'boss',region:'cinza',level:50,position:challengePoint('cinza',40,32),
    image:'terras_vulcanicas/dragao_magma',material:'magma',
    skills:[{...magic('Sopro de fogo',1.18),attackStyle:'breath-fire'},{...magic('Erupção vulcânica',1.55,true),attackStyle:'fire'}],fury:{...magic('Fúria de magma',1.6,true),attackStyle:'fire'}},
  {id:'minotauro-obsidiana',name:'Minotauro de Obsidiana',category:'miniboss',region:'cinza',level:43,position:challengePoint('cinza',18,31),
    image:'terras_vulcanicas/minotauro_obsidiana',skills:[{...magic('Machado flamejante',1.2),attackStyle:'fire'},firstAttack('Investida de obsidiana',1.38)]},
];
export const glacialDragon=challenges.find(c=>c.id==='dragao-glacial')!;
export const challengeSpawns=challenges.filter(c=>c!==glacialDragon).map(challenge=>({
  ...challenge.position,kind:challenge.category==='boss'?'guardian' as const:'goblin' as const,challenge,
}));

export const challengeBalance={
  miniboss:{reward:2,respawn:15*60_000,interval:3,gear:.40,epic:0,legendary:0},
  boss:{reward:4,respawn:30*60_000,interval:2,gear:.65,epic:.20,legendary:.04},
} as const;
export const challengeEffects={
  furyThreshold:.30,furyAttack:1.15,firstVictory:.50,defense:1.5,
  healRatio:.065,drainRatio:.07,restorations:2,curseRatio:.82,persistentTurns:2,
} as const;

export type ChallengeRecord={wins:number;firstVictory:number;lastDefeated:number;availableAt:number};
export function legacyBossKey(region?:typeof regions[number]['id']){
  return region?'legacy-'+region:'guardiao-freixo';
}
