import type {EquipmentLegacyOrigin} from './equipment-cutover.js';
import type {FusionReceipt} from './artifact-fusion.js';
import type {ArtifactMaterialId,ArtifactSnapshot} from './artifacts.js';
import {multiplayer} from './social.js';
import {enlarged} from './map-scale.js';
import type {Walking} from './movement.js';
import type {TutorialProgress} from './tutorial.js';
import type {ExplorationProgress} from './exploration.js';
import {combatBalance,monsterAttributes} from './combat-balance.js';
import type {EnemyCategory} from './enemy-categories.js';
import type {NpcId} from './npcs.js';
import type {MissionJournal} from './missions.js';
import {dungeonIds,dungeonInfo,type DungeonId,type DungeonKey,type DungeonRecord,type DungeonRun} from './dungeons.js';
import {challengeSpawns,challengeBalance,challengeEffects,glacialDragon,type BossMaterial,type ChallengeRecord} from './challenges.js';
import {socketBonus,upgradeNumbers,type SocketGem} from './enhancements.js';
import {battleBoosts,legacyBoosts,type BattleBoost,type Supply} from './consumables.js';
import {equippedSlot,type EquipmentSlot} from './equipment.js';
import type {Backpack} from './inventory.js';
import type {Gem} from './gems.js';
import type {BookId} from './books.js';
import {furyMageName,knowsSkill,skillsFor} from './skills.js';
import {creatureName,creatures} from './creatures.js';
import {creatureSpawns,regionalSpawns,regions,type RegionId,type RegionProgress} from './regions.js';
import {regionalMonsterSpawns,regionalRankRules,regionalSkills,regionalStatus,regionalRank,type RegionalMonsterDefinition,type RegionalRank} from './regional-monsters.js';
const furyNames={guerreiro:'Espada da Justiça',arqueiro:'Chuva Mortal',mago:furyMageName} as const;
export const classes = {
  guerreiro: {name:'Guerreiro', feminine:'Guerreira', base:[150,40,20,5,15,8,8,5], growth:[18,4,3,1,3,2,1,0], weapon:'Espada', skills:skillsFor.guerreiro.slice(0,3).map(skill=>skill.name)},
  arqueiro: {name:'Arqueiro', feminine:'Arqueira', base:[110,60,24,8,9,10,18,10], growth:[12,6,4,1,2,2,3,0], weapon:'Arco', skills:skillsFor.arqueiro.slice(0,3).map(skill=>skill.name)},
  mago: {name:'Mago', feminine:'Maga', base:[90,120,8,28,6,18,10,5], growth:[9,15,1,5,1,3,1,0], weapon:'Cajado', skills:skillsFor.mago.slice(0,3).map(skill=>skill.name)},
} as const;
export type Class = 'guerreiro'|'arqueiro'|'mago';
export type Point = {x:number;y:number};
export const home = enlarged({x:3,y:9});
export {terrainAt,route,walkable} from './world-map.js';
export const distance = (a:Point,b:Point) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export const monsters = {
  slime:{name:'Slime',level:1,hp:40,atk:8,def:2,res:2,agi:3,xp:25,gold:10},
  goblin:{name:'Goblin',level:3,hp:80,atk:14,def:5,res:3,agi:9,xp:50,gold:20},
  wolf:{name:'Lobo Branco de Duas Cabeças',level:5,hp:120,atk:22,def:8,res:5,agi:17,xp:85,gold:35},
  guardian:{name:'Guardião do Freixo',level:10,hp:240,atk:32,def:20,res:15,agi:12,xp:200,gold:80,boss:true},
  skeleton:{name:'Esqueleto',level:8,hp:180,atk:30,def:14,res:8,agi:10,xp:130,gold:50},
} as const;
export type Spawn=Point & {kind:keyof typeof monsters;elite?:boolean;region?:RegionId;index?:number;creature?:number;pack?:string;level?:number;groupSize?:number;dungeonOnly?:boolean;regional?:RegionalMonsterDefinition;challenge?:typeof glacialDragon;copyOf?:number;inside?:{id:DungeonId;room:number}};
const valleySpawns:readonly Spawn[] = [
  {kind:'slime',x:5,y:8},{kind:'slime',x:4,y:6},{kind:'slime',x:6,y:9},
  {kind:'goblin',x:7,y:5},{kind:'wolf',creature:creatures.grayWolf,x:3,y:3},{kind:'skeleton',x:6,y:1,dungeonOnly:true},{kind:'guardian',x:5,y:1},
  {kind:'wolf',creature:creatures.grayWolf,x:-7,y:8},{kind:'slime',x:-9,y:8},{kind:'goblin',x:11,y:-6,elite:true},
];
const originalSpawns:readonly Spawn[] = [
  ...valleySpawns.map(spawn=>({...spawn,...enlarged(spawn)})),
  ...regionalSpawns.map(entry=>entry.region==='gelo'&&entry.index===5?{...entry,challenge:glacialDragon}:entry),
  ...creatureSpawns,
  {kind:'goblin',creature:creatures.cockroach,level:8,...enlarged({x:6,y:1})},
  // Battle saves and respawn timestamps refer to array indices. Append only.
  ...regionalMonsterSpawns,
];
const mobileCopies:Spawn[]=originalSpawns.flatMap((spawn,id)=>spawn.kind==='guardian'||spawn.dungeonOnly?[]:[
  {...spawn,copyOf:id,pack:spawn.pack?'extra-'+spawn.pack:undefined},
]);
const worldSpawns:readonly Spawn[]=[...originalSpawns,...challengeSpawns,...mobileCopies];
const expeditionSpawns=dungeonIds.flatMap(id=>dungeonInfo(id).rooms.map(({monster},room):Spawn=>{
  const source='base' in monster?worldSpawns[monster.base]:'regional' in monster?
    worldSpawns.find(spawn=>spawn.regional?.id===monster.regional):worldSpawns.find(spawn=>spawn.challenge?.id===monster.challenge);
  if(!source) throw Error('Encontro ausente na masmorra '+id);
  return {...source,pack:undefined,groupSize:undefined,dungeonOnly:true,inside:{id,room}};
}));
export const spawns:readonly Spawn[]=[...worldSpawns,...expeditionSpawns];
export const dungeonSpawn=(run:Pick<DungeonRun,'id'|'room'>)=>
  worldSpawns.length+expeditionSpawns.findIndex(spawn=>spawn.inside?.id===run.id&&spawn.inside.room===run.room);

export function encounter(id:number,rank:RegionalRank='common',legacyDepth?:number){
  const spawn=spawns[id];
  const region=regions.find(r=>r.id===spawn.region);
  const base=monsters[spawn.kind];
  const challenge=spawn.challenge;
  const regional=spawn.regional;
  const regularBoss=Boolean(!spawn.level&&region&&spawn.index===5);
  const category:EnemyCategory=challenge?.category??(regional?rank:
    regularBoss||!region&&'boss' in base?'boss':spawn.elite||!spawn.level&&spawn.index===4?'elite':'common');
  const tier:'common'|'elite'|'boss'=category==='boss'?'boss':category==='miniboss'||category==='elite'?'elite':'common';
  const rankLevels=rank==='common'?0:rank==='rare'?1:2;
  const baseLevel=challenge?.level??(regional?regional.level+rankLevels:spawn.level??
    (region?region.level+(regularBoss?(region.id==='sombras'?25:9):[0,2,4,6,8][spawn.index!]):base.level+(spawn.elite?2:0)));
  const dungeon=spawn.inside&&dungeonInfo(spawn.inside.id);
  const level=dungeon?Math.max(baseLevel,dungeon.level-2+spawn.inside!.room):baseLevel;
  const name=challenge?.name??regional?.name??(regularBoss?region!.boss:spawn.creature?
    creatureName(spawn.creature):base.name+(spawn.elite?' de elite':''));
  const rewards=(()=>{
    if(challenge&&challenge!==glacialDragon){
      const reward=challengeBalance[challenge.category].reward;
      return {xp:(18+baseLevel*(challenge.region==='vale'?8:19))*reward,gold:(7+baseLevel*3)*reward};
    }
    if(regional){
      const rewardLevel=baseLevel+(regional.id==='crocodilo_musgo'?1:0);
      const reward=regionalRankRules[rank].reward;
      return {xp:Math.round((18+rewardLevel*19)*reward),gold:Math.round((7+rewardLevel*3)*reward)};
    }
    if(spawn.level) return {xp:18+baseLevel*(region?19:8),gold:7+baseLevel*3};
    if(region) return {xp:baseLevel*(regularBoss?48:24),gold:baseLevel*(regularBoss?12:5)};
    const reward=spawn.elite?1.35:1;
    return {xp:Math.round(base.xp*reward),gold:Math.round(base.gold*reward)};
  })();
  const attributes=monsterAttributes(level,category,{
    depth:spawn.inside?.room??legacyDepth,novice:level<=10,
    group:(spawn.groupSize??1)>1,sturdy:regional?.sturdy,
    caster:Boolean(regional?.skill&&regionalSkills[regional.skill].magic),
    agilityBonus:spawn.kind==='wolf'?2:spawn.kind==='slime'?-1:0,
  });
  const durability=regional?.id==='crocodilo_musgo'?combatBalance.durable.crocodile:
    !spawn.inside&&level===8&&spawn.creature===creatures.cockroach?combatBalance.durable.cockroach:1;
  return {name,tier,category,level,...attributes,hp:Math.round(attributes.hp*durability),...rewards};
}
// Derive the visible rank from saved state. Refreshing or leaving a battle keeps the same opponent.
export function spawnRank(p:Pick<Player,'name'|'respawn'>,id:number){
  if(!spawns[id].regional) return;
  const seed=p.name+':'+id+':'+(p.respawn[id]??0);
  let hash=2166136261;
  for(let i=0;i<seed.length;i++) hash=Math.imul(hash^seed.charCodeAt(i),16777619);
  hash=Math.imul(hash^(hash>>>16),0x85ebca6b);
  return regionalRank(((hash^(hash>>>13))>>>0)/0x100000000);
}
export function battleEncounter(unit:BattleEnemy){
  const foe=encounter(unit.spawn,unit.rank,unit.legacyDepth);
  const scale=unit.teamSize&&multiplayer.factors[unit.teamSize-1];
  if(!scale) return foe;
  return {...foe,hp:Math.round(foe.hp*scale.life),atk:Math.round(foe.atk*scale.damage),magic:Math.round(foe.magic*scale.damage)};
}
export const dropTier=(tier:ReturnType<typeof encounter>['tier'],rank?:RegionalRank)=>rank==='rare'?'elite':tier;
export {slots} from './equipment.js';
export const accuracyStat=8;
export const evasionStat=9;
export const magicSkillStat=10;
export type Boost='strength'|'defense'|keyof typeof legacyBoosts;
export {boostDuration} from './consumables.js';
export type Item = {id:string;definition:string;name:string;slot:EquipmentSlot;level:number;class?:Class;stat?:number;bonus:number;rarity:string;origin:string;price:number;twoHanded?:boolean;upgrade?:number;forgeBase?:number;socket?:SocketGem;description?:string;acquiredAt?:number;artifact?:ArtifactSnapshot;legacyEquipment?:EquipmentLegacyOrigin;fusionLocked?:true;modifiers?:Partial<Record<number,number>>};
type Periodic={turns:number;damage:number};
type TimedModifier={turns:number;ratio:number};
export type BattleEnemy={spawn:number;teamSize?:number;hp:number;poison:number;legacyDepth?:number;burn?:Periodic;bleed?:Periodic;mustRespond?:boolean;rank?:RegionalRank;actions?:number;hardened?:number;enraged?:boolean;recovering?:number;skillStep?:number;skillReady?:number;pendingSkill?:number;restorations?:number;furyTechnique?:boolean};
export type Battle=BattleEnemy & {companions?:BattleEnemy[];fury?:number;power?:TimedModifier;guard?:TimedModifier;heroPoison?:Periodic;heroChill?:number;heroCurse?:number;potionEffects?:Partial<Record<BattleBoost,TimedModifier>>};
export const battleUnits=(battle:Battle)=>[battle,...battle.companions??[]];
export function encounterParty(id:number){
  const leader=spawns[id];
  if(!leader.pack) return [id];
  return [id,...spawns.flatMap((spawn,index)=>spawn.pack===leader.pack&&index!==id?[index]:[])];
}
export type Player = {journey?:import('./journey.js').Journey;multiplayerMatch?:string;arenaRating?:number;name:string;class:Class;female:boolean;level:number;xp:number;gold:number;hp:number;mp:number;fury?:number;pos:Point;walking?:Walking;items:Item[];backpack?:Backpack;equipped:Partial<Record<Item['slot'],string>>;battle:Battle|null;respawn:Record<number,number>;spawnSites?:Record<number,Point>;challengeLog?:Record<string,ChallengeRecord>;dungeonLog?:Partial<Record<DungeonId,DungeonRecord>>;dungeonKeys?:Partial<Record<DungeonKey,number>>;expeditionTutorial?:true;bossMaterials?:Partial<Record<BossMaterial,number>>;artifactMaterials?:Partial<Record<ArtifactMaterialId,number>>;runeCoins?:number;fusionHistory?:FusionReceipt[];potions:number;consumables?:Partial<Record<Supply,number>>;manaPotions?:number;xpElixirs?:number;xpVictories?:number;boostPotions?:Partial<Record<Boost,number>>;boostExpires?:Partial<Record<Boost,number>>;skillRanks?:number[];learnedSkills?:string[];activeSkills?:string[];books?:Partial<Record<BookId,number>>;missions?:MissionJournal;npcsMet?:NpcId[];tutorial?:TutorialProgress;exploration?:ExplorationProgress;quest?:{kills:number;claimed:boolean};materials?:Partial<Record<keyof typeof monsters,number>>;gems?:Partial<Record<Gem,number>>;world?:RegionProgress;dungeon?:{stage:number;region?:RegionId;run?:DungeonRun}};
export const xpRequired = (level:number) => Math.floor(100 * Math.pow(level,1.5));
export function itemStats(item:Pick<Item,'stat'|'bonus'|'modifiers'|'upgrade'|'forgeBase'|'socket'>){
  const values={...item.modifiers};
  if(item.stat!==undefined) values[item.stat]=(values[item.stat]??0)+upgradeNumbers(item).total;
  const gem=socketBonus(item);
  if(gem) values[gem.stat]=(values[gem.stat]??0)+gem.bonus;
  return Object.entries(values).map(([index,value])=>[Number(index),value!] as const);
}
export function equipmentStats(p:Player,equipped=p.equipped){
  const c=classes[p.class];
  const effective=[...c.base.map((v,i)=>v+(p.level-1)*c.growth[i]),0,0,0];
  const counted=new Set<string>();
  for(const item of p.items){
    if(counted.has(item.id)||!equippedSlot(equipped,item)) continue;
    counted.add(item.id);
    for(const [index,bonus] of itemStats(item)) effective[index]+=bonus;
  }
  return effective;
}
export function stats(p:Player,now=Date.now()) {
  const effective=equipmentStats(p);
  for(const key of ['critical','arcane'] as const){
    if((p.boostExpires?.[key]??0)<=now) continue;
    const boost=legacyBoosts[key];
    effective[boost.stat]+=boost.bonus;
  }
  const battle=p.battle;
  if(battle?.heroCurse){
    effective[2]*=challengeEffects.curseRatio;
    effective[3]*=challengeEffects.curseRatio;
  }
  if(battle?.heroChill) effective[6]*=regionalStatus.chill.agility;
  for(const key of ['strength','defense','magic'] as const){
    const potion=battle?.potionEffects?.[key]?.ratio??0;
    const technique=key==='strength'?battle?.power?.ratio??0:0;
    effective[battleBoosts[key]]*=1+Math.max(potion,technique);
  }
  return effective;
}
export function combatProfile(level:number,agility:number,critical:number,accuracy=0,evasion=0){
  return {accuracy:95+Math.min(7,(level-1)*.17)+agility*.035+accuracy,
    evasion:Math.min(12,agility*.055)+evasion,critical:Math.min(combatBalance.criticalCap,Math.max(0,critical+(level-1)*.42))};
}
export const playerCombat=(p:Player,a=stats(p))=>combatProfile(p.level,a[6],a[7],a[accuracyStat],a[evasionStat]);
export function championStats(p:Player,equipped=p.equipped){
  const values=equipmentStats(p,equipped);
  values[7]=Number(playerCombat(p,values).critical.toFixed(2));
  return values;
}
export const enemyCombat=(foe:ReturnType<typeof encounter>)=>combatProfile(foe.level,foe.agi,foe.tier==='boss'?8:4);
export function strikeChances(source:ReturnType<typeof combatProfile>,target:ReturnType<typeof combatProfile>){
  return {hit:Math.max(65,Math.min(99,source.accuracy-target.evasion)),critical:source.critical};
}
export function damage(power:number, multiplier:number, mitigation:number, roll:number, critical=false, guard=false) {
  let value=Math.max(1,Math.round(power*multiplier*(100/(100+mitigation))*(0.9+roll*0.2)));
  if(critical) value=Math.round(value*combatBalance.criticalMultiplier);
  return guard?Math.max(1,Math.round(value*combatBalance.defendMultiplier)):value;
}
export function encounterDifficulty(p:Player,enemies:readonly ReturnType<typeof encounter>[]){
  const a=stats(p);
  const magical=p.class==='mago';
  const effort=enemies.reduce((sum,foe)=>sum+foe.hp/Math.max(1,damage(a[magical?3:2],1.35,magical?foe.res:foe.def,.5)),0);
  const pressure=enemies.reduce((sum,foe)=>sum+Math.max(damage(foe.atk,1,a[4],.5),damage(foe.magic,1,a[5],.5)*.85),0)/a[0];
  const gap=Math.max(...enemies.map(foe=>foe.level))-p.level;
  const score=Math.max(gap*.68,effort*.42+pressure*4-2.25);
  if(score>=8.6) return 'Muito perigoso';
  if(score>=5) return 'Perigoso';
  if(score>=3.2) return 'Difícil';
  if(score>=1.5) return 'Desafiador';
  if(score>=-.45&&effort>=2.6) return 'Normal';
  return effort>=1.65?'Fácil':'Muito fácil';
}
export const maxFury=100;
export function furyCharge(p:Pick<Player,'fury'|'battle'>){
  const value=p.fury??p.battle?.fury??0;
  return Number.isFinite(value)?Math.min(maxFury,Math.max(0,value)):0;
}
export function migrateFury(p:Player){
  p.fury=furyCharge(p);
  if(p.battle) delete p.battle.fury;
}
export const furyPerAttack=25;
export const furyBurn={chance:.35,turns:3,magicRatio:.05} as const;
export const isFuryAction=(c:Class,action:unknown,index:unknown)=>
  action==='special'||c==='mago'&&action==='skill'&&index===2;
export function special(c:Class,rank=0){
  return {name:furyNames[c],multiplier:combatBalance.furyMultiplier*(1+rank/10),area:true};
}
export {skillLevels} from './skills.js';
export function skill(c:Class,index:number,rank=0) {
  const value=skillsFor[c][index];
  return {...value,multiplier:value.multiplier*(1+rank/10)};
}

export const maxSkillRank=3;
export function skillPoints(p:Player){
  return 1+Math.floor(p.level/5)-(p.skillRanks??[]).reduce((total,rank)=>total+rank,0);
}

export function skillUpgradeRequirement(p:Player,index:number){
  const value=skillsFor[p.class][index];
  if(!value) return 'Habilidade inválida.';
  if(p.level<value.level) return 'Nível '+value.level+' necessário';
  if(!knowsSkill(p,value)) return 'Aprenda a habilidade primeiro';
  if((p.skillRanks?.[index]??0)>=maxSkillRank) return 'Grau máximo';
  if(index>0&&!p.skillRanks?.[0]) return 'Aprimore '+skillsFor[p.class][0].name+' primeiro';
  if(skillPoints(p)<1) return 'Sem pontos disponíveis';
  return '';
}
