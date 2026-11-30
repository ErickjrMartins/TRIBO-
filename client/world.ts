import Phaser from 'phaser';
import {home, monsters, size, spawns, trees, type Player, type Point} from '../shared/game.js';

const tile=32;
const width=size.x*tile;
const height=size.y*tile;
const hues={guerreiro:0xbc883f,arqueiro:0x527746,mago:0x7d4c9b,slime:0x8fcc70,goblin:0x758549,wolf:0x8d8a82,skeleton:0xdfcfab};
export function figure(kind:keyof typeof hues,female=false){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d')!;
  const rect=(color:number,x:number,y:number,w:number,h:number)=>{
    ctx.fillStyle='#'+color.toString(16).padStart(6,'0');
    ctx.fillRect(x,y,w,h);
  };
  const c=hues[kind];
  if(kind==='slime'){
    rect(0x243b27,3,16,26,12);
    rect(0x315f39,4,14,24,12);
    rect(0x538950,7,9,18,16);
    rect(c,9,7,14,15);
    rect(0xc7e49a,10,9,8,3);
    rect(0x283525,12,16,3,4);
    rect(0x283525,20,16,3,4);
  }else if(kind==='wolf'){
    rect(0x343737,3,16,24,12);
    rect(c,5,14,20,10);
    rect(0xa7a198,19,9,10,12);
    rect(0x555252,20,6,3,7);
    rect(0x555252,26,7,3,7);
    rect(0xeac76b,24,13,3,2);
    rect(0x292722,28,17,3,3);
  }else{
    const cloak=kind==='mago'||kind==='arqueiro';
    rect(0x211e21,7,13,18,12);
    rect(0x282622,8,24,6,6);
    rect(0x282622,19,24,6,6);
    rect(c,9,12,15,14);
    rect(cloak?c:0x5b4634,9,3,15,11);
    rect(kind==='mago'?0x22152c:kind==='skeleton'?0xf1ddaf:kind==='goblin'?0x9fa75c:0xdca67b,12,7,10,8);
    rect(0x281e23,14,9,2,2);
    rect(0x281e23,19,9,2,2);
    rect(0x3a2d29,10,19,13,2);
    rect(0xd0aa63,15,19,3,2);
    if(female&&kind!=='mago') rect(0xa95938,9,9,3,10);
    if(kind==='guerreiro'||kind==='skeleton'){
      rect(0xbdb6a5,5,14,6,4);
      rect(0xbdb6a5,22,14,5,4);
      rect(0xe0d8be,28,9,2,15);
    }else{
      rect(0x9c7549,25,7,2,21);
      rect(kind==='mago'?0xe69cff:0xe0b67d,24,4,4,5);
      if(female&&kind==='mago') rect(0xd5a85f,11,15,10,2);
    }
  }
  return canvas;
}

export class World extends Phaser.Scene {
  player?:Phaser.GameObjects.Image;
  enemies:Phaser.GameObjects.GameObject[]=[];
  activeBattle=false;
  onMove=(p:Point)=>{};
  onMonster=(id:number)=>{};
  onRest=()=>{};
  onReady=()=>{};
  create(){
    for(const kind of Object.keys(hues) as (keyof typeof hues)[]){
      this.textures.addCanvas(kind,figure(kind));
      if(kind==='guerreiro'||kind==='arqueiro'||kind==='mago') this.textures.addCanvas(kind+'-f',figure(kind,true));
    }
    const ground=this.add.graphics();
    const decoration=new Phaser.Math.RandomDataGenerator(['vale-freixo']);
    for(let y=0;y<size.y;y++) for(let x=0;x<size.x;x++){
      const path=x===4||y===9||(y===5&&x>=4&&x<=7)||(y===1&&x>=4&&x<=6);
      const colors=path?[0x8a7350,0x927b55,0x9a8159]:[0x3b5640,0x405b41,0x456447,0x4a6948];
      ground.fillStyle(decoration.pick(colors)).fillRect(x*tile,y*tile,tile,tile);
      for(let i=0;i<13;i++){
        ground.fillStyle(decoration.pick(path?[0xb09064,0x725d43]:[0x557751,0x36513a,0x6b8051]),0.64)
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
      if(!this.activeBattle) this.onMove({x:Math.floor(p.worldX/tile),y:Math.floor(p.worldY/tile)});
    });
    this.onReady();
  }
  updateState(p:Player,path:Point[]=[]){
    this.activeBattle=Boolean(p.battle);
    for(const enemy of this.enemies) enemy.destroy();
    this.enemies=[];
    if(p.battle){
      const spawn=spawns[p.battle.spawn];
      const curtain=this.add.graphics().setDepth(2);
      curtain.fillStyle(0x12191d,.93).fillRect(0,0,width,height);
      curtain.fillStyle(0x474038).fillEllipse(86,271,134,34).fillEllipse(263,271,134,34);
      const hero=this.add.image(86,225,p.class+(p.female?'-f':'')).setScale(3).setDepth(3);
      const foe=this.add.image(263,225,spawn.kind).setScale(3).setDepth(3);
      this.enemies.push(curtain,hero,foe,this.add.text(176,64,monsters[spawn.kind].name+' · Nv. '+monsters[spawn.kind].level,{fontFamily:'Georgia',fontSize:'21px',color:'#eedab1'}).setOrigin(.5).setDepth(3));
      const bar=this.add.graphics().setDepth(3);
      bar.fillStyle(0x604047).fillRect(210,150,106,6);
      bar.fillStyle(0xd06c68).fillRect(210,150,106*p.battle.hp/monsters[spawn.kind].hp,6);
      this.enemies.push(bar);
      return;
    }
    if(!this.player) this.player=this.add.image(0,0,p.class+(p.female?'-f':'')).setDepth(1);
    this.player.setTexture(p.class+(p.female?'-f':''));
    const coord=(pt:Point)=>({x:pt.x*tile+16,y:pt.y*tile+16});
    this.tweens.killTweensOf(this.player);
    if(path.length){
      this.tweens.chain({targets:this.player,tweens:path.map(pt=>({...coord(pt),duration:60}))});
    }else this.player.setPosition(coord(p.pos).x,coord(p.pos).y);
    spawns.forEach((spawn,id)=>{
      if((p.respawn[id]??0)>Date.now()) return;
      const {x,y}=coord(spawn);
      const sprite=this.add.image(x,y,spawn.kind).setDepth(1).setInteractive({useHandCursor:true});
      const m=monsters[spawn.kind];
      const label=this.add.text(x,y+11,m.name+' '+m.level,{fontSize:'9px',color:'#fff1c7',backgroundColor:'#262c23'}).setOrigin(.5,0).setDepth(1);
      sprite.on('pointerdown',(_p:unknown,_x:unknown,_y:unknown,event:Phaser.Types.Input.EventData)=>{
        event.stopPropagation();this.onMonster(id);
      });
      this.enemies.push(sprite,label);
    });
  }
  strike(enemy=false){
    const target=this.enemies[enemy?2:1];
    if(target instanceof Phaser.GameObjects.Image) this.tweens.add({targets:target,x:target.x+(enemy?-15:15),duration:110,yoyo:true});
  }
}

export function mountWorld(scene:World){
  return new Phaser.Game({type:Phaser.CANVAS,width,height,parent:'world',pixelArt:true,backgroundColor:'#202a20',scene,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},audio:{noAudio:true}});
}
