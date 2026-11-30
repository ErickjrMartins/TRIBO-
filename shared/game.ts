export const classes = {
  guerreiro: {name:'Guerreiro', feminine:'Guerreira', base:[150,40,20,5,15,8,8,5], growth:[18,4,3,1,3,2,1,0], weapon:'Espada', skills:['Golpe Poderoso','Corte Duplo','Impacto de Escudo']},
  arqueiro: {name:'Arqueiro', feminine:'Arqueira', base:[110,60,24,8,9,10,18,10], growth:[12,6,4,1,2,2,3,0], weapon:'Arco', skills:['Tiro Preciso','Tiro Duplo','Flecha Venenosa']},
  mago: {name:'Mago', feminine:'Maga', base:[90,120,8,28,6,18,10,5], growth:[9,15,1,5,1,3,1,0], weapon:'Cajado', skills:['Bola de Fogo','Lança de Gelo','Explosão Arcana']},
} as const;
export type Class = keyof typeof classes;
export type Point = {x:number;y:number};
export const home = {x:3,y:9};
export function terrainAt(p:Point) {
  return p.y<=2 && p.x>=4 && p.x<=7 ? 'ruins' : 'forest';
}
export const size = {x:11,y:13};
export const trees = [{x:1,y:2},{x:3,y:1},{x:1,y:6},{x:2,y:5},{x:8,y:2},{x:8,y:3},{x:9,y:6},{x:7,y:8},{x:9,y:10},{x:1,y:11},{x:6,y:11},{x:2,y:8},{x:7,y:4},{x:4,y:3}];
const same = (a:Point,b:Point) => a.x===b.x && a.y===b.y;
export const distance = (a:Point,b:Point) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export function walkable(p:Point) {
  return Number.isInteger(p.x) && Number.isInteger(p.y) && p.x>=0 && p.x<size.x && p.y>=0 && p.y<size.y && !trees.some(t=>same(t,p));
}
export function route(from:Point,to:Point):Point[] {
  if(!walkable(to)) return [];
  const queue:Point[][]=[[from]];
  const visited=new Set([from.x+','+from.y]);
  for(const path of queue){
    const p=path[path.length-1];
    if(same(p,to)) return path.slice(1);
    for(const next of [{x:p.x+1,y:p.y},{x:p.x-1,y:p.y},{x:p.x,y:p.y+1},{x:p.x,y:p.y-1}]){
      const key=next.x+','+next.y;
      if(!walkable(next)||visited.has(key)) continue;
      visited.add(key);
      queue.push([...path,next]);
    }
  }
  return [];
}
export const monsters = {
  slime:{name:'Slime',level:1,hp:40,atk:8,def:2,res:2,agi:3,xp:25,gold:10},
  goblin:{name:'Goblin',level:3,hp:80,atk:14,def:5,res:3,agi:9,xp:50,gold:20},
  wolf:{name:'Lobo',level:5,hp:120,atk:22,def:8,res:5,agi:17,xp:85,gold:35},
  guardian:{name:'Guardião do Freixo',level:10,hp:240,atk:32,def:20,res:15,agi:12,xp:200,gold:80,boss:true},
  skeleton:{name:'Esqueleto',level:8,hp:180,atk:30,def:14,res:8,agi:10,xp:130,gold:50},
} as const;
export const spawns = [
  {kind:'slime',x:5,y:8},{kind:'slime',x:4,y:6},{kind:'slime',x:6,y:9},
  {kind:'goblin',x:7,y:5},{kind:'wolf',x:3,y:3},{kind:'skeleton',x:6,y:1},{kind:'guardian',x:5,y:1},
] as const;
export const slots=['Cabeça','Peitoral','Pernas','Luvas','Botas','Arma principal','Mão secundária','Capa','Anel 1','Anel 2','Amuleto'] as const;
export type Item = {id:string;definition:string;name:string;slot:typeof slots[number];level:number;class?:Class;stat?:number;bonus:number;rarity:string;origin:string;price:number;twoHanded?:boolean};
export type Battle = {spawn:number;hp:number;poison:number};
export type Player = {name:string;class:Class;female:boolean;level:number;xp:number;gold:number;hp:number;mp:number;pos:Point;items:Item[];equipped:Partial<Record<Item['slot'],string>>;battle:Battle|null;respawn:Record<number,number>;potions:number;skillRanks?:number[]};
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
export const skillLevels=[1,5,10];
export function skill(c:Class,index:number,rank=0) {
  return {
    name:classes[c].skills[index],
    level:skillLevels[index], cost:(c==='mago'?[12,18,28]:[8,14,18])[index],
    multiplier:(c==='mago'?[1.6,1.8,2.2]:[1.5,0.9,c==='guerreiro'?1.3:1.2])[index]*(1+rank/10),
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
