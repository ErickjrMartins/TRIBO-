import type {Class,Player} from './game.js';
import type {Rarity} from './rarity.js';
import {knowsSkill,skillDefinition,skillsFor} from './skills.js';

export type BookId=`book:${string}`;
type Source='common'|'elite'|'boss'|'dungeon';
export const bookSources={
  merchant:{name:'Mercador',available:true},common:{name:'Monstros comuns',available:true},
  elite:{name:'Elites',available:true},boss:{name:'Chefões',available:true},
  dungeon:{name:'Conclusão de masmorra',available:true},quest:{name:'Expedições regionais',available:true},
  master:{name:'Mestre das Habilidades',available:false},
} as const;
const tiers=[
  {rarity:'Incomum',cost:240,sources:['merchant','common']},
  {rarity:'Raro',cost:420,sources:['merchant','elite','quest'],quest:20},
  {rarity:'Raro',cost:650,sources:['merchant','elite','quest'],quest:30},
  {rarity:'Épico',cost:1250,sources:['boss','dungeon','quest'],quest:40},
  {rarity:'Lendário',cost:2600,sources:['boss','dungeon','quest'],quest:50},
] as const;
export const bookChances={common:.10,elite:.22,boss:.30,dungeon:.52} as const;

const titles:Record<Class,readonly string[]>={
  guerreiro:['do Golpe Giratório','do Ataque Sangrento','da Fúria do Guerreiro','da Postura Defensiva','do Golpe Devastador'],
  mago:['do Raio Elétrico','do Meteoro','do Escudo Mágico','da Drenagem de Vida','da Tempestade de Gelo',
    'da Chuva de Meteoros','da Nevasca','da Tempestade Elétrica','da Ira de Thor'],
  arqueiro:['da Flecha Flamejante','da Flecha Congelante','da Chuva de Flechas','do Tiro Perfurante','do Disparo Fatal'],
};
export type SkillBook={
  id:BookId;name:string;description:string;skillId:string;rarity:Rarity;cost?:number;price?:number;
  sources:readonly (keyof typeof bookSources)[];questRegionLevel?:number;image:string;
  category:'books';
};
export const books:readonly SkillBook[]=Object.values(skillsFor).flatMap(classSkills=>
  classSkills.filter(skill=>skill.mode==='book').map((skill,index)=>{
    const tier=tiers[index] as typeof tiers[number]|undefined;
    return {
      id:`book:${skill.id}`,name:'Livro '+titles[skill.role][index],skillId:skill.id,category:'books',
      description:'Ensina uma habilidade permanentemente e consome uma unidade.',
      rarity:tier?.rarity??'Raro',
      ...(tier?{cost:tier.cost,price:Math.floor(tier.cost/2),sources:[...tier.sources,'master'] as const,
        questRegionLevel:'quest' in tier?tier.quest:undefined}:{sources:[]}),
      image:skill.icon.replace('/','/livro_'),
    };
  }),
);
const byId=new Map(books.map(book=>[book.id,book]));
export const bookDefinition=(id:unknown)=>typeof id==='string'?byId.get(id as BookId):undefined;
export const bookSkill=(book:SkillBook)=>skillDefinition(book.skillId)!;
export const bookForSkill=(id:string)=>bookDefinition('book:'+id);

export function learnRestriction(p:Player,book:SkillBook){
  const skill=bookSkill(book);
  if(p.battle) return 'Termine a batalha primeiro.';
  if(p.class!==skill.role) return 'Livro incompatível com a classe.';
  if(knowsSkill(p,skill)) return 'Você já aprendeu esta habilidade.';
  if(p.level<skill.level) return 'Nível '+skill.level+' necessário.';
  return '';
}

export function questBook(role:Class,regionLevel:number){
  return books.find(book=>bookSkill(book).role===role&&book.questRegionLevel===regionLevel);
}
export function bookDrop(role:Class,tier:Exclude<Source,'dungeon'>,level:number,dungeonComplete:boolean,random:()=>number){
  const source=dungeonComplete?'dungeon':tier;
  const candidates=books.filter(book=>{
    const skill=bookSkill(book);
    return skill.role===role&&book.sources.includes(source)&&skill.level<=level&&
      (level-skill.level<=14||level>=70&&skill.level===45);
  });
  if(!candidates.length||random()>=bookChances[source]) return;
  return candidates[Math.floor(random()*candidates.length)];
}
