import type Phaser from 'phaser';
import smithArt from './forge-art/npc_ferreiro.png';

const smithKey='freixo-smith';

export function preloadMapForge(loader:Phaser.Loader.LoaderPlugin){
  loader.image(smithKey,smithArt);
}

export function drawMapSmith(scene:Phaser.Scene,x:number,y:number){
  const smith=scene.add.image(x+22,y+7,smithKey).setOrigin(.5,1).setDepth(y+7);
  smith.setScale(Math.min(37/smith.width,42/smith.height));
  return smith;
}
