import type Phaser from 'phaser';
import {regionAt} from '../shared/regions.js';

type View={left:number;top:number;right:number;bottom:number};
const biomeWeather={
  vale:{color:0xd5be69,alpha:.37,vx:.019,vy:.009,width:3,height:2},
  esmeralda:{color:0xc2db86,alpha:.34,vx:.017,vy:.011,width:3,height:2},
  pantano:{color:0xb8e7cd,alpha:.10,vx:.012,vy:.001,width:53,height:9},
  deserto:{color:0xffcf83,alpha:.37,vx:.030,vy:-.004,width:3,height:1},
  gelo:{color:0xe1f6ff,alpha:.58,vx:.009,vy:.022,width:2,height:2},
  cemiterio:{color:0xd9ccff,alpha:.14,vx:.010,vy:-.002,width:49,height:9},
  cinza:{color:0xf59356,alpha:.44,vx:.009,vy:-.015,width:2,height:2},
  sombras:{color:0xc2a4f1,alpha:.25,vx:.007,vy:-.009,width:2,height:1},
};
const wrap=(value:number,span:number)=>((value%span)+span)%span;
export function drawWeather(graphic:Phaser.GameObjects.Graphics,view:View,time:number){
  graphic.clear();
  const region=regionAt({x:Math.floor((view.left+view.right)/64),y:Math.floor((view.top+view.bottom)/64)});
  const config=biomeWeather[region?.id??'vale'];
  const width=view.right-view.left,height=view.bottom-view.top;
  for(let index=0;index<12;index++){
    const x=view.left+wrap(93+index*137+time*config.vx-view.left,width);
    const y=view.top+wrap(27+index*89+time*config.vy-view.top,height);
    const opacity=config.alpha*(.72+Math.sin(time/380+index)*.24);
    graphic.fillStyle(config.color,opacity);
    if(config.width>10) graphic.fillEllipse(x,y,config.width,config.height);
    else graphic.fillRect(x,y,config.width,config.height);
  }
}
