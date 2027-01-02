import {playStudioArcher} from './battle-vfx/studio-archer.js';
import {isArtifactSlot} from '../shared/artifact-slots.js';
import {artifactGrade,type FusionReceipt} from '../shared/artifact-fusion.js';
import {openArtifactFusion,showFusionReceipt} from './artifact-fusion.js';
import {artifactMaterials,artifactUtility} from '../shared/artifacts.js';
import {artifactRarity,type ArtifactRarityId} from '../shared/rarity.js';
import {SocialPanel,socialIcon} from './social.js';
import {multiplayer,type CombatView,type Presence,type SocialView} from '../shared/social.js';
import {approachEncounter,cardinal,encounterAvailable,inRange,nearEncounter} from '../shared/movement.js';
import {portalRequirement,portalStates} from '../shared/portals.js';
import {burst,effectImage,effectPreference,feedbackEffect,preloadEffects,projectileFor,reducedEffects,setEffectsReduced} from './visual-effects.js';
import {loginBackdrop} from './login-video.js';
import {helpTopics,lessonTarget,tutorialUI} from './tutorial.js';
import {beginnerGuideIcon,journeyView,rewardCount,type JourneyTab} from './journey.js';
import {movementKeys} from './movement-keys.js';
import type {Festival} from '../shared/journey.js';
import {classIntroductions,contextLessons,currentTutorialStep,difficultyLesson,difficultyNames,openingEnemy,type TutorialContext} from '../shared/tutorial.js';
import {discoveries,explorationChests,gatheringForgeRecipes,potionRecipes,type ExplorePoint,type ResourcePoint} from '../shared/exploration.js';
import {explorationIcon} from './exploration-art.js';
import {enemyTechniqueSound,regionalTechniqueSound} from '../shared/combat-feedback.js';
import {gameAudio,type Sound} from './audio.js';
import {championAttackSound,enemyAttackSound,impactSound} from './combat-audio.js';
import {npcDefinition,type NpcId} from '../shared/npcs.js';
import {eldrathIntro,storyProgress} from '../shared/story.js';
import {npcPortrait} from './npc-art.js';
import {activeMissionObjects,missionBalance,missionCategory,missionNpc,missionIssuers,missionRegionName,missionRegions,missionRewardItems,
  missionStatus,missionView,missionsFor,nearMissionIssuer,nearMissionNpc,nextMissionRenewal,
  type MissionCategory,type MissionObject,type MissionRegion,type MissionView} from '../shared/missions.js';
import {questIcon} from './quest-art.js';
import {
  dungeonForRegion,dungeonInfo,dungeonKeys,dungeonObjective,dungeonRoom,dungeonRoute,gateStatus,roomObjects,roomPoints,
  type DungeonId,type DungeonInteract,type DungeonRun,type DungeonTreasure,
} from '../shared/dungeons.js';
import {dungeonImage} from './dungeon-art.js';
import {roomObjectLabel} from './dungeon-room.js';
import {bossMaterials,legacyBossKey} from '../shared/challenges.js';
import {enemyCategories,enemyCategory} from '../shared/enemy-categories.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {challengeImage} from './challenge-art.js';
import {regionalMonsterArt} from './regional-monster-art.js';
import {animatePhysicalAttack} from './physical-attacks.js';
import {canSocket,canUpgrade,itemName,socketBonus,socketKeys,socketPrice,upgradeLevel,upgradeNumbers,type SocketGem} from '../shared/enhancements.js';
import {forgePlan,socketRestriction,upgradeRestriction} from '../shared/forge.js';
import {atEquipmentTrader,atForge,innAt,innCost,localInn} from '../shared/services.js';
import {gems} from '../shared/gems.js';
import {forgeImage} from './forge-images.js';
import {purchaseSupplyRestriction,returnPoints,supplies,supplyId,supplyKeys,supplyRestriction,type Supply} from '../shared/consumables.js';
import {supplyIcon} from './consumable-images.js';
import {equippedSlot,equipmentAfterSwap,equipRestriction,preferredSlot,type EquipmentSlot} from '../shared/equipment.js';
import {championView,equipmentComparison} from './champion.js';
import {atMerchant,canAddToBag,canSwapEquipment,equipmentKey,isFavorite,nextBagTier,recoveryKey,stackDefinition,stacks,stackQuantity,type StackId,type StackDefinition} from '../shared/inventory.js';
import {backpackView} from './backpack.js';
import {gearResale,purchaseGearRestriction,shopGear,staffStyle} from '../shared/shop.js';
import {weaponDefinition,weaponTypes} from '../shared/weapons.js';
import {armorDefinition,equippedSetCount} from '../shared/armors.js';
import {books,bookForSkill,bookSkill,bookSources,learnRestriction,type SkillBook} from '../shared/books.js';
import {activeSkills,guardDuration,knowsSkill,skillElements,maxActiveSkills,skillsFor,type SkillDefinition} from '../shared/skills.js';
import {visualImpacts,vfxActionId,type VfxTarget} from './battle-vfx/contracts.js';
import {atBattleCue,impactLedger,impactMeterValue,impactPhases} from './battle-vfx/turn-presentation.js';
import {warriorAura,warriorGuard,warriorPower,playStudioWarrior,startWarriorAura} from './battle-vfx/studio-warrior.js';
import {equippedItem} from '../shared/equipment.js';
import {activeStudioShield,playStudioMage,studioMageQuality,studioMageShield} from './battle-vfx/studio-mage.js';
import {bookIcon,skillIcon} from './skill-images.js';
import './style.css';
import {battleEncounter,dungeonSpawn,battleUnits,spawnRank,enemyCombat,itemStats,playerCombat,strikeChances,encounterParty,classes,distance,encounter,encounterDifficulty,route,furyCharge,isFuryAction,maxFury,maxSkillRank,skill,skillPoints,skillUpgradeRequirement,special,spawns,stats,terrainAt,xpRequired,type Class,type Player,type Point,type Item} from '../shared/game.js';
import {creatureArt,figure} from './world-art.js';
import type {World,mountWorld} from './world.js';
import {animateSpell} from './spell-effects.js';
import {animateFury,preloadFury} from './fury-effects.js';
import {battlePose} from './champion-animation.js';
import {challengeBattleArt,foeBattleArt,heroBattleArt,preloadHeroBattleArt,regionalBossBattleArt} from './battle-art.js';
import {inspectPaperDoll,observePaperDoll} from './paper-doll-inspector.js';
import {accessoryImage,equipmentIcon,inventoryStackIcon,itemIcon,fusionIcon} from './item-icon.js';
import {applyRarity,rarityBadge} from './rarity-badge.js';
import {dungeonReward,dungeonStages,landmarks,quest,questStatus,type AreaCast,type Landmark,type Reward,type TurnFeedback} from '../shared/adventure.js';
import {regionBossArt,regionMiniMap} from './region-scene.js';
import {isExpansion,mapEntrance,mapRegions,recommendedRange,regionAt,regionalDungeon,regions,services,spot,worldPortal,type Region,type Service} from '../shared/regions.js';
import {areaAt} from '../shared/world-map.js';

const screen=document.querySelector<HTMLElement>('#screen')!;
const controls=document.querySelector<HTMLElement>('#controls')!;
const arena=document.querySelector<HTMLElement>('#battle')!;
const shell=document.querySelector<HTMLElement>('.shell')!;
const board=document.querySelector<HTMLElement>('#world')!;
const notice=document.querySelector<HTMLElement>('#notice')!;
const modal=document.querySelector<HTMLDialogElement>('#modal')!;
const mode=document.querySelector<HTMLElement>('#mode')!;
type Save={revision:number;state:Player};
type Reply={serverNow?:number;save?:Save|null;token?:string;message?:string;online?:boolean;multiplayer?:boolean;festival?:Festival;artifactFusion?:boolean;players?:Presence[];social?:unknown;result?:{path:Point[];events:string[];outcome:string;bossEnraged?:true;reward?:Reward;fusion?:FusionReceipt;tutorial?:true;context?:'dungeon';treasure?:DungeonTreasure;feedback:TurnFeedback[];areaCast?:AreaCast}};
let save:Save|null=null;
let stopLogin:(()=>void)|undefined;
const coach=tutorialUI(document.querySelector<HTMLElement>('#game')!,text,button,sendTutorial);
let token=sessionStorage.getItem('tribo.session')??'';
let working=false;
let online=false;
let festival:Festival|undefined;
let artifactFusion=false;
let noticeTimer:number|undefined;
let scene:World|undefined;
let mapEngine:typeof import('./world.js')|undefined;
let mapLoading=false;
let mapGame:ReturnType<typeof mountWorld>|undefined;
let ready=false;
let serviceArrival:(()=>void)|undefined;
const keyboard=movementKeys({
  active:()=>Boolean(ready&&save&&!board.hidden&&!modal.open&&!save.state.battle&&!save.state.multiplayerMatch&&
    (!save.state.dungeon||save.state.dungeon.run)),
  busy:()=>working,
  async move(direction){
    const revision=save?.revision;
    await act('moveDirection',{direction});
    return save?.revision!==revision&&Boolean(save?.state.walking);
  },
  interrupt:()=>{serviceArrival=undefined;},
  stop:()=>stopWalkIfMoving(),
});
let respawnTimer:number|undefined;
let missionTimer:number|undefined;
let serverClockOffset=0;
const serverNow=()=>Date.now()+serverClockOffset;
let battleHero:{key:string;element:HTMLPictureElement|HTMLImageElement}|undefined;
let battleFoe:typeof battleHero;
type Layout='portrait'|'landscape';
const physicalLayout=window.matchMedia('(orientation: landscape)');
const handheld=matchMedia('(pointer: coarse)');
let layoutPreference:Layout='landscape';
const rotateNotice=text('p','Vire o celular para jogar na horizontal. Se preferir, use H/V para continuar na vertical.','rotate-notice');
rotateNotice.hidden=true;
document.querySelector('#game')!.append(rotateNotice);

function lockOrientation(mode:Layout){
  const orientation=window.screen.orientation as ScreenOrientation & {lock?:(mode:Layout)=>Promise<void>};
  if(handheld.matches&&orientation?.lock) void orientation.lock(mode).catch(()=>refreshLayout());
}

function refreshLayout(){
  const layout=token?layoutPreference:'portrait';
  document.documentElement.dataset.layout=layout;
  rotateNotice.hidden=!token||!handheld.matches||physicalLayout.matches||layout==='portrait';
  for(const toggle of document.querySelectorAll<HTMLButtonElement>('.orientation-toggle')){
    toggle.textContent='H/V';
    toggle.setAttribute('aria-label',layout==='portrait'?'Girar para horizontal':'Girar para vertical');
  }
  requestAnimationFrame(()=>{if(ready) scene?.scale.refresh();});
}

function orientationButton(){
  const layout=document.documentElement.dataset.layout;
  const toggle=button('H/V',()=>{
    layoutPreference=document.documentElement.dataset.layout==='portrait'?'landscape':'portrait';
    refreshLayout();
    if(handheld.matches&&!document.fullscreenElement&&document.documentElement.requestFullscreen){
      void document.documentElement.requestFullscreen().then(()=>lockOrientation(layoutPreference)).catch(()=>lockOrientation(layoutPreference));
    }else lockOrientation(layoutPreference);
  },'secondary orientation-toggle');
  toggle.setAttribute('aria-label',layout==='portrait'?'Girar para horizontal':'Girar para vertical');
  return toggle;
}
physicalLayout.addEventListener('change',refreshLayout);
refreshLayout();
document.querySelector('header')!.append(orientationButton());

const viewport=window.visualViewport;
function syncVisualViewport(){
  if(!viewport) return;
  const keyboard=viewport.scale===1&&window.innerHeight-viewport.height>96;
  const root=document.documentElement;
  root.classList.toggle('soft-keyboard',keyboard);
  if(keyboard){
    root.style.setProperty('--visible-height',viewport.height+'px');
    root.style.setProperty('--visible-center',viewport.offsetTop+viewport.height/2+'px');
  }
}
viewport?.addEventListener('resize',syncVisualViewport);
viewport?.addEventListener('scroll',syncVisualViewport);

document.addEventListener('pointerdown',()=>gameAudio.unlock(),{passive:true});
document.addEventListener('keydown',()=>gameAudio.unlock());
document.addEventListener('click',event=>{
  const target=event.target instanceof Element?event.target.closest<HTMLButtonElement>('button'):null;
  if(target&&!target.disabled&&!target.closest('#battle')) gameAudio.play('interface_clique',.48);
});
document.addEventListener('visibilitychange',()=>gameAudio.visibility(!document.hidden));
window.addEventListener('offline',()=>{
  gameAudio.connectivity(false);
  keyboard.clear(true);
  if(save) inform('Conexão perdida. O jogo tentará sincronizar quando a rede voltar.');
});
window.addEventListener('online',()=>{
  gameAudio.connectivity(true);
  if(save){
    inform('Conexão restabelecida. Sincronizando…');
    resumeConnection(token);
  }
});

function resumeConnection(session:string){
  if(!session||session!==token||!navigator.onLine) return;
  if(working){window.setTimeout(()=>resumeConnection(session),100);return;}
  void run(async()=>{
    const reply=await api('/player');
    if(session!==token||!reply.save||save&&reply.save.revision<save.revision) return;
    save=reply.save;
    render(save.state.walking?.path??[]);
    if(socialPanel.enabled) await socialPanel.poll();
    inform('Conexão restabelecida. Progresso sincronizado.');
  });
}


async function api(path:string,method='GET',body?:object):Promise<Reply>{
  const response=await fetch('/api'+path,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15_000)}).catch(()=>{
    gameAudio.connectivity(false);
    throw Error('Servidor sem resposta. O progresso será conferido ao reconectar.');
  });
  gameAudio.connectivity(response.status<500);
  const data=await response.json();
  if(Number.isFinite(data.serverNow)) serverClockOffset=data.serverNow-Date.now();
  if(response.status===401&&path.startsWith('/player')){
    token='';
    socialPanel.reset();renderedCombat=undefined;renderedResult=socialStamp='';
    serviceArrival=undefined;
    sessionStorage.removeItem('tribo.session');
    save=null;
    render();
  }
  if(!response.ok){
    if(response.status===409 && data.save){
      save=data.save;
      render();
    }
    throw new Error(data.error||'Servidor indisponível.');
  }
  return data;
}

function button(label:string,run:()=>void,style=''){
  const b=document.createElement('button');
  b.type='button';
  b.textContent=label;
  b.className=style;
  b.onclick=run;
  return b;
}
function text(tag:string,value:string,style=''){
  const el=document.createElement(tag);
  el.textContent=value;
  el.className=style;
  return el;
}
function inform(message:string){
  clearTimeout(noticeTimer);
  notice.textContent=message;
  if(message) noticeTimer=window.setTimeout(()=>{notice.textContent='';},5500);
  const battleLog=arena.querySelector('.battle-log');
  if(battleLog) battleLog.textContent=message;
}
function show(title:string,content:HTMLElement[],closeLabel='Fechar',balance?:number,potions?:number,layout?:'battle-items'){
  keyboard.clear(true);
  serviceArrival=undefined;
  if(modal.open) modal.close();
  modal.classList.toggle('battle-items',layout==='battle-items');
  const heading=text('h2',title);
  heading.id='dialog-title';
  const close=button(closeLabel,()=>modal.close(),'secondary dialog-close');
  close.setAttribute('aria-label',closeLabel);
  const header=text('div','','dialog-header');
  header.append(heading,close);
  if(balance!==undefined){
    const gold=text('div','','dialog-balance');
    gold.append(itemIcon('gold'),text('strong','Saldo'),text('span',balance.toLocaleString('pt-BR')+' ouro'+
      (potions===undefined?'':' · '+potions+' poções de vida')));
    header.append(gold);
  }
  const body=text('div','','dialog-body');
  body.append(...content);
  modal.setAttribute('aria-labelledby',heading.id);
  modal.replaceChildren(header,body);
  if(layout==='battle-items') positionBattleItems();
  modal.showModal();
  body.scrollTop=0;
}
function positionBattleItems(){
  if(!modal.classList.contains('battle-items')) return;
  const battle=arena.getBoundingClientRect();
  const actions=arena.querySelector('.battle-actions')?.getBoundingClientRect();
  if(!actions) return;
  modal.style.setProperty('--items-right',Math.max(9,window.innerWidth-battle.right+9)+'px');
  modal.style.setProperty('--items-bottom',Math.max(9,window.innerHeight-actions.top+7)+'px');
  modal.style.setProperty('--items-width',Math.floor(battle.width*.46)+'px');
}
window.addEventListener('resize',positionBattleItems);
async function run(action:()=>Promise<void>){
  if(working) return;
  working=true;
  try{await action();}
  catch(error){
    const message=(error as Error).message;
    inform(message);
    if(modal.open){
      modal.querySelector('.dialog-error')?.remove();
      const alert=text('p',message,'dialog-error');
      alert.setAttribute('role','alert');
      modal.querySelector('.dialog-body')?.prepend(alert);
    }
  }
  finally{working=false;}
}
let targetEnemy:number|undefined;
let socialStamp='';
let renderedCombat:CombatView|undefined;
let renderedResult='';
const socialPanel=new SocialPanel({
  async request<T>(params?:Record<string,string|number>,data?:object){
    const query=new URLSearchParams();
    for(const [key,value] of Object.entries(params??{})) query.set(key,String(value));
    const reply=await api('/player/multiplayer'+(query.size?'?'+query:''),data?'POST':'GET',data);
    return reply.social as T;
  },
  show,heading:()=>modal.open?modal.querySelector('h2')?.textContent??undefined:undefined,inform,
  async accept(view){
    const badge=document.querySelector<HTMLButtonElement>('.social-shortcut');
    if(badge) badge.dataset.unread=String(view.unread+view.invitations.length+(view.proposal?1:0));
    if(!save) return;
    const next=view.combat;
    const result=view.result;
    const previous=renderedCombat;
    const stamp=(next?.id??'')+'/'+(next?.turn??'')+'/'+(result?.id??'')+'/'+(view.team?.instance?.id??'');
    if(stamp===socialStamp) return;
    const needsSave=next||previous||result&&result.id!==renderedResult||view.team?.instance?.id!==save.state.dungeon?.run?.teamInstance;
    if(!needsSave){socialStamp=stamp;return;}
    if(working&&!next&&!previous) return;
    const boundary=token;
    const fresh=(await api('/player')).save;
    if(!fresh||boundary!==token) return;
    const last=next?.last??result?.last;
    const animate=previous&&last&&(next?.turn??result?.turns)!==previous.turn;
    if(animate&&last.actor===view.self&&potionAction(last.action)) gameAudio.play('pocao');
    const acting=last&&previous?.fighters.find(member=>member.id===last.actor);
    const castId=last&&acting&&vfxActionId(acting.class,last.action,last.skill);
    if(animate&&!arena.hidden&&(last.feedback.length||castId==='mago:escudo_magico'||castId===warriorGuard||castId===warriorPower)){
      const confirmed=next?.selfBattle??fresh.state;
      const snapshot={areaCast:last.areaCast,final:next?confirmed:undefined,finalBattle:next?.battle,
        finalEnemy:next?.enemy,ownGuardAfter:confirmed.battle?.guard?.turns??0,
        ownPowerAfter:confirmed.battle?.power?.turns??0};
      if(last.actor===view.self) await animateTurn(last.action,last.feedback,last.skill,last.bossEnraged,snapshot);
      else{
        const foe=arena.querySelector<HTMLElement>(previous.enemy?'.foe .fighter-body':'.fighter-ally[data-id="'+last.actor+'"]');
        const finalActor=next?.fighters.find(fighter=>fighter.id===acting?.id);
        await animateTurn(last.action,previous.enemy?last.feedback.map(event=>({...event,target:event.target==='foe'?'hero':'foe'})):last.feedback,
          last.skill,last.bossEnraged,{...snapshot,remoteRole:acting?.class,remoteBody:foe??undefined,remoteFemale:acting?.female,
            remoteStaff:acting?.staff,remoteWeapon:acting?.weapon,remoteShield:acting?.shield,
            finalActor,remoteGuardAfter:finalActor?.guard??0,remotePowerAfter:finalActor?.power??0,versusChampion:Boolean(previous.enemy)});
      }
    }
    if(boundary!==token||save&&fresh.revision<save.revision) return;
    if(modal.open&&(next&&!previous||result&&result.id!==renderedResult||view.team?.instance&&fresh.state.dungeon?.run?.teamInstance!==save?.state.dungeon?.run?.teamInstance)) modal.close();
    const entered=Boolean(next&&next.id!==save.state.multiplayerMatch);
    save=fresh;
    renderedCombat=next;
    socialStamp=stamp;
    if(last&&animate) inform(last.events.join(' '));
    render(fresh.state.walking?.path??[]);
    if(entered&&fresh.state.class==='guerreiro') gameAudio.play('espada_saque');
    if(!next&&result&&result.id!==renderedResult){
      renderedResult=result.id;
      gameAudio.play(result.victory||result.winner===view.self?'vitoria':'derrota');
      socialPanel.result(result);
    }
  },
  travel(point,kind){
    const p=save?.state;
    if(!p) return;
    if(kind==='room'&&p.dungeon?.run){
      walkToService(point,()=>socialPanel.menu(),p.dungeon.run,true);
      return;
    }
    if(kind!=='fight'){
      walkToService(point,()=>socialPanel.menu());
      return;
    }
    if(distance(p.pos,point)<=1&&!p.walking){socialPanel.menu();return;}
    const destination=cardinal(point).map(cell=>route(p.pos,cell))
      .filter(path=>path.length).sort((a,b)=>a.length-b.length)[0]?.at(-1);
    if(destination) void walkTo(destination,()=>socialPanel.menu());
    else inform('Escolha um caminho livre até o encontro.');
  },
  rewards(reward){return rewardGrid(reward,save!.state);},
});
async function act(action:string,data:object={},after?:()=>void){
  const match=socialPanel.view?.combat;
  if(match){
    if(match.actor!==socialPanel.view?.self){inform('Aguarde a vez de seu campeão.');return;}
    await socialPanel.command('turn',{id:match.id,turn:match.turn,action,target:targetEnemy,...data});
    after?.();
    return;
  }
  if(action!=='move') serviceArrival=undefined;
  await run(async()=>{
    const target=action==='attack'||action==='skill'||action==='special'?targetEnemy:undefined;
    const starting=action==='fight'||action==='dungeon'||action==='expeditionFight';
    const prepared=starting&&save?preloadHeroBattleArt(save.state):undefined;
    const beforeState=save?.state;
    const role=beforeState?.class;
    const skillIndex='skill' in data&&typeof data.skill==='number'?data.skill:undefined;
    if(starting&&save){
      const starter='spawn' in data&&typeof data.spawn==='number'?data.spawn:
        save.state.dungeon?.run?dungeonSpawn(save.state.dungeon.run):undefined;
      prepareCombatAudio(save.state,starter===undefined?[]:encounterParty(starter));
    }
    const reply=await api('/player/action','POST',{action,revision:save!.revision,target,...data});
    const result=reply.result!;
    if(reply.save) arena.querySelector<HTMLElement>('.fury-orb')?.style.setProperty('--fury',furyCharge(reply.save.state)+'%');
    if(potionAction(action)) gameAudio.play('pocao');
    const castId=role&&vfxActionId(role,action,skillIndex);
    const persistent=castId==='mago:escudo_magico'||castId===warriorGuard||castId===warriorPower;
    if(!persistent&&role&&skillIndex!==undefined&&action==='skill'&&skillsFor[role][skillIndex]?.hits===0&&save){
      playRelease(championAttackSound(save.state,action,skillIndex).release);
      const caster=arena.querySelector('.hero .fighter-body');
      if(caster&&skillsFor[role][skillIndex]?.effect?.kind==='guard') burst(caster,'bloqueio_escudo');
    }
    if(!starting&&!arena.hidden&&(result.feedback.length||persistent)){
      await animateTurn(action,result.feedback,skillIndex,result.bossEnraged,{
        areaCast:result.areaCast,final:reply.save?.state.battle?reply.save.state:undefined,finalBattle:reply.save?.state.battle,
        ownGuardAfter:reply.save?.state.battle?.guard?.turns??0,
        ownPowerAfter:reply.save?.state.battle?.power?.turns??0,
      });
      const stage=arena.querySelector('.battle-stage');
      if(stage&&(result.outcome==='Vitória'||result.outcome==='Derrota')) battlePose(stage,result.outcome==='Vitória'?'victory':'defeat');
    }
    else if(result.bossEnraged) gameAudio.play('furia',.65);
    await prepared;
    save=reply.save!;
    if(action==='fight'||action==='move') inform('');
    render(result.path);
    if(starting&&!beforeState?.battle&&save.state.battle&&save.state.class==='guerreiro') gameAudio.play('espada_saque');
    if(result.outcome==='Vitória'||result.outcome==='Derrota') gameAudio.play(result.outcome==='Vitória'?'vitoria':'derrota');
    if(action==='missionClaim'||action==='claimQuest'||action==='regionClaim'||
      result.events.some(event=>event.startsWith('Nova viagem rápida desbloqueada'))) gameAudio.play('missao_concluida');
    if(action==='openChest'||result.treasure) gameAudio.play('bau_aberto');
    if(starting&&result.feedback.length&&!arena.hidden) await animateTurn(action,result.feedback,undefined,undefined,{
      openingHp:beforeState?.hp,final:save.state,finalBattle:save.state.battle,ownGuardAfter:save.state.battle?.guard?.turns??0,
    });
    if(result.events.length) inform(result.events.join(' '));
    if(result.fusion) showFusionReceipt(fusionUI(),result.fusion);
    else if(result.reward) showVictory(result.reward,result.events);
    else if(result.treasure) showTreasure(result.treasure);
    else if(result.tutorial||result.context==='dungeon') showDungeonTutorial();
    else if(result.outcome) show(result.outcome,result.events.map(event=>text('p',event)));
    if(beforeState&&save&&!save.state.battle){
      const gained=save.state.level>beforeState.level;
      const recovered=potionAction(action)||action==='rest'||action==='expeditionShrine';
      if(gained) burst(result.reward?modal.querySelector('.dialog-header')??board:board,'subida_nivel');
      else if(recovered){
        if(save.state.hp>beforeState.hp) burst(board,'cura');
        if(save.state.mp>beforeState.mp) burst(board,'recuperacao_mana');
      }
    }
    after?.();
  });
}
function logout(){
  void run(async()=>{
    await api('/player/session','DELETE');
    token='';
    layoutPreference='landscape';
    window.screen.orientation?.unlock?.();
    socialPanel.reset();renderedCombat=undefined;renderedResult=socialStamp='';
    serviceArrival=undefined;
    sessionStorage.removeItem('tribo.session');
    save=null;
    inform('');
    render();
  });
}
function leaveLogin(){
  if(!stopLogin) return;
  stopLogin();
  stopLogin=undefined;
  shell.append(notice);
}
function login(){
  if(stopLogin) return;
  screen.innerHTML=`
    <section class="login-entry">
      <div class="login-art" aria-hidden="true"></div>
      <div class="login-viewport">
        <form class="login-form" aria-label="Entre no Vale">
          <h1>Entre no Vale</h1>
          <label>E-mail<input name="email" type="email" autocomplete="email" required placeholder="seu@email.com"></label>
          <label>Senha<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required placeholder="Mínimo de 8 caracteres"></label>
          <div class="row"><button type="submit" value="login">Entrar</button><button type="submit" value="register" class="secondary">Criar conta</button></div>
        </form>
      </div>
    </section>`;
  const form=screen.querySelector('form')!;
  form.append(notice);
  stopLogin=loginBackdrop(screen.querySelector('.login-art')!,screen.querySelector('.login-viewport')!);
  form.onsubmit=event=>{
    event.preventDefault();
    const which=(event as SubmitEvent).submitter as HTMLButtonElement;
    void run(async()=>{
      const reply=await api('/auth/'+(which?.value??'login'),'POST',Object.fromEntries(new FormData(form)));
      if(!reply.token){inform(reply.message??'Cadastro recebido.');return;}
      token=reply.token;
      layoutPreference='landscape';
      lockOrientation(layoutPreference);
      sessionStorage.setItem('tribo.session',token);
      leaveLogin();
      save=(await api('/player')).save??null;
      inform('');
      render();
    });
  };
}
function choose(){
  screen.replaceChildren(text('h1','Escolha seu personagem'),text('p','Escolha a aparência e a classe. As duas versões de cada classe têm os mesmos atributos.'));
  const name=document.createElement('input');
  name.placeholder='Nome do personagem';
  name.maxLength=22;
  name.setAttribute('aria-label','Nome do personagem');
  screen.append(name);
  const grid=text('div','','choices');
  let selected:{class:Class;female:boolean}|undefined;
  const cards:HTMLButtonElement[]=[];
  for(const job of Object.keys(classes) as Class[]) for(const female of [false,true]){
    const c=classes[job];
    const card=button('',()=>{
      selected={class:job,female};
      for(const other of cards) other.setAttribute('aria-pressed',String(card===other));
    },'choice '+job);
    card.setAttribute('aria-pressed','false');
    const portrait=figure(job,female);
    portrait.className='portrait';
    portrait.setAttribute('aria-hidden','true');
    card.append(portrait,text('strong',female?c.feminine:c.name),text('small',c.skills[0]),text('span',classIntroductions[job],'choice-description'));
    cards.push(card);
    grid.append(card);
  }
  screen.append(grid,button('Entrar no mapa',()=>void run(async()=>{
    if(!selected){inform('Escolha um personagem.');return;}
    const reply=await api('/player','POST',{name:name.value,...selected});
    save=reply.save!;
    inform(save.state.tutorial?'':'Toque no terreno para andar. Toque em um monstro para vê-lo.');
    render();
  })),button('Sair',logout,'secondary'));
}
function meter(label:string,current:number,max:number,style:string){
  const wrap=text('div','','meter '+style);
  const bar=document.createElement('progress');
  bar.max=max;
  bar.setAttribute('aria-label',label);
  wrap.append(text('span',''),bar);
  setMeterValue(bar,current);
  return wrap;
}
function setMeterValue(bar:HTMLProgressElement,current:number){
  bar.value=current;
  bar.dataset.current=String(current);
  bar.setAttribute('aria-valuetext',current+' de '+bar.max);
  const label=bar.previousElementSibling!;
  label.textContent=bar.getAttribute('aria-label')+' '+current+'/'+bar.max;
}
const attributes=['HP','MP','ATQ','MAG','DEF','RES','AGI','CRÍTICO','PRECISÃO','ESQUIVA','DANO MÁGICO DE HABILIDADE'];
const statLabel=(index:number,value:number)=>(value>0?'+':'')+value+(index===10?'%':index===7||index===8||index===9?' p.p.':'')+' '+attributes[index];
const oddsLabel=(odds:ReturnType<typeof strikeChances>)=>Math.round(odds.hit)+'% acerto · '+Math.round(odds.critical)+'% crítico';

function inventory(){openBackpack();}
function openBackpack(slot?:EquipmentSlot){
  const p=save!.state;
  const active=(['critical','arcane'] as const).flatMap(key=>{
    const seconds=Math.ceil(((p.boostExpires?.[key]??0)-Date.now())/1000);
    return seconds>0?[text('small',supplies[key].name+' · '+seconds+' s restantes')]:[];
  });
  if(p.xpVictories) active.push(text('small','Bônus de XP · '+p.xpVictories+' vitórias restantes'));
  const view=backpackView(p,{
    slot,
    equipment:item=>itemDetails(item,slot?{slot,back:()=>openBackpack(slot),onEquip:championPanel}:undefined),
    stack:stackDetails,stackIcon:inventoryStackIcon,
    recovery:recoveryBox,equipped:championPanel,expand:confirmBagExpansion,
  });
  if(active.length){
    const status=text('div','','bag-effects');
    status.append(...active);
    view.prepend(status);
  }
  show(slot?'Mochila · '+slot:'Mochila',[view,...(slot?[button('Voltar ao Campeão',championPanel,'secondary')]:[])]);
  if(currentTutorialStep(p.tutorial)==='bag') addLessonToDialog('bag','Conferi a mochila',[
    'Use os filtros para localizar as peças e as poções. Abra um item para conferir seus atributos.',
  ]);
  const training=missionView(p,'preparando-campeao',serverNow());
  if(!p.battle&&!p.dungeon&&training?.record&&training.state!=='claimed'&&!training.progress[0]) void act('missionBag');
}
function confirmBagExpansion(){
  const p=save!.state;
  const next=nextBagTier(p);
  if(!next) return;
  const confirm=button('Confirmar expansão',()=>void act('expandBag',{},inventory));
  confirm.disabled=p.gold<next.cost;
  show('Ampliar mochila',[text('p',next.capacity+' espaços por '+next.cost.toLocaleString('pt-BR')+' ouro.'),
    text('p','Saldo atual · '+p.gold.toLocaleString('pt-BR')+' ouro'),confirm,button('Voltar à mochila',inventory,'secondary')]);
}
function favoriteButton(id:string,back:()=>void){
  const favorite=isFavorite(save!.state,id);
  return button(favorite?'Remover dos favoritos':'Favoritar',()=>void act('favoriteItem',{id,favorite:!favorite},back),'secondary');
}
function stackDetails(stack:StackDefinition,exit=inventory,shopView=false){
  if(stack.kind==='book'){
    showBook(stack.book,exit,shopView);
    return;
  }
  const p=save!.state;
  const quantity=stackQuantity(p,stack);
  const back=()=>stackQuantity(save!.state,stack)>0?stackDetails(stack,exit,shopView):exit();
  const icon=inventoryStackIcon(stack);
  icon.classList.add('bag-preview');
  const actions:HTMLElement[]=[];
  const notes:HTMLElement[]=[];
  const supply=stack.kind==='supply'?supplies[stack.key]:undefined;
  if(stack.kind==='supply'){
    actions.push(useSupplyButton(p,stack.key,quantity,'Utilizar',back));
    notes.push(text('p','Nível necessário '+supplies[stack.key].level+' · Classe '+(stack.key==='arcane'?'Mago':'Todas')));
  }
  if(stack.upgrade) notes.push(text('p','Atributo ou uso futuro · '+stack.upgrade.futureUse));
  const price=supply?.price??stack.upgrade?.price;
  if(price){
    notes.push(text('p','Valor de venda · '+price+' ouro por unidade'));
    if(isFavorite(p,stack.id)) notes.push(text('small','Favorito · Protegido contra venda','gain'));
    else if(quantity>0&&atMerchant(p,supply?'supplies':'materials')){
      const sell=(amount:number,label:string)=>button(label+' · '+amount*price+' ouro',
        ()=>void act(supply?'sellSupply':'sellMaterial',{id:stack.id,quantity:amount},back));
      actions.push(sell(1,'Vender 1'));
      if(quantity>1) actions.push(sell(quantity,'Vender pilha'));
    }
  }
  const rarityId=stack.kind==='artifactMaterial'?artifactMaterials[stack.key].rarityId:undefined;
  const rarity=rarityId?artifactRarity(rarityId).name:supply?.rarity??stack.upgrade?.rarity??'Comum';
  const details=text('p',' · Quantidade '+quantity);
  details.prepend(rarityBadge(rarity,true,rarityId));
  show(stack.name,[icon,text('p',stack.description),details,...notes,...actions,
    favoriteButton(stack.id,back),button(shopView?'Voltar à loja':'Voltar à mochila',exit,'secondary')],'Fechar',shopView?p.gold:undefined);
}
function bookInfo(book:SkillBook){
  const skill=bookSkill(book);
  const icon=bookIcon(book.image);
  icon.classList.add('bag-preview');
  const sources=book.sources.filter(source=>bookSources[source].available).map(source=>bookSources[source].name);
  return [icon,rarityBadge(book.rarity),text('p',book.description),
    text('p',classes[skill.role].name+' / '+classes[skill.role].feminine+' · Nível '+skill.level+' · '+skill.cost+' MP'),
    text('strong',skill.name),text('p',skill.description),
    text('small',sources.length?'Onde encontrar · '+sources.join(', '):'Obtenção a definir')];
}
function showBook(book:SkillBook,exit:()=>void,shopView:boolean){
  const p=save!.state;
  const stack=stackDefinition(book.id)!;
  const quantity=stackQuantity(p,stack);
  const skill=bookSkill(book);
  const requirement=learnRestriction(p,book);
  const back=()=>stackQuantity(save!.state,stack)>0?showBook(book,exit,shopView):exit();
  const learn=button('Aprender habilidade',()=>show('Aprender '+skill.name+'?',[
    text('p','Uma unidade do livro será consumida e a habilidade ficará aprendida permanentemente.'),
    button('Confirmar aprendizado',()=>void act('learnSkill',{id:book.id},openSkillTree)),
    button('Voltar ao livro',back,'secondary'),
  ],'Cancelar'));
  learn.disabled=!!requirement||quantity<1;
  const notes=[...bookInfo(book),text('p','Quantidade '+quantity)];
  const price=book.price;
  if(price!==undefined) notes.push(text('p','Venda · '+price+' ouro por unidade'));
  if(requirement) notes.push(text('p',requirement));
  if(isFavorite(p,book.id)) notes.push(text('small','Favorito · Protegido contra venda','gain'));
  else if(price!==undefined&&atMerchant(p,'books')&&quantity>0){
    const sell=(amount:number,label:string)=>button(label+' · '+amount*price+' ouro',
      ()=>void act('sellBook',{id:book.id,quantity:amount},back));
    notes.push(sell(1,'Vender 1'));
    if(quantity>1) notes.push(sell(quantity,'Vender pilha'));
  }
  if(!learn.disabled&&!shopView) notes.unshift(...contextHelp('books',book.id));
  show(book.name,[...notes,learn,favoriteButton(book.id,back),button(shopView?'Voltar à loja':'Voltar à mochila',exit,'secondary')],'Fechar',shopView?p.gold:undefined);
}
function recoveryBox(){
  const p=save!.state;
  const entries=(p.backpack?.recovery??[]).map(entry=>{
    const stack=entry.kind==='stack'?stackDefinition(entry.id):undefined;
    const name=entry.kind==='equipment'?entry.item.name:stack!.name;
    const claim=button('Recolher '+name,()=>void act('claimRecovery',{id:recoveryKey(entry)},recoveryBox),'inventory-item');
    claim.prepend(entry.kind==='equipment'?equipmentIcon(entry.item):inventoryStackIcon(stack!));
    const rarityId=entry.kind==='equipment'?entry.item.artifact?.rarityId:
      stack?.kind==='artifactMaterial'?artifactMaterials[stack.key].rarityId:undefined;
    const rarity=rarityId?artifactRarity(rarityId).name:entry.kind==='equipment'?entry.item.rarity:stack?.kind==='book'?stack.book.rarity:stack?.kind==='supply'?supplies[stack.key].rarity:stack?.upgrade?.rarity;
    if(rarity){
      applyRarity(claim,rarity,rarityId);
      claim.append(rarityBadge(rarity,true,rarityId));
    }
    if(entry.kind==='stack') claim.append(text('small','Quantidade '+entry.quantity));
    claim.disabled=!canAddToBag(p,stack);
    return claim;
  });
  const grid=text('div','','inventory-grid');
  grid.append(...entries);
  show('Caixa de recuperação',[text('p',entries.length?
    'As recompensas ficam guardadas aqui até você ter espaço para recolher.':'Todas as recompensas foram recolhidas.'),
    grid,button('Voltar à mochila',inventory,'secondary')]);
}
type EquipmentDetailsOptions={slot?:EquipmentSlot;back?:()=>void;onEquip?:()=>void;shop?:()=>void};
function equipmentType(item:Pick<Item,'definition'|'slot'|'twoHanded'>){
  const definition=weaponDefinition(item.definition);
  if(!definition) return item.slot;
  const hands=item.slot==='Arma principal'?(item.twoHanded?' · Duas mãos':' · Uma mão'):'';
  return weaponTypes[definition.type]+' · '+item.slot+hands;
}
function armorSetDetails(p:Player,item:Pick<Item,'definition'|'legacyEquipment'>){
  const definition=armorDefinition(item.legacyEquipment?.definition??item.definition);
  if(!definition) return [];
  const count=equippedSetCount(p,definition.setId);
  return [text('p','Conjunto '+definition.setName+' · '+count+(count===1?' peça equipada':' peças equipadas'),'equipment-set')];
}
function itemDetails(item:Item,options:EquipmentDetailsOptions={}){
  const {shop,back=inventory,onEquip=back}=options;
  const p=save!.state;
  const worn=equippedSlot(p.equipped,item);
  const slot=worn??options.slot??preferredSlot(p,item);
  const favorite=isFavorite(p,equipmentKey(item));
  const actions:HTMLElement[]=[];
  const notes:HTMLElement[]=[];
  if(!shop){
    if(worn){
      const action=button('Desequipar',()=>void act('unequip',{id:item.id},onEquip));
      action.disabled=!canAddToBag(p);
      if(action.disabled) notes.push(text('small','Libere um espaço na mochila para desequipar.'));
      actions.push(action,button('Trocar equipamento',()=>openBackpack(worn),'secondary'));
    }else{
      notes.push(equipmentComparison(p,item,slot));
      const restriction=equipRestriction(p,item,slot);
      if(restriction) notes.push(text('small',restriction));
      if(!restriction||item.artifact){
        const equip=button('Equipar',()=>void act('equip',{id:item.id,slot},onEquip));
        equip.disabled=!!restriction||!canSwapEquipment(p,equipmentAfterSwap(p,item,slot));
        if(equip.disabled&&!restriction) notes.push(text('small','Libere espaço na mochila para a troca.'));
        actions.push(equip);
      }
    }
  }
  if(!worn&&!favorite&&gearResale(item)>0&&atEquipmentTrader(p)){
    actions.push(button('Confirmar venda · '+gearResale(item)+' ouro',()=>void act('sell',{id:item.id},back)));
  }
  if(!shop&&item.artifact&&artifactFusion){
    actions.push(button(item.fusionLocked?'Remover proteção de fusão':'Proteger da fusão',()=>{
      void act('protectArtifact',{id:item.id,protect:!item.fusionLocked},()=>{
        const current=save!.state.items.find(entry=>entry.id===item.id);
        if(current) itemDetails(current,options);
      });
    },'secondary'));
  }
  const icon=equipmentIcon(item);
  icon.classList.add('bag-preview');
  const itemLevel=text('p',' · Nível necessário '+item.level+(worn?' · Equipado em '+worn:''));
  itemLevel.prepend(rarityBadge(item.rarity,true,item.artifact?.rarityId));
  const utility=item.artifact?artifactUtility(item,p.class):'';
  show(itemName(item),[icon,text('p',item.description??'Equipamento para '+slot.toLowerCase()+'. Seus bônus são aplicados enquanto estiver equipado.'),
    itemLevel,
    ...(item.artifact?[text('p','Artefato · '+slot+(item.legacyEquipment?' · Acervo':' · Grau '+artifactGrade(item.artifact.tier)))]:[]),
    ...(utility?[text('small',utility)]:[]),
    text('p','Classe: '+(item.class?classes[item.class].name:'Todas')+' · Quantidade: 1'),
    ...(weaponDefinition(item.definition)||armorDefinition(item.definition)?[text('p',equipmentType(item))]:[]),
    ...armorSetDetails(p,item),
    text('p','Origem: '+item.origin+(gearResale(item)>0?' · Venda: '+gearResale(item)+' ouro':'')),
    ...(favorite?[text('small','Favorito · Protegido contra venda','gain')]:[]),
    ...equipmentBreakdown(item),...notes,...actions,
    favoriteButton(equipmentKey(item),()=>itemDetails(item,options)),
    button(shop?'Voltar à loja':'Voltar',back,'secondary')],'Fechar',shop?p.gold:undefined);
}

function equipmentBreakdown(item:Item){
  const level=upgradeLevel(item);
  const {base,improvement}=upgradeNumbers(item);
  const gem=socketBonus(item);
  const rows:HTMLElement[]=[];
  if(level&&item.stat!==undefined){
    rows.push(text('p','Atributo principal original · '+statLabel(item.stat,base)),
      text('p','Bônus de aprimoramento · '+statLabel(item.stat,improvement),'gain'));
  }
  if(item.socket&&gem){
    const stone=text('p',gems[item.socket].name+' inserida · '+statLabel(gem.stat,gem.bonus),'gain');
    stone.prepend(accessoryImage('pedras/'+gems[item.socket].image,'item-icon gem-icon'),' ');
    rows.push(stone);
  }
  const prefix=level||gem?'Total · ':'';
  return [...rows,...itemStats(item).map(([index,bonus])=>text('p',prefix+statLabel(index,bonus),'gain'))];
}

function finishArrival(){
  const open=serviceArrival;
  serviceArrival=undefined;
  open?.();
}

async function syncArrival(){
  if(!save?.state.walking){finishArrival();return;}
  if(working){window.setTimeout(()=>{if(board.dataset.walking==='false') void syncArrival();},45);return;}
  const current=save;
  let arrived=false;
  await run(async()=>{
    const reply=await api('/player/action','POST',{action:'stopWalk',revision:current.revision});
    if(save!==current||!reply.save) return;
    save=reply.save;
    const pending=save.state.walking;
    render(pending?.path??[]);
    if(reply.result?.events.length) inform(reply.result.events.join(' '));
    arrived=!pending;
  });
  if(arrived) finishArrival();
}

async function walkTo(target:Point,open?:()=>void,approach?:number){
  if(!save) return;
  if(working){
    serviceArrival=undefined;
    return;
  }
  if(modal.open) modal.close();
  serviceArrival=open;
  const before=save.revision;
  await act('move',{...target,approach});
  if(save?.revision===before){serviceArrival=undefined;return;}
  if(board.dataset.walking!=='true'&&!save?.state.walking) finishArrival();
}

function stopWalkIfMoving(){
  if(board.dataset.walking==='true'||save?.state.walking) stopWalk();
}

function stopWalk(){
  serviceArrival=undefined;
  if(working||!save) return;
  scene?.stopWalking();
  board.dataset.walking='false';
  void act('stopWalk');
}

function walkToService(target:Point,open:()=>void,inside?:DungeonRun,beside=false,exact=false){
  const p=save?.state;
  if(!p||working) return;
  if(p.battle||p.dungeon&&!inside){
    inform('Termine a batalha ou saia da masmorra primeiro.');
    return;
  }
  const position=(state:Player)=>inside?state.dungeon?.run?.pos??inside.pos:state.pos;
  const reached=(state:Player)=>{
    const from=position(state);
    return exact?distance(from,target)===0:inRange(from,target)&&(!beside||distance(from,target)>0);
  };
  const arrived=()=>{
    if(!save||!reached(save.state)) return;
    open();
  };
  if(reached(p)&&!p.walking&&board.dataset.walking!=='true'){
    serviceArrival=undefined;
    arrived();
    return;
  }
  let destination=target;
  if(inside){
    const path=cardinal(target).map(point=>dungeonRoute(inside,point))
      .filter(path=>path.length).sort((a,b)=>a.length-b.length)[0];
    if(!path){serviceArrival=undefined;inform('Escolha um caminho livre até o objeto.');return;}
    destination=path[path.length-1];
  }else if(!distance(p.pos,target)&&p.walking){stopWalk();return;}
  void walkTo(destination,arrived);
}

function openInn(title:string,target:Point){
  const open=(rested=false)=>{
    const p=save!.state;
    const [maxHp,maxMp]=stats(p);
    show(title,[text('p',rested?'Vida e mana restauradas.':'Recupere toda a vida e a mana. '+(innCost(p)?'Preço do descanso · '+innCost(p)+' ouro.':'Descanso gratuito.')),
      meter('HP',p.hp,maxHp,'hp'),meter('MP',p.mp,maxMp,'mp'),
      lessonTarget(button('Descansar',()=>void act('rest',{},()=>open(true))),'inn')]);
  };
  walkToService(target,()=>{open();recordMissionVisit('inn');},undefined,false,true);
}

function openForge(title:string){
  const p=save!.state;
  if(!atForge(p)){inform('Aproxime-se do ferreiro.');return;}
  const back=()=>openForge(title);
  const upgrade=button('Aprimorar equipamentos',()=>forgeList('upgrade',back));
  const socket=button('Inserir pedras preciosas',()=>forgeList('socket',back));
  const trade=button('Comprar e vender equipamentos',()=>shop('Equipamentos · '+title,back),'secondary');
  upgrade.prepend(forgeImage('upgrade'),' ');
  socket.prepend(forgeImage('socket'),' ');
  trade.prepend(forgeImage('hammer'),' ');
  show(title,[forgeImage('anvil','item-icon bag-preview'),upgrade,socket,trade]);
  recordMissionVisit('forge');
}

function forgeList(mode:'upgrade'|'socket',back:()=>void){
  const p=save!.state;
  const list=text('div','','inventory-grid');
  const reopen=()=>forgeList(mode,back);
  for(const item of p.items.filter(mode==='upgrade'?canUpgrade:canSocket)){
    const card=button(itemName(item),()=>mode==='upgrade'?upgradeDetails(item.id,reopen):socketDetails(item.id,reopen),'inventory-item');
    card.prepend(equipmentIcon(item));
    applyRarity(card,item.rarity,item.artifact?.rarityId);
    card.append(rarityBadge(item.rarity,true,item.artifact?.rarityId),text('small',equippedSlot(p.equipped,item)?'Equipado':'Na mochila'));
    list.append(card);
  }
  show(mode==='upgrade'?'Aprimorar equipamentos':'Inserir pedras preciosas',[
    list.childElementCount?list:text('p','Nenhum equipamento compatível.'),
    button('Voltar ao ferreiro',back,'secondary'),
  ]);
}

function forgeItemHeader(item:Item){
  const image=equipmentIcon(item);
  image.classList.add('bag-preview');
  const level=text('p',' · Aprimoramento atual +'+upgradeLevel(item));
  level.prepend(rarityBadge(item.rarity,true,item.artifact?.rarityId));
  return [image,level];
}

function upgradeDetails(id:string,back:()=>void){
  const p=save!.state;
  const item=p.items.find(entry=>entry.id===id);
  if(!item){back();return;}
  const plan=forgePlan(item);
  const material=plan&&stackDefinition(plan.material);
  const reason=upgradeRestriction(p,item,material);
  const step=upgradeLevel(item);
  const notes=forgeItemHeader(item);
  notes.push(...equipmentBreakdown(item));
  if(plan&&material){
    const candidate:Item={...item,forgeBase:upgradeNumbers(item).base,upgrade:step+1};
    const current=new Map(itemStats(item));
    const buy=button('Aprimorar',()=>void act('forge',{id,step},()=>upgradeDetails(id,back)));
    const cost=text('p','Necessário · '+plan.count+' '+material.name+' · Disponível '+stackQuantity(p,material));
    cost.prepend(inventoryStackIcon(material),' ');
    const ingredients=gatheringForgeRecipes[step];
    const alternate=button('Aprimorar com coleta',()=>void act('forge',{id,step,method:'gathering'},()=>upgradeDetails(id,back)),'secondary');
    alternate.disabled=p.gold<plan.gold||ingredients.some(([id,count])=>stackQuantity(p,stackDefinition(id)!)<count);
    notes.push(text('h3','Após aprimorar para +'+(step+1)),
      ...itemStats(candidate).map(([index,value])=>text('p',statLabel(index,current.get(index)??0)+' → '+statLabel(index,value),
        value>(current.get(index)??0)?'gain':'')),
      text('p',plan.gold+' ouro · Saldo '+p.gold),cost);
    buy.disabled=!!reason;
    if(reason) notes.push(text('small',reason));
    notes.push(buy,text('h3','Alternativa com recursos naturais'),...ingredients.map(([id,count])=>ingredientLine(id,count)),alternate);
  }else if(reason) notes.push(text('p',reason));
  show(itemName(item),[...notes,button('Voltar aos equipamentos',back,'secondary')]);
  if(plan&&material&&currentTutorialStep(p.tutorial)==='forge') addLessonToDialog('forge','Conferi o orçamento',[
    'Compare o ganho previsto com o custo e os materiais. Você pode voltar quando tiver o necessário.',
  ],id);
}

function socketDetails(id:string,back:()=>void,key?:SocketGem){
  const p=save!.state;
  const item=p.items.find(entry=>entry.id===id);
  if(!item){back();return;}
  const notes=[...forgeItemHeader(item),...equipmentBreakdown(item)];
  if(key===undefined){
    const stones=text('div','','inventory-grid');
    for(const gem of socketKeys){
      const stack=stackDefinition('gem:'+gem)!;
      const amount=stackQuantity(p,stack);
      const select=button(stack.name+' ×'+amount,()=>socketDetails(id,back,gem),'inventory-item');
      const bonus=socketBonus({socket:gem})!;
      select.prepend(inventoryStackIcon(stack));
      select.append(text('small',statLabel(bonus.stat,bonus.bonus)));
      applyRarity(select,gems[gem].rarity);
      stones.append(select);
    }
    show(itemName(item),[...notes,stones,button('Voltar aos equipamentos',back,'secondary')]);
    return;
  }
  const stack=stackDefinition('gem:'+key)!;
  const reason=socketRestriction(p,item,key);
  const reopen=()=>socketDetails(id,back);
  const replace=!!item.socket;
  const after=new Map(itemStats({...item,socket:key}));
  const before=new Map(itemStats(item));
  const changed=[...new Set([...before.keys(),...after.keys()])].filter(index=>(before.get(index)??0)!==(after.get(index)??0));
  const commit=button(replace?'Confirmar substituição':'Inserir pedra',
    ()=>void act('socketGem',{id,gem:key,confirm:replace},reopen));
  commit.disabled=!!reason;
  const selection=text('h3',stack.name+' · '+stackQuantity(p,stack)+' na mochila');
  selection.prepend(inventoryStackIcon(stack),' ');
  show(itemName(item),[...notes,selection,...changed.map(index=>{
    const current=before.get(index)??0;
    const next=after.get(index)??0;
    return text('p',statLabel(index,current)+' → '+statLabel(index,next),next>current?'gain':'loss');
  }),...(replace?[text('p','A pedra anterior voltará para a mochila.')]:[]),
  text('p',socketPrice+' ouro · Saldo '+p.gold),...(reason?[text('small',reason)]:[]),commit,
  button('Voltar às pedras',reopen,'secondary')]);
}

const shopSections=['Armas','Artefatos','Poções','Materiais','Skins','Kits','Moedas Rúnicas'] as const;
type ShopSection=typeof shopSections[number]|'Livros de habilidades';
type ShopNpc={stock:'all'|'supplies'|'books';back:()=>void};

function shop(title:string,backToForge?:()=>void,npc?:ShopNpc,
  section:ShopSection=npc?.stock==='books'?'Livros de habilidades':npc?.stock==='supplies'?'Poções':'Armas'){
  const p=save!.state;
  const select=(destination:ShopSection)=>shop(title,backToForge,npc,destination);
  const reopen=()=>select(section);
  const sellsGear=section==='Armas'||section==='Artefatos';
  const sellsSupplies=section==='Poções';
  const sellsBooks=section==='Livros de habilidades';
  const sellsMaterials=section==='Materiais';
  const currentGear=(item:Pick<Item,'slot'>)=>isArtifactSlot(item.slot)===(section==='Artefatos');
  const content=text('div','','shop-section');
  content.dataset.shopSection=section;
  const general=!npc||npc.stock==='all';
  if(general){
    const tabs=text('nav','','shop-tabs');
    tabs.setAttribute('aria-label','Categorias da loja');
    const visible=backToForge?shopSections.slice(0,2):shopSections;
    for(const label of visible){
      const tab=button(label,()=>select(label),'secondary');
      tab.setAttribute('aria-pressed',String(section===label));
      tabs.append(tab);
    }
    content.append(tabs);
  }
  if(sellsBooks) content.append(text('h3','Livros de habilidades'));
  const products=text('div','','inventory-grid');
  if(sellsSupplies) for(const key of supplyKeys){
    if(key==='arcane'&&p.class!=='mago') continue;
    const {name,cost,level,rarity}=supplies[key];
    const card=button(name,()=>purchaseSupplyDetails(key,reopen),'inventory-item');
    card.prepend(supplyIcon(key));
    applyRarity(card,rarity);
    card.append(rarityBadge(rarity),text('small',cost+' ouro · Nv. '+level));
    if(p.level<level) card.append(text('small','Libera no Nv. '+level));
    products.append(card);
  }
  if(sellsGear) for(const {gear,cost} of shopGear){
    if(!currentGear(gear)||gear.class&&gear.class!==p.class) continue;
    const equipped=p.items.some(item=>item.definition===gear.definition&&equippedSlot(p.equipped,item));
    const restriction=purchaseGearRestriction(p,gear);
    const card=button(gear.name,()=>purchaseDetails(gear,cost,equipped,reopen),'inventory-item');
    applyRarity(card,gear.rarity,gear.artifact?.rarityId);
    card.prepend(equipmentIcon(gear));
    const level=text('small',' · Nv. '+gear.level);
    level.prepend(rarityBadge(gear.rarity,true,gear.artifact?.rarityId));
    card.append(level,text('small',cost+' ouro'));
    if(equipped) card.append(text('small','Equipado','equipped-badge'));
    if(restriction) card.append(text('small','Libera no Nv. '+gear.level));
    products.append(card);
  }
  if(sellsBooks) for(const book of books){
    const cost=book.cost;
    if(cost===undefined||!book.sources.includes('merchant')||bookSkill(book).role!==p.class) continue;
    const details=button(book.name,()=>{
      const current=save!.state;
      const buy=button('Comprar · '+cost+' ouro',()=>void act('purchase',{id:book.id},reopen));
      buy.disabled=current.gold<cost||!canAddToBag(current,stackDefinition(book.id));
      show(book.name,[...bookInfo(book),buy,button('Voltar à loja',reopen,'secondary')],'Fechar',current.gold);
    },'inventory-item');
    applyRarity(details,book.rarity);
    details.prepend(bookIcon(book.image));
    details.append(rarityBadge(book.rarity),text('small','Nv. '+bookSkill(book).level+' · '+cost+' ouro'));
    products.append(details);
  }
  if(products.childElementCount) content.append(text('h3','Comprar'),products);

  const sales=text('div','','inventory-grid');
  if(sellsGear) for(const item of p.items){
    const equipped=equippedSlot(p.equipped,item);
    if(!currentGear(item)||!equipped&&gearResale(item)<=0) continue;
    const details=button(itemName(item),()=>itemDetails(item,{shop:reopen,back:reopen}),'inventory-item');
    applyRarity(details,item.rarity,item.artifact?.rarityId);
    details.prepend(equipmentIcon(item));
    const level=text('small',' · Nv. '+item.level);
    level.prepend(rarityBadge(item.rarity,true,item.artifact?.rarityId));
    details.append(level);
    details.append(equipped?text('small','Equipado','equipped-badge'):text('small',gearResale(item)+' ouro'));
    if(isFavorite(p,equipmentKey(item))) details.append(text('small','Favorito','equipped-badge'));
    sales.append(details);
  }
  for(const stack of stacks){
    if(!(stack.kind==='supply'?sellsSupplies:stack.kind==='book'?sellsBooks:sellsMaterials)) continue;
    const quantity=stackQuantity(p,stack);
    const product=stack.kind==='book'?stack.book:stack.kind==='supply'?supplies[stack.key]:stack.upgrade;
    if(!product||quantity<=0) continue;
    const details=button(stack.name+' ×'+quantity,()=>stackDetails(stack,reopen,true),'inventory-item');
    applyRarity(details,product.rarity);
    details.prepend(inventoryStackIcon(stack));
    details.append(rarityBadge(product.rarity),text('small',product.price+' ouro por unidade'));
    if(isFavorite(p,stack.id)) details.append(text('small','Favorito','equipped-badge'));
    sales.append(details);
  }
  if(sales.childElementCount) content.append(text('h3','Vender'),sales);
  if(!products.childElementCount&&!sales.childElementCount) content.append(text('p','Nenhum produto disponível em '+section+'.'));
  if(general&&!backToForge&&!sellsBooks){
    content.append(button('Livros de habilidades',()=>select('Livros de habilidades'),'secondary'));
  }
  show(title,[content,
    ...(backToForge?[button('Voltar ao ferreiro',backToForge,'secondary')]:[]),
    ...(npc?[button('Voltar à conversa',npc.back,'secondary')]:[])],'Fechar',p.gold,p.potions);
}

function useSupplyButton(p:Player,key:Supply,quantity:number,label:string,after?:()=>void){
  const product=supplies[key];
  const reason=supplyRestriction(p,key,quantity,stats(p));
  const use=button(label,()=>{
    if(product.effect.kind==='return'){
      const destination=returnPoints[product.effect.destination];
      show('Retornar ao Freixo?',[text('p','Uma unidade será consumida para retornar ao '+destination.name+'.'),
        button('Confirmar retorno',()=>void act('useSupply',{supply:key,confirm:true},()=>modal.close())),
        ...(after?[button('Voltar ao item',after,'secondary')]:[])],'Cancelar');
      return;
    }
    if(!after) modal.close();
    void act('useSupply',{supply:key},after);
  },'secondary');
  use.disabled=!!reason;
  if(reason) use.append(text('small',' · '+reason));
  return product.effect.kind==='restore'&&product.effect.resource==='hp'?lessonTarget(use,'potion'):use;
}
function purchaseSupplyDetails(key:Supply,back:()=>void){
  const p=save!.state;
  const product=supplies[key];
  const icon=supplyIcon(key);
  icon.classList.add('bag-preview');
  const quantity=document.createElement('input');
  quantity.type='number';
  quantity.min='1';
  quantity.step='1';
  quantity.value='1';
  quantity.id='supply-quantity';
  const label=text('label','Quantidade');
  label.setAttribute('for',quantity.id);
  const total=text('p','');
  total.setAttribute('aria-live','polite');
  const buy=button('Confirmar compra',()=>void act('purchase',{id:key,quantity:quantity.valueAsNumber},back));
  const update=()=>{
    const count=quantity.valueAsNumber;
    const cost=count*product.cost;
    const valid=Number.isSafeInteger(count)&&count>0&&Number.isSafeInteger(cost);
    const reason=purchaseSupplyRestriction(p,key)||(!valid?'Informe uma quantidade inteira.':
      cost>p.gold?'Ouro insuficiente.':!canAddToBag(p,stackDefinition(supplyId(key)))?'Mochila cheia.':'');
    total.textContent=(valid?'Total · '+cost.toLocaleString('pt-BR')+' ouro. ':'')+reason;
    buy.disabled=!!reason;
  };
  quantity.oninput=update;
  update();
  show(product.name,[icon,rarityBadge(product.rarity),text('p',product.description),
    text('p','Nível '+product.level+' · '+product.cost+' ouro por unidade'),label,quantity,total,buy,
    button('Voltar à loja',back,'secondary')],'Fechar',p.gold);
}
function purchaseDetails(gear:Omit<Item,'id'|'origin'>,cost:number,equipped:boolean,back:()=>void){
  const p=save!.state;
  const buy=button('Comprar · '+cost+' ouro',()=>void act('purchase',{id:gear.definition},back));
  const restriction=purchaseGearRestriction(p,gear);
  const icon=equipmentIcon(gear);
  icon.classList.add('bag-preview');
  const level=text('p',' · '+[equipmentType(gear),'Nv. '+gear.level,...(equipped?['Equipado']:[])].join(' · '));
  level.prepend(rarityBadge(gear.rarity,true,gear.artifact?.rarityId));
  const notes:HTMLElement[]=[
    ...(gear.description?[text('p',gear.description)]:[]),level,
    text('p','Classe: '+(gear.class?classes[gear.class].name:'Todas')+' · Venda: '+gear.price+' ouro'),
    ...armorSetDetails(p,gear),...itemStats(gear).map(([stat,bonus])=>text('p',statLabel(stat,bonus),'gain')),
  ];
  if(!restriction){
    const preview:Item={...gear,id:'preview:'+gear.definition,origin:'Loja'};
    const slot=preferredSlot(p,preview);
    if(!equipRestriction(p,preview,slot)) notes.push(equipmentComparison(p,preview,slot));
  }
  const reason=restriction||(!canAddToBag(p)?'Mochila cheia.':'')||(p.gold<cost?'Ouro insuficiente.':'');
  buy.disabled=!!reason;
  if(reason) notes.push(text('small',reason));
  show(gear.name,[icon,...notes,buy,button('Voltar à loja',back,'secondary')],'Fechar',p.gold);
}

function championPanel(){
  const p=save!.state;
  const xp=p.level<50?meter('XP',p.xp,xpRequired(p.level),'xp'):text('small','Nível máximo');
  const skills=button('Habilidades',openSkillTree,'secondary');
  const view=championView(p,xp,skills,(slot,item)=>{
    if(item) itemDetails(item,{slot,back:championPanel});
    else openBackpack(slot);
  });
  show('Campeão',[view]);
}
function worldMap(){
  const p=save!.state;
  const current=regionAt(p.pos);
  const cards=text('div','','world-list bodywide-list');
  for(const region of mapRegions){
    const card=text('article','','world-card map-overview-card');
    card.append(regionMiniMap(region),text('strong',region.name),
      text('small',region===current?'Região atual · Nível '+recommendedRange(region):'Nível recomendado '+recommendedRange(region)));
    const preview=button('Ver no mapa',()=>{
      if(!ready) return;
      modal.close();
      scene?.previewRegion(region);
      inform(region.name+' · Nível recomendado '+recommendedRange(region)+'.');
    },'secondary');
    preview.setAttribute('aria-label','Ver '+region.name+' no mapa');
    card.append(preview);
    const gate=portalStates(p).find(entry=>entry.region===region);
    if(gate) card.append(text('small',gate.unlocked?'Portal liberado':portalRequirement(gate.requiredBoss!,region.name)));
    if(region!==current){
      const enter=button('Caminhar até a entrada',()=>{
        const entrance=mapEntrance(region);
        if(distance(save!.state.pos,entrance)===0) return;
        modal.close();
        void walkTo(entrance);
      },'secondary');
      enter.setAttribute('aria-label','Caminhar até '+region.name);
      card.append(enter);
    }
    cards.append(card);
  }
  show('Mapa-múndi',[button('Ver todas as regiões',()=>{modal.close();scene?.previewWorld();},'secondary'),
    cards,button('Portal de viagem',travelPortal,'secondary')]);
}

function travelPortal(){
  const p=save!.state;
  const current=regionAt(p.pos);
  const origin=current?spot(current,'portal'):worldPortal;
  if(!inRange(p.pos,origin)||p.walking||board.dataset.walking==='true'){
    walkToService(origin,travelPortal);
    return;
  }
  const cards=text('div','','world-list');
  if(current){
    const home=button('Viajar ao Vale do Freixo',()=>{modal.close();void act('travel',{region:'vale'});},'secondary');
    cards.append(home);
  }
  for(const state of portalStates(p)){
    const {region,unlocked,requiredBoss}=state;
    if(region===current) continue;
    const card=text('article','','world-card portal-option '+(unlocked?'portal-active':'portal-locked'));
    const heading=text('strong',region.name);
    if(unlocked){
      card.append(effectImage('portal','portal-emblem'),heading,
        button('Viajar',()=>{modal.close();void act('travel',{region:region.id});},'secondary'));
    }else card.append(text('span','🔒','portal-lock'),heading,text('p',portalRequirement(requiredBoss!,region.name)));
    cards.append(card);
  }
  show('Portal de viagem',[cards,button('Mapa-múndi',worldMap,'secondary')]);
}

function regionalService(id:Service,destination?:Region){
  if(!save) return;
  const p=save.state;
  const current=regionAt(p.pos);
  if(id==='portal'){
    const region=destination??current;
    walkToService(region?spot(region,'portal'):worldPortal,travelPortal);
    return;
  }
  const region=destination??current;
  if(!region) return;
  const title=services[id].label+' · '+region.name;
  const target=spot(region,id);
  if(id==='quest'){goToMissionNpc(region.id);return;}
  if(id==='inn'){openInn(title,target);return;}
  const dungeon=id==='dungeon'?dungeonForRegion(region.id):undefined;
  if(dungeon&&!p.dungeon){
    walkToService(target,()=>expeditionDoor(dungeon));
    return;
  }
  if(id==='forge'){walkToService(target,()=>openForge(title));return;}
  if(id==='shop'){walkToService(target,()=>shop(title));return;}
  if(isExpansion(region)) return;
  if(distance(p.pos,target)>1){
    show(title,[text('p','Aproxime-se para interagir.'),button('Aproximar-se',()=>{
      walkToService(target,()=>regionalService(id));
    })]);
    return;
  }
  const reopen=()=>regionalService(id);
  const perform=(action:string,label:string)=>button(label,()=>void act(action,{},reopen));
  const resources=p.world?.resources?.[region.id]??0;
  if(id==='dungeon'){dungeonDialog(region.name,regionalDungeon(region),region.level);return;}
  if(id==='collect'){show(title,[text('p',region.material+' · '+resources+' na mochila'),perform('collectRegion','Coletar')]);return;}
  if(id==='chest'||id==='secret'){
    const action=id==='chest'?'openChest':'openSecret';
    const found=p.world?.chests?.includes(region.id+'-'+action);
    show(title,found?[text('p','Recompensa já coletada.')]:[
      text('p','Recompensa: '+region.level*6+' ouro e 3 '+region.material+'.'),
      perform(action,id==='chest'?'Abrir baú':'Revelar tesouro'),
    ]);
  }
}

function rewardTile(label:string,amount:number,icon:HTMLElement,rarity?:string,rarityId?:ArtifactRarityId){
  const tile=text('div','','reward-tile');
  tile.append(icon,text('span',label),text('strong','+'+amount));
  if(rarity){
    applyRarity(tile,rarity,rarityId);
    tile.append(rarityBadge(rarity,true,rarityId));
  }
  return tile;
}

function rewardGrid(reward:Reward,p:Player){
  const rewards=text('div','','reward-grid');
  const material=stackDefinition(reward.materialId);
  rewards.append(rewardTile('XP',reward.xp,itemIcon('xp')),rewardTile('Ouro',reward.gold,itemIcon('gold')),
    rewardTile(reward.material,reward.materialCount??1,material?inventoryStackIcon(material):itemIcon('material'),material?.upgrade?.rarity));
  const key=stackDefinition(reward.dungeonKey);
  if(key) rewards.append(rewardTile(key.name,1,inventoryStackIcon(key),'Incomum'));
  const bossMaterial=stackDefinition(reward.bossMaterial);
  if(bossMaterial) rewards.append(rewardTile(bossMaterial.name,1,inventoryStackIcon(bossMaterial),'Épico'));
  const fusionMaterial=stackDefinition(reward.fusionMaterial);
  if(fusionMaterial) rewards.append(rewardTile(fusionMaterial.name,1,inventoryStackIcon(fusionMaterial),'Raro','rare'));
  if(reward.runeCoins) rewards.append(rewardTile('Moeda Rúnica',reward.runeCoins,fusionIcon('moedas_runicas')));
  const gem=stackDefinition(reward.gem);
  if(gem?.upgrade) rewards.append(rewardTile(gem.name,1,inventoryStackIcon(gem),gem.upgrade.rarity));
  const book=stackDefinition(reward.book);
  if(book?.kind==='book') rewards.append(rewardTile(book.name,1,inventoryStackIcon(book),book.book.rarity));
  const addEquipment=(item:Item,inRecovery=false)=>{
    const requirements=p.level<item.level?' · Requer nível '+item.level:
      item.class&&item.class!==p.class?' · Para '+classes[item.class].name:'';
    rewards.append(rewardTile(item.name+requirements+(inRecovery?' · Na caixa':''),1,equipmentIcon(item),item.rarity,item.artifact?.rarityId));
  };
  for(const item of reward.items??(reward.item?[reward.item]:[])) addEquipment(item);
  for(const entry of reward.recovery??[]){
    if(entry.kind==='equipment') addEquipment(entry.item,true);
    else{
      const stack=stackDefinition(entry.id);
      if(stack?.kind==='artifactMaterial') rewards.append(rewardTile(stack.name+' · Na caixa',
        entry.quantity,inventoryStackIcon(stack),artifactRarity(artifactMaterials[stack.key].rarityId).name,artifactMaterials[stack.key].rarityId));
      else if(stack?.kind==='book'||stack?.kind==='gem'||stack?.kind==='supply'||stack?.kind==='boss'||stack?.kind==='dungeonKey') rewards.append(rewardTile(stack.name+' · Na caixa',
        entry.quantity,inventoryStackIcon(stack),stack.kind==='book'?stack.book.rarity:stack.kind==='supply'?supplies[stack.key].rarity:stack.kind==='boss'?'Épico':stack.upgrade?.rarity));
    }
  }
  if(reward.potions&&!reward.recovery?.some(entry=>entry.kind==='stack'&&entry.id===supplyId('health'))){
    rewards.append(rewardTile(supplies.health.name,reward.potions,supplyIcon('health'),supplies.health.rarity));
  }
  const foundSupply=stackDefinition(reward.consumable);
  if(foundSupply?.kind==='supply') rewards.append(rewardTile(foundSupply.name,1,supplyIcon(foundSupply.key),supplies[foundSupply.key].rarity));
  return rewards;
}

function showVictory(reward:Reward,events:string[]){
  const p=save!.state;
  const notes=[text('p',reward.monster+' derrotado.'),rewardGrid(reward,p)];
  if(reward.firstBossVictory) notes.unshift(text('p','Primeira vitória · +50% de XP e ouro','gain'));
  if(reward.questProgress) notes.push(text('p',quest.name+' · '+reward.questProgress+'/'+quest.count,'gain'));
  if(reward.dungeonStage) notes.push(text('p',reward.dungeonComplete?'Cripta concluída. Recompensa extra incluída.':'Etapa '+reward.dungeonStage+'/'+dungeonStages.length+' concluída.'));
  for(const event of events.filter(event=>event.includes('Mochila cheia')||event.startsWith('Nova viagem rápida desbloqueada'))) notes.push(text('p',event));
  if(reward.recovery?.length){
    const names=[...new Set(reward.recovery.map(entry=>entry.kind==='equipment'?entry.item.name:stackDefinition(entry.id)!.name))];
    notes.push(text('small','Na caixa: '+names.join(', ')),button('Abrir caixa de recuperação',recoveryBox,'secondary'));
  }
  if(reward.levels){
    const gains=classes[p.class].growth.flatMap((value,i)=>value?[attributes[i]+' +'+value*reward.levels]:[]);
    notes.push(text('strong','Nível '+p.level,'level-reward'),text('p',gains.join(' · '),'gain'));
  }
  if(p.level<50) notes.push(meter('XP',p.xp,xpRequired(p.level),'xp'));
  if(reward.expedition) notes.push(expeditionCompletion(reward.expedition));
  if(p.dungeon&&!p.dungeon.run) notes.push(button('Ver próxima etapa',()=>regionAt(p.pos)?regionalService('dungeon'):openLandmark('dungeon')));
  show('Vitória',notes,'Continuar aventura');
  if(currentTutorialStep(p.tutorial)==='victory'&&p.tutorial?.wonOpeningBattle) addLessonToDialog('victory','Conferi os ganhos',[
    'XP aumenta seu nível. O ouro pode ser usado em lojas e no ferreiro. Os itens recebidos vão para a mochila.',
  ]);
}

const legacyMissionProgress=(p:Player,region:MissionRegion)=>region==='vale'?p.quest:
  p.world?.quests?.[region as typeof regions[number]['id']];
function legacyMission(region:MissionRegion,interact=false){
  const p=save!.state;
  const area=mapRegions.find(entry=>entry.id===region);
  if(area&&isExpansion(area)) return;
  const old=legacyMissionProgress(p,region);
  if(!interact&&!old) return;
  const count=region==='vale'?quest.count:3;
  const name=region==='vale'?quest.name:'Expedição · '+area!.name;
  const card=text('article','','quest-legacy');
  card.append(text('strong',name),text('p',region==='vale'?'Derrote cinco slimes no Vale.':
    'Derrote três inimigos da região.'),text('small',region==='vale'?
      quest.xp+' XP · '+quest.gold+' ouro · '+quest.potions+' poções':area!.level*40+' XP · '+area!.level*10+' ouro'));
  if(old) card.append(meter(region==='vale'?'Slimes':'Inimigos',old.kills,count,'xp'));
  if(old?.claimed) card.append(text('p',missionStatus.claimed,'gain'));
  else if(interact&&!old) card.append(button(region==='vale'?'Aceitar missão':'Aceitar expedição',()=>
    void act(region==='vale'?'acceptQuest':'regionQuest',{},()=>questBoard(region))));
  else if(old&&old.kills>=count){
    if(interact) card.append(button(region==='vale'?'Entregar missão':'Entregar expedição',()=>
      void act(region==='vale'?'claimQuest':'regionClaim',{},()=>questBoard(region))));
    else card.append(text('p',missionStatus.ready,'gain'));
  }else if(old) card.append(text('small',missionStatus.active));
  return card;
}

type QuestTab=MissionCategory|'complete';
const missionTabs:Record<QuestTab,string>={main:'Principais',side:'Secundárias',daily:'Diárias',complete:'Concluídas'};
let questTab:QuestTab='main';
const missionKindIcon=(view:MissionView)=>view.state==='claimed'?'objetivo_concluido':view.state==='ready'?'missao_entrega':
  view.mission.category==='main'?'missao_principal':view.mission.category==='daily'?'ampulheta':'missao_secundaria';
function missionCurrentGoal(view:MissionView){
  const {mission,progress}=view;
  const index=mission.objectives.findIndex((goal,index)=>progress[index]<goal.count);
  const step=index<0?mission.objectives.length-1:index;
  return mission.objectives[step].label+' · '+progress[step]+'/'+mission.objectives[step].count;
}
function missionCard(view:MissionView,back:()=>void){
  const {key,mission,state}=view;
  const card=button(mission.name,()=>questDetails(key,back),'secondary quest-card');
  card.replaceChildren(questIcon(missionKindIcon(view)),text('strong',mission.name));
  card.append(text('small',missionCategory[mission.category]+' · '+missionStatus[state],'quest-state'),
    text('small',view.record?missionCurrentGoal(view):missionRegionName(mission.region)+' · Nível '+mission.level,'quest-card-goal'));
  return card;
}
function journal(tab:QuestTab=questTab){
  questTab=tab;
  const p=save!.state,now=serverNow();
  const tabs=text('nav','','quest-tabs');
  tabs.setAttribute('aria-label','Categorias do diário');
  for(const key of Object.keys(missionTabs) as QuestTab[]){
    const tabButton=button(missionTabs[key],()=>journal(key),'secondary');
    tabButton.setAttribute('aria-pressed',String(key===tab));
    tabs.append(tabButton);
  }
  const views=missionsFor(p,now);
  const page=text('div','','quest-list');
  const showOnPage=(view:MissionView)=>view.state!=='claimed'&&
    (view.state!=='locked'||(view.mission.category==='side'&&view.mission.level<=p.level+2));
  const entries=views.filter(view=>tab==='complete'?view.state==='claimed':
    view.mission.category===tab&&(tab==='daily'?view.expires!==undefined:showOnPage(view)));
  if(tab==='daily'){
    const rotation=text('p','Renovação diária à meia-noite do servidor (00h UTC).','quest-renewal');
    rotation.prepend(questIcon('ampulheta'));
    page.append(rotation);
    page.append(button('Baú diário',()=>openJourney('Diárias'),'secondary'));
    entries.sort((a,b)=>a.mission.name.localeCompare(b.mission.name));
  }
  for(const view of entries) page.append(missionCard(view,()=>journal(tab)));
  if(tab==='daily'){
    const pending=views.filter(view=>view.mission.category==='daily'&&view.expires===undefined&&view.state==='ready');
    if(pending.length) page.append(text('h3','Recompensas de dias anteriores'),...pending.map(view=>missionCard(view,()=>journal(tab))));
  }
  if(tab==='side'||tab==='complete'){
    for(const region of missionRegions){
      const old=legacyMissionProgress(p,region);
      if(!old||old.claimed!==(tab==='complete')) continue;
      const legacy=legacyMission(region);
      if(legacy) page.append(legacy);
    }
  }
  if(!page.firstChild) page.append(text('p',tab==='main'?'Fale com Lia no Vale do Freixo.':'Nenhuma missão nesta categoria.'));
  show('Diário de missões',[tabs,page,button('Semanais e eventos',()=>openJourney('Semanais'),'secondary')]);
}
function goToMissionNpc(region:MissionRegion){
  walkToService(missionNpc(region).position,()=>questBoard(region));
}
function questBoard(region:MissionRegion){
  const p=save!.state;
  if(!nearMissionNpc(p,region)) return;
  const list=text('div','','quest-list');
  const entries=missionsFor(p,serverNow()).filter(view=>view.mission.region===region&&view.state!=='claimed'&&
    (view.state!=='locked'||view.mission.category==='side'&&view.mission.level<=p.level+2));
  entries.sort((a,b)=>Number(b.state==='ready')-Number(a.state==='ready')||
    Number(b.mission.category==='main')-Number(a.mission.category==='main'));
  for(const view of entries) list.append(missionCard(view,()=>questBoard(region)));
  const old=legacyMission(region,true);
  if(old) list.append(old);
  if(!list.firstChild) list.append(text('p','Volte aqui quando houver novas missões.'));
  show(missionNpc(region).name,[text('p',missionRegionName(region)),list]);
}
function questDetails(key:string,back:()=>void){
  const p=save!.state;
  const view=missionView(p,key,serverNow());
  if(!view){back();return;}
  const {mission,state,progress}=view;
  const [issuer]=missionIssuers(mission.id);
  const who=issuer?npcDefinition(issuer):missionNpc(mission.region);
  const reopen=()=>questDetails(key,back);
  const perform=(action:string,label:string,secondary=false)=>
    lessonTarget(button(label,()=>void act(action,{id:key},reopen),secondary?'secondary':''),'mission');
  const caption=text('p',missionCategory[mission.category]+' · '+missionStatus[state],'quest-renewal');
  caption.prepend(questIcon(missionKindIcon(view)));
  const goals=text('ul','','quest-goals');
  mission.objectives.forEach((goal,index)=>{
    const complete=progress[index]>=goal.count;
    const line=text('li',goal.label+' · '+progress[index]+'/'+goal.count);
    if(complete) line.prepend(questIcon('objetivo_concluido'));
    goals.append(line);
  });
  const prizes=text('div','','reward-grid');
  prizes.append(rewardTile('XP',mission.reward.xp,itemIcon('xp')),rewardTile('Ouro',mission.reward.gold,itemIcon('gold')));
  for(const [id,amount] of missionRewardItems(mission,p.class)){
    const stack=stackDefinition(id)!;
    prizes.append(rewardTile(stack.name,amount,inventoryStackIcon(stack)));
  }
  const notes:HTMLElement[]=[caption,text('p',mission.description),
    text('small',who.name+' · '+missionRegionName(mission.region)),
    text('small','Nível recomendado '+mission.level+(mission.category==='daily'?' · Renova diariamente':' · Resgate único')),
    ...view.missing.map(requirement=>text('p',requirement,'quest-requirement')),text('h3','Objetivos'),goals,
    text('h3','Recompensas'),prizes];
  const near=nearMissionIssuer(p,mission);
  const remote=mission.category==='daily';
  const npc=()=>button('Ir falar com '+who.name,()=>issuer?speakToNpc(issuer):goToMissionNpc(mission.region),'secondary');
  if(state==='available') notes.push(near||remote?perform('missionAccept','Aceitar missão'):npc());
  if(state==='ready') notes.push(near||remote?perform('missionClaim',remote?'Resgatar recompensa':'Entregar missão'):npc());
  const tracked=p.missions?.tracked?.includes(key);
  if(tracked) notes.push(perform('missionTrack','Parar de acompanhar',true));
  else if(view.record&&state!=='claimed'){
    if((p.missions?.tracked?.length??0)<missionBalance.trackLimit) notes.push(perform('missionTrack','Acompanhar',true));
    else notes.push(text('small','Remova uma missão do acompanhamento para adicionar outra.'));
  }
  if(view.record&&state!=='claimed'&&mission.category==='side') notes.push(button('Abandonar missão',()=>{
    show('Abandonar '+mission.name+'?',[text('p','Os objetivos serão reiniciados se você aceitar a missão novamente.'),
      button('Confirmar abandono',()=>void act('missionAbandon',{id:key,confirm:true},back)),
      button('Voltar',reopen,'secondary')]);
  },'secondary'));
  notes.push(button('Voltar',back,'secondary'));
  show(mission.name,notes);
}

function inspectMissionObject(object:MissionObject){
  walkToService(object.position,()=>{
    if(!save||!activeMissionObjects(save.state).some(entry=>entry.id===object.id)) return;
    const crystal=object.art==='fragmento_cristal';
    const cooldown=crystal&&Number(save.state.world?.gathered?.gelo??0)>serverNow();
    const pickup=button('Coletar',()=>void act(crystal?'collectRegion':'missionCollect',{id:object.id},()=>modal.close()));
    pickup.disabled=cooldown;
    show(object.name,[questIcon(object.art,'objetos'),text('p',cooldown?'O recurso ainda está se regenerando.':
      object.art==='caixa_suprimentos'?'Suprimentos para seu primeiro aprimoramento.':'Objeto ligado ao objetivo da missão.'),pickup]);
  });
}
function recordMissionVisit(kind:'inn'|'forge'){
  const p=save?.state;
  if(!p||p.dungeon||!missionsFor(p,serverNow()).some(view=>view.record&&view.state!=='claimed'&&
    view.mission.objectives.some((goal,index)=>'event' in goal&&goal.event.kind===(kind==='inn'?'visitInn':'visitForge')&&
      (!goal.event.region||goal.event.region===(regionAt(p.pos)?.id??'vale'))&&view.progress[index]<goal.count))) return;
  void act('missionVisit',{id:kind});
}
function renderMissionTracker(p:Player){
  const now=serverNow();
  const tracked=(p.missions?.tracked??[]).flatMap(key=>{
    const view=missionView(p,key,now);
    return view?[view]:[];
  });
  if(!tracked.length) return;
  const panel=text('aside','','quest-tracker');
  panel.setAttribute('aria-label','Acompanhamento de missões');
  const minimized=p.missions?.minimized??false;
  const toggle=button(minimized?'Mostrar objetivos':'Minimizar objetivos',()=>
    void act('missionTracker',{minimized:!minimized}),'secondary');
  toggle.setAttribute('aria-expanded',String(!minimized));
  panel.append(toggle);
  if(!minimized) for(const view of tracked){
    const entry=button(view.mission.name,()=>questDetails(view.key,()=>journal(view.mission.category)),'secondary quest-tracker-entry');
    const complete=view.state==='ready'||view.state==='claimed';
    if(complete) entry.prepend(questIcon('objetivo_concluido'));
    entry.append(text('small',missionCurrentGoal(view)+(complete?' · '+missionStatus[view.state]:'')));
    panel.append(entry);
  }
  return panel;
}

let gathering:{id:string;timer:number}|undefined;
modal.addEventListener('close',()=>{
  if(!gathering||modal.open) return;
  const {id,timer}=gathering;
  gathering=undefined;
  clearTimeout(timer);
  if(save?.state.exploration?.pending?.id===id) void act('gatherCancel',{id});
});

function gatherProgress(site:ResourcePoint){
  const pending=save?.state.exploration?.pending;
  if(!pending||pending.id!==site.id) return;
  const bar=document.createElement('progress');
  bar.max=site.time;
  bar.setAttribute('aria-label','Progresso da coleta');
  const status=text('p','Coletando '+stackDefinition(site.stack)!.name+'…');
  const update=()=>{
    if(gathering?.id!==site.id) return;
    bar.value=Math.max(0,Math.min(site.time,site.time-(pending.readyAt-serverNow())));
    if(bar.value<bar.max) requestAnimationFrame(update);
  };
  const finish=()=>{
    if(gathering?.id!==site.id) return;
    if(working){
      gathering.timer=window.setTimeout(finish,120);
      return;
    }
    gathering=undefined;
    if(!modal.open){
      void act('gatherCancel',{id:site.id});
      return;
    }
    void act('gatherFinish',{id:site.id},()=>exploreDialog(site));
  };
  const timer=window.setTimeout(finish,Math.max(0,pending.readyAt-serverNow())+55);
  gathering={id:site.id,timer};
  show(site.name,[explorationIcon('recursos_mapa/'+site.art,'explore-portrait'),status,bar],'Cancelar coleta');
  update();
}

function exploreDialog(site:ExplorePoint){
  const p=save!.state;
  if(p.battle||p.dungeon||distance(p.pos,site.position)>1) return;
  const now=serverNow();
  const progress=p.exploration;
  if(site.kind==='resource'){
    const readyAt=progress?.resources?.[site.id]??0;
    const wait=Math.ceil((readyAt-now)/1000);
    const stack=stackDefinition(site.stack)!;
    const notes=[explorationIcon('recursos_mapa/'+site.art,'explore-portrait'),
      text('p',site.quantity+' × '+stack.name+' · '+site.time/1000+' s de coleta')];
    if(wait>0) notes.push(text('p','Esgotado · Reaparece em '+wait+' s.'));
    else notes.push(lessonTarget(button(progress?.pending?.id===site.id?'Retomar coleta':'Coletar',()=>
      void act('gatherStart',{id:site.id},()=>gatherProgress(site))),'gather'));
    show(site.name,notes);
  }else if(site.kind==='chest'){
    const when=progress?.chests?.[site.id];
    const wait=when!==undefined&&site.respawn?Math.ceil((when+site.respawn-now)/1000):0;
    const opened=when!==undefined&&(!site.respawn||wait>0);
    const view:HTMLElement[]=[dungeonImage('objetos/bau_'+(site.respawn?'comum':'especial')+'_'+(opened?'aberto':'fechado'),'explore-portrait')];
    if(opened) view.push(text('p',wait>0?'Já aberto · Renova em '+Math.ceil(wait/60)+' min.':'Tesouro único já recolhido.'));
    else if(site.level!==undefined&&p.level<site.level) view.push(text('p','Disponível no nível '+site.level+'.'));
    else view.push(button('Abrir baú',()=>void act('exploreChest',{id:site.id})));
    show(site.name,view);
  }else{
    const known=progress?.discoveries?.[site.id]!==undefined;
    show(site.name,[dungeonImage('interativos/santuario','explore-portrait'),text('p',site.description),
      known?text('p','Descoberta registrada','gain'):button('Registrar descoberta',()=>void act('exploreDiscover',{id:site.id},()=>exploreDialog(site)))]);
  }
}

function openExplorationLog(){
  const found=discoveries.filter(site=>save!.state.exploration?.discoveries?.[site.id]!==undefined);
  show('Descobertas',[...(found.length?found.map(site=>button(site.name,()=>show(site.name,[
    text('p',site.description),button('Voltar às descobertas',openExplorationLog,'secondary'),
  ]),'secondary')):[text('p','Passe perto de um marco antigo para registrar sua primeira descoberta.')]),
  button('Voltar ao menu',openMapMenu,'secondary')]);
}

function ingredientLine(id:StackId,count:number){
  const stack=stackDefinition(id)!;
  const available=stackQuantity(save!.state,stack);
  const label=text('p',stack.name+' · '+available+'/'+count,available>=count?'gain':'');
  label.prepend(inventoryStackIcon(stack),' ');
  return label;
}

function alchemyMenu(back:()=>void){
  const go=()=>alchemyMenu(back);
  show('Preparar poções · Elara',[
    text('p','Use materiais coletados para preparar as poções do jogo.'),
    ...potionRecipes.map(recipe=>{
      const buttonEl=button(supplies[recipe.id].name,()=>alchemyDetails(recipe.id,go),'secondary');
      buttonEl.prepend(supplyIcon(recipe.id),' ');
      return buttonEl;
    }),button('Voltar à conversa',back,'secondary'),
  ]);
}
function alchemyDetails(key:Supply,back:()=>void){
  const recipe=potionRecipes.find(entry=>entry.id===key)!;
  const product=supplies[key];
  const p=save!.state;
  const brew=button('Preparar poção',()=>void act('brewPotion',{id:key},()=>alchemyDetails(key,back)));
  brew.disabled=p.level<product.level||recipe.ingredients.some(([id,count])=>stackQuantity(p,stackDefinition(id)!)<count);
  show(product.name,[supplyIcon(key),text('p',product.description),text('p','Nível '+product.level),
    ...recipe.ingredients.map(([id,count])=>ingredientLine(id,count)),brew,button('Voltar às receitas',back,'secondary')]);
}

function fusionUI(){
  return {player:()=>save!.state,show,back:()=>npcDialogue('elara'),
    submit:(request:import('../shared/artifact-fusion.js').FusionRequest)=>act('fuseArtifacts',request)};
}

function speakToNpc(id:NpcId){
  const npc=npcDefinition(id);
  walkToService(npc.position,()=>{
    if(save!.state.npcsMet?.includes(id)&&!(id==='aldren'&&currentTutorialStep(save!.state.tutorial)==='npc')) npcDialogue(id);
    else void act('npcTalk',{id},()=>npcDialogue(id,true));
  });
}

function npcDialogue(id:NpcId,intro=false){
  const npc=npcDefinition(id);
  const p=save!.state;
  if(p.battle||p.dungeon||distance(p.pos,npc.position)>1) return;
  const back=()=>npcDialogue(id);
  const views=npcMissionViews(id);
  const art=text('div','','npc-dialogue');
  const chapter=storyProgress(p)[npc.chapter??-1];
  const phrase=intro?npc.intro:views.some(view=>view.state==='ready')?
    'Você voltou com o que combinamos. Vamos conferir os resultados.':
    chapter?.state==='complete'?'Suas descobertas já fazem parte da história de Eldrath.':npc.advice;
  const description=text('div','','npc-lines');
  description.append(text('strong',npc.job),text('p',phrase));
  art.append(npcPortrait(id),description);
  const choices=text('div','','npc-options');
  if(intro) choices.append(button('Pular introdução',back,'secondary'));
  choices.append(button('Conversar',()=>show(npc.name,[text('p',npc.advice),button('Voltar',back,'secondary')]),'secondary'));
  if(views.length){
    choices.append(button('Ver missões',()=>npcQuestBoard(id),'secondary'));
    const ready=views.filter(view=>view.state==='ready');
    if(ready.length) choices.append(button('Entregar missão',()=>ready.length===1?
      questDetails(ready[0].key,back):npcQuestBoard(id,true),'secondary'));
  }
  if(npc.trade){
    const title=npc.trade==='supplies'?'Loja de consumíveis':npc.trade==='books'?'Livros de poder':'Loja';
    choices.append(button('Comprar e vender'+(npc.trade==='supplies'?' consumíveis':npc.trade==='books'?' livros':''),
      ()=>shop(title+' · '+npc.name,undefined,{stock:npc.trade!,back}),'secondary'));
  }
  if(id==='elara'){
    choices.append(button('Preparar poções',()=>alchemyMenu(back),'secondary'));
    if(artifactFusion) choices.append(button('Fusão de artefatos',()=>openArtifactFusion(fusionUI()),'secondary'));
  }
  if(npc.skills) choices.append(button('Aprender habilidades',()=>npcBooks(id),'secondary'));
  if(npc.chapter!==undefined) choices.append(button('História de Eldrath',()=>openStory(back),'secondary'));
  if(npc.dungeon){
    const info=dungeonInfo(npc.dungeon);
    choices.append(button('Caminhar até '+info.name,()=>walkToService(info.entry,()=>expeditionDoor(npc.dungeon!)),'secondary'));
  }
  show(npc.name,[art,choices]);
}

function npcMissionViews(id:NpcId){
  const p=save!.state;
  return missionsFor(p,serverNow()).filter(view=>missionIssuers(view.mission.id).includes(id)&&view.state!=='claimed'&&
    (view.state!=='locked'||view.mission.level<=p.level+2&&view.mission.category==='side'));
}
function npcQuestBoard(id:NpcId,deliver=false){
  const back=()=>npcQuestBoard(id,deliver);
  const list=text('div','','quest-list');
  const views=npcMissionViews(id).filter(view=>!deliver||view.state==='ready')
    .sort((a,b)=>Number(b.state==='ready')-Number(a.state==='ready'));
  list.append(...views.map(view=>missionCard(view,back)));
  if(!views.length) list.append(text('p',deliver?'Nenhuma missão aguarda entrega.':'Volte quando houver novas missões.'));
  show(deliver?'Entregar missões':'Missões · '+npcDefinition(id).name,[list,
    button('Voltar à conversa',()=>npcDialogue(id),'secondary')]);
}

function npcBooks(id:NpcId){
  const p=save!.state;
  const back=()=>npcBooks(id);
  const choices=books.filter(book=>bookSkill(book).role===p.class&&stackQuantity(p,stackDefinition(book.id)!)>0)
    .map(book=>button(book.name,()=>showBook(book,back,false),'secondary'));
  show('Aprender habilidades',[
    text('p',choices.length?'Escolha um livro da sua mochila.':'Freya ensina com livros de poder. Você pode encontrá-los em recompensas ou adquirir um na loja.'),
    ...choices,button('Árvore de habilidades',openSkillTree,'secondary'),
    button('Voltar à conversa',()=>npcDialogue(id),'secondary'),
  ]);
}

function openStory(back=openMapMenu){
  const notes=text('div','','quest-list');
  const chapters=storyProgress(save!.state);
  chapters.forEach((chapter,index)=>{
    const entry=button((index+1)+'. '+chapter.title,()=>show(chapter.title,[
      text('p',chapter.story),text('small',npcDefinition(chapter.guide).name),
      text('p',chapter.state==='complete'?chapter.ending:chapter.next),
      button('Voltar à história',()=>openStory(back),'secondary'),
    ]),'secondary story-chapter');
    entry.disabled=chapter.state==='locked';
    entry.append(text('small',chapter.state==='complete'?'Concluído':chapter.state==='locked'?'Bloqueado':'Capítulo atual'));
    notes.append(entry);
  });
  show('História de Eldrath',[text('p',eldrathIntro),notes,button('Voltar',back,'secondary')]);
}

function openLandmark(id:Landmark){
  if(!save) return;
  const p=save.state;
  const spot=landmarks[id];
  if(id==='ranger'){goToMissionNpc('vale');return;}
  if(id==='forge'){walkToService(spot,()=>openForge(spot.name));return;}
  if(id==='merchant'){walkToService(spot,()=>shop(spot.name));return;}
  if(id==='dungeon'&&!p.dungeon){
    walkToService(spot,()=>expeditionDoor(dungeonForRegion('vale')!));
    return;
  }
  if(distance(p.pos,spot)>1){
    show(spot.name,[text('p','Aproxime-se para interagir.'),button('Aproximar-se',()=>{
      modal.close();
      void act('move',{x:spot.x,y:spot.y},()=>openLandmark(id));
    })]);
    return;
  }
  dungeonDialog(spot.name,dungeonStages,10);
}
function expeditionDoor(id:DungeonId){
  const p=save!.state;
  const info=dungeonInfo(id);
  const run=p.dungeon?.run;
  const record=p.dungeonLog?.[id];
  const remaining=Math.max(0,(record?.availableAt??0)-serverNow());
  const boss=encounter(dungeonSpawn({id,room:info.rooms.length-1}));
  const region=regionAt(info.entry);
  const begin=button(run?'Continuar':'Entrar',()=>{
    modal.close();
    void act('enterExpedition',{id});
  });
  begin.disabled=!run&&remaining>0;
  const notes=[
    dungeonImage('entradas/'+id,'encounter-art'),text('p',info.description),
    text('p','Nível recomendado '+info.level+' · '+info.difficulty+' · '+info.rooms.length+' salas'),
    text('p','Chefão final · '+boss.name),text('p','Bônus de conclusão · '+info.xp+' XP · '+info.gold+' ouro'),
    text('p','Entrada livre. '+dungeonKeys[info.key].name+' abre os baús especiais.'),
    text('p',remaining>0?'Disponível em '+Math.ceil(remaining/60_000)+' min':'Disponível agora'),begin,
  ];
  if(!run&&(!region||!isExpansion(region))){
    notes.push(button('Etapas da cripta',()=>region?
      dungeonDialog(region.name,regionalDungeon(region),region.level):dungeonDialog(landmarks.dungeon.name,dungeonStages,10),'secondary'));
  }
  show(info.name,notes,'Voltar');
}

function showDungeonTutorial(){
  show('Sua primeira masmorra',[
    text('p',contextLessons.dungeon.tip),
    text('p','Ande até o inimigo e escolha Enfrentar. A vitória libera a passagem. Confira o objetivo junto ao número da sala.'),
  ],'Começar a explorar');
}

function expeditionCompletion(result:NonNullable<Reward['expedition']>){
  const summary=text('section','','expedition-completion');
  summary.append(text('h3',result.name+' concluída'),
    text('p',result.rooms+' salas · '+result.xp+' XP · '+result.gold+' ouro na exploração'),
    text('p','Bônus '+(result.first?'da primeira conclusão':'de conclusão')+' · +'+result.bonusXp+' XP · +'+result.bonusGold+' ouro','gain'));
  const loot=document.createElement('details');
  loot.append(text('summary','Itens encontrados'));
  for(const [name,quantity] of Object.entries(result.loot)) loot.append(text('p',name+' ×'+quantity));
  summary.append(loot,text('small','Use o portal da sala para voltar ao mapa.'));
  return summary;
}

function showTreasure(treasure:DungeonTreasure){
  const grid=text('div','','reward-grid');
  if(treasure.gold) grid.append(rewardTile('Ouro',treasure.gold,itemIcon('gold')));
  for(const entry of treasure.items){
    const stack=stackDefinition(entry.id);
    const icon=stack?inventoryStackIcon(stack):entry.item?equipmentIcon(entry.item):itemIcon('material');
    grid.append(rewardTile(entry.name+(entry.stored?'':' · Na caixa'),entry.quantity,icon,entry.item?.rarity,entry.item?.artifact?.rarityId));
  }
  show(treasure.title,[grid]);
}

function leaveExpedition(){
  const run=save?.state.dungeon?.run;
  if(!run) return;
  if(run.complete){
    inform('Use o portal de saída da última sala.');
    return;
  }
  show('Sair da masmorra?',[
    text('p','Deseja sair da masmorra? Os itens já conquistados serão mantidos, mas o progresso desta tentativa será encerrado.'),
    button('Sair',()=>{modal.close();void act('leaveDungeon',{confirm:true});}),
  ],'Continuar explorando');
}

function inspectDungeonObject(id:DungeonInteract){
  const run=save?.state.dungeon?.run;
  if(!run||!roomObjects(run).includes(id)) return;
  walkToService(roomPoints[id],()=>{
    const state=save?.state;
    const current=state?.dungeon?.run;
    if(!state||!current||current.attempt!==run.attempt||current.room!==run.room) return;
    const info=dungeonInfo(current.id);
    const room=dungeonRoom(current);
    const gate=gateStatus(current);
    const perform=(label:string,action:string,data={})=>button(label,()=>{modal.close();void act(action,data);});
    if(id==='enemy'){
      const index=dungeonSpawn(current);
      const enemy=encounter(index,room.elite?'elite':undefined);
      const image=encounterArt(index);
      image.className='encounter-art';
      show(enemy.name+' · Nv. '+enemy.level,[
        image,text('p','Sala '+(current.room+1)+'/'+info.rooms.length+' · '+dungeonObjective(current)),
        current.teamInstance?button('Solicitar batalha em equipe',()=>socialPanel.offer('propose-room',{})):
          perform('Enfrentar','expeditionFight'),
      ],'Voltar');
    }else if(id==='door'||id==='lever'){
      const notes=[text('p',dungeonObjective(current))];
      if(id==='door'&&gate==='open') notes.push(perform('Avançar','expeditionGate'));
      else if(gate==='ready'&&Boolean(room.lever)===(id==='lever'))
        notes.push(perform(id==='lever'?'Acionar':'Abrir portão','expeditionGate',{open:true}));
      show(roomObjectLabel(current,id),notes,'Voltar');
    }else if(id==='chest'){
      const opened=current.chests.includes(current.room);
      const special=room.chest==='special';
      const key=stackDefinition('key:'+info.key)!;
      const open=perform('Abrir','expeditionChest');
      open.disabled=special&&stackQuantity(state,key)<1;
      show(roomObjectLabel(current,id),opened?[text('p','Você já recolheu a recompensa deste baú.')]:
        [text('p',special?'Requer '+key.name+'. Você tem '+stackQuantity(state,key)+'.':'Contém ouro, uma poção e material.'),open],'Voltar');
    }else if(id==='shrine'){
      const restore=perform('Usar santuário','expeditionShrine');
      const [hp,mp]=stats(state);
      restore.disabled=state.hp===hp&&state.mp===mp;
      show('Santuário de recuperação',current.shrineUsed?[text('p','Já utilizado nesta tentativa.')]:
        [text('p','Recupera até 50% da sua vida e mana. Disponível uma vez por tentativa.'),restore],'Voltar');
    }else if(id==='key'){
      show(dungeonKeys[info.key].name,[perform('Recolher','expeditionKey')],'Voltar');
    }else{
      show('Portal de saída',[perform('Voltar ao mapa','expeditionExit')],'Voltar');
    }
  },run,id==='enemy');
}

function dungeonDialog(title:string,stages:readonly number[],level:number){
  const p=save!.state;
  const region=regionAt(p.pos);
  const stage=p.dungeon?.stage??0;
  const monster=encounter(stages[stage],undefined,stage);
  const begin=button(stage?'Próxima etapa':'Entrar na cripta',()=>{modal.close();void act('dungeon');});
  const notes=[encounterArt(stages[stage]),text('p','Etapa '+(stage+1)+'/'+stages.length+' · '+monster.name+' · Nv. '+monster.level),
    text('p','Nível recomendado: '+level+' · Bônus final: '+(dungeonReward.xp+(region?.level??0)*15)+' XP e '+(dungeonReward.gold+(region?.level??0)*5)+' ouro'),begin];
  notes[0].className='encounter-art';
  if(p.dungeon){
    const potion=button('Usar poção · '+p.potions,()=>void act('potion',{},()=>region?regionalService('dungeon'):openLandmark('dungeon')),'secondary');
    potion.disabled=!p.potions||p.hp>=stats(p)[0];
    notes.push(potion,button('Sair da cripta',()=>{modal.close();void act('leaveDungeon');},'secondary'));
  }
  show(title,notes);
}
function areaSkillDetails(definition:SkillDefinition,rank:number){
  const area=definition.area!;
  const multiplier=skill(definition.role,definition.index,rank).multiplier.toLocaleString('pt-BR',{maximumFractionDigits:2});
  const effect=definition.effect;
  const chance=effect&&'chance' in effect&&effect.chance!==undefined?Math.round(effect.chance*100):0;
  const status=effect?.kind==='burn'?'queimadura por '+effect.turns+' turnos':
    effect?.kind==='freeze'?'congelamento por uma ação (PvE)':'atordoamento por uma ação (PvE)';
  return 'Área · '+skillElements[area.element]+' · Nv. '+definition.level+' · '+multiplier+'× '+(area.element==='physical'?'ATQ':'MAG')+' por alvo'+
    (chance?' · '+chance+'% de '+status:'');
}
function openSkillTree(){
  const p=save!.state;
  const branch=text('div','','skill-tree');
  const selected=activeSkills(p);
  for(const definition of skillsFor[p.class]){
    const {index}=definition;
    const rank=p.skillRanks?.[index]??0;
    const requirement=skillUpgradeRequirement(p,index);
    const learned=knowsSkill(p,definition);
    const node=text('article','','skill-node');
    const title=text('strong',definition.name);
    title.prepend(skillIcon(definition.icon),' ');
    node.append(
      title,
      text('small',(definition.mode==='fury'?'Especial · 100% Fúria':'Nv. '+definition.level+' · '+definition.cost+' MP')+' · Grau '+rank+'/'+maxSkillRank),
      text('p',definition.description),
      text('small',learned?'Aprendida':p.level<definition.level?'Bloqueada por nível':'Necessita de livro',learned?'gain':''),
    );
    if(definition.area) node.append(text('small',areaSkillDetails(definition,rank)));
    const book=bookForSkill(definition.id);
    if(book&&!learned) node.append(text('small',book.name));
    if(rank&&definition.hits) node.append(text('p','Bônus de dano: +'+rank*10+'%'));
    if(learned&&definition.mode!=='fury'){
      const isActive=selected.some(skill=>skill.id===definition.id);
      const toggle=button(isActive?'Remover da seleção':'Selecionar habilidade',
        ()=>void act('setActiveSkill',{id:definition.id,active:!isActive},openSkillTree),'secondary');
      toggle.disabled=!!p.battle||!isActive&&selected.length>=maxActiveSkills;
      node.append(toggle);
    }
    const upgrade=button(requirement||'Aprimorar · 1 ponto',()=>void act('upgradeSkill',{skill:index},openSkillTree),'secondary');
    upgrade.disabled=Boolean(requirement)||!!p.battle;
    node.append(upgrade);
    branch.append(node);
  }
  show('Árvore de habilidades',[text('p','Pontos disponíveis: '+skillPoints(p),'skill-points'),
    text('p','Habilidades ativas · '+selected.length+'/'+maxActiveSkills),branch]);
}
function encounterArt(id:number){
  const spawn=spawns[id];
  if(spawn.challenge){
    const image=new Image();
    image.src=challengeImage(spawn.challenge.image);
    image.alt='';
    return image;
  }
  if(spawn.regional) return regionalMonsterArt(spawn.regional);
  if(spawn.creature) return creatureArt(spawn.creature);
  return spawn.region&&spawn.index===5?regionBossArt(spawn.region):figure(spawn.kind);
}

function inspect(id:number){
  const player=save?.state;
  if(!player||working||player.battle||player.dungeon) return;
  serviceArrival=undefined;
  const enemy=spawnPosition(player,id);
  if(!encounterAvailable(player,id,serverNow())){
    inform('O inimigo está retornando. Volte mais tarde.');
    return;
  }
  if(nearEncounter(player,id)&&distance(player.pos,enemy)>0&&!player.walking&&board.dataset.walking!=='true'){
    showEncounter(id);
    return;
  }
  const path=approachEncounter(player,id);
  if(!path.length&&!(player.walking&&nearEncounter(player,id))){
    inform('Não há um caminho livre para se aproximar deste inimigo.');
    return;
  }
  void walkTo(path.at(-1)??player.pos,()=>{
    if(!save||!encounterAvailable(save.state,id,serverNow())||!nearEncounter(save.state,id)){
      inform('O inimigo mudou de lugar ou ficou indisponível.');
      return;
    }
    showEncounter(id);
  },id);
}

function showEncounter(id:number){
  const player=save!.state;
  const spawn=spawns[id];
  const rank=spawnRank(player,id);
  const m=encounter(id,rank);
  const fight=button('Enfrentar',()=>{
    modal.close();
    if(!save||!encounterAvailable(save.state,id,serverNow())||!nearEncounter(save.state,id)){
      inform('O inimigo precisa estar disponível, na mesma região e ao alcance.');
      return;
    }
    void act('fight',{spawn:id});
  });
  if(openingEnemy(player,id)) lessonTarget(fight,'fight');
  const difficultyNotes=()=>{
    if(currentTutorialStep(player.tutorial)==='difficulty'&&(player.respawn[id]??0)<=serverNow()){
      addLessonToDialog('difficulty','Comparei a dificuldade',[difficultyNames,difficultyLesson],id);
    }
  };
  const portrait=encounterArt(id);
  void preloadHeroBattleArt(player);
  portrait.className='encounter-art';
  const boss=m.tier==='boss';
  const party=encounterParty(id).map(member=>encounter(member,spawnRank(player,member)));
  const heroProfile=playerCombat(player);
  const enemyProfile=enemyCombat(m);
  const odds=text('p','Seus golpes: '+oddsLabel(strikeChances(heroProfile,enemyProfile))
    +' | '+m.name+': '+oddsLabel(strikeChances(enemyProfile,heroProfile)));
  const difficulty=encounterDifficulty(player,party);
  if(party.length>1){
    show('Grupo de '+party.length+' inimigos',[portrait,text('p',difficulty),odds,
      ...party.map(member=>text('p',member.name+' · Nv. '+member.level)),
      text('p',party.reduce((sum,member)=>sum+member.xp,0)+' XP · '+party.reduce((sum,member)=>sum+member.gold,0)+' ouro'),fight]);
    difficultyNotes();
    return;
  }
  const category=enemyCategory(m.tier,rank,spawn.challenge?.category==='miniboss');
  const tag=enemyCategories[category];
  const specialEncounter=boss||category==='miniboss';
  const gapInLevels=m.level-player.level;
  const material=spawn.challenge?.material;
  const info=text('p',tag.name+' · '+difficulty,'enemy-category');
  info.style.color=tag.color;
  if(tag.icon) info.prepend(tag.icon+' ');
  const rewards=[m.xp+' XP',m.gold+' ouro',...(material?[bossMaterials[material].name]:[]),
    boss&&!spawn.challenge?'equipamento garantido':'chance de equipamento'];
  const available=(player.respawn[id]??0)<=serverNow();
  const contextual=available?category==='elite'?'elite':specialEncounter?'boss':undefined:undefined;
  const notes=[portrait,info,text('p',rewards.join(' · ')),odds,...(contextual?contextHelp(contextual,id):[])];
  if(specialEncounter&&gapInLevels>=5) notes.push(text('p',
    'Atenção! Este inimigo é mais poderoso que seu campeão. Melhore seu nível e equipamentos antes de enfrentá-lo.','enemy-warning'));
  if(specialEncounter){
    const record=player.challengeLog?.[spawn.challenge?.id??legacyBossKey(spawn.region)];
    if(record) notes.push(text('p','Vitórias do campeão · '+record.wins));
    else if(boss) notes.push(text('p','Bônus da primeira vitória · +50% de XP e ouro'));
  }
  const remaining=(player.respawn[id]??0)-serverNow();
  if(remaining>0) notes.push(text('p','Disponível novamente em '+Math.ceil(remaining/60_000)+' min.'));
  else{
    notes.push(fight);
    if(socialPanel.view?.team?.leader===socialPanel.view?.self&&socialPanel.view?.team?.members.length!>=2){
      notes.push(button('Enfrentar em equipe',()=>socialPanel.offer('propose-fight',{spawn:id}),'secondary'));
    }
  }
  show(m.name+' · Nv. '+m.level,notes,specialEncounter?'Voltar':'Fechar');
  difficultyNotes();
}
function battleButton(label:string,symbol:string,run:()=>void,primary=false){
  const action=button(label,run,'battle-action'+(primary?' primary':''));
  const icon=text('span',symbol,'battle-icon');
  icon.setAttribute('aria-hidden','true');
  action.prepend(icon);
  return action;
}
const potionAction=(action:string)=>['useSupply','potion','manaPotion','drinkBoost','drinkXp'].includes(action);
const enemyResponseMs=2200;
function playRelease(release:readonly Sound[]){
  release.forEach((sound,index)=>gameAudio.play(sound,index===0?.83:.55));
}
function playImpact(event:TurnFeedback,impact:Sound,playBase=true){
  const sound=impactSound(event,impact);
  if(playBase) gameAudio.play(sound,.88);
  if(event.critical) gameAudio.play('critico',.42);
  else if(event.target==='hero'&&event.kind==='hit'&&!event.blocked&&sound!=='dano') gameAudio.play('dano',.22);
}
function prepareCombatAudio(p:Player,enemies:readonly number[]){
  const attacks=[championAttackSound(p,'attack'),championAttackSound(p,'special'),
    ...activeSkills(p).map(skill=>championAttackSound(p,'skill',skill.index)),
    ...enemies.flatMap(id=>{
      const spawn=spawns[id];
      const styles=spawn.challenge?[...spawn.challenge.skills,spawn.challenge.fury].flatMap(move=>{
        const style=move&&enemyTechniqueSound(move);
        return style?[style]:[];
      }):[];
      if(spawn.regional?.skill) styles.push(regionalTechniqueSound(spawn.regional.skill));
      return [enemyAttackSound(id),...styles.map(style=>enemyAttackSound(id,style))];
    })];
  gameAudio.prepare([...new Set(['escudo_bloqueio','escudo_magico','escudo_magico_bloqueio','magia_cura','furia',...attacks.flatMap(attack=>[...attack.release,attack.impact])] as Sound[])]);
  if(p.class==='guerreiro') gameAudio.prepare(['espada_saque']);
}
function animateDamageNumber(target:Element,event:TurnFeedback,reduced:boolean){
  const label=event.kind==='miss'?'Esquivou':(event.kind==='heal'?'+':'')+event.amount.toLocaleString('pt-BR')+
    (event.resource==='mp'?' MP':event.blocked?' · Bloqueio':'');
  const floating=text('span',label,'damage-number '+(event.target==='hero'?'incoming':'outgoing')+
    (event.critical?' critical':'')+(event.kind==='hit'?'':' '+event.kind)+(event.effect?' periodic-damage '+event.effect:'')+
    (event.resource==='mp'?' mana-recovery':event.blocked?' blocked':''));
  if(event.resource==='mp') floating.setAttribute('aria-label','Mana recuperada '+event.amount);
  if(event.critical) floating.setAttribute('aria-label','Dano crítico '+event.amount);
  if(event.effect==='burn') floating.setAttribute('aria-label','Dano de queimadura '+event.amount);
  if(event.effect==='bleed') floating.setAttribute('aria-label','Dano de sangramento '+event.amount);
  if(event.effect==='poison') floating.setAttribute('aria-label','Dano de veneno '+event.amount);
  target.append(floating);
  if(!reduced&&event.kind==='hit'){
    target.animate([{filter:'brightness(1)'},{filter:'brightness(1.55)'},{filter:'brightness(1)'}],
      {duration:165});
  }
  const number=floating.animate([
    {transform:'translate(-50%, 6px)',opacity:1},
    {transform:reduced?'translate(-50%, 6px)':'translate(-50%, -30px)',opacity:0},
  ],{duration:reduced?260:575,fill:'both'});
  return number.finished.catch(()=>{}).finally(()=>floating.remove());
}
async function animateTurn(action:string,feedback:TurnFeedback[],skillIndex?:number,bossEnraged?:true,
  {remoteRole,remoteBody,remoteFemale,remoteStaff,remoteWeapon,remoteShield,remoteGuardAfter,remotePowerAfter,
    versusChampion=false,areaCast,ownGuardAfter,ownPowerAfter,final,finalBattle,finalEnemy,finalActor,openingHp}:{
    remoteRole?:Class;remoteBody?:HTMLElement;remoteFemale?:boolean;remoteStaff?:string;
    remoteWeapon?:string;remoteShield?:string;remoteGuardAfter?:number;remotePowerAfter?:number;
    versusChampion?:boolean;areaCast?:AreaCast;ownGuardAfter?:number;ownPowerAfter?:number;
    final?:Pick<Player,'hp'|'mp'>;finalBattle?:Player['battle'];finalEnemy?:CombatView['enemy'];finalActor?:CombatView['fighters'][number];openingHp?:number;
  }={}){
  const stage=arena.querySelector<HTMLElement>('.battle-stage');
  const scene=stage?.parentElement;
  if(!stage||!scene) return;
  const reduced=reducedEffects();
  const animations:Promise<unknown>[]=[];
  const player=save?.state;
  const role=remoteRole??player?.class;
  const rage=role!==undefined&&isFuryAction(role,action,skillIndex);
  const skillId=role&&vfxActionId(role,action,skillIndex);
  const foeBody=(enemy?:number)=>stage.querySelector<HTMLElement>(enemy===undefined?'.foe .fighter-body':`.foe[data-enemy="${enemy}"] .fighter-body`);
  const offensive=action==='attack'||action==='skill'&&role!==undefined&&skillIndex!==undefined&&skillsFor[role][skillIndex]?.hits>0;
  const area=areaCast&&role&&skillIndex!==undefined&&areaCast.skillId===vfxActionId(role,action,skillIndex)?
    skillsFor[role][skillIndex]?.area:undefined;
  const phases=impactPhases(feedback,versusChampion,area&&areaCast?areaCast.impactIndices:undefined);
  const ledger=impactLedger(feedback);
  const heroSound=player&&role?championAttackSound({...player,class:role},action,skillIndex,remoteWeapon):undefined;
  const heroBody=stage.querySelector<HTMLElement>('.hero .fighter-body');
  const feedbackHero=remoteRole&&!versusChampion?remoteBody:heroBody;
  const bodyFor=(event:TurnFeedback)=>event.target==='hero'?feedbackHero:foeBody(event.enemy);
  if(!remoteRole) battlePose(stage,rage?'fury':action==='attack'?'attack':action==='skill'?'skill':
    feedback.some(event=>event.target==='hero'&&event.kind==='hit')?'hit':'battle-idle');
  let released=false;
  const release=()=>{
    if(!released&&heroSound&&stage.isConnected){released=true;playRelease(heroSound.release);}
  };
  const repeatRelease=()=>{if(heroSound&&stage.isConnected) playRelease(heroSound.release);};
  const meterFor=(body:HTMLElement,kind:'hp'|'mp'|'shield')=>
    body.closest('.fighter,.fighter-ally')?.querySelector<HTMLProgressElement>('.'+kind+' progress')??
    (kind==='hp'&&body.matches('.boss .fighter-body')?scene.querySelector<HTMLProgressElement>('.boss-health progress'):null);
  const write=(body:HTMLElement,kind:'hp'|'mp'|'shield',value:number)=>{
    const meter=meterFor(body,kind);
    if(!meter) return;
    setMeterValue(meter,Math.max(0,Math.min(value,meter.max)));
    if(kind==='hp'){
      const foe=body.closest('.foe');
      foe?.classList.toggle('defeated',meter.value===0);
      const select=foe?.querySelector<HTMLButtonElement>('.foe-select');
      if(select) select.disabled=meter.value===0;
    }
  };
  if(heroBody&&openingHp!==undefined) write(heroBody,'hp',openingHp);
  const statuses={burn:'Em chamas',bleed:'Sangramento',poison:'Envenenado',chill:'Agilidade ↓',
    curse:'Maldição',freeze:'Congelado',stun:'Atordoado',guard:'Defesa ↑'} as const;
  const present=(index:number,sound:Sound='dano',playBase=true,studio=false)=>{
    if(!stage.isConnected) return;
    ledger.present(index,event=>{
      const target=bodyFor(event);
      if(!target) return;
      const kind=event.resource==='mp'?'mp':'hp';
      const meter=meterFor(target,kind);
      if(meter&&(event.kind==='hit'||event.kind==='heal')) write(target,kind,impactMeterValue(meter.value,meter.max,event));
      if(event.amount>0||event.kind==='miss'){
        animations.push(animateDamageNumber(target,event,reduced));
        playImpact(event,sound,playBase);
      }
      const protection=activeStudioShield(target)??warriorAura(target,warriorGuard);
      if(event.blocked&&event.kind==='hit') protection?.contact();
      const effect=event.kind==='status'?undefined:feedbackEffect(event,sound);
      if(effect&&!studio&&!(event.blocked&&protection)) burst(target,effect);
      if(event.guardTurns!==undefined) write(target,'shield',event.guardTurns);
      for(const status of event.statuses??(event.appliedStatus?[event.appliedStatus]:[])){
        target.querySelector('[data-impact-status="'+status+'"]')?.remove();
        const label=text('small',statuses[status],'technique-status');
        label.dataset.impactStatus=status;
        target.append(label);
      }
      if(studio&&role==='guerreiro'&&!reduced&&event.kind==='hit'){
        const art=target.querySelector<HTMLElement>('picture,.fighter-art');
        if(art){
          const push=versusChampion?-8:8;
          animations.push(art.animate([{translate:'0'},{translate:push+'px 0',offset:.25},
            {translate:'0'}],{duration:240,easing:'ease-out'}).finished.catch(()=>{}));
        }
      }
    });
  };
  const actorImpact=(index:number,studio=false,playBase=true)=>present(index,heroSound?.impact,playBase,studio);
  const caster=remoteBody??heroBody;
  const studioOptions=player&&caster?{
    scene,caster,female:remoteRole?Boolean(remoteFemale):player.female,staff:remoteRole?remoteStaff:staffStyle(player),
    facing:versusChampion?'left' as const:'right' as const,quality:studioMageQuality(reduced),
    allies:[...(heroBody&&caster!==heroBody&&!versusChampion?[heroBody]:[]),
      ...Array.from(scene.querySelectorAll<HTMLElement>('.fighter-ally')).filter(ally=>ally!==caster)],
    opponents:versusChampion&&heroBody?[heroBody]:Array.from(stage.querySelectorAll<HTMLElement>('.foe .fighter-body')),
  }:undefined;
  let studioPresented=false;
  if(skillId&&studioOptions&&role){
    const impacts=visualImpacts(feedback,phases.direct,event=>versusChampion?'opponent':
      event.enemy===undefined?undefined:`enemy:${event.enemy}`);
    const body=(target:VfxTarget)=>target==='opponent'?heroBody??undefined:
      target==='caster'?caster??undefined:foeBody(Number(target.slice(6)))??undefined;
    const impact=(index:number)=>actorImpact(index,true);
    const visual={actionId:skillId,impacts,body,release,impact};
    const activation={...visual,phase:'activation' as const,impacts:[],release:()=>{},impact:()=>{}};
    if(role==='mago'){
      if(skillId==='mago:escudo_magico'){
        const shield=await studioMageShield(studioOptions);
        release();
        if(shield){
          await shield.formed;
          studioPresented=true;
        }else burst(studioOptions.caster,'bloqueio_escudo');
      }else if((offensive||rage)&&impacts.length){
        if(rage) await playStudioMage({...studioOptions,...activation});
        const recoveryIndex=skillId==='mago:drenagem_vida'?phases.effects.find(index=>{
          const event=feedback[index];
          // A mirrored PvP turn swaps hero and foe, including the caster's heal.
          return event.target===(versusChampion?'foe':'hero')&&event.kind==='heal'&&!event.resource&&event.amount>0;
        }):undefined;
        const recovery=recoveryIndex===undefined?undefined:visualImpacts(feedback,[recoveryIndex],()=> 'caster')[0];
        studioPresented=await playStudioMage({...studioOptions,...visual,phase:'cast',recovery});
      }
    }else if(role==='guerreiro'){
      const warrior={...studioOptions,
        weapon:remoteRole?remoteWeapon:player&&equippedItem(player,'Arma principal')?.definition,
        shield:remoteRole?remoteShield:player&&equippedItem(player,'Mão secundária')?.definition,
      };
      if(skillId===warriorGuard||skillId===warriorPower){
        const aura=await startWarriorAura(warrior,skillId);
        release();
        if(aura){
          await aura.formed;
          studioPresented=true;
        }else if(skillId===warriorGuard) burst(studioOptions.caster,'bloqueio_escudo');
      }else if((offensive||rage)&&impacts.length){
        if(rage) await playStudioWarrior({...warrior,...activation});
        studioPresented=await playStudioWarrior({...warrior,...visual,phase:'cast',repeatRelease,
          bleeding:impacts.some(event=>feedback[event.feedbackIndex].statuses?.includes('bleed')||
            feedback[event.feedbackIndex].appliedStatus==='bleed')});
      }
    }else if((offensive||rage)&&impacts.length){
      const archer={...studioOptions,
        weapon:remoteRole?remoteWeapon:player&&equippedItem(player,'Arma principal')?.definition,
        statuses:(index:number)=>feedback[index].statuses??[],repeatRelease,
      };
      if(rage) await playStudioArcher({...archer,...activation});
      studioPresented=await playStudioArcher({...archer,...visual,phase:'cast'});
    }
  }
  if(caster&&(skillId==='mago:escudo_magico'||skillId===warriorGuard)) write(caster,'shield',guardDuration);
  const outstanding=phases.direct.filter(index=>!ledger.has(index));
  if(!studioPresented&&outstanding.length&&role){
    try{
      if(rage&&caster){
        burst(caster,'furia');
        const targets=[...new Set(outstanding.flatMap(index=>{
          const target=bodyFor(feedback[index]);
          return target?[target]:[];
        }))];
        const impact=()=>{
          if(role==='arqueiro'&&heroSound&&stage.isConnected) gameAudio.play(heroSound.impact,.88);
          for(const index of outstanding) actorImpact(index,false,role!=='arqueiro'||feedback[index].kind==='miss'||Boolean(feedback[index].blocked));
        };
        if(reduced){release();impact();}
        else await animateFury(stage,role,targets,release,impact);
      }else if(area){
        release();
        for(const [order,index] of outstanding.entries()){
          const target=bodyFor(feedback[index]);
          if(target&&feedback[index].kind==='hit'){
            const effect=text('span','','area-provisional-impact');
            effect.dataset.element=area.element;
            effect.setAttribute('aria-hidden','true');
            target.append(effect);
            const motion=effect.animate([{opacity:1},{opacity:0}],{duration:reduced?180:420});
            animations.push(motion.finished.catch(()=>{}).finally(()=>effect.remove()));
          }
          actorImpact(index,false,order===0||feedback[index].kind==='miss'||Boolean(feedback[index].blocked));
        }
      }else if(!reduced&&offensive&&caster){
        const strikes=outstanding.flatMap(index=>{
          const target=bodyFor(feedback[index]);
          return target?[{index,body:target,miss:feedback[index].kind==='miss'}]:[];
        });
        if(role==='mago'&&heroSound){
          const element=projectileFor(heroSound.impact);
          await Promise.all(strikes.map(strike=>animateSpell(stage,element,strike.body,strike.miss,
            {release,impact:()=>actorImpact(strike.index)},caster)));
        }else if(player&&role!=='mago'){
          const physical=await animatePhysicalAttack(stage,{...player,class:role},strikes,order=>order?repeatRelease():release(),
            order=>actorImpact(strikes[order].index),{caster,remote:Boolean(remoteRole),weapon:remoteWeapon});
          await physical?.finished;
        }
      }
    }catch{
      // Missing or cancelled effects are reconciled through the same authorized results.
    }
  }
  for(const index of outstanding){
    if(ledger.has(index)) continue;
    release();
    actorImpact(index);
  }
  for(const index of phases.effects){
    const event=feedback[index];
    present(index,event.kind==='heal'&&potionAction(action)?'pocao':'dano');
  }
  if(bossEnraged&&stage.isConnected){
    gameAudio.play('furia',.65);
    const boss=foeBody();
    if(boss) burst(boss,'furia');
  }
  if(phases.response.length&&stage.isConnected){
    const delay=!versusChampion&&(offensive||rage)?enemyResponseMs:0;
    const duration=delay+phases.response.length*125+200;
    const clock=stage.animate([{},{}],{duration});
    const cues=phases.response.flatMap((index,order)=>{
      const event=feedback[index];
      const attacker=foeBody(event.enemy);
      const start=delay+order*125;
      if(attacker&&meterFor(attacker,'hp')?.value===0) return [];
      const sound=enemyAttackSound(event.enemy,event.attackStyle);
      const strike=event.kind==='hit'||event.kind==='miss';
      if(!reduced&&attacker&&strike){
        animations.push(attacker.animate([
          {translate:'0'},{translate:'-17px 0',offset:.42},{translate:'0'},
        ],{duration:200,delay:start,easing:'ease-in-out'}).finished.catch(()=>{}));
      }
      const launch=strike&&event.strikeStart!==false?
        [atBattleCue(stage,clock,start,()=>playRelease(sound.release))]:[];
      return [...launch,atBattleCue(stage,clock,start+(reduced||!strike?0:84),
        ()=>present(index,sound.impact))];
    });
    await Promise.all(cues);
    clock.cancel();
  }
  if(stage.isConnected){
    if(heroBody&&final){
      write(heroBody,'hp',final.hp);
      write(heroBody,'mp',final.mp);
    }
    if(heroBody&&ownGuardAfter!==undefined) write(heroBody,'shield',ownGuardAfter);
    if(remoteBody&&remoteGuardAfter!==undefined) write(remoteBody,'shield',remoteGuardAfter);
    if(remoteBody&&finalActor){
      write(remoteBody,'hp',finalActor.hp);
      write(remoteBody,'mp',finalActor.mp);
    }
    if(finalBattle) for(const unit of battleUnits(finalBattle)){
      const target=foeBody(unit.spawn);
      if(target) write(target,'hp',unit.hp);
    }
    if(finalEnemy){
      const target=foeBody();
      if(target){
        write(target,'hp',finalEnemy.hp);
        write(target,'mp',finalEnemy.mp);
        write(target,'shield',finalEnemy.guard??0);
      }
    }
  }
  await Promise.all(animations);
  await Promise.all([
    heroBody&&ownGuardAfter===0?activeStudioShield(heroBody)?.end():undefined,
    heroBody&&ownGuardAfter===0?warriorAura(heroBody,warriorGuard)?.end():undefined,
    heroBody&&ownPowerAfter===0?warriorAura(heroBody,warriorPower)?.end():undefined,
    remoteBody&&remoteGuardAfter===0?activeStudioShield(remoteBody)?.end():undefined,
    remoteBody&&remoteGuardAfter===0?warriorAura(remoteBody,warriorGuard)?.end():undefined,
    remoteBody&&remotePowerAfter===0?warriorAura(remoteBody,warriorPower)?.end():undefined,
  ]);
  if(stage.isConnected&&!remoteRole) battlePose(stage,'battle-idle');
}
function renderBattle(p:Player,battle:NonNullable<Player['battle']>,match?:CombatView){
  if(!reducedEffects()) void preloadFury(p.class).catch(()=>{});
  arena.dataset.terrain=terrainAt(spawnPosition(p,battle.spawn))??'forest';
  if(p.dungeon&&!regionAt(p.pos)) arena.dataset.terrain='ruins';
  const foe=battleEncounter(battle);
  const boss=!match?.enemy&&foe.tier==='boss';
  const a=stats(p);
  const content=text('div','','battle-content'+(match?' shared-battle':''));
  const top=text('div','','battle-top');
  const tools=text('div','','battle-tools');
  const fury=furyCharge(p);
  const finisher=special(p.class);
  const orb=button('' ,()=>void act('special'),'fury-orb');
  orb.style.setProperty('--fury',fury+'%');
  orb.disabled=fury<maxFury;
  orb.setAttribute('aria-label',finisher.name+' · Fúria '+fury+'%');
  orb.title=finisher.name+' · Fúria '+fury+'%';
  orb.append(text('span','','fury-liquid'),text('strong',fury+'%','fury-value'));
  const specialPanel=text('div','','battle-fury');
  const name=text('span',finisher.name+' · Fúria','fury-name');
  name.prepend(forgeImage('fury','fury-icon'));
  specialPanel.append(orb,name);
  tools.append(specialPanel,orientationButton());
  top.append(tools);
  if(match){
    const current=match.fighters.find(player=>player.id===match.actor);
    const indicator=text('div','','shared-turn');
    indicator.append(text('strong',(match.actor===socialPanel.view?.self?'Sua vez':'Vez de '+(current?.name??'outro campeão'))),
      text('small',Math.ceil(Math.max(0,match.deadline-serverNow())/1000)+' s','shared-clock'));
    top.append(indicator);
    if(match.mode==='coop'){
      const allies=text('div','','shared-allies');
      for(const ally of match.fighters.filter(player=>player.id!==socialPanel.view?.self)){
        const row=text('div','','fighter-ally');
        row.dataset.id=ally.id;
        const art=figure(ally.class,ally.female,'',ally.staff);
        art.className='fighter-art';
        row.append(art,text('small',ally.name+(ally.online?'':' · Offline')),
          meter('HP de '+ally.name,ally.hp,ally.maxHp,'hp'),meter('MP de '+ally.name,ally.mp,ally.maxMp,'mp'),
          ...(ally.guard||ally.class==='mago'||ally.class==='guerreiro'?[meter('Escudo',ally.guard??0,guardDuration,'shield shared-shield')]:[]));
        allies.append(row);
      }
      top.append(allies);
    }
  }
  const expedition=p.dungeon?.run;
  if(expedition) top.append(text('small',dungeonInfo(expedition.id).name+' · Sala '+(expedition.room+1)+'/'+dungeonInfo(expedition.id).rooms.length));
  else if(p.dungeon) top.append(text('small','Cripta do Freixo · '+(p.dungeon.stage+1)+'/'+dungeonStages.length));
  if(boss){
    top.append(text('span','Chefão · Nv. '+foe.level+(battle.enraged?' · Enfurecido':''),'battle-tag'+(battle.enraged?' enraged':'')),
      text('h1',foe.name),meter('Vida do chefão',battle.hp,foe.hp,'hp boss-health'));
  }
  const units=battleUnits(battle);
  const group=units.length>1;
  const stage=text('div','','battle-stage'+(group?' group-encounter':''));
  const hero=text('div','','fighter hero '+p.class);
  if(import.meta.env.DEV&&inspectPaperDoll) observePaperDoll(hero,p);
  hero.dataset.animation='battle-idle';
  const heroKey=p.class+':'+p.female+':'+staffStyle(p);
  if(battleHero?.key!==heroKey) battleHero={key:heroKey,element:heroBattleArt(p)};
  const heroArt=battleHero.element;
  const heroSprite=heroArt instanceof HTMLPictureElement?heroArt.querySelector('img')!:heroArt;
  heroSprite.className='fighter-art';
  heroArt.setAttribute('aria-hidden','true');
  const heroBody=text('div','','fighter-body');
  heroBody.append(heroArt);
  if(battle.power||battle.heroPoison||battle.heroChill||battle.heroCurse||Object.values(battle.potionEffects??{}).some(Boolean)){
    const effects=text('small',[
      ...(battle.power?['Ataque ↑ '+battle.power.turns]:[]),
      ...(battle.heroPoison?['Envenenado '+battle.heroPoison.turns]:[]),
      ...(battle.heroChill?['Agilidade ↓ '+battle.heroChill]:[]),
      ...(battle.heroCurse?['Maldição '+battle.heroCurse]:[]),
      ...(['strength','defense','magic'] as const).flatMap((key,index)=>{
        const effect=battle.potionEffects?.[key];
        return effect?[['ATQ','DEF','MAG'][index]+' ↑ '+effect.turns]:[];
      }),
    ].join(' · '),'technique-status');
    heroBody.append(effects);
  }
  const shield=meter('Escudo',battle.guard?.turns??0,guardDuration,'shield');
  const shieldProgress=shield.querySelector('progress')!;
  shieldProgress.setAttribute('aria-valuetext',(battle.guard?.turns??0)+' de '+guardDuration+' turnos de proteção');
  shield.title=battle.guard?'Absorção de '+Math.round(battle.guard.ratio*100)+'% por golpe':'Sem proteção ativa';
  hero.append(heroBody,text('strong',p.name+' · Nv. '+p.level),meter('HP',p.hp,a[0],'hp'),meter('MP',p.mp,a[1],'mp'),shield);
  if(!units.some(unit=>unit.hp>0&&unit.spawn===targetEnemy)){
    targetEnemy=units.find(unit=>unit.hp>0)?.spawn;
  }
  stage.append(hero);
  const formation=group?text('div','','foe-stack'):stage;
  if(group) formation.dataset.count=String(units.length);
  for(const unit of units){
    const enemy=match?.enemy?{...battleEncounter(unit),name:match.enemy.name,level:match.enemy.level,hp:match.enemy.maxHp}:battleEncounter(unit);
    const entry=spawns[unit.spawn];
    const category=enemyCategory(enemy.tier,unit.rank,entry.challenge?.category==='miniboss');
    const opponent=text('div','','fighter foe '+category+(unit.enraged?' enraged':''));
    opponent.dataset.enemy=String(unit.spawn);
    const foeKey=entry.challenge?.id??(entry.region&&entry.index===5?entry.region:entry.kind);
    let foeArt;
    if(match?.enemy){
      foeArt=figure(match.enemy.class,match.enemy.female,'-side',match.enemy.staff);
      opponent.classList.add('pvp-foe',match.enemy.class);
    }else if(entry.challenge){
      if(battleFoe?.key!==foeKey) battleFoe={key:foeKey,element:challengeBattleArt(entry.challenge.image)};
      foeArt=battleFoe.element;
    }else if(entry.regional) foeArt=regionalMonsterArt(entry.regional);
    else if(entry.creature) foeArt=creatureArt(entry.creature);
    else if(group) foeArt=foeBattleArt(entry.kind);
    else{
      if(battleFoe?.key!==foeKey) battleFoe={key:foeKey,element:entry.region&&entry.index===5?regionalBossBattleArt(entry.region):foeBattleArt(entry.kind)};
      foeArt=battleFoe.element;
    }
    const foeSprite=foeArt instanceof HTMLPictureElement?foeArt.querySelector('img')!:foeArt;
    foeSprite.className='fighter-art';
    foeArt.setAttribute('aria-hidden','true');
    const body=text('div','','fighter-body');
    body.append(foeArt);
    if(unit.burn&&unit.hp>0){
      const status=text('small','♨ '+unit.burn.turns,'burn-status');
      status.title=status.ariaLabel='Em chamas · '+unit.burn.turns+(unit.burn.turns===1?' turno':' turnos');
      body.append(status);
    }
    if(unit.bleed&&unit.hp>0) body.append(text('small','Sangramento · '+unit.bleed.turns,'technique-status'));
    if(unit.pendingSkill!==undefined) body.append(text('small','Preparando especial','technique-status enemy-warning'));
    if(unit.hardened&&unit.hp>0) body.append(text('small','Defesa ↑ '+unit.hardened,'technique-status'));
    opponent.append(body);
    if(!boss){
      const name=enemy.name+' · Nv. '+enemy.level+(category!=='common'?' · '+enemyCategories[category].name:'');
      if(group){
        const select=button(name,()=>{
          if(working) return;
          targetEnemy=unit.spawn;
          for(const option of formation.querySelectorAll('button')) option.setAttribute('aria-pressed',String(option===select));
        },'foe-select');
        select.setAttribute('aria-label','Selecionar alvo: '+name);
        select.setAttribute('aria-pressed',String(targetEnemy===unit.spawn));
        select.disabled=unit.hp===0;
        opponent.classList.toggle('defeated',select.disabled);
        opponent.append(select);
      }else opponent.append(text('strong',name));
      opponent.append(meter('HP do inimigo',unit.hp,enemy.hp,'hp'));
      if(match?.enemy){
        opponent.append(meter('MP do adversário',match.enemy.mp,match.enemy.maxMp,'mp'));
        if(match.enemy.guard||match.enemy.class==='mago'||match.enemy.class==='guerreiro'){
          opponent.append(meter('Escudo',match.enemy.guard??0,guardDuration,'shield'));
        }
      }
    }
    if(unit.poison>0&&unit.hp>0) opponent.append(text('small','Envenenado · '+unit.poison,'poison'));
    formation.append(opponent);
  }
  if(group) stage.append(formation);
  const log=text('p',notice.textContent??'','battle-log');
  log.setAttribute('role','status');
  const actions=document.createElement('nav');
  actions.className='battle-actions';
  actions.setAttribute('aria-label','Ações de batalha');
  const selected=activeSkills(p);
  function useBattleSkill(definition:SkillDefinition){
    if(!definition.area){
      void act('skill',{skill:definition.index});
      return;
    }
    const eligible=units.flatMap(unit=>{
      const target=stage.querySelector('.foe[data-enemy="'+unit.spawn+'"]');
      return unit.hp>0&&target?[target]:[];
    });
    for(const target of eligible) target.classList.add('area-eligible');
    const previous=[...actions.childNodes];
    const clear=()=>{
      for(const target of eligible) target.classList.remove('area-eligible');
      actions.replaceChildren(...previous);
    };
    const details=text('div','','area-skill-summary');
    details.append(text('strong',definition.name+' · '+definition.cost+' MP'),
      text('small',areaSkillDetails(definition,p.skillRanks?.[definition.index]??0)),
      text('small','Alvos: '+eligible.length+
        (new URLSearchParams(location.search).get('battle-vfx')==='legacy'?' · Apresentação clássica':'')));
    const cast=battleButton(definition.area.element==='physical'?'Executar':'Conjurar','✦',async()=>{
      cast.disabled=cancel.disabled=true;
      try{await act('skill',{skill:definition.index});}
      finally{if(actions.isConnected) clear();}
    },true);
    const cancel=battleButton('Cancelar','×',clear);
    actions.replaceChildren(details,cast,cancel);
    cast.focus({preventScroll:true});
  }
  const first=selected[0];
  const quick=battleButton(first?.name??'Habilidade rápida','✶',()=>{if(first) useBattleSkill(first);},true);
  if(first){
    quick.querySelector('.battle-icon')?.replaceWith(skillIcon(first.icon));
    quick.append(text('small',first.cost+' MP'+(first.area?' · Área':'')));
  }
  quick.disabled=!first||p.mp<first.cost;
  actions.append(
    lessonTarget(quick,'skill'),
    lessonTarget(battleButton('Atacar','⚔',()=>void act('attack')),'attack'),
    battleButton('Habilidades','✦',()=>{
      const abilities=selected.map(s=>{
        const rank=p.skillRanks?.[s.index]??0;
        const b=button(s.name+(rank?' · Grau '+rank:'')+' · '+s.cost+' MP'+(p.mp<s.cost?' · Mana insuficiente':''),()=>{modal.close();useBattleSkill(s);},'secondary');
        b.prepend(skillIcon(s.icon),' ');
        if(s.area) b.append(text('small',areaSkillDetails(s,rank)),text('small',s.description));
        b.disabled=p.mp<s.cost;
        return b;
      });
      show('Habilidades',abilities.length?abilities:[text('p','Nenhuma habilidade selecionada.')]);
    }),
    battleButton('Defender','◈',()=>void act('defend')),
    lessonTarget(battleButton('Itens','✚',()=>{
      const choices=supplyKeys.flatMap(key=>{
        if(match?.enemy&&key!=='health'&&key!=='mana') return [];
        const amount=stackQuantity(p,stackDefinition(supplyId(key))!);
        if(!amount) return [];
        const option=useSupplyButton(p,key,amount,supplies[key].name+' ×'+amount);
        option.prepend(supplyIcon(key),' ');
        option.append(text('small',' · '+supplies[key].short));
        return [option];
      });
      show('Itens',choices.length?choices:[text('p','A mochila está sem consumíveis.')],undefined,undefined,undefined,'battle-items');
    }),'potion'),
    battleButton('Fugir','➜',()=>void act('flee')),
  );
  if(match&&match.actor!==socialPanel.view?.self){
    for(const control of actions.querySelectorAll('button')) control.disabled=true;
    orb.disabled=true;
  }
  content.append(top,log,stage,actions);
  arena.replaceChildren(content);
  const restoreWarrior=(body:HTMLElement,female:boolean,facing:'left'|'right',guard?:number,power?:number)=>{
    const options={scene:content,caster:body,female,facing,quality:studioMageQuality(reducedEffects()),opponents:[]};
    if(guard) void startWarriorAura(options,warriorGuard,true);
    if(power) void startWarriorAura(options,warriorPower,true);
  };
  if(p.class==='guerreiro') restoreWarrior(heroBody,p.female,'right',battle.guard?.turns,battle.power?.turns);
  if(match?.enemy?.class==='guerreiro'){
    const opponent=stage.querySelector<HTMLElement>('.pvp-foe .fighter-body');
    if(opponent) restoreWarrior(opponent,match.enemy.female,'left',match.enemy.guard,match.enemy.power);
  }
  for(const ally of match?.mode==='coop'?match.fighters:[]){
    if(ally.class!=='guerreiro'||ally.id===socialPanel.view?.self) continue;
    const body=top.querySelector<HTMLElement>('.fighter-ally[data-id="'+ally.id+'"]');
    if(body) restoreWarrior(body,ally.female,'right',ally.guard,ally.power);
  }
  if(p.class==='mago'&&battle.guard?.turns){
    void studioMageShield({scene:content,caster:heroBody,female:p.female,staff:staffStyle(p),
      facing:'right',quality:studioMageQuality(reducedEffects()),allies:[],opponents:[]},true);
  }
  if(match?.enemy?.class==='mago'&&match.enemy.guard){
    const opponent=stage.querySelector<HTMLElement>('.pvp-foe .fighter-body');
    if(opponent) void studioMageShield({scene:content,caster:opponent,female:match.enemy.female,staff:match.enemy.staff,
      facing:'left',quality:studioMageQuality(reducedEffects()),allies:[],opponents:[]},true);
  }
}
function audioSettings(){
  const fields=text('div','','audio-settings');
  const settings=gameAudio.settings;
  const volumes=[['general','Volume geral'],['music','Volume da música'],['effects','Volume dos efeitos']] as const;
  for(const [key,name] of volumes){
    const row=text('label','','audio-volume');
    const value=document.createElement('output');
    const range=document.createElement('input');
    const label=text('span',name);
    range.type='range';
    range.min='0';
    range.max='100';
    range.value=String(Math.round(settings[key]*100));
    value.value=range.value+'%';
    range.addEventListener('input',()=>{
      gameAudio.set(key,Number(range.value)/100);
      value.value=range.value+'%';
    });
    range.setAttribute('aria-label',name);
    row.append(label,value,range);
    fields.append(row);
  }
  for(const [key,name] of [
    ['muteMusic','Silenciar música'],['muteEffects','Silenciar efeitos'],['muteAll','Silenciar todo o áudio'],
  ] as const){
    const row=text('label','','audio-mute');
    const checkbox=document.createElement('input');
    checkbox.type='checkbox';
    checkbox.checked=settings[key];
    checkbox.addEventListener('change',()=>gameAudio.set(key,checkbox.checked));
    row.append(checkbox,text('span',name));
    fields.append(row);
  }
  show('Configurações de áudio',[fields,button('Voltar ao menu',openMapMenu,'secondary')]);
}

function sendTutorial(action:string,data:object={},after?:()=>void){
  if(!save) return;
  void run(async()=>{
    const reply=await api('/player/action','POST',{action,revision:save!.revision,...data});
    save=reply.save!;
    if(reply.result?.events.length){
      inform(reply.result.events.join(' '));
      render();
    }else syncTutorial();
    after?.();
  });
}

function syncTutorial(){
  coach.sync(save?.state);
  if(ready&&save) scene?.updateTutorialTarget(save.state,serverNow());
}

function addLessonToDialog(step:'bag'|'forge'|'difficulty'|'victory',label:string,lines:string[],id?:string|number){
  const note=text('section','','tutorial-context');
  const confirm=button(label,()=>sendTutorial('tutorialInspect',{step,id},()=>note.remove()),'secondary');
  note.append(...lines.map(line=>text('p',line)),confirm);
  modal.querySelector('.dialog-body')?.prepend(note);
}

function contextHelp(context:Exclude<TutorialContext,'dungeon'>,id:string|number){
  if(save!.state.tutorial?.contexts.includes(context)) return [];
  const note=text('section','','tutorial-context');
  const lesson=contextLessons[context];
  note.append(text('h3',lesson.title),text('p',lesson.tip),
    button('Entendi',()=>sendTutorial('tutorialContext',{context,id},()=>note.remove()),'secondary'));
  return [note];
}

function openHelp(){
  const topics=text('div','','help-topics');
  for(const [title,...lines] of helpTopics()){
    const category=document.createElement('details');
    category.append(text('summary',title),...lines.map(line=>text('p',line)));
    topics.append(category);
  }
  const heading=text('p','Guia do iniciante');
  heading.prepend(beginnerGuideIcon());
  const replay=button('Repetir tutorial',()=>show('Repetir o tutorial?',[
    text('p','Seu campeão, equipamentos e missões serão preservados. A recompensa do tutorial pode ser recebida uma vez.'),
    button('Confirmar e repetir',()=>sendTutorial('tutorialReplay',{confirm:true},()=>modal.close())),
    button('Voltar à ajuda',openHelp,'secondary'),
  ],'Cancelar'),'secondary');
  replay.disabled=Boolean(save!.state.dungeon||save!.state.battle);
  show('Tutorial e Ajuda',[heading,topics,replay,button('Voltar ao menu',openMapMenu,'secondary')]);
}

function openJourney(tab:JourneyTab='Conquistas'){
  if(!save) return;
  show('Jornada do campeão',journeyView(save.state,serverNow(),festival,tab,openJourney,
    (action,data)=>void act(action,data,()=>openJourney(tab)),()=>journal('daily')));
}

function visualSettings(){
  const label=text('label','','audio-mute');
  const checkbox=document.createElement('input');
  checkbox.type='checkbox';
  checkbox.checked=effectPreference();
  checkbox.onchange=()=>setEffectsReduced(checkbox.checked);
  label.append(checkbox,text('span','Reduzir efeitos visuais'));
  show('Efeitos visuais',[label,button('Voltar ao menu',openMapMenu,'secondary')]);
}

function openMapMenu(){
  stopWalkIfMoving();
  const inExpedition=Boolean(save?.state.dungeon?.run);
  show('Menu do mapa',[
    ...(inExpedition?[]:[button('Mapa-múndi',worldMap,'secondary')]),
    button('Árvore de habilidades',openSkillTree,'secondary'),
    button('História de Eldrath',()=>openStory(),'secondary'),
    button('Jornada do campeão',()=>openJourney(),'secondary'),
    ...(inExpedition?[]:[button('Descobertas',openExplorationLog,'secondary')]),
    button('Configurações de áudio',audioSettings,'secondary'),
    button('Efeitos visuais',visualSettings,'secondary'),
    button('Tutorial e Ajuda',openHelp,'secondary'),
    button('Inventário',inventory,'secondary'),
    button('Campeão',championPanel,'secondary'),
    ...(!inExpedition&&artifactFusion?[button('Ir à Alquimista Elara',()=>speakToNpc('elara'),'secondary')]:[]),
    button('Multiplayer',()=>socialPanel.menu(),'secondary'),
    ...(inExpedition?[]:[button('Hospedaria',()=>{
      const position=save!.state.pos;
      const region=regionAt(position);
      openInn('Hospedaria · '+(region?.name??'Vale do Freixo'),innAt(position));
    },'secondary')]),
    button('Sair',()=>{modal.close();logout();},'secondary'),
  ]);
}
function render(path:Point[]=[]){
  clearTimeout(respawnTimer);
  const wasBattling=!arena.hidden;
  const boardWasHidden=board.hidden;
  const match=socialPanel.view?.combat;
  const battling=Boolean(save?.state.battle||save?.state.multiplayerMatch);
  if(battling||!save) keyboard.clear(false);
  gameAudio.scene(battling?'batalha':'exploracao');
  document.body.classList.toggle('in-login',!token);
  if(document.documentElement.dataset.layout!==(token?layoutPreference:'portrait')) refreshLayout();
  if(token) leaveLogin();
  syncTutorial();
  arena.hidden=!battling;
  shell.inert=battling;
  document.body.classList.toggle('in-battle',battling);
  document.body.classList.toggle('in-world',Boolean(save));
  if(save?.state.multiplayerMatch){
    if(match?.id!==save.state.multiplayerMatch){
      const reconnect=text('p','Reconectando à batalha…','shared-reconnect');
      reconnect.prepend(socialIcon('reconexao'));
      arena.replaceChildren(reconnect);
      return;
    }
    const player={...save.state,...match.selfBattle,battle:match.battle};
    prepareCombatAudio(player,battleUnits(match.battle).map(unit=>unit.spawn));
    renderBattle(player,match.battle,match);
    return;
  }
  if(save?.state.battle){
    prepareCombatAudio(save.state,battleUnits(save.state.battle).map(unit=>unit.spawn));
    renderBattle(save.state,save.state.battle);
    return;
  }
  if(wasBattling){
    battleHero=undefined;
    battleFoe=undefined;
    targetEnemy=undefined;
    arena.replaceChildren();
  }
  screen.hidden=false;
  board.hidden=!save;
  controls.hidden=!save;
  if(!save&&mapGame){
    mapGame.destroy(true);
    mapGame=undefined;
    scene=undefined;
    ready=false;
  }
  if(!token){login();return;}
  if(!save){choose();return;}
  const p=save.state;
  if(import.meta.env.DEV&&inspectPaperDoll) observePaperDoll(board,p);
  const expedition=p.dungeon?.run;
  const heading=text('div','','summary');
  const role=classes[p.class];
  const identity=text('div','','map-identity');
  identity.append(text('strong',p.name+' · Nv. '+p.level),
    text('small',(p.female?role.feminine:role.name)+' · '+(areaAt(p.pos)?.name??'Vale do Freixo')));
  const avatar=figure(p.class,p.female,'',staffStyle(p));
  avatar.className='map-avatar';
  heading.append(avatar,identity,text('span','◈ '+p.gold+' ouro'));
  screen.replaceChildren(heading,p.level<50?meter('XP',p.xp,xpRequired(p.level),'xp'):text('small','Nível máximo'));
  if(expedition){
    const info=dungeonInfo(expedition.id);
    const hud=text('div','','expedition-hud');
    hud.append(text('strong',info.name),text('small','Sala '+(expedition.room+1)+'/'+info.rooms.length+' · '+dungeonObjective(expedition)),
      button(expedition.complete?'Portal':'Sair',()=>expedition.complete?inspectDungeonObject('exit'):leaveExpedition(),'secondary'));
    screen.replaceChildren(hud);
  }
  if(!scene){
    preloadEffects();
    board.setAttribute('aria-busy','true');
    if(!mapEngine){
      if(!mapLoading){
        mapLoading=true;
        void import('./world.js').then(engine=>{
          mapEngine=engine;
          mapLoading=false;
          render(save?.state.walking?.path??[]);
        }).catch(()=>{
          mapLoading=false;
          const retry=button('Tentar carregar o mapa',()=>render(),'secondary');
          screen.append(retry);
          inform('O mapa não carregou. Verifique a conexão e tente novamente.');
        });
      }
      return;
    }
    scene=new mapEngine.World();
    scene.onMove=pt=>{
      serviceArrival=undefined;
      const run=save?.state.dungeon?.run;
      if(run){
        if(dungeonRoute(run,pt).length) void walkTo(pt);
        else stopWalkIfMoving();
        return;
      }
      if(!areaAt(pt)){stopWalkIfMoving();inform('Fim da área explorável.');return;}
      if(save&&(save.state.walking||distance(save.state.pos,pt))) void walkTo(pt);
      else stopWalkIfMoving();
    };
    scene.onMonster=inspect;
    scene.onPlayer=profile=>socialPanel.profile(profile);
    scene.onDungeonObject=inspectDungeonObject;
    scene.onMissionObject=inspectMissionObject;
    scene.onExplore=point=>walkToService(point.position,()=>exploreDialog(point));
    scene.onLandmark=openLandmark;
    scene.onNpc=speakToNpc;
    scene.onRegionService=regionalService;
    scene.onRest=()=>openInn('Hospedaria · Vale do Freixo',localInn);
    scene.onWalk=moving=>{
      board.dataset.walking=String(moving);
      if(!moving&&!keyboard.continueWalking()) void syncArrival();
    };
    scene.onWalkSoon=()=>keyboard.continueWalking();
    scene.onMapSelection=select=>keyboard.pointer(select);
    scene.onPose=(pose,frame)=>{
      board.dataset.pose=pose;
      board.dataset.walkFrame=String(frame);
    };
    scene.onReady=()=>{
      ready=true;
      if(save&&!save.state.battle) scene?.updateState(save.state,save.state.walking?.path??[],serverNow());
      board.setAttribute('aria-busy','false');
      scene?.scale.refresh();
    };
    mapGame=mapEngine.mountWorld(scene);
  }else if(ready){
    if(wasBattling||boardWasHidden) scene.scale.refresh();
    scene.updateState(p,path,serverNow());
  }
  const now=serverNow();
  window.clearTimeout(missionTimer);
  if(!p.battle) missionTimer=window.setTimeout(()=>{
    if(!save||save.state.battle) return;
    render();
    if(modal.open&&modal.querySelector('#dialog-title')?.textContent==='Diário de missões') journal();
  },nextMissionRenewal(now)-now+50);
  const respawns=[...Object.values(p.respawn),...Object.values(p.exploration?.resources??{}),...explorationChests.flatMap(site=>{
    const opened=p.exploration?.chests?.[site.id];
    return opened!==undefined&&site.respawn?[opened+site.respawn]:[];
  })].filter(t=>t>now);
  if(respawns.length&&!p.battle) respawnTimer=window.setTimeout(()=>{if(save?.state===p&&!working) render();else if(save?.state===p) respawnTimer=window.setTimeout(()=>{if(save?.state===p) render();},250);},Math.min(...respawns)-now+25);
  const zoom=button('+',()=>scene?.zoom(1.28),'secondary');
  zoom.setAttribute('aria-label','Aproximar mapa');
  const unzoom=button('−',()=>scene?.zoom(1/1.28),'secondary');
  unzoom.setAttribute('aria-label','Afastar mapa');
  const center=button('⌖',()=>scene?.recenter(),'secondary');
  center.setAttribute('aria-label','Centralizar no personagem');
  const camera=text('div','','map-camera');
  const angle=button('◩',()=>{
    const view=scene?.cycleAngle();
    if(view) inform(view);
  },'secondary');
  angle.setAttribute('aria-label','Mudar ângulo do mapa');
  const fit=button('⊞',()=>scene?.fitRegion(),'secondary');
  fit.setAttribute('aria-label','Ver região inteira');
  camera.append(angle,unzoom,fit,center,zoom);
  const shortcuts=text('nav','','map-shortcuts');
  shortcuts.setAttribute('aria-label','Navegação do jogo');
  const character=lessonTarget(battleButton('Campeão','♜',championPanel),'equip');
  const availableRewards=rewardCount(p,serverNow(),festival);
  for(const [label,glyph,run] of [
    ['Inventário','▤',inventory],['Habilidades','✦',openSkillTree],['Missões','',()=>journal()],
    ...(expedition?[]:[[p.dungeon?'Cripta':'Loja',p.dungeon?'◈':'◉',()=>regionAt(p.pos)?
      regionalService(p.dungeon?'dungeon':'shop'):openLandmark(p.dungeon?'dungeon':'merchant')]] as const),
    ['Menu','☰',openMapMenu],
  ] as const){
    const shortcut=battleButton(label,glyph,run);
    if(label==='Missões'){
      lessonTarget(shortcut,'mission');
      shortcut.prepend(questIcon('diario_missoes'));
    }
    if(label==='Inventário') lessonTarget(shortcut,currentTutorialStep(p.tutorial)==='potion'?'potion':'bag');
    if(label==='Menu') lessonTarget(shortcut,'inn');
    if(label==='Menu'&&availableRewards){
      shortcut.classList.add('journey-available');
      shortcut.title=availableRewards+' recompensas da jornada disponíveis';
    }
    shortcuts.append(shortcut);
  }
  shortcuts.prepend(character);
  if(socialPanel.enabled){
    const network=battleButton('Multiplayer','',()=>socialPanel.menu());
    network.setAttribute('aria-label','Multiplayer');
    network.classList.add('social-shortcut');
    network.prepend(socialIcon('cooperativo'));
    network.dataset.unread=String((socialPanel.view?.unread??0)+(socialPanel.view?.invitations.length??0)+(socialPanel.view?.proposal?1:0));
    shortcuts.append(network);
    shortcuts.style.setProperty('--shortcuts',String(shortcuts.childElementCount));
  }
  const stop=button('Parar caminhada',stopWalk,'secondary stop-walk');
  controls.replaceChildren(shortcuts,camera,stop);
  controls.append(scene.minimap.canvas);
  const tracker=!p.dungeon&&renderMissionTracker(p);
  if(tracker) controls.prepend(tracker);
  if(!expedition&&!tracker&&p.quest&&!p.quest.claimed){
    const objective=button(questStatus(p)==='ready'?'Entregue a missão a Lia':'Slimes · '+p.quest.kills+'/'+quest.count,journal,'secondary tracked-quest');
    controls.prepend(objective);
  }
}
void run(async()=>{
  const cfg=await api('/config');
  festival=cfg.festival;
  artifactFusion=Boolean(cfg.artifactFusion);
  online=Boolean(cfg.online);
  socialPanel.enabled=Boolean(cfg.multiplayer??cfg.online);
  mode.textContent=online?'Online':'Modo de teste';
  if(token) save=(await api('/player')).save??null;
  render();
});
render();

let presencePending=false;
let multiplayerConnected=true;
window.setInterval(()=>{
  if(!socialPanel.enabled||!token||!save||presencePending) return;
  const currentToken=token;
  presencePending=true;
  void Promise.all([
    api('/player/nearby').then(reply=>{
      if(currentToken===token&&ready) scene?.updatePresence(reply.players??[]);
    }),
    socialPanel.poll(),
  ]).then(()=>{multiplayerConnected=true;}).catch(()=>{
    multiplayerConnected=false;
    const timer=document.querySelector('.shared-clock');
    if(timer) timer.textContent='Sincronização indisponível';
  }).finally(()=>{presencePending=false;});
},multiplayer.pollMs);
window.setInterval(()=>{
  const match=socialPanel.view?.combat;
  const timer=document.querySelector('.shared-clock');
  if(match&&timer&&navigator.onLine&&multiplayerConnected) timer.textContent=Math.ceil(Math.max(0,match.deadline-serverNow())/1000)+' s';
},250);
