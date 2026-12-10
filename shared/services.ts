import {lodgingCost} from './economy.js';
import {landmarks} from './adventure.js';
import {returnPoints} from './consumables.js';
import {distance,type Player,type Point} from './game.js';
import {atMerchant} from './inventory.js';
import {regionAt,spot} from './regions.js';

export const localInn=returnPoints.freixo.position;
export const innAt=(position:Point)=>{
  const region=regionAt(position);
  return region?spot(region,'inn'):localInn;
};
export const innCost=(p:Player)=>lodgingCost(regionAt(p.pos)?.level??0,p.gold);
export function atForge(p:Player){
  const region=regionAt(p.pos);
  return !p.battle&&!p.dungeon&&distance(p.pos,region?spot(region,'forge'):landmarks.forge)<=1;
}
export const atEquipmentTrader=(p:Player)=>atMerchant(p)||atForge(p);
