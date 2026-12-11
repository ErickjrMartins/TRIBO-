import type {Point} from './game.js';

export const mapScale=3;
export const outdoorTile=32;
export const worldMapVersion=4;

export const enlarged=(p:Point):Point=>({x:p.x*mapScale,y:p.y*mapScale});
export const fromMapV3=(p:Point):Point=>({x:Math.round(p.x*mapScale/2),y:Math.round(p.y*mapScale/2)});
export const enlargedArea=<T extends Point&{width:number;height:number}>(area:T):T=>({
  ...area,...enlarged(area),width:area.width*mapScale,height:area.height*mapScale,
});
