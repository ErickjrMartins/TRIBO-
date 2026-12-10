import type Phaser from 'phaser';
import {movement,type Direction} from '../shared/movement.js';

const size={width:104,height:96,body:80,ground:84};
const root=size.ground;
export const walkFrameAt=(value:number)=>Math.floor(value/movement.frameMs)%movement.frames;
export const walkOrigin={x:.5,y:root/size.height};

export function strideOffset(x:number,y:number,frame:number,profile:boolean){
  const phase=frame/movement.frames*Math.PI*2;
  const stride=Math.cos(phase);
  const transfer=Math.sin(phase);
  const height=(y-size.ground+size.body)/size.body;
  const foot=Math.max(0,(height-.60)/.40);
  const arm=Math.max(0,1-Math.abs(height-.49)*5);
  const lateral=(x-size.width/2)/size.width;
  const leg=profile?1:Math.tanh(lateral*34);
  const push=profile?5.4:2.3;
  const lift=Math.max(0,transfer*leg)*4.6;
  const along=leg*stride*foot*push;
  const opposite=profile?-1:lateral<0?-1:1;
  return {
    x:along+opposite*stride*arm*Math.min(2.1,Math.abs(lateral)*19),
    y:-lift*foot+Math.abs(stride)*foot*(profile?1:.6)+
      transfer*arm*opposite*Math.min(1.6,Math.abs(lateral)*10),
  };
}

export function buildWalkAtlas(manager:Phaser.Textures.TextureManager,key:string,source:string,profile:boolean){
  if(manager.exists(key)) return key;
  const original=manager.get(source).getSourceImage() as HTMLImageElement|HTMLCanvasElement;
  const base=document.createElement('canvas');
  base.width=size.width;
  base.height=size.height;
  const ctx=base.getContext('2d')!;
  const width=original.width*size.body/original.height;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(original,(size.width-width)/2,size.ground-size.body,width,size.body);
  const pixels=ctx.getImageData(0,0,size.width,size.height).data;
  const atlas=manager.createCanvas(key,size.width*movement.frames,size.height)!;
  const buffer=atlas.context.createImageData(size.width,size.height);
  const copy=(from:number,to:number)=>buffer.data.set(pixels.subarray(from,from+4),to);
  for(let frame=0;frame<movement.frames;frame++){
    buffer.data.fill(0);
    for(let y=0;y<size.height;y++) for(let x=0;x<size.width;x++){
      const step=strideOffset(x,y,frame,profile);
      const sx=Math.round(x-step.x),sy=Math.round(y-step.y);
      if(sx<0||sx>=size.width||sy<0||sy>=size.height) continue;
      const index=(y*size.width+x)*4;
      // In profile, the far boot becomes visible as the planted leg trails.
      if(profile&&y>size.ground-size.body*.14){
        const shift=strideOffset(x,y,(frame+3)%movement.frames,true);
        const fx=Math.round(x-shift.x),fy=Math.round(y-shift.y+1);
        if(fx>=0&&fx<size.width&&fy>=0&&fy<size.height){
          copy((fy*size.width+fx)*4,index);
          for(let c=0;c<3;c++) buffer.data[index+c]*=.70;
        }
      }
      const sourceIndex=(sy*size.width+sx)*4;
      if(pixels[sourceIndex+3]) copy(sourceIndex,index);
    }
    atlas.context.putImageData(buffer,frame*size.width,0);
    atlas.add(frame,0,frame*size.width,0,size.width,size.height);
  }
  atlas.refresh();
  return key;
}

export const directionalPose=(direction:Direction)=>direction==='up'?'-back':direction==='down'?'':'-side';
