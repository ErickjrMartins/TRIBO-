import {accuracyStat,type Class,type Item} from './game.js';

export const weaponTypes={
  sword:'Espada',flail:'Flail',morningStar:'Morning Star',axe:'Machado',hammer:'Martelo',
  shield:'Escudo',staff:'Cajado',grimoire:'Grimório equipável',bow:'Arco',crossbow:'Besta de mão',
} as const;
type WeaponType=keyof typeof weaponTypes;
type Element='fogo'|'gelo'|'luz'|'sombras'|'natureza'|'arcano'|'relâmpago'|'lunar';
type WeaponSource='merchant'|'elite'|'boss';
type Rarity='Comum'|'Incomum'|'Raro'|'Épico'|'Lendário';
type WeaponGear=Omit<Item,'id'|'origin'> & {
  class:Class; stat:number; twoHanded:boolean; description:string; rarity:Rarity;
};
export type WeaponDefinition={
  gear:WeaponGear;
  type:WeaponType;
  cost:number;
  source:WeaponSource;
  image:string;
  element?:Element;
};

const families={
  sword:{class:'guerreiro',stat:2,description:'Espada equilibrada que aumenta a força e ajuda na defesa.'},
  flail:{class:'guerreiro',stat:2,description:'Arma de impacto com cabeça presa por uma corrente. Favorece a força física.'},
  morningStar:{class:'guerreiro',stat:2,description:'Cabeça espinhosa presa a um cabo rígido. Aumenta a força e a chance de crítico.'},
  axe:{class:'guerreiro',stat:2,description:'Machado pesado para golpes de força elevada.'},
  hammer:{class:'guerreiro',stat:2,description:'Martelo pesado de duas mãos para golpes de força elevada.'},
  shield:{class:'guerreiro',stat:4,description:'Escudo para a mão secundária que aumenta a defesa física.'},
  staff:{class:'mago',stat:3,description:'Cajado de uma mão que aumenta o poder mágico. Pode ser usado com um grimório.'},
  grimoire:{class:'mago',stat:3,description:'Grimório para a mão secundária. Aumenta o poder mágico, a mana e a resistência mágica.'},
  bow:{class:'arqueiro',stat:2,description:'Arco de duas mãos que aumenta a força, a agilidade ou o crítico.'},
  crossbow:{class:'arqueiro',stat:2,description:'Besta leve para uma mão que aumenta a força física e a precisão.'},
} as const;

type WeaponOptions={modifiers?:Item['modifiers'];source?:WeaponSource;element?:Element};
function weapon(
  type:WeaponType,asset:string,name:string,level:number,rarity:Rarity,bonus:number,cost:number,
  {modifiers,source='merchant',element}:WeaponOptions={},
):WeaponDefinition{
  const family=families[type];
  return {
    type,cost,source,element,image:family.class+'/'+asset+'.png',
    gear:{...family,definition:'armas03-'+asset.replaceAll('_','-'),name,level,rarity,bonus,modifiers,
      slot:type==='shield'||type==='grimoire'?'Mão secundária':'Arma principal',
      twoHanded:type==='hammer'||type==='bow',price:Math.floor(cost/2)},
  };
}

export const weaponCatalog:readonly WeaponDefinition[]=[
  weapon('sword','espada_treinamento','Espada de treinamento',1,'Comum',4,24,{modifiers:{4:2}}),
  weapon('sword','espada_bronze','Espada de bronze',5,'Incomum',9,65,{modifiers:{4:3}}),
  weapon('sword','espada_ferro','Espada de ferro',10,'Incomum',16,145,{modifiers:{4:5}}),
  weapon('sword','espada_aco','Espada de aço',20,'Raro',30,360,{modifiers:{4:8}}),
  weapon('sword','espada_dourada','Espada dourada',40,'Épico',59,1600,{modifiers:{4:13},source:'boss'}),
  weapon('flail','flail_ferro','Flail de ferro',10,'Incomum',20,165),
  weapon('flail','flail_aco','Flail de aço',25,'Raro',41,620,{source:'elite'}),
  weapon('flail','flail_dourado','Flail dourado',40,'Épico',68,1800,{source:'elite'}),
  weapon('morningStar','morning_star_ferro','Morning Star de ferro',15,'Raro',22,245,{modifiers:{7:3}}),
  weapon('morningStar','morning_star_dourada','Morning Star dourada',35,'Épico',52,1300,{modifiers:{7:6},source:'elite'}),
  weapon('axe','machado_batalha','Machado de batalha',15,'Raro',28,270),
  weapon('hammer','martelo_guerra','Martelo de guerra',25,'Raro',47,675),
  weapon('shield','escudo_madeira','Escudo de madeira',1,'Comum',4,22),
  weapon('shield','escudo_aco','Escudo de aço',20,'Raro',18,340,{modifiers:{0:14}}),
  weapon('shield','escudo_dourado','Escudo dourado',40,'Épico',33,1450,{modifiers:{0:30,5:6},source:'boss'}),

  weapon('staff','cajado_madeira','Cajado de madeira',1,'Comum',5,25),
  weapon('staff','cajado_fogo','Cajado de fogo',10,'Incomum',17,140,{element:'fogo'}),
  weapon('staff','cajado_gelo','Cajado de gelo',15,'Raro',26,250,{element:'gelo'}),
  weapon('staff','cajado_sagrado','Cajado sagrado',35,'Épico',57,1270,{modifiers:{5:5},source:'boss',element:'luz'}),
  weapon('staff','cajado_sombrio','Cajado sombrio',40,'Épico',68,1720,{source:'elite',element:'sombras'}),
  weapon('staff','cajado_floresta','Cajado da floresta',5,'Incomum',10,68,{element:'natureza'}),
  weapon('staff','cajado_arcano','Cajado arcano',25,'Raro',40,610,{source:'elite',element:'arcano'}),
  weapon('staff','cajado_relampago','Cajado do relâmpago',20,'Raro',33,385,{element:'relâmpago'}),
  weapon('staff','cajado_lunar','Cajado lunar',30,'Épico',49,940,{modifiers:{1:14},source:'elite',element:'lunar'}),
  weapon('staff','cajado_dragao','Cajado do dragão',50,'Lendário',89,4100,{modifiers:{7:4},source:'boss',element:'fogo'}),
  weapon('grimoire','grimorio_aprendiz','Grimório do aprendiz',1,'Comum',2,28,{modifiers:{1:6,5:2}}),
  weapon('grimoire','grimorio_fogo','Grimório de fogo',10,'Incomum',5,155,{modifiers:{1:12,5:4},element:'fogo'}),
  weapon('grimoire','grimorio_gelo','Grimório de gelo',20,'Raro',8,365,{modifiers:{1:18,5:7},element:'gelo'}),
  weapon('grimoire','grimorio_arcano','Grimório arcano',30,'Épico',13,880,{modifiers:{1:26,5:9},source:'elite',element:'arcano'}),
  weapon('grimoire','grimorio_sagrado','Grimório sagrado',40,'Épico',17,1470,{modifiers:{1:35,5:13},source:'boss',element:'luz'}),

  weapon('bow','arco_curto','Arco curto',1,'Comum',5,25,{modifiers:{6:1}}),
  weapon('bow','arco_longo','Arco longo',5,'Incomum',11,65,{modifiers:{6:2}}),
  weapon('bow','arco_composto','Arco composto',10,'Incomum',18,145,{modifiers:{7:2}}),
  weapon('bow','arco_reforcado','Arco reforçado',15,'Raro',26,245,{modifiers:{6:4}}),
  weapon('bow','arco_elfico','Arco élfico',40,'Épico',63,1700,{modifiers:{6:10,7:5},source:'boss'}),
  weapon('bow','arco_flamejante','Arco flamejante',25,'Raro',40,610,{modifiers:{7:4},source:'elite',element:'fogo'}),
  weapon('bow','arco_gelo','Arco de gelo',30,'Épico',48,940,{modifiers:{6:7},source:'elite',element:'gelo'}),
  weapon('bow','arco_floresta','Arco da floresta',10,'Raro',16,175,{modifiers:{6:5},element:'natureza'}),
  weapon('bow','arco_sombras','Arco das sombras',45,'Épico',72,2200,{modifiers:{7:7},source:'elite',element:'sombras'}),
  weapon('bow','arco_encantado','Arco encantado',50,'Lendário',84,4050,{modifiers:{6:12,7:7},source:'boss',element:'arcano'}),
  weapon('crossbow','besta_madeira','Besta de mão de madeira',5,'Incomum',10,68,{modifiers:{[accuracyStat]:2}}),
  weapon('crossbow','besta_bronze','Besta de mão de bronze',10,'Incomum',16,142,{modifiers:{[accuracyStat]:3}}),
  weapon('crossbow','besta_ferro','Besta de mão de ferro',15,'Raro',24,245,{modifiers:{[accuracyStat]:4}}),
  weapon('crossbow','besta_aco','Besta de mão de aço',25,'Raro',37,590,{modifiers:{[accuracyStat]:5}}),
  weapon('crossbow','besta_dourada','Besta de mão dourada',40,'Épico',57,1520,{modifiers:{[accuracyStat]:8},source:'elite'}),
];

const weaponsById=new Map(weaponCatalog.map(definition=>[definition.gear.definition,definition]));
export const weaponDefinition=(id:string)=>weaponsById.get(id);

export function weaponDrops(c:Class,tier:'common'|'elite'|'boss',level:number){
  if(tier==='common') return [];
  return weaponCatalog.filter(({gear,source})=>gear.class===c&&source===tier&&
    gear.level<=level&&(level-gear.level<=10||tier==='boss'&&level>70&&gear.level===50));
}
