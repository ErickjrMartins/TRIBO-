import {
  dungeonInfo,dungeonRoom,gateStatus,roomObjects,roomPoints,roomSize,roomTerrain,
  type DungeonInteract,type DungeonRun,
} from '../shared/dungeons.js';
import type {Point} from '../shared/game.js';
import {dungeonFloor,dungeonProp,objectTexture} from './dungeon-art.js';

export const dungeonOffset=640;
export const indoorPoint=(p:Point):Point=>({x:dungeonOffset+p.x,y:p.y});
export const roomObjectLabel=(run:DungeonRun,id:DungeonInteract)=>{
  switch(id){
    case 'door':return gateStatus(run)==='open'?'Portão aberto':gateStatus(run)==='ready'?'Portão liberado':'Portão fechado';
    case 'chest':return run.chests.includes(run.room)?'Baú aberto':dungeonRoom(run).chest==='special'?'Baú especial':'Baú comum';
    case 'lever':return gateStatus(run)==='open'?'Alavanca acionada':'Alavanca';
    case 'shrine':return run.shrineUsed?'Santuário usado':'Santuário';
    case 'key':return 'Chave';
    case 'exit':return 'Portal de saída';
    case 'enemy':return 'Inimigo';
  }
};

function artFor(run:DungeonRun,id:Exclude<DungeonInteract,'enemy'>){
  if(id==='door') return 'objetos/portao_'+(gateStatus(run)==='open'?'aberto':'fechado');
  if(id==='chest') return 'objetos/bau_'+(dungeonRoom(run).chest==='special'?'especial':'comum')+
    (run.chests.includes(run.room)?'_aberto':'_fechado');
  if(id==='key') return 'interativos/chave_'+dungeonInfo(run.id).key;
  return 'interativos/'+({lever:'alavanca',shrine:'santuario',exit:'portal_saida'}[id]);
}

export function drawDungeonRoom(scene:Phaser.Scene,run:DungeonRun,tile:number,enemy:{texture:string;name:string}){
  const result:Phaser.GameObjects.GameObject[]=[];
  const info=dungeonInfo(run.id);
  const [floor,wall,edge,pool]=info.palette;
  const tiles=scene.add.graphics().setDepth(-600).setPosition(dungeonOffset*tile,0);
  result.push(tiles);
  const floorKey=dungeonFloor(info.prop);
  for(let y=0;y<roomSize.height;y++) for(let x=0;x<roomSize.width;x++){
    const terrain=roomTerrain(run,{x,y});
    const left=x*tile,top=y*tile;
    tiles.fillStyle(terrain==='wall'?wall:terrain==='pool'?pool:floor).fillRect(left,top,tile,tile);
    if(terrain==='wall'){
      const shift=y%2?5:0;
      tiles.fillStyle(edge,.46).fillRect(left+1,top+1,tile-2,3).fillRect(left+shift+15,top+5,2,12)
        .fillRect(left+1,top+18,tile-2,2).fillRect(left+8-shift,top+20,2,11);
    }else if(terrain==='pool'){
      tiles.fillStyle(edge,.6).fillRect(left+6,top+11,13,1).fillRect(left+14,top+22,12,2);
    }else{
      if(scene.textures.exists(floorKey)){
        result.push(scene.add.image((dungeonOffset+x)*tile,top,floorKey)
          .setOrigin(0).setDisplaySize(tile,tile).setAlpha(.21).setDepth(-599));
      }
      tiles.lineStyle(1,edge,.45).strokeRect(left+.5,top+.5,tile-1,tile-1);
      tiles.fillStyle(edge,.62).fillRect(left+((y*11+x*7)%21)+3,top+((x*5+y*13)%24)+4,2,2);
    }
    if(terrain==='rock'||terrain==='pool'&&info.region!=='cinza'){
      const rock=scene.add.image((dungeonOffset+x+.5)*tile,top+tile*.7,dungeonProp(info.prop,x+y))
        .setOrigin(.5,.76).setDepth(top+tile*.7);
      rock.setScale(Math.min(30/rock.width,34/rock.height));
      result.push(rock);
    }
  }
  for(const id of roomObjects(run)){
    const p=indoorPoint(roomPoints[id]);
    const x=(p.x+.5)*tile,y=(p.y+.5)*tile;
    const key=id==='enemy'?enemy.texture:objectTexture(artFor(run,id));
    const image=scene.add.image(x,y,key).setOrigin(.5,.68).setDepth(y);
    const size=id==='door'||id==='exit'?49:id==='enemy'?39:id==='key'?24:35;
    image.setScale(Math.min(size/image.width,size/image.height));
    const name=id==='enemy'?enemy.name:roomObjectLabel(run,id);
    const label=scene.add.text(x,y+14,name,{fontSize:'10px',fontStyle:'bold',color:'#f2da9e',
      stroke:'#131414',strokeThickness:3}).setOrigin(.5,0).setDepth(500);
    result.push(image,label);
  }
  return result;
}
