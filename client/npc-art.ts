import type Phaser from 'phaser';
import type {NpcId} from '../shared/npcs.js';

const urls=import.meta.glob<string>('./npcs/*.png',{eager:true,query:'?url',import:'default'});
export const npcTexture=(id:NpcId)=>'npc/'+id;
export function preloadNpcs(loader:Phaser.Loader.LoaderPlugin){
  for(const [file,url] of Object.entries(urls)){
    const id=file.slice('./npcs/'.length,-'.png'.length) as NpcId;
    loader.image(npcTexture(id),url);
  }
}
export function npcPortrait(id:NpcId){
  const image=new Image();
  image.src=urls['./npcs/'+id+'.png'];
  image.alt='';
  image.className='npc-portrait';
  return image;
}
