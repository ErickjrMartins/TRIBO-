import type {Item,Player} from './game.js';

type Gear=Omit<Item,'id'|'origin'>;
const staff=(definition:string,name:string,level:number,bonus:number,rarity:string,cost:number)=>({
  cost,gear:{definition,name,level,bonus,rarity,slot:'Arma principal',class:'mago',stat:3,price:Math.floor(cost/2)} as Gear,
});
export const staffs=[
  staff('staff-red','Cajado da Brasa',1,8,'Incomum',34),
  staff('staff-yellow','Cajado do Relâmpago',5,14,'Raro',65),
  staff('staff-ice','Cajado do Gelo',10,23,'Raro',115),
  staff('staff-gold','Cajado Dourado',20,36,'Épico',210),
  staff('staff-aurora','Cajado da Aurora Glacial',35,58,'Lendário',450),
] as const;
export const staffStyle=(p:Player)=>staffs.find(({gear})=>p.items.some(i=>i.id===p.equipped['Arma principal']&&i.definition===gear.definition))?.gear.definition;
export const staffColors:Record<string,string>={'staff-red':'#e64c46','staff-yellow':'#ebd642','staff-ice':'#48a4f2','staff-gold':'#f2a93b','staff-aurora':'#d6f3ff'};
export const supplies={
  health:{name:'Poção de vida',cost:12,description:'Recupera até 40 PV.'},
  mana:{name:'Poção de mana',cost:16,description:'Recupera até 35 MP.'},
  experience:{name:'Elixir de experiência',cost:40,description:'Garante +25% de XP nas próximas cinco vitórias.'},
} as const;
export type Supply=keyof typeof supplies;
const equipment=(definition:string,name:string,slot:Item['slot'],level:number,stat:number,bonus:number,cost:number,rarity:string)=>({
  cost,gear:{definition,name,slot,level,stat,bonus,rarity,price:Math.floor(cost/2)} as Gear,
});
export const shopGear=[
  ...staffs,
  equipment('robe-traveler','Veste do Viajante','Capa',1,5,5,28,'Incomum'),
  equipment('armor-iron','Armadura de Ferro','Peitoral',5,4,11,62,'Raro'),
  equipment('gloves-runic','Luvas Rúnicas','Luvas',5,3,8,58,'Raro'),
  equipment('ring-guard','Anel da Guarda','Anel 1',1,4,5,32,'Incomum'),
  equipment('ring-wisdom','Anel da Sabedoria','Anel 2',8,3,10,88,'Raro'),
  equipment('boots-traveler','Botas de Caminhada','Botas',1,6,4,26,'Comum'),
  equipment('hood-arcane','Capuz Arcano','Cabeça',8,5,8,73,'Raro'),
] as const;
