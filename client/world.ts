import Phaser from 'phaser';
import {home, monsters, spawns, type Player, type Point} from '../shared/game.js';
import {areas, trees, walls} from '../shared/world-map.js';

const tile=32;
const initialZoom=1.05;
export type FigureKind = Player['class'] | keyof typeof monsters;
const artwork = Object.fromEntries(
  Object.entries(import.meta.glob<string>('./art/*.webp',{eager:true,query:'?url',import:'default'}))
    .map(([path,url])=>[path.slice('./art/'.length,-'.webp'.length),url]),
);

function figureKey(kind:FigureKind,female=false){
  if(kind==='mago') return female?'maga-feminina':'mago-masculino';
  return kind+(female?'-f':'');
}

export function figure(kind:FigureKind,female=false){
  const image=document.createElement('img');
  image.src=artwork[figureKey(kind,female)];
  image.alt='';
  return image;
}

function fitSprite(sprite:Phaser.GameObjects.Image,width:number,height:number){
  sprite.setScale(Math.min(width/sprite.width,height/sprite.height));
}
const center=(p:Point)=>({x:p.x*tile+tile/2,y:p.y*tile+tile/2});
const separation=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const average=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});

export class World extends Phaser.Scene {
  player?:Phaser.GameObjects.Image;
  enemies:Phaser.GameObjects.GameObject[]=[];
  private position?:Point;
  private moving?:Phaser.Tweens.TweenChain;
  private visibleSpawns:number[]=[];
  private following=false;
  onMove=(p:Point)=>{};
  onMonster=(id:number)=>{};
  onRest=()=>{};
  onReady=()=>{};
  onWalk=(moving:boolean)=>{};
  preload(){
    for(const [key,url] of Object.entries(artwork)) this.load.image(key,url);
  }
  create(){
    const ground=this.add.graphics();
    const decoration=new Phaser.Math.RandomDataGenerator(['vale-expandido']);
    for(const area of [...areas].reverse()){
      for(let y=area.y;y<area.y+area.height;y++) for(let x=area.x;x<area.x+area.width;x++){
        const left=x*tile,top=y*tile;
        const path=x===4||y===9||(y===5&&x>=4&&x<=7)||x===-4;
        const ruins=area.terrain==='ruins';
        const colors=ruins?[0x4d5045,0x555747,0x595a49]:path?[0x8a7350,0x927b55,0x9a8159]:[0x365340,0x3c5a42,0x476549,0x4a6948];
        ground.fillStyle(decoration.pick(colors)).fillRect(left,top,tile,tile);
        if(ruins){
          ground.fillStyle(0x33382f,.48).fillRect(left,top,tile,1).fillRect(left,top+16,tile,1)
            .fillRect(left+12,top,1,16).fillRect(left+23,top+16,1,16);
        }
        for(let i=0;i<12;i++){
          ground.fillStyle(decoration.pick(ruins?[0x757563,0x3d4238]:path?[0xb09064,0x725d43]:[0x557751,0x304633,0x718453]),.67)
            .fillRect(left+decoration.between(1,29),top+decoration.between(1,29),decoration.between(1,3),2);
        }
      }
    }
    for(const t of trees){
      const x=t.x*tile+16,y=t.y*tile+15;
      ground.fillStyle(0x21372e,.78).fillEllipse(x+4,y+10,28,15);
      ground.fillStyle(0x513f32).fillRect(x-3,y,7,14);
      ground.fillStyle(0x254333).fillCircle(x,y-4,13);
      ground.fillStyle(0x31593d).fillCircle(x-3,y-7,10);
      ground.fillStyle(0x507449).fillCircle(x-6,y-10,5);
    }
    for(const wall of walls){
      const x=wall.x*tile,y=wall.y*tile;
      ground.fillStyle(0x252b25).fillRect(x,y,tile,tile);
      for(let row=0;row<3;row++){
        for(let col=0;col<3;col++){
          ground.fillStyle(decoration.pick([0x666754,0x77775e,0x88836a]))
            .fillRect(x+col*10+1,y+row*8+2,9,7);
        }
      }
      ground.fillStyle(0x352d27).fillRect(x,y+25,32,4);
      if((wall.x+wall.y)%3===0){
        ground.fillStyle(0xba7543).fillCircle(x+15,y+22,3);
        ground.fillStyle(0xffd489).fillRect(x+14,y+20,2,3);
      }
    }
    const camp=this.add.graphics();
    camp.fillStyle(0x45382d).fillRect(home.x*tile-4,home.y*tile-26,38,23);
    camp.fillStyle(0x9b7046).fillTriangle(home.x*tile-8,home.y*tile-22,home.x*tile+15,home.y*tile-40,home.x*tile+37,home.y*tile-22);
    this.add.text(home.x*tile+14,home.y*tile-18,'Acampamento',{fontSize:'10px',color:'#fff1c7',backgroundColor:'#2a261d'}).setOrigin(.5);
    const camera=this.cameras.main;
    camera.setZoom(initialZoom);
    let viewport={width:camera.width,height:camera.height};
    this.scale.on(Phaser.Scale.Events.RESIZE,()=>{
      const x=camera.scrollX+viewport.width/2,y=camera.scrollY+viewport.height/2;
      viewport={width:camera.width,height:camera.height};
      camera.centerOn(x,y);
    });
    this.registerGestures();
    this.onReady();
  }

  private screenPoint(event:PointerEvent|WheelEvent):Point|undefined{
    const box=this.game.canvas.getBoundingClientRect();
    const camera=this.cameras.main;
    if(!camera||!box.width||!box.height) return;
    return {x:(event.clientX-box.left)*camera.width/box.width,y:(event.clientY-box.top)*camera.height/box.height};
  }

  private worldPoint(screen:Point):Point{
    const camera=this.cameras.main;
    const x=camera.width/2,y=camera.height/2;
    return {x:camera.scrollX+x+(screen.x-x)/camera.zoom,y:camera.scrollY+y+(screen.y-y)/camera.zoom};
  }

  private zoomAt(factor:number,previous:Point,next=previous){
    const camera=this.cameras.main;
    camera.stopFollow();
    this.following=false;
    const anchor=this.worldPoint(previous);
    camera.setZoom(Phaser.Math.Clamp(camera.zoom*factor,.32,3.5));
    const target=this.worldPoint(next);
    camera.setScroll(camera.scrollX+anchor.x-target.x,camera.scrollY+anchor.y-target.y);
  }

  zoom(factor:number){
    const camera=this.cameras.main;
    this.zoomAt(factor,{x:camera.width/2,y:camera.height/2});
  }

  recenter(){
    if(!this.player) return;
    const camera=this.cameras.main;
    camera.stopFollow();
    this.following=false;
    camera.centerOn(this.player.x,this.player.y);
  }

  private select(screen:Point){
    const point=this.worldPoint(screen);
    const closest=this.visibleSpawns.find(id=>separation(point,center(spawns[id]))<=15);
    if(closest!==undefined){this.onMonster(closest);return;}
    if(Math.abs(point.x-center(home).x)<23&&Math.abs(point.y-(home.y*tile-18))<13){
      this.onRest();return;
    }
    this.onMove({x:Math.floor(point.x/tile),y:Math.floor(point.y/tile)});
  }

  private registerGestures(){
    const canvas=this.game.canvas;
    const controller=new AbortController();
    const options={signal:controller.signal};
    const pointers=new Map<number,Point>();
    let origin:Point|undefined;
    let dragged=false;
    canvas.addEventListener('pointerdown',event=>{
      if(event.button!==0) return;
      const point=this.screenPoint(event);
      if(!point) return;
      canvas.setPointerCapture(event.pointerId);
      if(!pointers.size){origin=point;dragged=false;}
      else dragged=true;
      pointers.set(event.pointerId,point);
    },options);
    canvas.addEventListener('pointermove',event=>{
      const before=pointers.get(event.pointerId);
      if(!before) return;
      const after=this.screenPoint(event);
      if(!after) return;
      pointers.set(event.pointerId,after);
      const other=[...pointers].find(([id])=>id!==event.pointerId)?.[1];
      if(other){
        const previousSpan=separation(before,other);
        if(previousSpan>0) this.zoomAt(separation(after,other)/previousSpan,average(before,other),average(after,other));
      }else if(dragged||(origin&&separation(origin,after)>7)){
        this.zoomAt(1,before,after);
        dragged=true;
      }
    },options);
    canvas.addEventListener('pointerup',event=>{
      if(!pointers.delete(event.pointerId)) return;
      const point=this.screenPoint(event);
      if(point&&!dragged&&!pointers.size) this.select(point);
    },options);
    for(const type of ['pointercancel','lostpointercapture']){
      canvas.addEventListener(type,event=>{
        pointers.delete((event as PointerEvent).pointerId);
        dragged=true;
      },options);
    }
    canvas.addEventListener('wheel',event=>{
      event.preventDefault();
      const point=this.screenPoint(event);
      if(point) this.zoomAt(Math.exp(-Phaser.Math.Clamp(event.deltaY,-120,120)*.0035),point);
    },{...options,passive:false});
    const teardown=()=>controller.abort();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,teardown);
    this.events.once(Phaser.Scenes.Events.DESTROY,teardown);
  }

  updateState(p:Player,path:Point[]=[]){
    for(const enemy of this.enemies) enemy.destroy();
    this.enemies=[];
    this.visibleSpawns=[];
    const key=figureKey(p.class,p.female);
    const spawn=center(p.pos);
    const camera=this.cameras.main;
    const previous=this.position;
    const player=this.player??=this.add.image(spawn.x,spawn.y,key).setOrigin(.5,.65).setDepth(2);
    this.position=p.pos;
    if(path.length){
      this.moving?.stop();
      camera.startFollow(player,false,.18,.18);
      this.following=true;
      this.onWalk(true);
      this.moving=this.tweens.chain({
        targets:player,
        onComplete:()=>{if(this.following) this.recenter();this.onWalk(false);},
        tweens:path.map(pt=>{
          const target=center(pt);
          return {...target,duration:65,onStart:()=>{
            const sideways=target.x!==player.x;
            const suffix=sideways?'-side':target.y<player.y?'-back':'';
            player.setTexture(key+suffix).setFlipX(sideways&&((target.x>player.x)===(p.class==='guerreiro')));
            fitSprite(player,33,40);
          }};
        }),
      });
    }else if(!previous||previous.x!==p.pos.x||previous.y!==p.pos.y){
      this.moving?.stop();
      this.onWalk(false);
      player.setTexture(key).setFlipX(false).setPosition(spawn.x,spawn.y);
      fitSprite(player,33,40);
      this.recenter();
    }
    spawns.forEach((enemy,id)=>{
      if((p.respawn[id]??0)>Date.now()) return;
      this.visibleSpawns.push(id);
      const {x,y}=center(enemy);
      const m=monsters[enemy.kind];
      const sprite=this.add.image(x,y,enemy.kind).setDepth(1);
      fitSprite(sprite,'boss' in m?43:30,'boss' in m?43:33);
      const label=this.add.text(x,y+14,'Nv. '+m.level,{fontSize:'10px',fontStyle:'bold',color:'#f2d98a',stroke:'#171915',strokeThickness:3}).setOrigin(.5,0).setDepth(1);
      this.enemies.push(sprite,label);
    });
  }
}

export function mountWorld(scene:World){
  return new Phaser.Game({type:Phaser.CANVAS,parent:'world',pixelArt:true,backgroundColor:'#101513',scene,
    scale:{mode:Phaser.Scale.RESIZE,width:window.innerWidth,height:window.innerHeight},audio:{noAudio:true},input:false});
}
