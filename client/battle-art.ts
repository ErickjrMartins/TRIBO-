import {physicalBattleArt} from './physical-attacks.js';
import {staffStyle} from '../shared/shop.js';
import mageIdle from './battle-art/mago-masculino-espera.webp';
import mageStill from './battle-art/mago-masculino-espera-quadro.webp';
import sorceressIdle from './battle-art/maga-feminina-espera.webp';
import sorceressStill from './battle-art/maga-feminina-espera-quadro.webp';
import bossIdle from './battle-art/guardiao-espera.webp';
import bossStill from './battle-art/guardiao-esquerda.webp';
import goblinLeft from './battle-art/goblin-esquerda.webp';
import slimeLeft from './battle-art/slime-esquerda.webp';
import skeletonLeft from './battle-art/skeleton-esquerda.webp';
import {figure,type FigureKind} from './world.js';
import {preloadSpells} from './spell-effects.js';
import type {Player} from '../shared/game.js';

const variants=import.meta.glob<string>('./staff-animation/*.webp',{eager:true,query:'?url',import:'default'});
const bosses=import.meta.glob<string>('./region-art/*/creature*',{eager:true,query:'?url',import:'default'});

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

export function heroBattleArt(player:Player){
  if(player.class!=='mago'){
    const {idle,still}=physicalBattleArt(player);
    if(idle) return animatedArt(idle,still);
    const stillArt=art(still);
    stillArt.dataset.guard='true';
    return stillArt;
  }
  preloadSpells();
  const style=staffStyle(player);
  if(style){
    const path='./staff-animation/'+(player.female?'maga-feminina':'mago-masculino')+'-espera-'+style;
    if(variants[path+'.webp']) return animatedArt(variants[path+'.webp'],variants[path+'-quadro.webp']);
  }
  return player.female?animatedArt(sorceressIdle,sorceressStill):animatedArt(mageIdle,mageStill);
}

export function foeBattleArt(kind:FigureKind){
  if(kind==='guardian') return animatedArt(bossIdle,bossStill);
  if(kind==='goblin') return art(goblinLeft);
  if(kind==='slime') return art(slimeLeft);
  if(kind==='skeleton') return art(skeletonLeft);
  return figure(kind);
}
