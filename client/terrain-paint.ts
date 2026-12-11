import {outdoorTile as tile} from '../shared/map-scale.js';

export const groundSeed=(x:number,y:number)=>Math.imul(x*317+y*109+x*y*11,1597334677)>>>0;

const meadows={
  freixo:['#405f40','#436441','#476842','#2c4937','#62864e','#7d9a57','#d5c07f'],
  esmeralda:['#355f40','#396543','#3c6847','#254936','#539354','#77a861','#ead895'],
  pantano:['#3c5039','#40553a','#445939','#2d4132','#586d43','#75814d','#b6a679'],
} as const;

export function paintMeadow(ctx:CanvasRenderingContext2D,left:number,top:number,x:number,y:number,biome:keyof typeof meadows){
  const [low,mid,high,shade,blade,tip,flower]=meadows[biome];
  const seed=groundSeed(x,y);
  const field=Math.sin(x*.23+y*.13)+Math.sin(y*.27-x*.19);
  ctx.fillStyle=field<-.65?low:field>.65?high:mid;
  ctx.fillRect(left,top,tile,tile);
  for(let i=0;i<9;i++){
    const bits=(seed+i*20921+i*i*17167)>>>0;
    const px=left+2+(bits%27),py=top+4+(bits>>>9)%25;
    ctx.fillStyle=shade;
    ctx.fillRect(px-1,py,4,1);
    ctx.fillStyle=blade;
    ctx.fillRect(px,py-2,1,2);
    ctx.fillRect(px+1,py-1,2,1);
    if(i%2===0){
      ctx.fillStyle=tip;
      ctx.fillRect(px,py-3,1,1);
      ctx.fillRect(px+2,py-2,1,1);
    }
  }
  if(seed%5===0){
    const px=left+7+seed%16,py=top+8+(seed>>>7)%15;
    ctx.fillStyle=blade;ctx.fillRect(px,py,1,4);
    ctx.fillStyle=flower;ctx.fillRect(px-1,py,3,1);ctx.fillRect(px,py-1,1,3);
  }
}

const waterways={
  freixo:['#346e6a','#285957','#63958a','#a1c1a5','#53755e'],
  esmeralda:['#337881','#2c6372','#5d9b9d','#a4c7ab','#466e59'],
  pantano:['#3a5948','#304d42','#73956c','#a2a982','#55684c'],
  deserto:['#527e79','#426d6b','#79b2a8','#becbad','#a49462'],
  gelo:['#5c98b0','#4b819f','#94c9de','#cef0ea','#7ca4b3'],
  cemiterio:['#3b5055','#34454d','#647e80','#9aa6a0','#515955'],
  cinza:['#943624','#7e291d','#d96136','#ffb76a','#50372c'],
  sombras:['#524362','#433653','#817094','#b49fba','#5b4a69'],
} as const;

export function paintWater(ctx:CanvasRenderingContext2D,left:number,top:number,x:number,y:number,
  biome:keyof typeof waterways,waterAt:(x:number,y:number)=>boolean){
  const [base,depth,ripple,foam,bank]=waterways[biome];
  const seed=groundSeed(x,y);
  ctx.fillStyle=base;
  ctx.fillRect(left,top,tile,tile);
  ctx.fillStyle=depth;
  for(let i=0;i<4;i++){
    const px=(seed+i*11)%17,py=(seed>>>8)%4+5+i*7;
    ctx.fillRect(left+px,top+py,14,2);
    ctx.fillRect(left+px+3,top+py+2,8,1);
  }
  ctx.fillStyle=ripple;
  for(let i=0;i<6;i++){
    const px=(seed+i*19)%21,py=2+(seed>>>3+i)%27;
    ctx.fillRect(left+px,top+py,3+(seed+i)%7,1);
  }
  const shore=(horizontal:boolean,far:boolean)=>{
    const inset=far?tile-3:0;
    ctx.fillStyle=bank;
    if(horizontal) ctx.fillRect(left,top+inset,tile,3);
    else ctx.fillRect(left+inset,top,3,tile);
    ctx.fillStyle=foam;
    for(let i=0;i<3;i++){
      const offset=2+(seed+i*9)%25;
      if(horizontal) ctx.fillRect(left+offset,top+(far?tile-4:3),3,1);
      else ctx.fillRect(left+(far?tile-4:3),top+offset,1,3);
    }
  };
  if(!waterAt(x-1,y)) shore(false,false);
  if(!waterAt(x+1,y)) shore(false,true);
  if(!waterAt(x,y-1)) shore(true,false);
  if(!waterAt(x,y+1)) shore(true,true);
}
