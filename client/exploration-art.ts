import type Phaser from 'phaser';
const art=import.meta.glob<string>('./exploration-art/*/*.png',{eager:true,query:'?url',import:'default'});
export const explorationArtUrl=(path:string)=>art['./exploration-art/'+path+'.png'];
export const resourceTexture=(art:string)=>'resource/'+art;
export function preloadResources(loader:Phaser.Loader.LoaderPlugin){
  for(const [path,url] of Object.entries(art)){
    if(path.startsWith('./exploration-art/recursos_mapa/'))
      loader.image(resourceTexture(path.slice('./exploration-art/recursos_mapa/'.length,-4)),url);
  }
}
export function explorationIcon(path:string,className='item-icon'){
  const icon=new Image();
  icon.src=explorationArtUrl(path);
  icon.alt='';
  icon.className=className;
  return icon;
}
