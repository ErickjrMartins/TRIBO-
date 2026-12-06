import {regionalMonsterSpawns,type RegionalMonsterDefinition} from '../shared/regional-monsters.js';

const assets=import.meta.glob<string>('./regional-monster-art/*/*.png',{eager:true,query:'?url',import:'default'});
const source=(monster:RegionalMonsterDefinition)=>assets['./regional-monster-art/'+monster.image];
export const regionalMonsterTexture=(monster:RegionalMonsterDefinition)=>'regional-monster/'+monster.id;

export function preloadRegionalMonsters(loader:Phaser.Loader.LoaderPlugin){
  for(const {regional} of regionalMonsterSpawns) loader.image(regionalMonsterTexture(regional),source(regional));
}

export function regionalMonsterArt(monster:RegionalMonsterDefinition){
  const image=new Image();
  image.src=source(monster);
  image.alt='';
  return image;
}
