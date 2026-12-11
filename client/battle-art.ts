import {challengeImage} from './challenge-art.js';
import archerIdle from './champion-idle/arqueiro-espera.webp';
import archerStill from './champion-idle/arqueiro-espera-quadro.webp';
import warriorIdle from './champion-idle/guerreiro-espera.webp';
import warriorStill from './champion-idle/guerreiro-espera-quadro.webp';
import {physicalBattleArt} from './physical-attacks.js';
import {staffStyle} from '../shared/shop.js';
import mageIdle from './champion-idle/mago-masculino-espera.webp';
import mageStill from './champion-idle/mago-masculino-espera-quadro.webp';
import sorceressIdle from './champion-idle/maga-feminina-espera.webp';
import sorceressStill from './champion-idle/maga-feminina-espera-quadro.webp';
import bossIdle from './battle-art/guardiao-espera.webp';
import bossStill from './battle-art/guardiao-esquerda.webp';
import goblinLeft from './battle-art/goblin-esquerda.webp';
import slimeLeft from './battle-art/slime-esquerda.webp';
import skeletonLeft from './battle-art/skeleton-esquerda.webp';
import {figure,type FigureKind} from './world-art.js';
import {preloadSpells} from './spell-effects.js';
import type {Player} from '../shared/game.js';

const variants=import.meta.glob<string>('./staff-animation/*.webp',{eager:true,query:'?url',import:'default'});
const bosses=import.meta.glob<string>('./region-art/*/creature*',{eager:true,query:'?url',import:'default'});

export function challengeBattleArt(image:string){
  const idle=challengeImage(image,'webp');
  const poster=challengeImage(image);
  return idle?animatedArt(idle,poster):art(poster);
}

export function regionalBossBattleArt(id:string){
  return animatedArt(bosses['./region-art/'+id+'/creature-idle.webp'],bosses['./region-art/'+id+'/creature.png']);
}

function animatedArt(idle:string,poster:string){
  const picture=document.createElement('picture');
  const motion=document.createElement('source');
  motion.media='(prefers-reduced-motion: no-preference)';
  motion.srcset=idle;
  picture.append(motion,art(poster));
  return picture;
}

function art(src:string){
  const image=new Image();
  image.src=src;
  image.alt='';
  return image;
}

function heroWaitImages(player:Player):readonly [idle:string|undefined,poster:string]{
  if(player.class!=='mago'){
    const {idle,still}=physicalBattleArt(player);
    if(player.female) return [idle,still];
    return player.class==='arqueiro'?[archerIdle,archerStill]:[warriorIdle,warriorStill];
  }
  preloadSpells();
  const style=staffStyle(player);
  if(style){
    const path='./staff-animation/'+(player.female?'maga-feminina':'mago-masculino')+'-espera-'+style;
    if(variants[path+'.webp']) return [variants[path+'.webp'],variants[path+'-quadro.webp']];
  }
  return player.female?[sorceressIdle,sorceressStill]:[mageIdle,mageStill];
}

const preloaded=new Map<string,Promise<void>>();
export function preloadHeroBattleArt(player:Player){
  const [idle,poster]=heroWaitImages(player);
  const chosen=matchMedia('(prefers-reduced-motion: reduce)').matches?poster:idle??poster;
  let ready=preloaded.get(chosen);
  if(!ready){
    ready=art(chosen).decode().catch(()=>{preloaded.delete(chosen);});
    preloaded.set(chosen,ready);
  }
  return ready;
}

export function heroBattleArt(player:Player){
  const [idle,poster]=heroWaitImages(player);
  return idle?animatedArt(idle,poster):art(poster);
}

export function foeBattleArt(kind:FigureKind){
  if(kind==='guardian') return animatedArt(bossIdle,bossStill);
  if(kind==='goblin') return art(goblinLeft);
  if(kind==='slime') return art(slimeLeft);
  if(kind==='skeleton') return art(skeletonLeft);
  return figure(kind);
}
