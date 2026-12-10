import type Phaser from 'phaser';
const assets=import.meta.glob<string>('./quest-art/*/*.png',{eager:true,query:'?url',import:'default'});
export const questTexture=(name:string)=>'quest/'+name;
export function preloadQuestArt(loader:Phaser.Loader.LoaderPlugin){
  for(const [path,url] of Object.entries(assets)) loader.image(questTexture(path.split('/').at(-1)!.slice(0,-4)),url);
}
export function questIcon(name:string,group='indicadores'){
  const img=document.createElement('img');
  img.src=assets['./quest-art/'+group+'/'+name+'.png'];
  img.alt='';
  img.className='quest-icon';
  return img;
}
