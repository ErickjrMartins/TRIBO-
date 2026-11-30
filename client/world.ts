import Phaser from 'phaser';
import {home, monsters, size, spawns, terrainAt, trees, type Player, type Point} from '../shared/game.js';

const tile=32;
const width=size.x*tile;
const height=size.y*tile;
export type FigureKind = Player['class'] | keyof typeof monsters;
const artwork = Object.fromEntries(
  Object.entries(import.meta.glob<string>('./art/*.webp',{eager:true,query:'?url',import:'default'}))
    .map(([path,url])=>[path.slice('./art/'.length,-'.webp'.length),url]),
);
const fallbackKinds=['skeleton','guardian'] as const;

function fallbackFigure(kind:typeof fallbackKinds[number]){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d')!;
  const rect=(color:string,x:number,y:number,w:number,h:number)=>{
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  };
  const boss=kind==='guardian';
  rect('#211e21',7,13,18,12);
  rect('#282622',8,24,6,6);
  rect('#282622',19,24,6,6);
  rect(boss?'#68877e':'#dfcfab',9,12,15,14);
  rect('#5b4634',9,3,15,11);
  rect('#f1ddaf',12,7,10,8);
  rect('#281e23',14,9,2,2);
  rect('#281e23',19,9,2,2);
  rect('#3a2d29',10,19,13,2);
  rect('#d0aa63',15,19,3,2);
  if(boss){
    rect('#2a333a',7,3,19,7);
    rect('#d6a65d',7,1,4,7);
    rect('#d6a65d',15,0,3,7);
    rect('#d6a65d',22,1,4,7);
    rect('#7ae8c2',12,10,3,2);
    rect('#7ae8c2',19,10,3,2);
    rect('#4b6763',5,15,7,9);
    rect('#ccbd8c',26,5,3,18);
    rect('#6caa94',23,20,9,2);
  }else{
    rect('#bdb6a5',5,14,6,4);
    rect('#bdb6a5',22,14,5,4);
    rect('#e0d8be',28,9,2,15);
  }
  return canvas;
}

export function figure(kind:FigureKind,female=false){
  if(kind==='skeleton'||kind==='guardian') return fallbackFigure(kind);
  const image=document.createElement('img');
  image.src=artwork[kind+(female?'-f':'')];
  image.alt='';
  return image;
}

function fitSprite(sprite:Phaser.GameObjects.Image,width:number,height:number){
  sprite.setScale(Math.min(width/sprite.width,height/sprite.height));
}

export class World extends Phaser.Scene {
  player?:Phaser.GameObjects.Image;
  enemies:Phaser.GameObjects.GameObject[]=[];
  onMove=(p:Point)=>{};
  onMonster=(id:number)=>{};
  onRest=()=>{};
  onReady=()=>{};
  preload(){
    for(const [key,url] of Object.entries(artwork)) this.load.image(key,url);
  }
  create(){
    for(const kind of fallbackKinds) this.textures.addCanvas(kind,fallbackFigure(kind));
    const ground=this.add.graphics();
    const decoration=new Phaser.Math.RandomDataGenerator(['vale-freixo']);
    for(let y=0;y<size.y;y++) for(let x=0;x<size.x;x++){
      const path=x===4||y===9||(y===5&&x>=4&&x<=7)||(y===1&&x>=4&&x<=6);
      const ruins=terrainAt({x,y})==='ruins';
      const colors=ruins?[0x586463,0x606e6a,0x6a7671]:path?[0x8a7350,0x927b55,0x9a8159]:[0x3b5640,0x405b41,0x456447,0x4a6948];
      ground.fillStyle(decoration.pick(colors)).fillRect(x*tile,y*tile,tile,tile);
      for(let i=0;i<13;i++){
        ground.fillStyle(decoration.pick(ruins?[0x7b8a80,0x495854]:path?[0xb09064,0x725d43]:[0x557751,0x36513a,0x6b8051]),0.64)
          .fillRect(x*tile+decoration.between(0,29),y*tile+decoration.between(0,29),decoration.between(1,3),2);
      }
    }
    for(const t of trees){
      const x=t.x*tile+16,y=t.y*tile+15;
      ground.fillStyle(0x233f32,0.7).fillEllipse(x+5,y+12,32,15);
      ground.fillStyle(0x513f32).fillRect(x-3,y,7,14);
      ground.fillStyle(0x254333).fillCircle(x,y-4,15);
      ground.fillStyle(0x31593d).fillCircle(x-3,y-7,12);
      ground.fillStyle(0x507449).fillCircle(x-6,y-10,6);
    }
    const camp=this.add.graphics();
    camp.fillStyle(0x45382d).fillRect(home.x*tile-4,home.y*tile-26,38,23);
    camp.fillStyle(0x9b7046).fillTriangle(home.x*tile-8,home.y*tile-22,home.x*tile+15,home.y*tile-40,home.x*tile+37,home.y*tile-22);
    const campLabel=this.add.text(home.x*tile+14,home.y*tile-18,'Acampamento',{fontSize:'9px',color:'#fff1c7',backgroundColor:'#2a261d'}).setOrigin(.5);
    campLabel.setInteractive({useHandCursor:true}).on('pointerdown',(_p:unknown,_x:unknown,_y:unknown,event:Phaser.Types.Input.EventData)=>{
      event.stopPropagation();this.onRest();
    });
    this.input.on('pointerdown',(p:Phaser.Input.Pointer)=>{
      this.onMove({x:Math.floor(p.worldX/tile),y:Math.floor(p.worldY/tile)});
    });
    this.onReady();
  }
  updateState(p:Player,path:Point[]=[]){
    for(const enemy of this.enemies) enemy.destroy();
    this.enemies=[];
    const key=p.class+(p.female?'-f':'');
    const player=this.player??=this.add.image(0,0,key).setOrigin(.5,.72).setDepth(1);
    this.tweens.killTweensOf(player);
    player.setTexture(key).setFlipX(false);
    fitSprite(player,31,36);
    const coord=(pt:Point)=>({x:pt.x*tile+16,y:pt.y*tile+16});
    if(path.length){
      this.tweens.chain({targets:player,tweens:path.map(pt=>{
        const target=coord(pt);
        return {...target,duration:60,onStart:()=>{
          const sideways=target.x!==player.x;
          const suffix=sideways?'-side':target.y<player.y?'-back':'';
          player.setTexture(key+suffix).setFlipX(sideways&&((target.x>player.x)===(p.class==='guerreiro')));
          fitSprite(player,31,36);
        }};
      })});
    }else player.setPosition(coord(p.pos).x,coord(p.pos).y);
    spawns.forEach((spawn,id)=>{
      if((p.respawn[id]??0)>Date.now()) return;
      const {x,y}=coord(spawn);
      const sprite=this.add.image(x,y,spawn.kind).setDepth(1);
      fitSprite(sprite,30,28);
      sprite.setInteractive({useHandCursor:true});
      const m=monsters[spawn.kind];
      const label=this.add.text(x,y+11,'boss' in m?'Guardião '+m.level:m.name+' '+m.level,{fontSize:'9px',color:'#fff1c7',backgroundColor:'#262c23'}).setOrigin(.5,0).setDepth(1);
      sprite.on('pointerdown',(_p:unknown,_x:unknown,_y:unknown,event:Phaser.Types.Input.EventData)=>{
        event.stopPropagation();this.onMonster(id);
      });
      this.enemies.push(sprite,label);
    });
  }

}

export function mountWorld(scene:World){
  return new Phaser.Game({type:Phaser.CANVAS,width,height,parent:'world',pixelArt:true,backgroundColor:'#202a20',scene,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},audio:{noAudio:true}});
}
