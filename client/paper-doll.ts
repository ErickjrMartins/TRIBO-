import type {Class} from '../shared/game.js';
import type {Direction} from '../shared/movement.js';
import type {ChampionState} from './champion-animation.js';

type Point=readonly [x:number,y:number];
type Rect=readonly [x:number,y:number,width:number,height:number];

export type PaperDollLayer={asset:string;rect:Rect;source?:Rect;mask?:readonly Point[]};
type LayerSlot<Slot extends string>={slot:Slot;visuals:Readonly<Record<string,readonly PaperDollLayer[]>>};
export type PaperDollFrame<Slot extends string>={
  champion:Class;
  female:boolean;
  pose:ChampionState|'sheet'|'guard';
  direction:Direction;
  frame:number;
  size:readonly [width:number,height:number];
  pivot:Point;
  hands?:{main?:Point;off?:Point};
  // Layers are ordered back to front. A covered empty array marks an occluded piece.
  layers:readonly (PaperDollLayer|LayerSlot<Slot>)[];
};

export function paperDollLayers<Slot extends string>(frame:PaperDollFrame<Slot>,outfit:Partial<Record<Slot,string>>){
  const remaining=new Set((Object.keys(outfit) as Slot[]).filter(slot=>outfit[slot]!==undefined));
  const layers:PaperDollLayer[]=[];
  for(const layer of frame.layers){
    if(!('slot' in layer)){
      layers.push(layer);
      continue;
    }
    const id=outfit[layer.slot];
    if(id===undefined) continue;
    const parts=Object.hasOwn(layer.visuals,id)?layer.visuals[id]:undefined;
    if(!parts) return;
    layers.push(...parts);
    remaining.delete(layer.slot);
  }
  // An incomplete appearance must fall back as a whole. Unknown items cannot borrow a layer.
  if(!remaining.size) return layers;
}

export function drawPaperDoll<Slot extends string>(context:CanvasRenderingContext2D,frame:PaperDollFrame<Slot>,
  outfit:Partial<Record<Slot,string>>,images:ReadonlyMap<string,CanvasImageSource>,feet=frame.pivot){
  const layers=paperDollLayers(frame,outfit);
  if(!layers||layers.some(layer=>!images.has(layer.asset))) return false;
  const [width,height]=frame.size;
  context.clearRect(0,0,width,height);
  context.save();
  try{
    context.translate(feet[0]-frame.pivot[0],feet[1]-frame.pivot[1]);
    for(const layer of layers){
      const image=images.get(layer.asset)!;
      context.save();
      try{
        if(layer.mask?.length){
          const [first,...rest]=layer.mask;
          context.beginPath();
          context.moveTo(...first);
          for(const point of rest) context.lineTo(...point);
          context.closePath();
          context.clip();
        }
        if(layer.source) context.drawImage(image,...layer.source,...layer.rect);
        else context.drawImage(image,...layer.rect);
      }finally{context.restore();}
    }
  }finally{context.restore();}
  return true;
}
