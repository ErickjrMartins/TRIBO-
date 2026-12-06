import upgrade from './forge-art/aprimoramento.png';
import anvil from './forge-art/bigorna.png';
import socket from './forge-art/encaixe_pedra.png';
import fury from './forge-art/furia.png';
import hammer from './forge-art/martelo.png';

const sources={upgrade,anvil,socket,fury,hammer};
export function forgeImage(kind:keyof typeof sources,style='item-icon'){
  const image=new Image();
  image.src=sources[kind];
  image.alt='';
  image.className=style;
  return image;
}
