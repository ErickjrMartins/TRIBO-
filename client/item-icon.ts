import type {Item} from '../shared/game.js';

export function itemIcon(kind:Item['slot']|'potion'|'material'|'gold'|'xp'){
  const canvas=document.createElement('canvas');
  canvas.width=24;
  canvas.height=24;
  canvas.className='item-icon';
  canvas.setAttribute('aria-hidden','true');
  const g=canvas.getContext('2d')!;
  const box=(color:string,x:number,y:number,w:number,h:number)=>{
    g.fillStyle=color;g.fillRect(x,y,w,h);
  };
  if(kind==='potion'){
    box('#2b232f',8,4,8,6);box('#986842',9,4,6,2);
    box('#2b232f',5,9,14,11);box('#d6d8c9',7,10,10,8);
    box('#b94c59',7,13,10,5);box('#f59589',8,13,2,4);
  }else if(kind==='Arma principal'){
    for(let i=0;i<10;i++){
      box('#323640',18-i,4+i,4,4);box('#e1dac3',18-i,4+i,2,3);
    }
    box('#b89050',6,14,8,2);box('#815d42',6,16,3,5);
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
