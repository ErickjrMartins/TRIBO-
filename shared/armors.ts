import {equippedSlot} from './equipment.js';
import type {Class,Item,Player} from './game.js';

const tiers=[
  {level:1,rarity:'Comum',power:1,crit:1,cost:24},
  {level:5,rarity:'Incomum',power:1.8,crit:1,cost:60},
  {level:10,rarity:'Raro',power:2.9,crit:2,cost:140},
  {level:20,rarity:'Raro',power:4.4,crit:3,cost:320},
  {level:40,rarity:'Épico',power:7,crit:5,cost:1250},
] as const;
type Tier=0|1|2|3|4;

export const armorSources={
  merchant:'Mercador',common:'Monstro comum',elite:'Elite',boss:'Chefão',dungeon:'Conclusão de masmorra',
} as const;
type ArmorSource=keyof typeof armorSources;
export const armorDropChance={common:.08,elite:.16,boss:.22,dungeon:.40} as const;

const parts={
  head:{slot:'Cabeça',weight:1,description:'Protege a cabeça durante a exploração.'},
  body:{slot:'Peitoral',weight:1.4,description:'Protege o tronco durante o combate.'},
  legs:{slot:'Pernas',weight:1.1,description:'Protege as pernas durante as viagens.'},
  feet:{slot:'Botas',weight:.9,description:'Botas firmes para percorrer terrenos difíceis.'},
  arms:{slot:'Braços',weight:.85,description:'Braçadeiras que firmam os antebraços.'},
  hands:{slot:'Luvas',weight:.85,description:'Luvas ajustadas para manter a firmeza das mãos.'},
  cape:{slot:'Capa',weight:.95,description:'Capa leve para longas jornadas.'},
  ornament:{slot:'Cabeça',weight:.8,description:'Peça leve que pode ser usada no lugar do elmo, chapéu ou capuz.'},
} as const satisfies Record<string,{slot:Item['slot'];weight:number;description:string}>;
type ArmorPart=keyof typeof parts;
const basicParts=['head','body','legs','feet'] as const;
const extraParts=['arms','hands','cape','ornament'] as const;
const files={
  legs:'calcas',feet:'botas',arms:'bracadeiras',hands:'luvas',cape:'capa',ornament:'acessorio_cabeca',
} as const;
const names={
  legs:'Calças',feet:'Botas',arms:'Braçadeiras',hands:'Luvas',cape:'Capa',
} as const;

type ArmorSet={
  class:Class;
  key:string;
  name:string;
  suffix:string|readonly [masculine:string,feminine:string,plural:string];
  tier:Tier;
  ornament?:string;
};
export const armorSets:readonly ArmorSet[]=[
  {class:'guerreiro',key:'couro',name:'Couro',suffix:'de couro',tier:0,ornament:'Tiara de couro'},
  {class:'guerreiro',key:'bronze',name:'Bronze',suffix:'de bronze',tier:1},
  {class:'guerreiro',key:'ferro',name:'Ferro',suffix:'de ferro',tier:2},
  {class:'guerreiro',key:'aco',name:'Aço',suffix:'de aço',tier:3,ornament:'Coroa de louros de aço'},
  {class:'guerreiro',key:'dourado',name:'Dourado',suffix:['dourado','dourada','douradas'],tier:4},

  {class:'mago',key:'aprendiz',name:'Aprendiz',suffix:'do aprendiz',tier:0},
  {class:'mago',key:'floresta',name:'Floresta',suffix:'da floresta',tier:1},
  {class:'mago',key:'fogo',name:'Fogo',suffix:'de fogo',tier:2,ornament:'Diadema de fogo'},
  {class:'mago',key:'gelo',name:'Gelo',suffix:'de gelo',tier:3},
  {class:'mago',key:'arcano',name:'Arcano',suffix:['arcano','arcana','arcanas'],tier:4,ornament:'Diadema arcano'},

  {class:'arqueiro',key:'aprendiz',name:'Aprendiz',suffix:'do aprendiz',tier:0},
  {class:'arqueiro',key:'cacador',name:'Caçador',suffix:'do caçador',tier:1},
  {class:'arqueiro',key:'patrulheiro',name:'Patrulheiro',suffix:'do patrulheiro',tier:2,ornament:'Faixa do patrulheiro'},
  {class:'arqueiro',key:'sombras',name:'Sombras',suffix:'das sombras',tier:3},
  {class:'arqueiro',key:'real',name:'Real',suffix:['real','real','reais'],tier:4},
];

const classParts={
  guerreiro:{head:['capacete','Capacete'],body:['peitoral','Peitoral']},
  mago:{head:['chapeu','Chapéu'],body:['tunica','Túnica']},
  arqueiro:{head:['capuz','Capuz'],body:['colete','Colete']},
} as const;
const HP=0,MP=1,ATQ=2,MAG=3,DEF=4,RES=5,AGI=6,CRIT=7;
type ArmorBonus=readonly [stat:number,points:number];
const bonuses={
  guerreiro:{
    head:[[DEF,2],[HP,3]],body:[[DEF,4],[HP,6]],legs:[[DEF,3],[HP,3]],feet:[[DEF,2],[HP,2]],
    arms:[[DEF,2],[ATQ,1]],hands:[[ATQ,2],[DEF,1]],cape:[[HP,4],[DEF,1]],ornament:[[ATQ,2],[HP,3]],
  },
  mago:{
    head:[[MAG,2],[MP,4]],body:[[RES,3],[MP,6]],legs:[[RES,2],[MP,3]],feet:[[RES,1],[MP,3]],
    arms:[[RES,2],[MAG,1]],hands:[[MAG,2],[MP,2]],cape:[[RES,2],[MP,4]],ornament:[[MAG,3],[RES,1]],
  },
  arqueiro:{
    head:[[AGI,2],[CRIT,1]],body:[[DEF,2],[ATQ,2]],legs:[[AGI,2],[DEF,1]],feet:[[AGI,3],[DEF,1]],
    arms:[[ATQ,2],[DEF,1]],hands:[[ATQ,2],[CRIT,1]],cape:[[AGI,2],[DEF,1]],ornament:[[ATQ,1],[CRIT,1]],
  },
} as const satisfies Record<Class,Record<ArmorPart,readonly [ArmorBonus,ArmorBonus]>>;
const sources:readonly Readonly<Record<ArmorPart,ArmorSource>>[]=[
  {head:'merchant',body:'merchant',legs:'merchant',feet:'merchant',arms:'merchant',hands:'merchant',cape:'merchant',ornament:'merchant'},
  {head:'merchant',body:'merchant',legs:'merchant',feet:'merchant',arms:'merchant',hands:'merchant',cape:'merchant',ornament:'merchant'},
  {head:'merchant',body:'merchant',legs:'common',feet:'common',arms:'common',hands:'merchant',cape:'common',ornament:'merchant'},
  {head:'merchant',body:'elite',legs:'common',feet:'common',arms:'elite',hands:'merchant',cape:'dungeon',ornament:'elite'},
  {head:'boss',body:'dungeon',legs:'elite',feet:'elite',arms:'elite',hands:'elite',cape:'dungeon',ornament:'boss'},
];

export type ArmorDefinition={
  gear:Omit<Item,'id'|'origin'> & {class:Class;stat:number;description:string};
  cost:number;
  source:ArmorSource;
  image:string;
  setId:string;
  setName:string;
  futureSource?:{label:string;available:false};
};

function armorPiece(set:ArmorSet,part:ArmorPart):ArmorDefinition{
  const {tier,key,class:job}=set;
  const group=tiers[tier];
  const profile=parts[part];
  const masculine=part==='head'||part==='body'&&job!=='mago';
  const singular=part==='head'||part==='body'||part==='cape';
  const suffix=typeof set.suffix==='string'?set.suffix:set.suffix[masculine?0:singular?1:2];
  const [file,name]=part==='head'||part==='body'?classParts[job][part]
    :[files[part],part==='ornament'?set.ornament!:names[part]];
  const [[stat,base],[secondary,secondBase]]=bonuses[job][part];
  const secondaryBonus=Math.round(secondBase*(secondary===CRIT?group.crit:group.power));
  const cost=Math.round(group.cost*profile.weight);
  const setId=job+'-'+key;
  return {
    cost,source:sources[tier][part],setId,setName:set.name,image:job+'/'+key+'/'+file+'.png',
    futureSource:tier===4?{label:'Masmorras futuras de nível 40+',available:false}:undefined,
    gear:{
      definition:'armaduras04-'+setId+'-'+file.replaceAll('_','-'),
      name:part==='ornament'?name:name+' '+suffix,description:profile.description,slot:profile.slot,class:job,
      stat,bonus:Math.round(base*group.power),modifiers:{[secondary]:secondaryBonus},
      level:group.level,rarity:group.rarity,price:Math.floor(cost/2),
    },
  };
}

export const armorCatalog=armorSets.flatMap(set=>{
  const setParts=set.ornament?[...basicParts,...extraParts]:basicParts;
  return setParts.map(part=>armorPiece(set,part));
});
const armorsById=new Map(armorCatalog.map(definition=>[definition.gear.definition,definition]));
export const armorDefinition=(id:string)=>armorsById.get(id);

export function equippedSetCount(p:Player,setId:string){
  return p.items.filter(item=>equippedSlot(p.equipped,item)&&armorDefinition(item.legacyEquipment?.definition??item.definition)?.setId===setId).length;
}

export function armorDrops(job:Class,source:Exclude<ArmorSource,'merchant'>,level:number){
  return armorCatalog.filter(entry=>entry.source===source&&entry.gear.class===job&&
    entry.gear.level<=level&&level-entry.gear.level<=10);
}
