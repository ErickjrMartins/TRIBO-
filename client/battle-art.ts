import mageIdle from './battle-art/mago-masculino-espera.webp';
import mageStill from './battle-art/mago-masculino-espera-quadro.webp';
import sorceressIdle from './battle-art/maga-feminina-espera.webp';
import sorceressStill from './battle-art/maga-feminina-espera-quadro.webp';
import {figure} from './world.js';
import type {Player} from '../shared/game.js';

export function heroBattleArt(player:Player){
  if(player.class!=='mago') return figure(player.class,player.female);

  const picture=document.createElement('picture');
  const motion=document.createElement('source');
  motion.media='(prefers-reduced-motion: no-preference)';
  motion.srcset=player.female?sorceressIdle:mageIdle;

  const still=document.createElement('img');
  still.src=player.female?sorceressStill:mageStill;
  still.alt='';
  picture.append(motion,still);
  return picture;
}
