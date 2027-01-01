import type {EnemyAttackStyle,TurnFeedback} from '../shared/adventure.js';
import {creatures as c} from '../shared/creatures.js';
import {isFuryAction,spawns,type Player} from '../shared/game.js';
import {skillsFor} from '../shared/skills.js';
import {weaponDefinition} from '../shared/weapons.js';
import type {Sound} from './audio.js';

type AttackSound={release:readonly Sound[];impact:Sound};
const pair=(release:Sound,impact:Sound,...layer:Sound[]):AttackSound=>({release:[release,...layer],impact});
const sword=pair('espada_corte','espada_impacto');
const championSword=pair('espada_golpe_campeao','espada_impacto');
const bow=pair('arco_disparo','flecha_impacto','flecha_voo');
const crossbow=pair('besta_disparo','flecha_impacto','flecha_voo');
const beastBite=pair('animal_rosnado','animal_mordida');
const beastClaw=pair('animal_rosnado','animal_garras');
const bones=pair('esqueleto_ossos','espada_impacto');
const stone=pair('morning_star_movimento','pedra_impacto');
const venom=pair('magia_veneno','ferrao_venenoso');
const sting=pair('animal_garras','ferrao_venenoso');
const dragon=pair('dragao_rugido','pedra_impacto');
const arcane=pair('magia_arcana','magia_arcana');
const shadow=pair('magia_sombria','magia_sombria');
const fire=pair('magia_fogo','magia_fogo_impacto');
const ice=pair('magia_gelo','magia_gelo_impacto');
const lightning=pair('magia_eletrica','magia_eletrica_impacto');
const weapons={
  sword:championSword,flail:pair('flail_corrente','flail_impacto'),
  morningStar:pair('morning_star_movimento','morning_star_impacto'),
  axe:pair('espada_corte','morning_star_impacto'),hammer:stone,
  bow,crossbow,shield:pair('escudo_bloqueio','escudo_bloqueio'),staff:arcane,grimoire:arcane,
};

const mageSkills:Record<string,AttackSound>={
  'mago:bola_fogo':fire,'mago:lanca_gelo':ice,'mago:raio_eletrico':lightning,
  'mago:meteoro':fire,'mago:escudo_magico':pair('escudo_magico','escudo_magico'),
  'mago:drenagem_vida':shadow,
};
const arrowElements:Record<string,Sound>={
  'arqueiro:flecha_venenosa':'magia_veneno','arqueiro:flecha_flamejante':'magia_fogo','arqueiro:flecha_congelante':'magia_gelo',
};
export function championAttackSound(p:Pick<Player,'items'|'equipped'|'class'>,action:string,skillIndex?:number,weapon?:string):AttackSound{
  const skill=action==='skill'&&skillIndex!==undefined?skillsFor[p.class][skillIndex]:undefined;
  if(isFuryAction(p.class,action,skillIndex)){
    if(p.class==='mago') return pair('furia_mago',fire.impact);
    if(p.class==='arqueiro') return pair('furia_arqueiro_voo','furia_arqueiro_impacto');
    return pair('furia_guerreiro','pedra_impacto');
  }
  if(p.class==='mago') return skill?.area?{fire,ice,lightning,physical:arcane}[skill.area.element]:
    skill&&mageSkills[skill.id]||arcane;
  if(skill?.id==='guerreiro:impacto_escudo'||skill?.effect?.kind==='guard') return weapons.shield;
  if(skill?.effect?.kind==='power') return pair('furia','furia');
  const gear=p.items.find(item=>item.id===p.equipped['Arma principal']);
  const definition=weaponDefinition(weapon??gear?.definition??'');
  const base=definition?weapons[definition.type]:p.class==='arqueiro'?bow:championSword;
  const element=skill&&arrowElements[skill.id];
  return element?{release:[...base.release,element],impact:base.impact}:base;
}

const undead=new Set<number>([c.zombieDeer,c.skeletonMage,c.skullBoar,c.skullBear]);
const stoneBodies=new Set<number>([c.stoneMan,c.cyclops]);
const biting=new Set<number>([c.grayWolf,c.whiteWolf,c.monsterSnake,c.monsterRat,c.giantWorm]);
const claws=new Set<number>([c.blackEagle,c.redEagle,c.threeEyedCrow,c.hippogriff,c.oneEyedMonkey,c.whiteMonkey]);
const insects=new Set<number>([c.cockroach,c.monsterInsect,c.giantSpider]);
const byRegionalId:Readonly<Record<string,AttackSound>>={
  sanguessuga_gigante:sting,crocodilo_musgo:beastBite,sapo_venenoso:venom,guardiao_pantano:stone,
  escorpiao_gigante:sting,vibora_deserto:beastBite,saqueador_esqueletico:bones,golem_arenito:stone,
  lobo_branco:beastBite,aranha_glacial:sting,elemental_gelo:ice,troll_neves:stone,
  espadachim_esqueleto:bones,espectro_sombrio:shadow,cervo_zumbi:bones,mago_esqueleto:bones,
  gosma_magma:fire,morcego_fogo:beastClaw,cao_obsidiana:beastBite,demonio_basalto:stone,
};
const byChallenge:Readonly<Record<string,AttackSound>>={
  'hidra-pantano':pair('dragao_rugido','animal_mordida'),'javali-blindado':beastBite,
  'cogumelo-venenoso':venom,'escaravelho-imperial':sting,'yeti-glacial':beastClaw,
  'farao-arenito':bones,'rei-mortos':bones,'cavaleiro-sem-cabeca':bones,
  'minotauro-obsidiana':stone,'rei-floresta':stone,'dragao-glacial':dragon,'dragao-magma':dragon,
};
const techniques:Readonly<Partial<Record<EnemyAttackStyle,AttackSound>>>={
  magic:arcane,poison:venom,chill:ice,fire,shadow,bite:beastBite,
  'breath-ice':pair('dragao_sopro',ice.impact),'breath-fire':pair('dragao_sopro',fire.impact),
};

export function enemyAttackSound(spawn:number|undefined,style?:EnemyAttackStyle):AttackSound{
  const special=style&&techniques[style];
  if(special) return special;
  const enemy=spawn===undefined?undefined:spawns[spawn];
  if(!enemy) return sword;
  const specific=enemy.challenge?byChallenge[enemy.challenge.id]:enemy.regional?byRegionalId[enemy.regional.id]:undefined;
  if(specific) return specific;
  const creature=enemy.creature??0;
  if(undead.has(creature)||enemy.kind==='skeleton') return bones;
  if(stoneBodies.has(creature)||enemy.kind==='guardian') return stone;
  if(insects.has(creature)) return sting;
  if(biting.has(creature)||enemy.kind==='wolf') return beastBite;
  if(claws.has(creature)) return beastClaw;
  if(enemy.kind==='slime') return pair('animal_garras','dano');
  if(creature===c.monsterTree) return stone;
  return sword;
}

export function impactSound(event:TurnFeedback,impact:Sound):Sound{
  if(event.kind==='miss') return 'esquiva';
  if(event.kind==='heal') return 'magia_cura';
  if(event.blocked) return event.blocked==='magic'?'escudo_magico_bloqueio':'escudo_bloqueio';
  if(event.effect==='burn') return 'magia_fogo';
  if(event.effect==='poison') return 'magia_veneno';
  if(event.effect==='bleed') return 'dano';
  return impact;
}
