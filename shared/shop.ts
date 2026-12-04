import {accuracyStat,boosts,evasionStat,magicSkillStat,type Item,type Player} from './game.js';
import {catalogDefinition,equipmentCatalog} from './catalog.js';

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
const legendaryStaff=(definition:string,name:string,magic:number,skillPower:number,cost:number)=>{
  const product=staff(definition,name,50,magic,'Lendário',cost);
  return {...product,gear:{...product.gear,modifiers:{[magicSkillStat]:skillPower}}};
};
export const legendaryStaffs=[
  legendaryStaff('staff-glacial','Cajado Ornado de Cristal Gélido',105,16,8500),
  legendaryStaff('staff-lunar','Cajado Dourado do Cristal Lunar',120,20,10500),
  legendaryStaff('staff-silver','Cajado Mágico Azul e Prateado',140,25,12500),
  legendaryStaff('staff-mystic','Cajado Místico de Cristal Roxo',165,32,15000),
] as const;
export const staffStyle=(p:Player)=>[...staffs,...legendaryStaffs].find(({gear})=>
  p.items.some(item=>item.id===p.equipped['Arma principal']&&item.definition===gear.definition))?.gear.definition;
export const staffColors:Record<string,string>={'staff-red':'#e64c46','staff-yellow':'#ebd642','staff-ice':'#48a4f2','staff-gold':'#f2a93b','staff-aurora':'#d6f3ff'};
export const supplies={
  health:{name:'Poção de vida',cost:12,description:'Recupera até 40 PV.'},
  mana:{name:'Poção de mana',cost:16,description:'Recupera até 35 MP.'},
  strength:{...boosts.strength,description:'+30 ATQ por 3 minutos.'},
  defense:{...boosts.defense,description:'+35 DEF por 3 minutos.'},
  critical:{...boosts.critical,description:'+12 pontos percentuais de crítico por 3 minutos.'},
  arcane:{...boosts.arcane,description:'+20% de dano com habilidades mágicas e Explosão Arcana por 3 minutos.'},
  experience:{name:'Elixir de experiência',cost:40,description:'Garante +25% de XP nas próximas cinco vitórias.'},
} as const;
export type Supply=keyof typeof supplies;
const equipment=(definition:string,name:string,slot:Item['slot'],level:number,stat:number,bonus:number,cost:number,rarity:string,modifiers?:Item['modifiers'])=>({
  cost,gear:{definition,name,slot,level,stat,bonus,rarity,modifiers,price:Math.floor(cost/2)} as Gear,
});
export const shopGear=[
  ...staffs,
  ...legendaryStaffs,
  equipment('robe-traveler','Veste do Viajante','Capa',1,5,5,28,'Incomum'),
  equipment('armor-iron','Armadura de Ferro','Peitoral',5,4,11,62,'Raro'),
  equipment('gloves-runic','Luvas Rúnicas','Luvas',5,3,8,58,'Raro'),
  equipment('ring-guard','Anel da Guarda','Anel 1',1,4,5,32,'Incomum'),
  equipment('ring-wisdom','Anel da Sabedoria','Anel 2',8,3,10,88,'Raro'),
  equipment('boots-traveler','Botas de Caminhada','Botas',1,6,4,26,'Comum'),
  equipment('ring-falcon','Anel do Falcão','Anel 1',12,7,8,180,'Raro'),
  equipment('bracers-scout','Braçadeiras do Batedor','Braços',3,4,3,55,'Incomum',{6:2}),
  equipment('gloves-iron','Luvas de Punho de Ferro','Luvas',10,2,16,155,'Raro',{[accuracyStat]:4}),
  equipment('boots-wind','Botas do Vento','Botas',18,evasionStat,7,260,'Épico',{6:8}),
  equipment('ring-precision','Anel de Precisão','Anel 2',22,accuracyStat,7,370,'Épico'),
  equipment('hood-arcane','Capuz Arcano','Cabeça',8,5,8,73,'Raro'),
  ...equipmentCatalog.filter(entry=>entry.source==='merchant'),
] as const;

export function purchaseGearRestriction(p:Player,gear:Gear){
  if(gear.class&&p.class!==gear.class) return 'Equipamento incompatível com a classe.';
  if(catalogDefinition(gear.definition)&&p.level<gear.level) return 'Disponível para compra no nível '+gear.level+'.';
  return '';
}
