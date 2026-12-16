import {drawPaperDoll,type PaperDollFrame,type PaperDollLayer} from '../../client/paper-doll.js';
import manifest from './manifest.js';

type Slot=keyof typeof manifest.slots;
type Visual=keyof typeof manifest.sets;
type Selection=Visual|'none';

const slots=Object.keys(manifest.slots) as Slot[];
const sets=Object.keys(manifest.sets) as Visual[];
const base={asset:manifest.base.path,rect:manifest.base.rect};
const frame:PaperDollFrame<Slot>={
  ...manifest.pose,size:[manifest.canvas.width,manifest.canvas.height],pivot:manifest.canvas.footPivot,hands:manifest.hands,
  layers:manifest.order.map(layer=>{
    if(layer==='base') return base;
    if(layer==='foregroundArm') return {...base,mask:manifest.foregroundArmPolygon};
    const pieces=manifest.slots[layer].pieces;
    const visuals=Object.fromEntries(sets.map(visual=>[visual,pieces.map(({file,rect})=>({
      asset:`sprites/${visual}/${file}`,rect,
    } satisfies PaperDollLayer))]));
    return {slot:layer,visuals};
  }),
};
const outfit:Partial<Record<Slot,Visual>>={};
const canvas=document.querySelector<HTMLCanvasElement>('#hero')!;
const status=document.querySelector<HTMLElement>('#status')!;
const controls=document.querySelector<HTMLElement>('#slots')!;
const images=new Map<string,HTMLImageElement>();
[canvas.width,canvas.height]=frame.size;
canvas.dataset.frame=`${frame.champion}/${frame.female?'feminino':'masculino'}/${frame.pose}/${frame.direction}/${frame.frame}`;
const context=canvas.getContext('2d')!;
const choices=new Map<Slot,HTMLButtonElement[]>();
const urls=import.meta.glob<string>('./sprites/**/*.png',{eager:true,query:'?url',import:'default'});

function render(){
  if(!drawPaperDoll(context,frame,outfit,images)){
    status.textContent='Não foi possível compor as imagens.';
    return;
  }
  for(const [slot,buttons] of choices){
    for(const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.visual===(outfit[slot]??'none')));
  }
  status.textContent=Object.keys(outfit).length+' de '+slots.length+' peças no estudo';
}

function addControls(){
  for(const slot of slots){
    const field=document.createElement('fieldset');
    const legend=document.createElement('legend');
    legend.textContent=manifest.slots[slot].label;
    const row=document.createElement('div');
    row.className='choices';
    const buttons=(['none',...sets] as Selection[]).map(visual=>{
      const label=visual==='none'?'Sem peça':manifest.sets[visual].label;
      const button=document.createElement('button');
      button.type='button';
      button.dataset.slot=slot;
      button.dataset.visual=visual;
      button.textContent=label;
      button.setAttribute('aria-label',`${legend.textContent} · ${label}`);
      button.onclick=()=>{
        if(visual==='none') delete outfit[slot];
        else outfit[slot]=visual;
        render();
      };
      return button;
    });
    row.append(...buttons);
    field.append(legend,row);
    choices.set(slot,buttons);
    controls.append(field);
  }
}

const assets=new Set(frame.layers.flatMap(layer=>'slot' in layer
  ?Object.values(layer.visuals).flat().map(part=>part.asset):[layer.asset]));
await Promise.all([...assets].map(async asset=>{
  const image=new Image();
  image.src=urls['./'+asset];
  await image.decode();
  images.set(asset,image);
})).then(()=>{
  addControls();
  render();
  canvas.dataset.ready='true';
}).catch(()=>{status.textContent='Não foi possível carregar as imagens do piloto.';});
