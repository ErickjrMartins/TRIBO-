import {creatureTexture} from '../shared/creatures.js';
import type {Player,monsters} from '../shared/game.js';

export type FigureKind = Player['class'] | keyof typeof monsters;
export const artwork = Object.fromEntries(
  Object.entries(import.meta.glob<string>('./art/*.webp',{eager:true,query:'?url',import:'default'}))
    .map(([path,url])=>[path.slice('./art/'.length,-'.webp'.length),url]),
);

export const creatureAssets=import.meta.glob<string>('./creature-art/*.webp',{eager:true,query:'?url',import:'default'});
export function creatureArt(id:number){
  const image=new Image();
  const texture=creatureTexture(id);
  image.src=artwork[texture]??creatureAssets['./creature-art/'+String(id).padStart(2,'0')+'.webp'];
  image.alt='';
  return image;
}

export function figureKey(kind:FigureKind,female=false){
  if(kind==='mago') return female?'maga-feminina':'mago-masculino';
  return kind+(female?'-f':'');
}

export function figure(kind:FigureKind,female=false,pose='',style?:string){
  const image=document.createElement('img');
  const key=figureKey(kind,female)+pose;
  image.src=(style&&artwork[key+'-'+style])||artwork[key];
  image.alt='';
  return image;
}
