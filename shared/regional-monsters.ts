import {creatureName,creatures} from './creatures.js';
import {expansionEncounters} from './expansion-regions.js';
import {mapRegions,type MapRegionId} from './regions.js';
import type {Point} from './game.js';

export const regionalRankRules={
  common:{weight:80,stats:1,reward:1,equipment:.15,respawn:20_000,skillInterval:4},
  rare:{weight:15,stats:1.22,reward:1.5,equipment:.24,respawn:30_000,skillInterval:3},
  elite:{weight:5,stats:1.45,reward:2,equipment:.36,respawn:45_000,skillInterval:2},
} as const;
export type RegionalRank=keyof typeof regionalRankRules;
export const regionalRankLabel:Record<RegionalRank,string>={common:'Comum',rare:'Raro',elite:'Elite'};

export const regionalStatus={
  venom:{turns:2},
  chill:{turns:2,agility:.65},
  harden:{turns:2,defense:1.5},
} as const;

export const regionalSkills={
  venom:{name:'Ataque venenoso',magic:false,power:1},
  bite:{name:'Mordida forte',magic:false,power:1.4},
  chill:{name:'Ataque congelante',magic:true,power:1.1},
  fire:{name:'Bola de fogo',magic:true,power:1.25},
  harden:{name:'Endurecimento',magic:false,power:0},
  spectral:{name:'Ataque espectral',magic:true,power:1.15},
} as const;

type RegionalMonster={
  offset:number;kind:'goblin'|'wolf'|'slime'|'skeleton';
  skill?:keyof typeof regionalSkills;sturdy?:true;
} & ({name:string;creature?:never}|{creature:number;name?:never});
type Biome={
  region:MapRegionId;directory:string;points:readonly Point[];
  monsters:Record<string,RegionalMonster>;
};
const sites=[{x:37,y:23},{x:21,y:34},{x:43,y:38},{x:25,y:20}];
const biomes:readonly Biome[]=[
  {region:'pantano',directory:'pantano_sombrio',points:expansionEncounters,monsters:{
    sanguessuga_gigante:{name:'Sanguessuga Gigante',offset:0,kind:'slime'},
    crocodilo_musgo:{name:'Crocodilo do Musgo',offset:1,kind:'wolf',skill:'bite'},
    sapo_venenoso:{name:'Sapo Venenoso',offset:2,kind:'goblin',skill:'venom'},
    guardiao_pantano:{name:'Guardião do Pântano',offset:3,kind:'goblin',skill:'harden',sturdy:true},
  }},
  {region:'deserto',directory:'deserto_esquecidos',points:sites,monsters:{
    escorpiao_gigante:{name:'Escorpião Gigante',offset:0,kind:'goblin',skill:'venom'},
    vibora_deserto:{name:'Víbora do Deserto',offset:1,kind:'wolf',skill:'venom'},
    saqueador_esqueletico:{name:'Saqueador Esquelético',offset:2,kind:'skeleton'},
    golem_arenito:{name:'Golem de Arenito',offset:3,kind:'goblin',skill:'harden',sturdy:true},
  }},
  {region:'gelo',directory:'montanhas_congeladas',points:sites,monsters:{
    lobo_branco:{name:'Lobo Branco',offset:0,kind:'wolf',skill:'bite'},
    aranha_glacial:{name:'Aranha Glacial',offset:1,kind:'goblin',skill:'chill'},
    elemental_gelo:{name:'Elemental de Gelo',offset:2,kind:'slime',skill:'chill'},
    troll_neves:{name:'Troll das Neves',offset:3,kind:'goblin',skill:'bite',sturdy:true},
  }},
  {region:'cemiterio',directory:'cemiterio_almas',points:expansionEncounters,monsters:{
    espadachim_esqueleto:{name:'Espadachim Esqueleto',offset:0,kind:'skeleton'},
    espectro_sombrio:{name:'Espectro Sombrio',offset:2,kind:'slime',skill:'spectral'},
    cervo_zumbi:{offset:3,kind:'wolf',creature:creatures.zombieDeer,skill:'bite'},
    mago_esqueleto:{offset:5,kind:'skeleton',creature:creatures.skeletonMage,skill:'fire'},
  }},
  {region:'cinza',directory:'terras_vulcanicas',points:sites,monsters:{
    gosma_magma:{name:'Gosma de Magma',offset:0,kind:'slime',skill:'fire'},
    cao_obsidiana:{name:'Cão de Obsidiana',offset:1,kind:'wolf',skill:'bite'},
    morcego_fogo:{name:'Morcego de Fogo',offset:2,kind:'goblin',skill:'fire'},
    demonio_basalto:{name:'Demônio de Basalto',offset:3,kind:'goblin',skill:'fire',sturdy:true},
  }},
];

export const regionalMonsterSpawns=biomes.flatMap(biome=>{
  const region=mapRegions.find(r=>r.id===biome.region)!;
  return Object.entries(biome.monsters).map(([id,monster],index)=>({
    x:region.x+biome.points[index].x,y:region.y+biome.points[index].y,kind:monster.kind,creature:monster.creature,
    regional:{id,region:region.id,level:region.level+monster.offset,image:biome.directory+'/'+id+'.png',
      name:monster.creature===undefined?monster.name:creatureName(monster.creature),skill:monster.skill,sturdy:monster.sturdy},
  }));
});
export type RegionalMonsterDefinition=typeof regionalMonsterSpawns[number]['regional'];

export function regionalRank(roll:number):RegionalRank{
  const entries=Object.entries(regionalRankRules) as [RegionalRank,typeof regionalRankRules[RegionalRank]][];
  let threshold=roll*entries.reduce((total,[,rule])=>total+rule.weight,0);
  for(const [rank,rule] of entries){
    threshold-=rule.weight;
    if(threshold<0) return rank;
  }
  return 'elite';
}

export function regionalEncounter(foe:RegionalMonsterDefinition,rank:RegionalRank){
  const rule=regionalRankRules[rank];
  const level=foe.level+(rank==='common'?0:rank==='rare'?1:2);
  const toughness=foe.sturdy?1.15:1;
  const caster=foe.skill&&regionalSkills[foe.skill].magic;
  return {name:foe.name,tier:rank==='elite'?'elite' as const:'common' as const,rank,level,
    hp:Math.round((38+level*6)*rule.stats*toughness),
    atk:Math.round((8+level*(caster?1.85:2.65))*rule.stats),
    magic:caster?Math.round((8+level*2.55)*rule.stats):0,
    def:Math.round((4+level*.72)*rule.stats*toughness),res:Math.round((4+level*.72)*rule.stats),
    agi:Math.round((4+level*.72)*rule.stats/toughness),
    xp:Math.round((18+level*19)*rule.reward),gold:Math.round((7+level*3)*rule.reward)};
}
