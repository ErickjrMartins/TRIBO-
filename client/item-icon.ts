import type {Item} from '../shared/game.js';
import {staffColors} from '../shared/shop.js';
import {catalogDefinition} from '../shared/catalog.js';

type Icon=Item['slot']|'potion'|'mana'|'elixir'|'material'|'gold'|'xp'|'staff';

const staffIcons=import.meta.glob<string>('./staff-icons/*.webp',{eager:true,query:'?url',import:'default'});
const weaponIcons=import.meta.glob<string>('./weapon-art/*/*.png',{eager:true,query:'?url',import:'default'});
const armorIcons=import.meta.glob<string>('./armor-art/*/*/*.png',{eager:true,query:'?url',import:'default'});
const accessoryIcons=import.meta.glob<string>('./accessory-art/*/*.png',{eager:true,query:'?url',import:'default'});

export function accessoryImage(path:string,className:string){
  const image=new Image();
  image.src=accessoryIcons['./accessory-art/'+path];
  image.alt='';
  image.className=className;
  return image;
}

export function equipmentIcon(item:Pick<Item,'slot'|'definition'>){
  const definition=catalogDefinition(item.definition);
  let src=staffIcons['./staff-icons/'+item.definition+'.webp'];
  let kind='legendary-staff-icon';
  if(definition){
    if('kind' in definition){
      return accessoryImage(definition.image,'item-icon accessory-icon');
    }else if('setId' in definition){
      src=armorIcons['./armor-art/'+definition.image];
      kind='armor-icon';
    }else{
      src=weaponIcons['./weapon-art/'+definition.image];
      kind='weapon-icon';
    }
  }
  if(src){
    const image=new Image();
    image.src=src;
    image.alt='';
    image.className='item-icon '+kind;
    return image;
  }
  const color=staffColors[item.definition];
  return color?itemIcon('staff',color):itemIcon(item.slot);
}

export function itemIcon(kind:Icon,staffColor='#976fd9'){
  const canvas=document.createElement('canvas');
  canvas.width=24;
  canvas.height=24;
  canvas.className='item-icon';
  canvas.setAttribute('aria-hidden','true');
  const g=canvas.getContext('2d')!;
  const box=(color:string,x:number,y:number,w:number,h:number)=>{
    g.fillStyle=color;g.fillRect(x,y,w,h);
  };
  const contour='#2b232f';
  if(kind==='potion'||kind==='mana'||kind==='elixir'){
    const shades={potion:['#b93644','#ff8b83'],mana:['#2868bc','#7cd9f5'],elixir:['#c88732','#ffdda1']};
    const [base,light]=shades[kind];
    box(contour,8,3,8,7);box('#986842',9,4,6,3);
    box(contour,5,9,14,12);box('#d6d8c9',7,10,10,9);
    box(base,7,13,10,6);box(light,8,13,2,5);
    if(kind==='elixir'){box(light,12,14,1,3);box(light,11,15,3,1);}
  }else if(kind==='staff'){
    box(contour,10,9,4,13);box('#986644',11,10,2,11);box('#ead294',10,10,4,2);
    box(contour,8,3,8,6);box(contour,10,1,4,10);box(staffColor,9,4,6,4);
    box(staffColor,10,3,4,6);box('#fff1d5',10,4,2,2);
  }else if(kind==='Arma principal'){
    for(let i=0;i<10;i++){box('#323640',18-i,4+i,4,4);box('#e1dac3',18-i,4+i,2,3);}
    box('#b89050',6,14,8,2);box('#815d42',6,16,3,5);
  }else if(kind==='Anel 1'||kind==='Anel 2'||kind==='Amuleto'){
    box(contour,5,9,14,10);box('#b58948',6,10,12,8);
    box('#e4bf6e',7,10,9,3);box(contour,9,12,6,4);
    box('#233343',9,4,6,6);box(kind==='Anel 1'?'#62b79a':'#668fd3',10,5,4,4);box('#d2f3f6',10,5,2,1);
  }else if(kind==='Luvas'||kind==='Braços'||kind==='Botas'||kind==='Pernas'){
    const light=kind==='Braços'?'#8799a0':kind==='Luvas'?'#6a8b79':'#936640';
    for(const x of [5,13]){
      box(contour,x,6,6,14);box(light,x+1,7,4,10);
      box('#c39c61',x+1,9,4,2);box(light,x,16,6,3);
    }
  }else if(kind==='Capa'||kind==='Cabeça'||kind==='Peitoral'){
    const cloth=kind==='Capa'||kind==='Cabeça';
    const color=kind==='Cabeça'?'#626195':cloth?'#397b61':'#768990';
    box(contour,8,3,8,17);box(contour,5,7,14,12);box(color,6,8,12,10);
    box(color,9,4,6,15);box('#c5ac69',7,8,3,2);box('#c5ac69',14,8,3,2);
    box(cloth?'#263641':'#a7b3b3',10,7,4,7);box(color,9,17,6,2);
  }else if(kind==='gold'){
    box('#513a21',5,7,14,12);box('#b38442',6,6,12,12);box('#eed18b',8,7,8,3);box('#e3b960',10,10,4,6);
  }else if(kind==='xp'||kind==='material'){
    box('#1d273a',8,4,8,16);box('#1d273a',5,8,14,8);
    box('#88b1bb',9,5,6,13);box('#648291',6,9,12,5);box('#b8ddd5',9,7,3,7);
  }else{
    box('#3a302b',5,6,14,12);box('#3a302b',8,18,8,3);
    box('#707b7e',6,7,12,9);box('#a2a7a3',7,8,9,3);
    box('#b89050',11,9,3,7);box('#b89050',8,12,9,2);
  }
  return canvas;
}
