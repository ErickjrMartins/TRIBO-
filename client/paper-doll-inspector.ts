import {equipmentAppearance} from '../shared/paper-doll.js';
import type {Player} from '../shared/game.js';

// The game inspector is opt-in and excluded from production builds.
export const inspectPaperDoll=import.meta.env.DEV&&new URLSearchParams(location.search).has('paper-doll');

export function observePaperDoll(node:HTMLElement,player:Player){
  const appearance=equipmentAppearance(player);
  if(!appearance){
    delete node.dataset.paperDoll;
    delete node.dataset.paperDollEquipment;
    return;
  }
  node.dataset.paperDoll='original';
  node.dataset.paperDollEquipment=JSON.stringify(appearance);
}
