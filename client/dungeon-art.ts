import {dungeonIds,type DungeonId} from '../shared/dungeons.js';

const assets=import.meta.glob<string>('./dungeon-art/*/*.png',{eager:true,query:'?url',import:'default'});
const regional=import.meta.glob<string>('./region-art/{esmeralda,deserto,gelo,cinza}/{ground,rock,portal}.png',
  {eager:true,query:'?url',import:'default'});
const expansion=import.meta.glob<string>('./expansion-art/*/{cogumelos,pilha_cranios,lampiao_cemiterio}.png',
  {eager:true,query:'?url',import:'default'});

const texture=(path:string)=>'dungeon/'+path;
export const doorTexture=(id:DungeonId)=>texture('entradas/'+id);
export const objectTexture=(path:string)=>texture(path);
export function dungeonImage(path:string,className=''){
  const image=new Image();
  image.src=assets['./dungeon-art/'+path+'.png'];
  image.className=className;
  image.alt='';
  return image;
}
const decorations={
  vale:['region-art/esmeralda/rock','region-art/esmeralda/portal'],
  pantano:['expansion-art/pantano_sombrio/cogumelos','region-art/esmeralda/rock'],
  deserto:['region-art/deserto/rock','region-art/deserto/portal'],
  gelo:['region-art/gelo/rock','region-art/gelo/portal'],
  cemiterio:['expansion-art/cemiterio_almas/pilha_cranios','expansion-art/cemiterio_almas/lampiao_cemiterio'],
  cinza:['region-art/cinza/rock','region-art/cinza/portal'],
} as const;
export const dungeonProp=(biome:string,index:number)=>
  texture(decorations[biome as keyof typeof decorations][index%2]);
export const dungeonFloor=(biome:string)=>texture('region-art/'+biome+'/ground');
export function preloadDungeons(loader:Phaser.Loader.LoaderPlugin){
  for(const id of dungeonIds) loader.image(doorTexture(id),assets['./dungeon-art/entradas/'+id+'.png']);
  for(const [path,url] of Object.entries(assets)){
    if(path.includes('/entradas/')) continue;
    loader.image(texture(path.slice('./dungeon-art/'.length,-4)),url);
  }
  for(const [path,url] of Object.entries({...regional,...expansion})) loader.image(texture(path.slice(2,-4)),url);
}
