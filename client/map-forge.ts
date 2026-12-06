import type Phaser from 'phaser';
import buildingArt from './forge-art/estabelecimento_ferreiro.png';
import smithArt from './forge-art/npc_ferreiro.png';

const buildingKey='freixo-forge';
const smithKey='freixo-smith';

export function preloadMapForge(loader:Phaser.Loader.LoaderPlugin){
  loader.image(buildingKey,buildingArt);
  loader.image(smithKey,smithArt);
}

export function drawMapForge(scene:Phaser.Scene,x:number,y:number,size=48){
  const building=scene.add.image(x,y-5,buildingKey).setOrigin(.5,.78).setDepth(y-3);
  building.setScale(Math.min(size/building.width,(size-2)/building.height));
  const smith=scene.add.image(x+19,y+10,smithKey).setOrigin(.5,.86).setDepth(y+5);
  smith.setScale(Math.min(26/smith.width,32/smith.height));
  return [building,smith];
}
