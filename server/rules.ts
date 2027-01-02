import {multiplayer} from '../shared/social.js';
import {economy,victoryPayout} from '../shared/economy.js';
import {enlarged,fromMapV3} from '../shared/map-scale.js';
import {freixoWater} from '../shared/world-map.js';
import {encounterAvailable,inRange,nearEncounter} from '../shared/movement.js';
import {portalRequirement,portalStates,syncPortals} from '../shared/portals.js';
import {recordTutorialAction,tutorialAction,tutorialPrevious} from './tutorial.js';
import {debitIngredients,explorationAction,isGatherAction,recordExplorationRoute} from './exploration.js';
import {gatheringForgeRecipes} from '../shared/exploration.js';
import {combatBalance,mageAreaResistance} from '../shared/combat-balance.js';
import {enemyTechniqueSound,regionalTechniqueSound} from '../shared/combat-feedback.js';
import {isNpcId,npcDefinition,type TradeStock} from '../shared/npcs.js';
import {storyProgress} from '../shared/story.js';
import {applyMissionAction,recordMissionEvents,recordMissionRoute} from './missions.js';
import {journeyAction,recordJourneyVictory,updateAchievements} from './journey.js';
import {syncMissionDay,type MissionEvent} from '../shared/missions.js';
import {enemyCategory} from '../shared/enemy-categories.js';
import {closeExpedition,expeditionAction,expeditionSummary,finishExpedition,type ExpeditionResult} from './expeditions.js';
import {dungeonInfo,dungeonKeys,dungeonRoom,expeditionBalance,roomPoints} from '../shared/dungeons.js';
import {challengeBalance,challengeEffects,legacyBossKey} from '../shared/challenges.js';
import {relocateEncounter} from '../shared/spawn-locations.js';
import {challengeMove,enrageBoss,restoreBoss} from './challenge-combat.js';
import {challengeEquipment} from './challenge-loot.js';
import {standardArtifactBonus} from './artifact-drops.js';
import {equivalentArtifact} from '../shared/equipment-cutover.js';
import {fuseArtifacts,fusionEnabled,parseFusionRequest} from './artifact-fusion.js';
import {fusionBossRewards,fusionLight,type FusionReceipt} from '../shared/artifact-fusion.js';
import {regionalRankRules,regionalStatus,regionalSkills,type RegionalRank} from '../shared/regional-monsters.js';
import {isSocketGem,itemName,socketPrice,upgradeLevel,upgradeNumbers} from '../shared/enhancements.js';
import {forgePlan,socketRestriction,upgradeRestriction} from '../shared/forge.js';
import {atEquipmentTrader,atForge,innAt,innCost} from '../shared/services.js';
import {useSupply} from './consumables.js';
import {creatures} from '../shared/creatures.js';
import {poisonBite,purchaseSupplyRestriction,smallHealthDropChance,supplyDrop,supplyId,supplyKey,type Supply} from '../shared/consumables.js';
import {equippedSlot,equipmentAfterSwap,equipRestriction,isActiveEquipmentSlot} from '../shared/equipment.js';
import {atMerchant,canAddToBag,canSwapEquipment,equipmentKey,isFavorite,nextBagTier,recoveryKey,stackDefinition,stackQuantity,type RecoveryEntry,type StackId} from '../shared/inventory.js';
import {creditItem,debitStack,deliverReward,inventoryState} from './inventory.js';
import {gearResale,legendaryStaffs,purchaseGearRestriction,shopGearProduct,supplies} from '../shared/shop.js';
import {weaponCatalog,weaponDrops} from '../shared/weapons.js';
import {armorDropChance,armorDrops} from '../shared/armors.js';
import {accessoryDropChance,accessoryDrops} from '../shared/accessories.js';
import {gemDrop} from '../shared/gems.js';
import {bookDefinition,bookDrop,bookSkill,learnRestriction,questBook} from '../shared/books.js';
import {activeSkills,advancedPeriodicRatio,knowsSkill,maxActiveSkills,skillDefinition,skillsFor} from '../shared/skills.js';
import {rarities,rarityRank,regionalRarity,standardRarityRank} from '../shared/rarity.js';
import { randomUUID } from 'node:crypto';
import {battleEncounter,dungeonSpawn,battleUnits,dropTier,spawnRank, enemyCombat, playerCombat, strikeChances, magicSkillStat, encounterParty, classes, damage, distance, encounter, furyBurn, furyCharge, furyPerAttack, home, isFuryAction, maxFury, migrateFury, route, walkable, skill, skillUpgradeRequirement, special, spawns, stats, xpRequired, type BattleEnemy, type Class, type Item, type Player} from '../shared/game.js';

import {dungeonReward,dungeonStages,landmarks,materials,quest,questStatus,type AreaCast,type Reward,type TurnFeedback} from '../shared/adventure.js';

import {arrival,isExpansion,recommendedRange,migrateWorldPosition,worldMapVersion,regionAt,regionalDungeon,regions,spot,worldPortal} from '../shared/regions.js';

export function insist(condition:unknown,message:string): asserts condition {
  if(!condition) throw new Error(message);
}

export function newPlayer(name:string,c:Class,female:boolean):Player {
  const weapon:Item={id:randomUUID(),definition:c+'-iniciante',name:classes[c].weapon+' de aprendiz',slot:'Arma principal',level:1,class:c,stat:c==='mago'?3:2,bonus:2,rarity:'Comum',origin:'Inicial',price:0,twoHanded:c==='arqueiro'};
  const items=[weapon];
  const equipped:Player['equipped']={'Arma principal':weapon.id};
  if(c==='guerreiro'){
    const shield:Item={id:randomUUID(),definition:'escudo-inicial',name:'Escudo de madeira',slot:'Mão secundária',class:c,level:1,stat:4,bonus:2,rarity:'Comum',origin:'Inicial',price:0};
    items.push(shield);
    equipped[shield.slot]=shield.id;
  }
  const player:Player={name,class:c,female,level:1,xp:0,gold:0,fury:0,hp:classes[c].base[0],mp:classes[c].base[1],pos:{...home},items,equipped,battle:null,respawn:{},potions:3,world:{mapVersion:worldMapVersion}};
  inventoryState(player);
  return player;
}

export function migratePlayerMap(p:Player){
  const world=p.world??={};
  if(world.mapVersion===worldMapVersion) return;
  const expand=world.mapVersion===3?fromMapV3:world.mapVersion===2?enlarged:migrateWorldPosition;
  const safe=(point:Player['pos'])=>{
    const region=regionAt(point);
    if(walkable(point)) return point;
    for(let radius=1;radius<=6;radius++) for(let dx=-radius;dx<=radius;dx++){
      const dy=radius-Math.abs(dx);
      for(const offset of dy?[dy,-dy]:[0]){
        const candidate={x:point.x+dx,y:point.y+offset};
        if(regionAt(candidate)===region&&walkable(candidate)) return candidate;
      }
    }
    return region?arrival(region):{...home};
  };
  p.pos=safe(expand(p.pos));
  if(p.dungeon?.run) p.dungeon.run.returnPoint=safe(expand(p.dungeon.run.returnPoint));
  if(p.spawnSites){
    for(const [id,site] of Object.entries(p.spawnSites)){
      const next=expand(site);
      if(walkable(next)&&!freixoWater(next.x,next.y)) p.spawnSites[Number(id)]=next;
      else delete p.spawnSites[Number(id)];
    }
  }
  delete p.walking;
  world.mapVersion=worldMapVersion;
}

export function gainXp(p:Player,amount:number) {
  const previous=p.level;
  p.xp+=amount;
  while(p.level<50 && p.xp>=xpRequired(p.level)){
    p.xp-=xpRequired(p.level++);
  }
  if(p.level===50) p.xp=0;
  if(p.level>previous) [p.hp,p.mp]=stats(p);
  return p.level-previous;
}

export function loot(c:Class,spawn:number,random:()=>number,rank?:RegionalRank,world=false):Item|undefined{
  const item=rollEquipment(c,spawn,random,rank,world);
  return item&&equivalentArtifact(item);
}

function rollEquipment(c:Class,spawn:number,random:()=>number,rank?:RegionalRank,world=false):Item|undefined {
  const definition=spawns[spawn];
  const source=definition.kind;
  const region=regions.find(r=>r.id===definition.region);
  const monster=encounter(spawn,rank);
  if(definition.challenge&&world) return challengeEquipment(c,monster.level,definition.challenge.category,monster.name,random);
  if(definition.regional){
    const category=rank??'common';
    if(random()>=regionalRankRules[category].equipment) return;
    const advanced=category==='common'?[]:weaponDrops(c,'elite',monster.level);
    const standard=weaponCatalog.filter(({gear,source})=>source==='merchant'&&gear.class===c&&
      gear.level<=monster.level&&rarityRank(gear.rarity)<=(category==='common'?2:3));
    const topLevel=standard.reduce((level,entry)=>Math.max(level,entry.gear.level),1);
    const floor=Math.min(topLevel,monster.level-12);
    const catalog=advanced.length?advanced:standard.filter(entry=>entry.gear.level>=floor);
    if(!catalog.length) return;
    return {...catalog[Math.floor(random()*catalog.length)].gear,id:randomUUID(),origin:monster.name};
  }
  if(monster.tier!=='boss'&&random()>=economy.drops.equipment) return;
  if(monster.tier==='boss'&&monster.level>=economy.drops.legendaryStaffMinimum&&random()<economy.drops.legendaryStaff){
    const index=Math.floor(random()*legendaryStaffs.length);
    return {...legendaryStaffs[index].gear,id:randomUUID(),origin:monster.name};
  }
  const catalog=weaponDrops(c,monster.tier,monster.level);
  const catalogRoll=catalog.length?random():1;
  if(catalogRoll<economy.drops.catalog){
    const {gear}=catalog[Math.floor(random()*catalog.length)];
    const nextRarity=rarities[rarityRank(gear.rarity)+1];
    if(catalogRoll<economy.drops.catalogUpgrade&&nextRarity){
      return {...gear,id:randomUUID(),origin:monster.name,rarity:nextRarity,bonus:gear.bonus+2};
    }
    return {...gear,id:randomUUID(),origin:monster.name};
  }
  if(region){
    const rarity=regionalRarity(random(),monster.tier==='boss');
    const weapon=monster.tier==='boss'||definition.index===0||definition.index===2;
    return {id:randomUUID(),definition:region.id+'-'+(weapon?c:'armadura'),name:weapon?classes[c].weapon+' · '+region.name:'Armadura · '+region.name,
      slot:weapon?'Arma principal':'Peitoral',level:region.level,class:weapon?c:undefined,stat:weapon?c==='mago'?3:2:4,
      bonus:Math.floor(region.level*.9)+rarityRank(rarity)*3,rarity,origin:monster.name,price:region.level*4,twoHanded:weapon&&c==='arqueiro'};
  }
  const rarity=rarities;
  const itemRank=standardRarityRank(random());
  if(source==='guardian'){
    return {id:randomUUID(),definition:'guardian-weapon-'+c,name:classes[c].weapon+' do Guardião',slot:'Arma principal',class:c,level:10,stat:c==='mago'?3:2,bonus:10+itemRank,rarity:rarity[itemRank],origin:encounter(spawn).name,price:30+5*itemRank,twoHanded:c==='arqueiro'};
  }
  if(source==='slime'||source==='skeleton'){
    return {id:randomUUID(),definition:source+'-weapon-'+c,name:classes[c].weapon+(source==='slime'?' do Bosque':' das Ruínas'),slot:'Arma principal',class:c,level:source==='slime'?1:8,stat:c==='mago'?3:2,bonus:6+itemRank,rarity:rarity[itemRank],origin:encounter(spawn).name,price:10+5*itemRank,twoHanded:c==='arqueiro'};
  }
  return {id:randomUUID(),definition:source+'-armor',name:source==='wolf'?'Capa de peles':'Colete do batedor',slot:source==='wolf'?'Capa':'Peitoral',level:source==='wolf'?3:1,stat:4,bonus:4+itemRank,rarity:rarity[itemRank],origin:encounter(spawn).name,price:12+5*itemRank};
}

type BonusLootSource=keyof typeof accessoryDropChance;
function bonusEquipmentLoot(
  spawn:number,random:()=>number,dungeonComplete:boolean,
  findDrops:(source:BonusLootSource,level:number)=>readonly {gear:Omit<Item,'id'|'origin'>}[],
  chances:Readonly<Record<BonusLootSource,number>>,rank?:RegionalRank,
):Item|undefined{
  const monster=encounter(spawn,rank);
  const dungeonPool=dungeonComplete?findDrops('dungeon',monster.level):[];
  let source:BonusLootSource=dungeonPool.length?'dungeon':dropTier(monster.tier,rank);
  let candidates=dungeonPool.length?dungeonPool:findDrops(source,monster.level);
  if(rank&&source==='elite'&&!candidates.length){
    source='common';
    candidates=findDrops(source,monster.level);
  }
  const bonus=rank==='rare'?1.12:rank==='elite'?1.28:1;
  if(!candidates.length||random()>=chances[source]*bonus) return;
  const {gear}=candidates[Math.floor(random()*candidates.length)];
  return equivalentArtifact({...gear,id:randomUUID(),origin:dungeonPool.length?'Masmorra · '+monster.name:monster.name});
}

export const armorLoot=(c:Class,spawn:number,random:()=>number,dungeonComplete=false,rank?:RegionalRank)=>
  bonusEquipmentLoot(spawn,random,dungeonComplete,(source,level)=>armorDrops(c,source,level),armorDropChance,rank);
export const accessoryLoot=(spawn:number,random:()=>number,dungeonComplete=false,rank?:RegionalRank)=>
  bonusEquipmentLoot(spawn,random,dungeonComplete,accessoryDrops,accessoryDropChance,rank);

function rollStrike(
  power:number,multiplier:number,mitigation:number,chances:ReturnType<typeof strikeChances>,random:()=>number,guard=false,
):Pick<TurnFeedback,'kind'|'amount'|'critical'>{
  if(random()*100>=chances.hit) return {kind:'miss',amount:0};
  const factor=random();
  const critical=random()*100<chances.critical;
  return {kind:'hit',amount:damage(power,multiplier,mitigation,factor,critical,guard),critical};
}

type SharedCombat={settle?:boolean;opponent?:{player:Player;guarding:boolean}};
export function apply(p:Player,input:Record<string,unknown>,random=Math.random,now=Date.now(),walked?:Player['pos'][],shared?:SharedCombat){
  syncPortals(p);
  const previous=tutorialPrevious(p,now);
  const result=applyAction(p,input,random,now,walked,shared);
  const unlocked=syncPortals(p);
  for(const region of unlocked) result.events.push('Nova viagem rápida desbloqueada · '+region.name+'!');
  recordTutorialAction(p,input,previous,result);
  if(!shared?.opponent) updateAchievements(p,now,result.events);
  if(p.exploration?.pending&&!isGatherAction(input.action)&&!String(input.action).startsWith('tutorial')) delete p.exploration.pending;
  return result;
}

function applyAction(p:Player,input:Record<string,unknown>,random:()=>number,now:number,walked?:Player['pos'][],shared?:SharedCombat) {
  const result:ExpeditionResult & {outcome:string;feedback:TurnFeedback[];reward?:Reward;fusion?:FusionReceipt;bossEnraged?:true;areaCast?:AreaCast;context?:'dungeon'}={path:[],events:[],outcome:'',feedback:[]};
  if(tutorialAction(p,input,now,result)||journeyAction(p,input,now,result.events)) return result;
  if(p.missions) syncMissionDay(p,now);
  if(input.action==='fuseArtifacts'){
    result.fusion=fuseArtifacts(p,parseFusionRequest(input),now);
    result.events.push(result.fusion.output.name+' criado pela Alquimista Elara.');
    return result;
  }
  if(input.action==='protectArtifact'){
    insist(!p.battle&&!p.multiplayerMatch,'Termine a batalha primeiro.');
    const item=p.items.find(entry=>entry.id===input.id);
    insist(item?.artifact&&typeof input.protect==='boolean','Artefato inválido.');
    if(input.protect) item.fusionLocked=true;
    else delete item.fusionLocked;
    result.events.push(input.protect?'Artefato protegido contra fusão.':'Proteção contra fusão removida.');
    return result;
  }
  const region=regionAt(p.pos);
  const near=(point:Player['pos'])=>distance(p.pos,point)<=1;
  if(input.action==='travel'){
    insist(!p.battle&&!p.dungeon&&near(region?spot(region,'portal'):worldPortal),'Aproxime-se de um portal de viagem.');
    if(input.region==='vale') p.pos={...worldPortal};
    else{
      const gate=portalStates(p).find(state=>state.region.id===input.region);
      insist(gate,'Região desconhecida.');
      const destination=gate.region;
      if(gate.requiredBoss) throw Error(portalRequirement(gate.requiredBoss,destination.name));
      p.pos=arrival(destination);
      const recommendation=isExpansion(destination)?' · Nível recomendado '+recommendedRange(destination):'';
      result.events.push('Você chegou a '+destination.name+recommendation+'.');
    }
    recordMissionRoute(p,[p.pos],now,result.events);
    recordExplorationRoute(p,[p.pos],now,result);
    return result;
  }
  const overflow:RecoveryEntry[]=[];
  const expedition=p.dungeon?.run;
  const award=(entry:RecoveryEntry)=>{
    if(expedition){
      const name=entry.kind==='equipment'?entry.item.name:stackDefinition(entry.id)!.name;
      expedition.loot[name]=(expedition.loot[name]??0)+(entry.kind==='stack'?entry.quantity:1);
    }
    if(deliverReward(p,entry,now)) return true;
    overflow.push(entry);
    if(overflow.length===1) result.events.push('Mochila cheia. Recompensas guardadas na caixa de recuperação.');
    return false;
  };
  if(explorationAction(p,input,now,random,result,award)) return result;
  if(input.action==='npcTalk'){
    insist(isNpcId(input.id)&&!p.battle&&!p.dungeon&&near(npcDefinition(input.id).position),'Aproxime-se do personagem para conversar.');
    const met=p.npcsMet??=[];
    if(!met.includes(input.id)) met.push(input.id);
    return result;
  }
  const chapter=input.action==='missionClaim'?storyProgress(p).findIndex(entry=>entry.state==='current'):-1;
  if(applyMissionAction(p,input,now,result.events,award)){
    const progressed=chapter>=0?storyProgress(p)[chapter]:undefined;
    if(progressed?.state==='complete') result.events.push('Capítulo concluído · '+progressed.title);
    return result;
  }
  if(expeditionAction(p,input,now,random,result,award,walked)) return result;
  const awardSupply=(key:Supply)=>{
    const stored=award({kind:'stack',id:supplyId(key),quantity:1});
    result.events.push('Recompensa · '+supplies[key].name+(stored?'':' · Na caixa de recuperação')+'.');
  };
  if(input.action==='expandBag'||input.action==='favoriteItem'||input.action==='claimRecovery'){
    insist(!p.battle,'Termine a batalha primeiro.');
    const bag=inventoryState(p);
    if(input.action==='expandBag'){
      const next=nextBagTier(p);
      insist(next,'A mochila já alcançou a capacidade máxima.');
      insist(p.gold>=next.cost,'Ouro insuficiente.');
      p.gold-=next.cost;
      bag.tier++;
      result.events.push('Mochila ampliada para '+next.capacity+' espaços.');
    }else if(input.action==='favoriteItem'){
      const id=input.id;
      const stack=stackDefinition(id);
      insist(typeof input.favorite==='boolean'&&typeof id==='string'&&
        (p.items.some(item=>equipmentKey(item)===id)||Boolean(stack&&stackQuantity(p,stack)>0)),'Item inválido.');
      bag.favorites=bag.favorites.filter(key=>key!==id);
      if(input.favorite) bag.favorites.push(id);
      result.events.push(input.favorite?'Item favoritado.':'Favorito removido.');
    }else{
      const index=bag.recovery.findIndex(entry=>recoveryKey(entry)===input.id);
      const entry=bag.recovery[index];
      insist(entry,'Recompensa indisponível.');
      insist(canAddToBag(p,entry.kind==='stack'?stackDefinition(entry.id):undefined),'Mochila cheia. Libere um espaço para recolher.');
      creditItem(p,entry,now);
      bag.recovery.splice(index,1);
      result.events.push('Recompensa recolhida.');
    }
    return result;
  }
  const regionalAction=input.action;
  if(regionalAction==='collectRegion'||regionalAction==='openChest'||regionalAction==='openSecret'||regionalAction==='regionQuest'||regionalAction==='regionClaim'){
    insist(region&&!isExpansion(region)&&!p.battle&&!p.dungeon,'Serviço regional indisponível.');
    const service={collectRegion:'collect',openChest:'chest',openSecret:'secret',regionQuest:'quest',regionClaim:'quest'} as const;
    insist(near(spot(region,service[regionalAction])),'Aproxime-se para interagir.');
    const world=p.world??={};
    const resources=world.resources??={};
    if(regionalAction==='collectRegion'){
      const cooldowns=world.gathered??={};
      insist((cooldowns[region.id]??0)<=now,'O recurso ainda está se regenerando.');
      cooldowns[region.id]=now+30_000;
      award({kind:'stack',id:`region:${region.id}`,quantity:1});
      result.events.push('+1 '+region.material);
      recordMissionEvents(p,[{kind:'gather',region:region.id}],now,result.events);
    }else if(regionalAction==='openChest'||regionalAction==='openSecret'){
      const key=region.id+'-'+regionalAction;
      const chests=world.chests??=[];
      insist(!chests.includes(key),'Recompensa já coletada.');
      chests.push(key);
      p.gold+=region.level*6;
      award({kind:'stack',id:`region:${region.id}`,quantity:3});
      result.events.push('+'+region.level*6+' ouro · +3 '+region.material);
      if(regionalAction==='openChest'){
        const supply=supplyDrop('chest',region.level,random);
        if(supply) awardSupply(supply);
      }
    }else if(regionalAction==='regionQuest'||regionalAction==='regionClaim'){
      const quests=world.quests??={};
      if(regionalAction==='regionQuest'){
        insist(!quests[region.id],'Expedição já aceita.');
        quests[region.id]={kills:0,claimed:false};
        result.events.push('Expedição aceita.');
      }else{
        const quest=quests[region.id];
        insist(quest&&quest.kills>=3&&!quest.claimed,'Expedição ainda indisponível para entrega.');
        quest.claimed=true;
        p.gold+=region.level*economy.quest.regionalGoldPerLevel;
gainXp(p,region.level*40);

        result.events.push('Expedição concluída.');
        const book=questBook(p.class,region.level);
        if(book){
          const stored=award({kind:'stack',id:book.id,quantity:1});
          result.events.push(book.name+(stored?' recebido.':' guardado na caixa de recuperação.'));
        }
        const supply=supplyDrop('quest',region.level,random);
        if(supply) awardSupply(supply);
      }
    }
    return result;
  }
  if(input.action==='move'){
    insist(!p.battle&&!p.dungeon,'Termine o combate ou saia da masmorra primeiro.');
    insist(typeof input.x==='number'&&typeof input.y==='number','Destino inválido.');
    result.path=walked??route(p.pos,{x:input.x,y:input.y});
    insist(result.path.length,'Escolha um destino livre.');
    p.pos=result.path[result.path.length-1];
    recordMissionRoute(p,result.path,now,result.events);
    recordExplorationRoute(p,result.path,now,result);
    const entered=regionAt(p.pos);
    if(entered&&entered!==region) result.events.push(entered.name+' · Nível recomendado '+recommendedRange(entered)+'.');
    return result;
  }
  if(input.action==='acceptQuest'||input.action==='claimQuest'){
    insist(!p.battle&&!p.dungeon&&distance(p.pos,landmarks.ranger)<=1,'Aproxime-se de Lia para falar com ela.');
    if(input.action==='acceptQuest'){
      insist(!p.quest,'Missão já aceita.');
      p.quest={kills:0,claimed:false};
      result.events.push('Missão aceita.');
    }else{
      insist(p.quest&&questStatus(p)==='ready','A missão ainda não está pronta para entrega.');
      p.quest.claimed=true;
      p.gold+=quest.gold;
      award({kind:'stack',id:'supply:health',quantity:quest.potions});
const levels=gainXp(p,quest.xp);

      result.events.push('Missão concluída. +'+quest.xp+' XP · +'+quest.gold+' ouro · +'+quest.potions+' poções.');
      if(levels) result.events.push('Você chegou ao nível '+p.level+'!');
    }
    return result;
  }
  if(input.action==='leaveDungeon'){
    insist(p.dungeon&&!p.battle,'Nenhuma etapa entre combates.');
    delete p.dungeon;
    result.events.push('Você saiu da cripta.');
    return result;
  }
  if(input.action==='forge'||input.action==='socketGem'){
    insist(atForge(p),'Aproxime-se do ferreiro fora de combate e de masmorras.');
    const item=p.items.find(entry=>entry.id===input.id);
    insist(item,'Equipamento não encontrado.');
    if(input.action==='forge'){
      const step=upgradeLevel(item);
      const plan=forgePlan(item);
      const material=plan&&stackDefinition(plan.material);
      insist(input.method===undefined||input.method==='gathering','Receita inválida.');
      if(input.method==='gathering'){
        insist(plan,'Este equipamento não aceita mais aprimoramentos.');
        insist(p.gold>=plan.gold,'Ouro insuficiente.');
        insist(input.step===step,'O aprimoramento mudou. Consulte a ficha do item.');
        debitIngredients(p,gatheringForgeRecipes[step]);
      }else{
        const reason=upgradeRestriction(p,item,material);
        insist(!reason,reason);
        insist(input.step===step,'O aprimoramento mudou. Consulte a ficha do item.');
        debitStack(p,material!,plan!.count);
      }
      p.gold-=plan!.gold;
      item.forgeBase=upgradeNumbers(item).base;
      item.upgrade=step+1;
      result.events.push(itemName(item)+' aprimorado.');
      recordMissionEvents(p,[{kind:'visitForge',region:region?.id??'vale'},{kind:'forge',region:region?.id??'vale'}],now,result.events);
    }else{
      const key=input.gem;
      insist(isSocketGem(key),'Pedra inválida.');
      const reason=socketRestriction(p,item,key);
      insist(!reason,reason);
      const previous=item.socket;
      if(previous) insist(input.confirm===true,'Confirme a substituição da pedra.');
      const next=stackDefinition('gem:'+key)!;
      debitStack(p,next,1);
      if(previous) creditItem(p,{kind:'stack',id:`gem:${previous}`,quantity:1},now);
      p.gold-=socketPrice;
      item.socket=key;
      p.hp=Math.min(p.hp,stats(p,now)[0]);
      result.events.push(next.name+' · '+itemName(item));
    }
    return result;
  }
  if(input.action==='buyPotion'||input.action==='purchase'||input.action==='sell'||input.action==='sellMaterial'||input.action==='sellBook'||input.action==='sellSupply'){
    const gearPurchase=input.action==='purchase'&&Boolean(shopGearProduct(input.id));
    const equipmentTrade=gearPurchase||input.action==='sell';
    const stock:TradeStock=input.action==='sellBook'?'books':input.action==='sellMaterial'?'materials':
      input.action==='sellSupply'||input.action==='buyPotion'?'supplies':bookDefinition(input.id)?'books':
      supplyKey(input.id)?'supplies':'materials';
    insist(equipmentTrade?atEquipmentTrader(p):atMerchant(p,stock),'Aproxime-se da loja ou do comerciante apropriado.');
    if(input.action==='purchase'||input.action==='buyPotion'){
      const id=input.action==='buyPotion'?'health':input.id;
      insist(typeof id==='string','Produto inválido.');
      const book=bookDefinition(id);
      const key=supplyKey(id);
      if(book){
        insist(book.cost!==undefined&&book.sources.includes('merchant'),'Livro indisponível nesta loja.');
        insist(bookSkill(book).role===p.class,'Livro incompatível com a classe.');
        insist(p.gold>=book.cost,'Ouro insuficiente.');
        insist(canAddToBag(p,stackDefinition(book.id)),'Mochila cheia.');
        p.gold-=book.cost;
        creditItem(p,{kind:'stack',id:book.id,quantity:1},now);
        result.events.push(book.name+' comprado.');
      }else if(key){
        const product=supplies[key];
        const quantity=input.quantity===undefined?1:input.quantity;
        insist(typeof quantity==='number'&&Number.isSafeInteger(quantity)&&quantity>0,'Quantidade inválida.');
        const restriction=purchaseSupplyRestriction(p,key);
        insist(!restriction,restriction);
        const total=product.cost*quantity;
        insist(Number.isSafeInteger(total)&&p.gold>=total,'Ouro insuficiente.');
        const stack=stackDefinition(supplyId(key))!;
        insist(canAddToBag(p,stack),'Mochila cheia.');
        insist(Number.isSafeInteger(stackQuantity(p,stack)+quantity),'Quantidade inválida.');
        p.gold-=total;
        creditItem(p,{kind:'stack',id:stack.id,quantity},now);
        result.events.push('Compra concluída · '+product.name+' ×'+quantity+'.');
      }else{
        const product=shopGearProduct(id);
        insist(product,'Produto inválido.');
        const restriction=purchaseGearRestriction(p,product.gear);
        insist(!restriction,restriction);
        insist(p.gold>=product.cost,'Ouro insuficiente.');
        insist(canAddToBag(p),'Mochila cheia.');
        p.gold-=product.cost;
        creditItem(p,{kind:'equipment',item:{...product.gear,id:randomUUID(),origin:'Loja'}},now);
        result.events.push(product.gear.name+' comprado.');
      }
    }else if(input.action==='sellMaterial'||input.action==='sellBook'||input.action==='sellSupply'){
      const stack=stackDefinition(input.id);
      const quantity=input.quantity;
      const unitPrice=input.action==='sellSupply'?(stack?.kind==='supply'?supplies[stack.key].price:0):
        input.action==='sellBook'?(stack?.kind==='book'?stack.book.price:0):stack?.upgrade?.price;
      insist(stack&&unitPrice&&typeof quantity==='number'&&Number.isSafeInteger(quantity)&&quantity>0,
        'Item ou quantidade inválida.');
      const owned=stackQuantity(p,stack);
      insist(quantity<=owned,'Quantidade insuficiente na mochila.');
      insist(!isFavorite(p,stack.id),'Remova o favorito antes de vender.');
      const gold=quantity*unitPrice;
      insist(Number.isSafeInteger(p.gold+gold),'Valor de venda inválido.');
      debitStack(p,stack,quantity);
      p.gold+=gold;
      result.events.push(stack.name+' ×'+quantity+' vendido por '+gold+' ouro.');
    }else{
      const item=p.items.find(i=>i.id===input.id);
      const price=item&&gearResale(item);
      insist(item&&price&&!equippedSlot(p.equipped,item),'O item precisa estar na mochila e ter valor de venda.');
      insist(!isFavorite(p,equipmentKey(item)),'Remova o favorito antes de vender.');
      insist(Number.isSafeInteger(p.gold+price),'Valor de venda inválido.');
      p.items=p.items.filter(i=>i.id!==item.id);
      p.gold+=price;
      result.events.push(item.name+' vendido por '+price+' ouro.');
    }
    return result;
  }
  if(input.action==='unequip'){
    insist(!p.battle,'Termine a batalha primeiro.');
    const item=p.items.find(i=>i.id===input.id);
    const slot=item&&equippedSlot(p.equipped,item);
    insist(item&&slot,'Esse item não está equipado.');
    insist(canAddToBag(p),'Mochila cheia. Libere um espaço antes de desequipar.');
    delete p.equipped[slot];
    const [hp,mp]=stats(p,now);
    p.hp=Math.min(p.hp,hp);
    p.mp=Math.min(p.mp,mp);
    result.events.push(item.name+' desequipado.');
    return result;
  }
  if(input.action==='rest'){
    insist(!p.battle&&!p.dungeon,'Termine a batalha ou saia da masmorra primeiro.');
    insist(near(innAt(p.pos)),'Aproxime-se da hospedaria.');
    const price=innCost(p);
    p.gold-=price;
    [p.hp,p.mp]=stats(p,now);
    result.events.push(price?'HP e MP restaurados por '+price+' ouro.':'HP e MP restaurados.');
    const site=region?.id??'vale';
    recordMissionEvents(p,[{kind:'visitInn',region:site},{kind:'rest',region:site}],now,result.events);
    return result;
  }
  if(input.action==='equip'){
    insist(!p.battle,'Termine a batalha primeiro.');
    const item=p.items.find(i=>i.id===input.id);
    insist(item,'Equipamento incompatível.');
    const slot=input.slot===undefined?item.slot:input.slot;
    insist(isActiveEquipmentSlot(slot),'Espaço de equipamento inválido.');
    const restriction=equipRestriction(p,item,slot);
    insist(!restriction,restriction);
    const equipped=equipmentAfterSwap(p,item,slot);
    insist(canSwapEquipment(p,equipped),'Mochila cheia. Libere espaço para a troca.');
    p.equipped=equipped;
    const [hp,mp]=stats(p,now);
    p.hp=Math.min(p.hp,hp);
    p.mp=Math.min(p.mp,mp);
    result.events.push(item.name+' equipado.');
    return result;
  }
  if(input.action==='upgradeSkill'){
    insist(!p.battle,'Termine a batalha primeiro.');
    const index=input.skill;
    insist(typeof index==='number'&&Number.isInteger(index)&&index>=0&&index<skillsFor[p.class].length,'Habilidade inválida.');
    const requirement=skillUpgradeRequirement(p,index);
    insist(!requirement,requirement);
    const ranks=p.skillRanks??=[0,0,0];
    while(ranks.length<=index) ranks.push(0);
    ranks[index]=(ranks[index]??0)+1;
    result.events.push(skillsFor[p.class][index].name+' aprimorada.');
    return result;
  }
  if(input.action==='learnSkill'){
    const stack=stackDefinition(input.id);
    insist(stack?.kind==='book','Livro inválido.');
    const quantity=stackQuantity(p,stack);
    insist(quantity>0,'Você precisa ter o livro na mochila.');
    const requirement=learnRestriction(p,stack.book);
    insist(!requirement,requirement);
    (p.learnedSkills??=[]).push(stack.book.skillId);
    debitStack(p,stack,1);
    result.events.push(bookSkill(stack.book).name+' aprendida permanentemente!');
    return result;
  }
  if(input.action==='setActiveSkill'){
    insist(!p.battle,'Termine a batalha primeiro.');
    const definition=skillDefinition(input.id);
    insist(definition&&definition.mode!=='fury'&&typeof input.active==='boolean'&&
      p.level>=definition.level&&knowsSkill(p,definition),'Habilidade indisponível para seleção.');
    const ids=activeSkills(p).map(skill=>skill.id);
    if(input.active&&!ids.includes(definition.id)){
      insist(ids.length<maxActiveSkills,'Escolha até quatro habilidades ativas.');
      ids.push(definition.id);
    }
    p.activeSkills=input.active?ids:ids.filter(id=>id!==definition.id);
    result.events.push(definition.name+(input.active?' selecionada.':' removida da seleção.'));
    return result;
  }
  const requestSupply=input.action==='useSupply'||input.action==='potion'||input.action==='manaPotion'||
    input.action==='drinkBoost'||input.action==='drinkXp';
  const usedSupply:Supply|undefined=!requestSupply?undefined:input.action==='potion'?'health':input.action==='manaPotion'?'mana':
    input.action==='drinkXp'?'experience':supplyKey(input.action==='drinkBoost'?input.boost:input.supply);
  if(requestSupply) insist(usedSupply,'Consumível inválido.');
  if(requestSupply&&usedSupply&&!p.battle){
    useSupply(p,usedSupply,input.confirm,now,result);
    return result;
  }
  let a=stats(p,now);
  const defeat=()=>{
    if(expedition){
      closeExpedition(p,expedition,now);
      result.events.push('A tentativa terminou. Você poderá voltar em 5 minutos.');
    }else{
      p.pos=p.dungeon?(region?spot(region,'dungeon'):{x:landmarks.dungeon.x,y:landmarks.dungeon.y}):region?arrival(region):{...home};
      delete p.dungeon;
    }
    p.hp=Math.ceil(a[0]/2);
    p.mp=Math.ceil(a[1]/2);
    migrateFury(p);
    p.battle=null;
    result.outcome='Derrota';
  };
  const enemyTurn=(guard=false,opening=false,stunned?:ReadonlyMap<number,string>)=>{
    const battle=p.battle!;
    let finalContact:TurnFeedback|undefined;
    for(const unit of battleUnits(battle)){
      const m=battleEncounter(unit);
      if(!unit.hp||opening&&m.agi<=a[6]) continue;
      if(stunned?.has(unit.spawn)){
        if(m.tier==='boss') unit.mustRespond=true;
        continue;
      }
      delete unit.mustRespond;
      const entry=spawns[unit.spawn];
      const warned=unit.pendingSkill!==undefined;
      const move=challengeMove(unit,result.events,opening);
      if(move===null) continue;
      const healFoe=(amount:number)=>{
        if(!amount) return;
        result.events.push(m.name+' recuperou '+amount+' HP.');
        result.feedback.push({target:'foe',enemy:unit.spawn,kind:'heal',amount,phase:'response'});
      };
      if(move?.kind==='guard'){
        unit.hardened=challengeEffects.persistentTurns;
        result.events.push(m.name+' usou '+move.name+' e aumentou a proteção.');
        result.feedback.push({target:'foe',enemy:unit.spawn,kind:'status',amount:0,phase:'response',statuses:['guard']});
        continue;
      }
      if(move?.kind==='heal'){
        result.events.push(m.name+' usou '+move.name+'.');
        healFoe(restoreBoss(unit,challengeEffects.healRatio));
        continue;
      }
      const skillId=entry.regional?.skill;
      const rule=regionalRankRules[unit.rank??'common'];
      const actions=skillId&&!opening?(unit.actions=(unit.actions??0)+1):0;
      const technique=skillId&&actions>0&&actions%rule.skillInterval===0?regionalSkills[skillId]:undefined;
      if(technique&&skillId==='harden'){
        unit.hardened=regionalStatus.harden.turns;
        result.events.push(m.name+' usou '+technique.name+' e aumentou a defesa.');
        result.feedback.push({target:'foe',enemy:unit.spawn,kind:'status',amount:0,phase:'response',statuses:['guard']});
        continue;
      }
      const enemyPhaseStats=stats(p,now);
      const arcane=move&&['magic','chill','curse','drain'].includes(move.kind);
      const magic=arcane||technique?.magic;
      const power=magic?m.magic:m.atk;
      const mitigation=enemyPhaseStats[magic?5:4];
      const chances=strikeChances(enemyCombat(m),playerCombat(p,enemyPhaseStats));
      const multiplier=(move?.power??technique?.power??1)*(unit.enraged?challengeEffects.furyAttack:1);
      const style=move?enemyTechniqueSound(move):technique&&skillId?regionalTechniqueSound(skillId):'physical';
      const label=move?.name??technique?.name;
      const blocked=battle.guard&&p.class==='mago'?'magic':guard||battle.guard?'physical':undefined;
      const attacker=label?m.name+' · '+label:m.name;
      let landed=false;
      let dealt=0;
      let statusContact:TurnFeedback|undefined;
      for(let hit=0;hit<(move?.hits??1)&&p.hp>0;hit++){
        const strike=rollStrike(power,multiplier,mitigation,chances,random,guard);
        if(strike.kind==='hit'&&battle.guard) strike.amount=Math.max(1,Math.round(strike.amount*(1-battle.guard.ratio)));
        dealt+=Math.min(p.hp,strike.amount);
        p.hp=Math.max(0,p.hp-strike.amount);
        landed||=strike.kind==='hit';
        result.events.push(strike.kind==='miss'?attacker+' errou o ataque.':
          attacker+' causou '+strike.amount+(strike.critical?' de dano crítico.':' de dano.'));
        const contact:TurnFeedback={target:'hero',enemy:unit.spawn,...strike,attackStyle:style,strikeStart:hit===0,
          phase:'response',...(blocked&&strike.kind==='hit'?{blocked}:{}),
        };
        result.feedback.push(contact);
        finalContact=contact;
        if(strike.kind==='hit') statusContact=contact;
      }
      if(warned&&guard&&move?.charged&&m.tier==='boss'&&p.hp>0) unit.recovering=2;
      const defense=battle.potionEffects?.defense;
      if(defense&&--defense.turns===0) delete battle.potionEffects!.defense;
      if(p.hp===0){
        defeat();
        break;
      }
      if(!landed) continue;
      const markStatus=(status:NonNullable<TurnFeedback['statuses']>[number])=>{
        if(statusContact) (statusContact.statuses??=[]).push(status);
      };
      const newVenom=move?.kind==='poison'||technique&&skillId==='venom';
      const legacyVenom=entry.creature===creatures.monsterSnake&&!battle.heroPoison&&random()<poisonBite.chance;
      if(!battle.heroPoison&&(newVenom||legacyVenom)){
        markStatus('poison');
        battle.heroPoison={turns:newVenom?regionalStatus.venom.turns:poisonBite.turns,damage:Math.max(1,Math.round(m.atk*poisonBite.damageRatio))};
        result.events.push((newVenom?m.name:'A mordida da Cobra Monstro')+' envenenou o campeão.');
      }
      if(move?.kind==='chill'||technique&&skillId==='chill'){
        markStatus('chill');
        battle.heroChill=regionalStatus.chill.turns;
        result.events.push('O frio reduziu a agilidade do campeão por dois turnos.');
      }
      if(move?.kind==='curse'){
        markStatus('curse');
        battle.heroCurse=challengeEffects.persistentTurns;
        result.events.push('A maldição reduziu o poder do campeão por dois turnos.');
      }
      if(move?.kind==='drain') healFoe(restoreBoss(unit,challengeEffects.drainRatio,dealt));

    }
    if(battle.guard){
      if(--battle.guard.turns===0) delete battle.guard;
      if(finalContact) finalContact.guardTurns=battle.guard?.turns??0;
    }
  };
  if(input.action==='fight'){
    const id=input.spawn;
    insist(typeof id==='number'&&Number.isInteger(id)&&spawns[id],'Encontro inválido.');
    insist(!p.battle&&!p.dungeon&&encounterAvailable(p,id,now)&&nearEncounter(p,id),
      'O monstro precisa estar disponível, na mesma região e ao alcance.');
    const party=encounterParty(id);
    const [leader,...companions]=party.map((member):BattleEnemy=>{
      const rank=spawnRank(p,member);
      return {spawn:member,hp:encounter(member,rank).hp,poison:0,...(rank?{rank}:{})};
    });
    p.battle=companions.length?{...leader,companions}:leader;
    enemyTurn(false,true);
    return result;
  }
  if(input.action==='expeditionFight'){
    insist(expedition&&!p.battle&&!expedition.cleared.includes(expedition.room)&&inRange(expedition.pos,roomPoints.enemy),
      'O inimigo da sala precisa estar disponível e ao alcance.');
    const spawn=dungeonSpawn(expedition);
    const rank=dungeonRoom(expedition).elite?'elite':undefined;
    const monster=encounter(spawn,rank);
    p.battle={spawn,hp:monster.hp,poison:0,rank};
    enemyTurn(false,true);
    return result;
  }
  if(input.action==='dungeon'){
    insist(!expedition,'Você já está explorando uma masmorra.');
    insist(!region||!isExpansion(region),'A entrada desta masmorra está reservada.');
    insist(!p.battle&&near(region?spot(region,'dungeon'):landmarks.dungeon),'Aproxime-se da entrada da cripta.');
    p.dungeon??={stage:0,region:region?.id};
    insist(p.dungeon.region===region?.id,'Masmorra inválida.');
    const spawn=(region?regionalDungeon(region):dungeonStages)[p.dungeon.stage];
    const legacyDepth=p.dungeon.stage;
    const monster=encounter(spawn,undefined,legacyDepth);
    p.battle={spawn,hp:monster.hp,poison:0,legacyDepth};
    if(monster.agi>a[6]) enemyTurn();
    return result;
  }
  const battle=p.battle;
  insist(battle,'Nenhuma batalha ativa.');
  const m=battleEncounter(battle);
  const lead=spawns[battle.spawn];
  const inDungeon=Boolean(p.dungeon);
  const challenge=inDungeon&&!expedition?undefined:lead.challenge;
  const battleRegion=regions.find(entry=>entry.id===(lead.challenge?.region??lead.regional?.region??lead.region));
  const units=battleUnits(battle);
  const newlyPeriodic=new Set<string>();
  let powerApplied=false;
  const stunned=new Map<number,'atordoado'|'congelado'>();
  const period=(unit:typeof units[number],kind:'burn'|'bleed',turns:number,power:number)=>{
    unit[kind]={turns,damage:Math.max(1,Math.round(power*advancedPeriodicRatio))};
    newlyPeriodic.add(kind+unit.spawn);
    result.events.push(battleEncounter(unit).name+(kind==='burn'?' está em chamas!':' está sangrando!'));
  };
  const rival=shared?.opponent;
  const rivalStats=rival&&stats(rival.player,now);
  const rivalGuard=rival?.player.battle?.guard;
  if(!shared?.settle){
  switch(input.action){
    case 'flee':
      migrateFury(p);
      p.battle=null;
      if(expedition) result.events.push('Você voltou à sala. A tentativa continua.');
      else delete p.dungeon;
      result.outcome='Retirada';
      return result;
    case 'defend': result.events.push('Você assumiu uma posição defensiva.'); break;
    case 'useSupply':
    case 'drinkBoost':
    case 'manaPotion':
    case 'potion':
    case 'drinkXp':
      useSupply(p,usedSupply!,input.confirm,now,result);
      a=stats(p,now);
      break;
    case 'attack':
    case 'skill':
    case 'special': {
      const target=input.target===undefined?units.find(unit=>unit.hp>0):
        units.find(unit=>unit.hp>0&&unit.spawn===input.target);
      const useSkill=input.action==='skill';
      const index=input.skill;
      insist(!useSkill || (typeof index==='number'&&Number.isInteger(index)&&index>=0&&index<skillsFor[p.class].length),'Habilidade inválida.');
      const rage=isFuryAction(p.class,input.action,index);
      const finisher=special(p.class,p.class==='mago'?p.skillRanks?.[2]:undefined);
      if(rage) insist(furyCharge(p)===maxFury,'Encha a Fúria antes de usar '+finisher.name+'.');
      const technique=useSkill&&!rage?skill(p.class,index as number,p.skillRanks?.[index as number]):undefined;
      const spell=rage?{...finisher,level:1,cost:0,hits:1}:technique??{level:1,cost:0,multiplier:1,hits:1,name:'Ataque'};
      const effect=technique?.effect;
      insist(p.level>=spell.level&&p.mp>=spell.cost,'Nível ou mana insuficiente.');
      if(technique){
        insist(knowsSkill(p,technique),'Aprenda a habilidade primeiro.');
        insist(activeSkills(p).some(value=>value.id===technique.id),'Selecione esta habilidade antes da batalha.');
      }
      const areaCast:AreaCast|undefined=technique?.area?{skillId:technique.id,impactIndices:[]}:undefined;
      const formation=rival?units.slice(0,1):units;
      const victims=rage||areaCast?formation.filter(unit=>unit.hp>0):target?[target]:[];
      insist(spell.hits===0||victims.length,'Selecione um inimigo vivo deste encontro.');
      const shieldSkill=!rage&&useSkill&&p.class==='guerreiro'&&index===2;
      insist(!shieldSkill||p.equipped['Mão secundária'],'Equipe um escudo.');
      p.mp-=spell.cost;
      if(rage) p.fury=0;
      const rank=technique?p.skillRanks?.[technique.index]??0:0;
      if(effect?.kind==='power'){
        battle.power={turns:effect.turns,ratio:effect.ratio*(1+rank/10)};
        powerApplied=true;
        result.events.push(spell.name+' aumentou seu ataque físico.');
        break;
      }
      if(effect?.kind==='guard'){
        battle.guard={turns:effect.turns,ratio:Math.min(.65,effect.ratio*(1+rank/10))};
        result.events.push(spell.name+' protege você.');
        break;
      }
      const magic=p.class==='mago';
      const bonus=magic&&(useSkill||rage)?1+a[magicSkillStat]/100:1;
      const power=a[magic?3:2];
      const landed:BattleEnemy[]=[];
      const outgoingContacts=new Map<number,TurnFeedback>();
      let dealt=0;
      for(const victim of victims){
        let hit=false;
        const enemy=battleEncounter(victim);
        const armor=victim.hardened?spawns[victim.spawn].challenge?challengeEffects.defense:regionalStatus.harden.defense:1;
        const entry=spawns[victim.spawn];
        const affinity=mageAreaResistance.affinities[entry.regional?.id??entry.challenge?.id??''];
        const resFactor=!rival&&affinity&&affinity===technique?.area?.element?mageAreaResistance.multiplier:1;
        const mitigation=magic?(rivalStats?.[5]??enemy.res)*(entry.challenge?armor:1)*resFactor:
          (rivalStats?.[4]??enemy.def)*armor*(effect?.kind==='pierce'?1-effect.ratio:1);
        const cap=rivalStats?Math.max(1,Math.floor(rivalStats[0]*multiplayer.pvpStrikeCap)):Infinity;
        const chances=strikeChances(playerCombat(p,a),rival?playerCombat(rival.player,rivalStats):enemyCombat(enemy));
        if(effect?.kind==='critical') chances.critical=Math.min(combatBalance.criticalCap,chances.critical+effect.ratio);
        for(let i=0;i<spell.hits&&victim.hp>0;i++){
          const strike=rollStrike(power,spell.multiplier*bonus,mitigation,chances,random,rival?.guarding??false);
          if(rival){
            const softened=strike.kind==='hit'?Math.max(1,Math.round(strike.amount*(1-(rivalGuard?.ratio??0)))):0;
            strike.amount=Math.min(victim.hp,softened,Math.max(0,cap-dealt));
          }
          dealt+=Math.min(strike.amount,victim.hp);
          victim.hp=Math.max(0,victim.hp-strike.amount);
          hit||=strike.kind==='hit';
          areaCast?.impactIndices.push(result.feedback.length);
          const feedback:TurnFeedback={target:'foe',enemy:victim.spawn,...strike};
          result.feedback.push(feedback);
          if(strike.kind==='hit'){
            outgoingContacts.set(victim.spawn,feedback);
            if(rivalGuard||rival?.guarding) feedback.blocked=rivalGuard&&rival?.player.class==='mago'?'magic':'physical';
          }
          result.events.push(strike.kind==='miss'?spell.name+' errou '+enemy.name+'.':
            spell.name+' atingiu '+enemy.name+' por '+strike.amount+(strike.critical?' de dano crítico.':' de dano.'));
          if(rage&&magic&&strike.kind==='hit'&&victim.hp>0&&random()<furyBurn.chance){
            feedback.statuses=['burn'];
            victim.burn={turns:furyBurn.turns,damage:Math.max(1,Math.round(a[3]*furyBurn.magicRatio))};
            newlyPeriodic.add('burn'+victim.spawn);
            result.events.push(enemy.name+' está em chamas!');
          }
        }
        if(hit) landed.push(victim);
      }
      if(areaCast) result.areaCast=areaCast;
      if(landed.length&&!rage) p.fury=Math.min(maxFury,furyCharge(p)+furyPerAttack);
      for(const victim of landed){
        if(victim.hp<=0) continue;
        const contact=outgoingContacts.get(victim.spawn);
        if((effect?.kind==='burn'||effect?.kind==='bleed')&&(effect.chance===undefined||random()<effect.chance)){
          period(victim,effect.kind,effect.turns,power);
          if(contact) (contact.statuses??=[]).push(effect.kind);
        }
        const chance=shieldSkill ? .2 : effect?.kind==='stun'||effect?.kind==='freeze' ? effect.chance : 0;
        if(chance&&!rival&&!victim.mustRespond&&random()<chance){
          stunned.set(victim.spawn,effect?.kind==='freeze'?'congelado':'atordoado');
          if(contact) (contact.statuses??=[]).push(effect?.kind==='freeze'?'freeze':'stun');
        }
      }
      if(effect?.kind==='drain'){
        const healed=Math.max(0,Math.min(a[0]-p.hp,Math.round(dealt*effect.ratio)));
        if(healed){
          p.hp+=healed;
          result.feedback.push({target:'hero',amount:healed,kind:'heal'});
          result.events.push(spell.name+' recuperou '+healed+' HP.');
        }
      }
      if(target&&landed.length&&!rage&&useSkill&&p.class==='arqueiro'&&index===2){
        target.poison=3;
        const contact=outgoingContacts.get(target.spawn);
        if(contact) (contact.statuses??=[]).push('poison');
      }
      break;
    }
    default: throw new Error('Ação inválida.');
  }
  if(battle.heroCurse&&--battle.heroCurse===0) delete battle.heroCurse;
  if(battle.heroChill&&--battle.heroChill===0) delete battle.heroChill;
  for(const unit of units) if(unit.hardened&&--unit.hardened===0) delete unit.hardened;
  if(!powerApplied&&battle.power&&--battle.power.turns===0) delete battle.power;
  const activated=usedSupply?supplies[usedSupply].effect:undefined;
  for(const key of ['strength','magic'] as const){
    const effect=battle.potionEffects?.[key];
    if(effect&&!(activated?.kind==='boost'&&activated.attribute===key)&&--effect.turns===0) delete battle.potionEffects![key];
  }
  for(const unit of units){
    if(!unit.hp||!unit.poison) continue;
    unit.poison--;
    unit.hp=Math.max(0,unit.hp-5);
    result.events.push('Veneno causou 5 de dano a '+battleEncounter(unit).name+'.');
    result.feedback.push({target:'foe',enemy:unit.spawn,amount:5,kind:'hit',effect:'poison'});
  }
  for(const unit of units){
    for(const kind of ['burn','bleed'] as const){
      const status=unit[kind];
      if(!unit.hp||!status||newlyPeriodic.has(kind+unit.spawn)) continue;
      const amount=Math.min(unit.hp,status.damage);
      unit.hp-=amount;
      if(--status.turns===0||unit.hp===0) delete unit[kind];
      result.events.push((kind==='burn'?'Queimadura':'Sangramento')+' causou '+amount+' de dano a '+battleEncounter(unit).name+'.');
      result.feedback.push({target:'foe',enemy:unit.spawn,amount,kind:'hit',effect:kind});
    }
  }
  }
  if(rival) return result;
  if(units.every(unit=>unit.hp===0)){
    if(shared&&!shared.settle) return result;
    migrateFury(p);
    p.battle=null;
    const worldBoss=!inDungeon&&m.tier==='boss';
    const specialCategory=challenge?.category??(worldBoss?'boss':undefined);
    let firstBossVictory=false;
    if(!inDungeon){
      for(const unit of units){
        p.respawn[unit.spawn]=now+(specialCategory?challengeBalance[specialCategory].respawn:unit.rank?regionalRankRules[unit.rank].respawn:8_000);
      }
      if(specialCategory){
        const log=p.challengeLog??={};
        const key=challenge?.id??legacyBossKey(lead.region);
        const previous=log[key];
        log[key]={wins:(previous?.wins??0)+1,firstVictory:previous?.firstVictory??now,lastDefeated:now,availableAt:p.respawn[battle.spawn]};
        firstBossVictory=Boolean(worldBoss&&!previous);
      }
    }
    const kind=spawns[battle.spawn].kind;
    if(battleRegion) award({kind:'stack',id:`region:${battleRegion.id}`,quantity:units.length});
    else for(const unit of units){
      award({kind:'stack',id:`material:${spawns[unit.spawn].kind}`,quantity:1});
    }
    if(battleRegion&&!expedition){
      const world=p.world??={};
      const progress=world.quests?.[battleRegion.id];
      if(progress&&!progress.claimed) progress.kills=Math.min(progress.kills+units.length,3);
      if(m.tier==='boss'&&lead.region){
        const bosses=world.bosses??=[];
        if(!bosses.includes(battleRegion.id)) bosses.push(battleRegion.id);
      }
    }
    const specialMaterial=challenge?.material?`boss:${challenge.material}` as const:undefined;
    const bossMaterial=specialMaterial&&award({kind:'stack',id:specialMaterial,quantity:1})?specialMaterial:undefined;
    const dungeonStage=p.dungeon&&!expedition?++p.dungeon.stage:undefined;
    const dungeonComplete=dungeonStage===dungeonStages.length;
    if(dungeonComplete) delete p.dungeon;
    if(expedition) expedition.cleared.push(expedition.room);
    const finish=expedition&&expedition.room===dungeonInfo(expedition.id).rooms.length-1?finishExpedition(p,expedition,now):undefined;
    const complete=dungeonComplete||Boolean(finish);
    const payouts=units.map(unit=>{
      const enemy=battleEncounter(unit);
      return victoryPayout(p.level,enemy.level,enemy.xp,enemy.gold,xpRequired(p.level),enemy.category==='boss');
    });
    let xp=payouts.reduce((total,payout)=>total+payout.xp,0)+(dungeonComplete?dungeonReward.xp+(battleRegion?.level??0)*15:0);
    const experience=supplies.experience.effect;
    if((p.xpVictories??0)>0&&experience.kind==='xp'){
      xp+=Math.floor(xp*experience.ratio);
      p.xpVictories!--;
      result.events.push('Bônus de experiência · '+p.xpVictories+' vitórias restantes.');
    }
    let gold=payouts.reduce((total,payout)=>total+payout.gold,0)+
      (dungeonComplete?dungeonReward.gold+(battleRegion?.level??0)*economy.dungeon.regionalGoldPerLevel:0);
    if(firstBossVictory){
      xp+=Math.floor(xp*challengeEffects.firstVictory);
      gold+=Math.floor(gold*challengeEffects.firstVictory);
    }
    p.gold+=gold+(finish?.bonusGold??0);
    if(expedition){
      expedition.xp+=xp;
      expedition.gold+=gold;
    }
    const levels=gainXp(p,xp+(finish?.bonusXp??0));
    const artifactBonuses:Item[]=[];
    const collectArtifactBonus=(item:Item,unit:BattleEnemy)=>{
      const enemy=battleEncounter(unit);
      const extra=standardArtifactBonus(item,enemy.level,enemy.category==='boss');
      if(extra) artifactBonuses.push(extra);
    };
    const drops=units.flatMap(unit=>{
      const item=loot(p.class,unit.spawn,random,unit.rank,!inDungeon||Boolean(expedition));
      if(item) collectArtifactBonus(item,unit);
      return item?[item]:[];
    });
    const received=drops.filter(item=>award({kind:'equipment',item}));
    const potions=random()<smallHealthDropChance?1:0;
    if(potions) award({kind:'stack',id:'supply:health',quantity:potions});
    const extraRolls=[
      (unit:BattleEnemy)=>armorLoot(p.class,unit.spawn,random,complete,unit.rank),
      (unit:BattleEnemy)=>accessoryLoot(unit.spawn,random,complete,unit.rank),
    ];
    for(const roll of extraRolls){
      for(const unit of units){
        const item=roll(unit);
        if(!item) continue;
        collectArtifactBonus(item,unit);
        if(award({kind:'equipment',item})) received.push(item);
        break;
      }
    }
    const materialId:StackId=battleRegion?`region:${battleRegion.id}`:`material:${kind}`;
    const rewardTier=dropTier(m.tier,battle.rank);
    const stone=gemDrop(rewardTier,m.level,random);
    const gemId=stone?`gem:${stone}` as const:undefined;
    const gem=gemId&&award({kind:'stack',id:gemId,quantity:1})?gemId:undefined;
    const foundBook=bookDrop(p.class,rewardTier,m.level,complete,random);
    const book=foundBook&&award({kind:'stack',id:foundBook.id,quantity:1})?foundBook.id:undefined;
    const bonusSupply=supplyDrop(complete?'dungeon':rewardTier,m.level,random);
    const consumable=bonusSupply&&award({kind:'stack',id:supplyId(bonusSupply),quantity:1})?supplyId(bonusSupply):undefined;
    let dungeonKey:StackId|undefined;
    if(expedition&&m.tier!=='boss'){
      const chance=challenge?.category==='miniboss'?expeditionBalance.miniKey:
        m.tier==='elite'?expeditionBalance.eliteKey:expeditionBalance.commonKey;
      if(random()<chance){
        const kind=dungeonInfo(expedition.id).key;
        const key=`key:${kind}` as const;
        if(award({kind:'stack',id:key,quantity:1})) dungeonKey=key;
        result.events.push(dungeonKeys[kind].name+' encontrada.');
      }
    }
    let questProgress:number|undefined;
    if(!expedition&&p.quest&&!p.quest.claimed&&p.quest.kills<quest.count){
      const kills=units.filter(unit=>!spawns[unit.spawn].challenge&&!spawns[unit.spawn].regional&&spawns[unit.spawn].kind===quest.target).length;
      if(kills) questProgress=p.quest.kills=Math.min(quest.count,p.quest.kills+kills);
    }
    for(const item of artifactBonuses) if(award({kind:'equipment',item})) received.push(item);
    let fusionMaterial:StackId|undefined;
    let runeCoins:number|undefined;
    if(worldBoss&&fusionEnabled()){
      if(m.level>=fusionBossRewards.lightLevel&&award({kind:'stack',id:fusionLight,quantity:1})) fusionMaterial=fusionLight;
      if(m.level>=fusionBossRewards.runeLevel&&Number.isSafeInteger((p.runeCoins??0)+1)){
        p.runeCoins=(p.runeCoins??0)+1;
        runeCoins=1;
      }
    }
    result.reward={fusionMaterial,runeCoins,monster:units.length===1?m.name:`Grupo de ${units.length} inimigos`,xp,gold,materialCount:units.length,
      material:battleRegion?.material??materials[kind],materialId,bossMaterial,firstBossVictory,gem,book,consumable,item:received[0],items:received,recovery:overflow,
      potions,levels,questProgress,dungeonStage,dungeonComplete,dungeonKey,
      expedition:finish&&expedition?expeditionSummary(expedition,finish):undefined};
    if(!inDungeon&&!specialCategory) relocateEncounter(p,battle.spawn,random);
    const missionEvents:MissionEvent[]=[];
    if(!inDungeon){
      const location=spawns[battle.spawn].regional?.region??spawns[battle.spawn].challenge?.region??battleRegion?.id??'vale';
      const categories=units.map(unit=>enemyCategory(battleEncounter(unit).tier,unit.rank,spawns[unit.spawn].challenge?.category==='miniboss'));
      if(categories.every(category=>category==='common')) missionEvents.push({kind:'win',region:location});
      units.forEach((unit,index)=>{
        const category=categories[index];
        const named=spawns[unit.spawn].challenge;
        if(named) missionEvents.push({kind:'challenge',region:location,id:named.id});
        else missionEvents.push({kind:'kill',region:location,rare:category==='rare'||category==='elite'?true:undefined});
      });
    }
    if(expedition&&lead.challenge){
      missionEvents.push({kind:'challenge',region:lead.challenge.region,id:lead.challenge.id});
      if(shared?.settle&&finish&&lead.challenge.category==='boss'){
        const history=p.challengeLog??={};
        const previous=history[lead.challenge.id];
        history[lead.challenge.id]={wins:(previous?.wins??0)+1,firstVictory:previous?.firstVictory??now,
          lastDefeated:now,availableAt:previous?.availableAt??0};
      }
    }
    if(finish&&expedition) missionEvents.push({kind:'dungeon',id:expedition.id,region:dungeonInfo(expedition.id).region});
    recordMissionEvents(p,missionEvents,now,result.events);
    recordJourneyVictory(p,now,result.events,{
      levels:units.map(unit=>battleEncounter(unit).level),
      bossLevels:units.filter(unit=>battleEncounter(unit).tier==='boss').map(unit=>battleEncounter(unit).level),
      region:challenge?.region??battleRegion?.id??'vale',legacyDungeon:dungeonComplete,
      expedition:Boolean(finish),cooperative:shared?.settle===true&&units.some(unit=>(unit.teamSize??1)>1),
    });
    result.outcome='Vitória';
    result.events.push('+'+xp+' XP · +'+gold+' ouro');
    if(levels) result.events.push('Você chegou ao nível '+p.level+'!');

  }else{
    const poison=battle.heroPoison;
    if(poison){
      const amount=Math.min(p.hp,poison.damage);
      p.hp-=amount;
      if(--poison.turns===0) delete battle.heroPoison;
      result.events.push('Veneno causou '+amount+' de dano ao campeão.');
      result.feedback.push({target:'hero',amount,kind:'hit',effect:'poison'});
      if(p.hp===0){
        defeat();
        return result;
      }
    }
    for(const unit of units){
      const status=stunned.get(unit.spawn);
      if(status) result.events.push(battleEncounter(unit).name+' ficou '+status+'.');
    }
    for(const unit of units) if(enrageBoss(unit,result.events)) result.bossEnraged=true;
    enemyTurn(input.action==='defend',false,stunned);
  }
  return result;
}
