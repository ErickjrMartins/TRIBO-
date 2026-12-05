import type {Item} from './game.js';
import type {Rarity} from './rarity.js';

const HP=0,MP=1,ATQ=2,MAG=3,DEF=4,RES=5,AGI=6,CRIT=7;
export const accessoryDropChance={common:.08,elite:.14,boss:.20,dungeon:.30} as const;
type AccessorySource='merchant'|keyof typeof accessoryDropChance;
type AccessorySlot='Anel 1'|'Amuleto';
type Bonus=readonly [attribute:number,amount:number];
type AccessorySpec=readonly [
  file:string,name:string,level:number,rarity:Rarity,cost:number,primary:Bonus,source?:AccessorySource,secondary?:Bonus,
];

const rings:readonly AccessorySpec[]=[
  ['ferro','Anel de ferro',1,'Comum',24,[DEF,3]],
  ['bronze','Anel de bronze',5,'Incomum',62,[HP,12]],
  ['prata','Anel de prata',10,'Incomum',118,[RES,8]],
  ['ouro','Anel de ouro',20,'Raro',315,[ATQ,12]],
  ['platina','Anel de platina',40,'Épico',1370,[DEF,17],'elite',[RES,13]],
  ['rubi','Anel de rubi',10,'Raro',145,[ATQ,7]],
  ['safira','Anel de safira',10,'Raro',145,[MAG,8]],
  ['esmeralda','Anel de esmeralda',10,'Raro',145,[AGI,6]],
  ['ametista','Anel de ametista',15,'Raro',220,[RES,12],'common'],
  ['topazio','Anel de topázio',15,'Raro',245,[CRIT,4],'common'],
  ['diamante','Anel de diamante',25,'Épico',620,[DEF,19],'elite'],
  ['onix','Anel de ônix',25,'Épico',620,[HP,42],'elite'],
  ['dragao','Anel do dragão',50,'Lendário',3500,[ATQ,27],'boss',[CRIT,7]],
  ['lunar','Anel lunar',35,'Épico',1090,[MP,36],'elite',[MAG,13]],
  ['solar','Anel solar',40,'Épico',1480,[HP,51],'boss',[DEF,13]],
];
const amulets:readonly AccessorySpec[]=[
  ['colar_osso','Colar de osso',1,'Comum',28,[HP,7]],
  ['amuleto_bronze','Amuleto de bronze',5,'Incomum',72,[DEF,5]],
  ['colar_vitalidade','Colar da vitalidade',10,'Raro',155,[HP,20]],
  ['colar_guerreiro','Colar do guerreiro',15,'Raro',223,[ATQ,11]],
  ['safira','Amuleto de safira',10,'Incomum',142,[MP,22]],
  ['esmeralda','Amuleto de esmeralda',10,'Raro',145,[AGI,7]],
  ['rubi','Amuleto de rubi',15,'Raro',230,[ATQ,12],'common'],
  ['arcano','Amuleto arcano',20,'Raro',334,[MAG,15]],
  ['relampago','Amuleto do relâmpago',25,'Épico',625,[AGI,12],'elite',[CRIT,4]],
  ['diamante','Amuleto de diamante',30,'Épico',810,[DEF,22],'elite'],
  ['onix','Amuleto de ônix',30,'Épico',810,[RES,22],'elite'],
  ['solar','Amuleto solar',40,'Épico',1540,[HP,53],'boss',[DEF,15]],
  ['lunar','Amuleto lunar',40,'Épico',1580,[MP,47],'dungeon',[MAG,19]],
  ['colar_dragao','Colar do dragão',45,'Lendário',2450,[ATQ,22],'dungeon',[RES,17]],
  ['guardiao','Amuleto do Guardião',50,'Lendário',3600,[DEF,26],'boss',[RES,22]],
];

export type AccessoryDefinition={
  kind:'accessory';
  gear:Omit<Item,'id'|'origin'> & {slot:AccessorySlot;stat:number;description:string;rarity:Rarity};
  cost:number;
  source:AccessorySource;
  image:string;
};
function accessory(slot:AccessorySlot,[file,name,level,rarity,cost,[stat,bonus],source='merchant',secondary]:AccessorySpec):AccessoryDefinition{
  const ring=slot==='Anel 1';
  const category=ring?'aneis':'amuletos';
  const description=ring?'Pode ser usado em qualquer um dos dois espaços de anel.':
    'Acessório de pescoço que ocupa o espaço Amuleto.';
  return {
    kind:'accessory',cost,source,image:category+'/'+file+'.png',
    gear:{definition:'acessorios05-'+category+'-'+file.replaceAll('_','-'),name,description,level,rarity,slot,stat,bonus,
      modifiers:secondary?{[secondary[0]]:secondary[1]}:undefined,price:Math.floor(cost/2)},
  };
}

export const accessoryCatalog=[
  ...rings.map(spec=>accessory('Anel 1',spec)),
  ...amulets.map(spec=>accessory('Amuleto',spec)),
];

export function accessoryDrops(source:Exclude<AccessorySource,'merchant'>,level:number){
  return accessoryCatalog.filter(({gear,source:origin})=>origin===source&&gear.level<=level&&
    (level-gear.level<=10||level>=70&&gear.level>=45));
}
