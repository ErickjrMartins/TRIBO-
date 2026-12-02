import {creatureName,creatureSpawns} from './creatures.js';
import {regionalSpawns,regions,type RegionId,type RegionProgress} from './regions.js';
export const classes = {
  guerreiro: {name:'Guerreiro', feminine:'Guerreira', base:[150,40,20,5,15,8,8,5], growth:[18,4,3,1,3,2,1,0], weapon:'Espada', skills:['Golpe Poderoso','Corte Duplo','Impacto de Escudo']},
  arqueiro: {name:'Arqueiro', feminine:'Arqueira', base:[110,60,24,8,9,10,18,10], growth:[12,6,4,1,2,2,3,0], weapon:'Arco', skills:['Tiro Preciso','Tiro Duplo','Flecha Venenosa']},
  mago: {name:'Mago', feminine:'Maga', base:[90,120,8,28,6,18,10,5], growth:[9,15,1,5,1,3,1,0], weapon:'Cajado', skills:['Bola de Fogo','Lança de Gelo','Explosão Arcana']},
} as const;
export type Class = keyof typeof classes;
export type Point = {x:number;y:number};
export const home = {x:3,y:9};
export {terrainAt,route,walkable} from './world-map.js';
export const distance = (a:Point,b:Point) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export const monsters = {
  slime:{name:'Slime',level:1,hp:40,atk:8,def:2,res:2,agi:3,xp:25,gold:10},
  goblin:{name:'Goblin',level:3,hp:80,atk:14,def:5,res:3,agi:9,xp:50,gold:20},
  wolf:{name:'Lobo',level:5,hp:120,atk:22,def:8,res:5,agi:17,xp:85,gold:35},
  guardian:{name:'Guardião do Freixo',level:10,hp:240,atk:32,def:20,res:15,agi:12,xp:200,gold:80,boss:true},
  skeleton:{name:'Esqueleto',level:8,hp:180,atk:30,def:14,res:8,agi:10,xp:130,gold:50},
} as const;
export const spawns:ReadonlyArray<Point & {kind:keyof typeof monsters;elite?:boolean;region?:RegionId;index?:number;creature?:number;pack?:string;level?:number;groupSize?:number}> = [
  {kind:'slime',x:5,y:8},{kind:'slime',x:4,y:6},{kind:'slime',x:6,y:9},
  {kind:'goblin',x:7,y:5},{kind:'wolf',x:3,y:3},{kind:'skeleton',x:6,y:1},{kind:'guardian',x:5,y:1},
  {kind:'wolf',x:-5,y:8},{kind:'slime',x:-9,y:8},{kind:'goblin',x:11,y:-6,elite:true},
  ...regionalSpawns,
  ...creatureSpawns,
];
export function encounter(id:number){
  const spawn=spawns[id];
  const region=regions.find(r=>r.id===spawn.region);
  const base=monsters[spawn.kind];
  if(spawn.creature&&spawn.level){
    const level=spawn.level;
    const crowd=spawn.groupSize??1;
    return {name:creatureName(spawn.creature),tier:'common' as const,level,
      hp:Math.round(((region?85:28)+level*(region?8:7))*(crowd>1?.65:1)),
      atk:Math.round((region?region.power+12*(level-region.level):8+level*2)*(crowd>1?.68:1)),
      def:3+level,res:3+level,agi:4+Math.floor(level*.7),xp:18+level*(spawn.region?19:8),gold:7+level*3};
  }
  if(region){
    const index=spawn.index!;
    const boss=index===5;
    const level=region.level+(boss?region.level===50?10:9:[0,2,4,6,8][index]);
    return {name:boss?region.boss:region.enemies[index],tier:boss?'boss' as const:index===4?'elite' as const:'common' as const,
      level,hp:boss?160+level*17:100+level*8,
      atk:region.power+(boss?Math.max(84,Math.round(region.power*.22)):(level-region.level)*8),
      def:8+level,res:8+level,agi:5+Math.floor(level*.7),
      xp:level*(boss?48:24),gold:level*(boss?12:5)};
  }
  if(!spawn.elite) return {...base,tier:'boss' in base?'boss' as const:'common' as const};
  return {...base,name:base.name+' de elite',tier:'elite' as const,level:base.level+2,
    hp:Math.round(base.hp*1.35),atk:Math.round(base.atk*1.25),xp:Math.round(base.xp*1.35),gold:Math.round(base.gold*1.35)};
}
export const slots=['Cabeça','Peitoral','Pernas','Luvas','Botas','Arma principal','Mão secundária','Capa','Anel 1','Anel 2','Amuleto'] as const;
export type Item = {id:string;definition:string;name:string;slot:typeof slots[number];level:number;class?:Class;stat?:number;bonus:number;rarity:string;origin:string;price:number;twoHanded?:boolean;upgrade?:number};
export type BattleEnemy={spawn:number;hp:number;poison:number};
export type Battle=BattleEnemy & {companions?:BattleEnemy[];fury?:number};
export const battleUnits=(battle:Battle)=>[battle,...battle.companions??[]];
export function encounterParty(id:number){
  const leader=spawns[id];
  if(!leader.pack) return [id];
  return [id,...spawns.flatMap((spawn,index)=>spawn.pack===leader.pack&&index!==id?[index]:[])];
}
export type Player = {name:string;class:Class;female:boolean;level:number;xp:number;gold:number;hp:number;mp:number;pos:Point;items:Item[];equipped:Partial<Record<Item['slot'],string>>;battle:Battle|null;respawn:Record<number,number>;potions:number;manaPotions?:number;xpElixirs?:number;xpVictories?:number;skillRanks?:number[];quest?:{kills:number;claimed:boolean};materials?:Partial<Record<keyof typeof monsters,number>>;world?:RegionProgress;dungeon?:{stage:number;region?:RegionId}};
export const xpRequired = (level:number) => Math.floor(100 * Math.pow(level,1.5));
export function stats(p:Player) {
  const c=classes[p.class];
  const effective=c.base.map((v,i)=>v+(p.level-1)*c.growth[i]);
  for(const item of p.items){
    if(item.stat!==undefined && p.equipped[item.slot]===item.id) effective[item.stat]+=item.bonus;
  }
  return effective;
}
export function damage(power:number, multiplier:number, mitigation:number, roll:number, critical=false, guard=false) {
  let value=Math.max(1,Math.round(power*multiplier*(100/(100+mitigation))*(0.9+roll*0.2)));
  if(critical) value=Math.round(value*1.5);
  return guard?Math.max(1,Math.round(value/2)):value;
}
export const maxFury=100;
export const furyPerAttack=25;
export function special(c:Class,rank=0){
  const names={mago:'Explosão Arcana',guerreiro:'Ruptura Titânica',arqueiro:'Flecha do Eclipse'};
  return {name:names[c],multiplier:4.5*(1+rank/10),area:c==='mago'};
}
export const skillLevels=[1,5,10];
export function skill(c:Class,index:number,rank=0) {
  if(c==='mago'&&index===2) return {...special(c,rank),level:skillLevels[index],cost:0,hits:1};
  return {
    name:classes[c].skills[index],
    level:skillLevels[index], cost:(c==='mago'?[12,18]:[8,14,18])[index],
    multiplier:(c==='mago'?[1.6,1.8]:[1.5,0.9,c==='guerreiro'?1.3:1.2])[index]*(1+rank/10),
    hits:c!=='mago'&&index===1?2:1,
  };
}

export const maxSkillRank=3;
export function skillPoints(p:Player){
  return 1+Math.floor(p.level/5)-(p.skillRanks??[]).reduce((total,rank)=>total+rank,0);
}

export function skillUpgradeRequirement(p:Player,index:number){
  if(p.level<skillLevels[index]) return 'Nível '+skillLevels[index]+' necessário';
  if((p.skillRanks?.[index]??0)>=maxSkillRank) return 'Grau máximo';
  if(index>0&&!p.skillRanks?.[0]) return 'Aprimore '+classes[p.class].skills[0]+' primeiro';
  if(skillPoints(p)<1) return 'Sem pontos disponíveis';
  return '';
}
