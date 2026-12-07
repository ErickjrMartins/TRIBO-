import {combatBalance} from './combat-balance.js';
import type {Class,Player} from './game.js';

export const furyMageName='Ira dos Deuses';
export const maxActiveSkills=4;
export const advancedPeriodicRatio=.05;
export const guardDuration=2;
export type TechniqueEffect=
  | {kind:'burn'|'bleed';turns:number}
  | {kind:'stun'|'freeze';chance:number}
  | {kind:'power'|'guard';ratio:number;turns:number}
  | {kind:'drain'|'pierce'|'critical';ratio:number};
type SkillMode='basic'|'book'|'fury';
export type SkillDefinition={
  id:string;role:Class;index:number;mode:SkillMode;name:string;description:string;
  level:number;cost:number;multiplier:number;hits:number;icon:string;effect?:TechniqueEffect;
};
type Spec=readonly [file:string,name:string,description:string,cost:number,multiplier:number,hits?:number,effect?:TechniqueEffect];
export const skillLevels=[1,5,10,15,20,25,35,45] as const;
const entries:Record<Class,readonly Spec[]>={
  guerreiro:[
    ['golpe_poderoso','Golpe Poderoso','Golpe físico reforçado.',8,1.5],
    ['corte_duplo','Corte Duplo','Dois cortes rápidos.',14,.9,2],
    ['impacto_escudo','Impacto de Escudo','Exige escudo. Tem 20% de chance de atordoar.',18,1.3],
    ['golpe_giratorio','Golpe Giratório','Corte giratório de alto dano físico.',20,1.8],
    ['ataque_sangrento','Ataque Sangrento','Corte que causa sangramento por três turnos.',22,1.4,1,{kind:'bleed',turns:3}],
    ['furia_guerreiro','Fúria do Guerreiro','Aumenta o ataque físico em 25% por três turnos.',25,0,0,{kind:'power',ratio:.25,turns:3}],
    ['postura_defensiva','Postura Defensiva','Reduz o dano recebido em 30% por dois turnos.',25,0,0,{kind:'guard',ratio:.30,turns:guardDuration}],
    ['golpe_devastador','Golpe Devastador','Golpe com dano físico de 2,5 vezes o ataque.',35,2.5],
  ],
  arqueiro:[
    ['tiro_preciso','Tiro Preciso','Disparo físico reforçado.',8,1.5],
    ['tiro_duplo','Tiro Duplo','Dois disparos rápidos.',14,.9,2],
    ['flecha_venenosa','Flecha Venenosa','Aplica veneno por três turnos.',18,1.2],
    ['flecha_flamejante','Flecha Flamejante','Disparo que causa queimadura por três turnos.',20,1.5,1,{kind:'burn',turns:3}],
    ['flecha_congelante','Flecha Congelante','Disparo com 25% de chance de congelar por uma ação.',22,1.6,1,{kind:'freeze',chance:.25}],
    ['chuva_flechas','Chuva de Flechas','Três disparos contra o alvo selecionado.',25,.65,3],
    ['tiro_perfurante','Tiro Perfurante','Ignora 30% da defesa física do alvo.',30,1.8,1,{kind:'pierce',ratio:.30}],
    ['disparo_fatal','Disparo Fatal','Acrescenta 20 pontos percentuais de chance de crítico ao disparo.',35,2.3,1,{kind:'critical',ratio:20}],
  ],
  mago:[
    ['bola_fogo','Bola de Fogo','Projétil de fogo que causa dano mágico.',12,1.6],
    ['lanca_gelo','Lança de Gelo','Projétil de gelo que causa dano mágico.',18,1.8],
    ['explosao_arcana',furyMageName,'Usa o orbe de Fúria cheia e atinge todos os inimigos vivos.',0,combatBalance.furyMultiplier],
    ['raio_eletrico','Raio Elétrico','Raio mágico com 20% de chance de atordoar.',30,1.9,1,{kind:'stun',chance:.20}],
    ['meteoro','Meteoro','Dano mágico e queimadura no alvo por três turnos.',35,2.2,1,{kind:'burn',turns:3}],
    ['escudo_magico','Escudo Mágico','Absorve 50% do dano recebido por dois turnos.',30,0,0,{kind:'guard',ratio:.50,turns:guardDuration}],
    ['drenagem_vida','Drenagem de Vida','Recupera 30% do dano efetivamente causado como vida.',40,1.5,1,{kind:'drain',ratio:.30}],
    ['tempestade_gelo','Tempestade de Gelo','Dano mágico com 25% de chance de congelar por uma ação.',50,2.5,1,{kind:'freeze',chance:.25}],
  ],
};
const classSkills=(role:Class)=>entries[role].map(([file,name,description,cost,multiplier,hits=1,effect],index):SkillDefinition=>({
    id:role+':'+file,role,index,mode:index>=3?'book':role==='mago'&&index===2?'fury':'basic',
    name,description,level:skillLevels[index],cost,multiplier,hits,effect,icon:role+'/'+file+'.png',
  }));
export const skillsFor={guerreiro:classSkills('guerreiro'),arqueiro:classSkills('arqueiro'),mago:classSkills('mago')};
const byId=new Map(Object.values(skillsFor).flat().map(definition=>[definition.id,definition]));
export const skillDefinition=(id:unknown)=>typeof id==='string'?byId.get(id):undefined;

export function knowsSkill(p:Player,s:SkillDefinition){
  if(s.role!==p.class) return false;
  if(s.mode!=='book') return p.level>=s.level;
  return (p.learnedSkills??[]).includes(s.id)||(p.skillRanks?.[s.index]??0)>0;
}

export function activeSkills(p:Player){
  const skills=p.activeSkills===undefined?skillsFor[p.class].filter(skill=>skill.mode==='basic'):
    [...new Set(p.activeSkills)].flatMap(id=>skillDefinition(id)??[]);
  return skills.filter(skill=>skill.mode!=='fury'&&p.level>=skill.level&&knowsSkill(p,skill)).slice(0,maxActiveSkills);
}

export function migrateLearnedSkills(p:Player){
  const earlier=skillsFor[p.class].filter(skill=>skill.mode==='book'&&(p.skillRanks?.[skill.index]??0)>0);
  if(earlier.length) p.learnedSkills=[...new Set([...p.learnedSkills??[],...earlier.map(skill=>skill.id)])];
}
