import type Phaser from 'phaser';
import type {Point} from '../shared/game.js';
import {outdoorTile as tile} from '../shared/map-scale.js';
import {constructionFrame,propContact,scenery,sceneryPixel,villageProps,type MapProp} from '../shared/map-scenery.js';
import {areaAt,bridge,freixoSurface,trees,walls} from '../shared/world-map.js';
import {regionAt} from '../shared/regions.js';
import {reducedEffects} from './visual-effects.js';

export type ViewBounds={left:number;top:number;right:number;bottom:number};
export const mapLabelDepth=100_000;
export const shadowDepth=-200_000;
export const visibleIn=(view:ViewBounds,x:number,y:number,padding=160)=>
  x>=view.left-padding&&x<=view.right+padding&&y>=view.top-padding&&y<=view.bottom+padding;

const art=import.meta.glob<string>('./scenery-art/*.webp',{eager:true,import:'default',query:'?url'});
export function preloadScenery(load:Phaser.Loader.LoaderPlugin){
  for(const [path,url] of Object.entries(art)) load.image('scenery/'+path.slice(path.lastIndexOf('/')+1,-5),url);
}

export const mapLabel=(scene:Phaser.Scene,point:Point,label:string)=>{
  const {x,y}=sceneryPixel(point);
  return scene.add.text(x,y+11,label,{fontFamily:'system-ui',fontSize:'10px',fontStyle:'bold',
    color:'#ffe6af',stroke:'#101910',strokeThickness:3}).setOrigin(.5,0).setDepth(mapLabelDepth);
};

export function mapProp(scene:Phaser.Scene,prop:MapProp){
  const {x,y}=propContact(prop);
  const height=scenery[prop.art].height;
  const key='scenery/'+prop.art;
  const contact=constructionFrame(prop.art);
  const texture=scene.textures.get(key);
  if(contact&&!texture.has('building')) texture.add('building',0,0,0,contact.width,contact.base);
  const origin=contact?.door??.5;
  const display=scene.add.image(x,y,key,contact?'building':undefined).setOrigin(origin,1).setDepth(y);
  display.setScale(height/display.height);
  if(prop.tint!==undefined) display.setTint(prop.tint);
  const shadowX=x+(.5-origin)*display.displayWidth;
  const shade=scene.add.ellipse(shadowX,y-3,display.displayWidth*.88,Math.min(22,height*.22),0x142016,.40)
    .setDepth(shadowDepth);
  return {display,shade};
}

export function roofAlpha(sprite:Phaser.GameObjects.Image,hero?:Point){
  const center=sprite.x+(.5-sprite.originX)*sprite.displayWidth;
  return hero&&hero.y<sprite.y-8&&hero.y>=sprite.y-sprite.displayHeight*.74&&
    Math.abs(hero.x-center)<sprite.displayWidth*.37?.42:1;
}

const colors={
  grass:['#38513a','#3e583c','#435f40','#355038'],
  path:['#897954','#82704d','#93835a','#8c7b55'],
  stone:['#9e9375','#a19675','#8b826b','#a69c80'],
  ruins:['#56584a','#525648','#5e5d4e','#686858'],
  water:['#315b59','#335d57','#315853','#2e5352'],
} as const;
const grassDetails=['#597949','#66824c','#2c4634','#8b965f'];
const seedAt=(x:number,y:number)=>Math.imul(x*317+y*109+x*y*11,1597334677)>>>0;
const side=8;
const span=side*tile;

function paintFloor(ctx:CanvasRenderingContext2D,x:number,y:number,dx:number,dy:number){
  const point={x,y};
  if(regionAt(point)) return;
  const seed=seedAt(x,y);
  const left=dx*tile,top=dy*tile;
  if(!areaAt(point)){
    // A dark rocky fringe marks the edge of playable land within the camera's view.
    ctx.fillStyle=seed%2===0?'#232e2b':'#252f2e';
    ctx.fillRect(left,top,tile,tile);
    ctx.fillStyle='#51645935';
    for(let offset=0;offset<5;offset++){
      ctx.fillRect(left+(seed+offset*7)%25,top+2+(seed+offset*13)%26,4+offset,2);
    }
    return;
  }
  const ground=freixoSurface(point);
  const base=colors[ground];
  ctx.fillStyle=base[seed%base.length];
  ctx.fillRect(left,top,tile,tile);
  if(ground==='stone'||ground==='ruins'){
    ctx.fillStyle=ground==='stone'?'#645b44':'#373c33';
    for(let row=0;row<4;row++){
      const offset=(row+y)%2===0?4:12;
      ctx.fillRect(left,top+row*8,tile,1);
      for(let col=offset;col<tile;col+=16) ctx.fillRect(left+col,top+row*8,1,8);
    }
  }
  for(let i=0;i<13;i++){
    const bits=(seed+i*137+i*i*153)>>>0;
    ctx.fillStyle=ground==='grass'?grassDetails[(bits>>>3)%grassDetails.length]:
      ground==='water'?'#729b8c60':i%2===0?'#e0caa033':'#342d2233';
    ctx.fillRect(left+1+bits%26,top+1+(bits>>>5)%28,ground==='water'?6:1+(bits>>>13)%4,1+bits%2);
  }
  if(ground==='grass'&&seed%12===0){
    ctx.fillStyle='#c2bd78';
    ctx.fillRect(left+8,top+11,2,2);
    ctx.fillRect(left+12,top+14,2,2);
  }
}

function stoneWall(scene:Phaser.Scene,p:Point){
  const {x,y}=sceneryPixel(p);
  const art=scene.add.graphics().setPosition(x,y).setDepth(y);
  art.fillStyle(0x343b32).fillRect(-16,-24,32,24);
  art.fillStyle(0x777965).fillRect(-16,-32,32,10);
  art.fillStyle(0x989783).fillRect(-15,-32,30,3);
  for(let row=0;row<3;row++) for(let col=0;col<4;col++){
    const offset=row%2?4:0;
    art.fillStyle((row+col)%3===0?0x60634e:0x545846)
      .fillRect(-15+col*8+offset,-20+row*6,Math.min(7,31-col*8-offset),5);
  }
  return art;
}

type SceneChunk={texture:string;objects:Phaser.GameObjects.GameObject[];roofs:Phaser.GameObjects.Image[]};
export class FreixoMap{
  private chunks=new Map<string,SceneChunk>();
  private lastBounds='';
  private propsBySector=new Map<string,MapProp[]>();
  private wallsBySector=new Map<string,Point[]>();
  private effects?:Phaser.GameObjects.Graphics;
  private smoke?:Phaser.GameObjects.Graphics;
  private lastEffects=0;
  constructor(private scene:Phaser.Scene){
    const plants:MapProp[]=trees.map(({x,y},index)=>({
      x,y,art:index%6===0?'arvore_outono':index%4===0?'pinheiro':'freixo',
    }));
    for(const prop of [...plants,...villageProps]){
      const id=Math.floor(prop.x/side)+','+Math.floor(prop.y/side);
      const list=this.propsBySector.get(id)??[];
      list.push(prop);
      this.propsBySector.set(id,list);
    }
    for(const wall of walls){
      const id=Math.floor(wall.x/side)+','+Math.floor(wall.y/side);
      const list=this.wallsBySector.get(id)??[];
      list.push(wall);
      this.wallsBySector.set(id,list);
    }
  }

  update(view:ViewBounds,hero:Point|undefined,time:number){
    const bounds=[Math.floor(view.left/span)-1,Math.floor(view.top/span)-1,
      Math.floor(view.right/span)+1,Math.floor(view.bottom/span)+1];
    const stamp=bounds.join('/');
    if(stamp!==this.lastBounds){
      this.lastBounds=stamp;
      const required=new Set<string>();
      for(let row=bounds[1];row<=bounds[3];row++) for(let col=bounds[0];col<=bounds[2];col++){
        const id=col+','+row;
        required.add(id);
        if(!this.chunks.has(id)) this.chunks.set(id,this.draw(id,col,row));
      }
      for(const [id,chunk] of this.chunks){
        if(required.has(id)) continue;
        this.remove(chunk);
        this.chunks.delete(id);
      }
    }
    for(const chunk of this.chunks.values()) for(const roof of chunk.roofs){
      roof.setAlpha(roofAlpha(roof,hero));
    }
    if(time-this.lastEffects>=55){
      this.lastEffects=time;
      this.drawEffects(view,time);
    }
  }

  private drawEffects(view:ViewBounds,time:number){
    this.effects?.clear();
    this.smoke?.clear();
    if(reducedEffects()) return;
    const water=sceneryPixel({x:bridge.x,y:bridge.y+2});
    const fountain=sceneryPixel({x:8,y:20});
    const forge=sceneryPixel({x:6,y:31});
    if(![water,fountain,forge].some(({x,y})=>visibleIn(view,x,y,24))) return;
    const effects=this.effects??=this.scene.add.graphics().setDepth(shadowDepth+1);
    const phase=(time%2200)/2200;
    for(let i=0;i<5;i++){
      const swell=(phase+i*.21)%1;
      if(visibleIn(view,water.x,water.y,24)) effects.fillStyle(0xa8d5c2,.30*(1-swell))
        .fillRect(water.x-11+i*5,water.y-22+swell*67,9,2);
      if(visibleIn(view,fountain.x,fountain.y,24)) effects.fillStyle(0xc8e8db,.22*(1-swell))
        .fillEllipse(fountain.x,fountain.y-4,13+swell*31,4+swell*4);
    }
    if(visibleIn(view,forge.x,forge.y,24)){
      const smoke=this.smoke??=this.scene.add.graphics().setDepth(mapLabelDepth-2);
      for(let i=0;i<5;i++){
        const age=(phase+i*.2)%1;
        smoke.fillStyle(0xd6ccaf,.19*(1-age))
          .fillEllipse(forge.x-32+age*36,forge.y-123-age*42,8+age*13,4+age*7);
      }
    }
  }

  suspend(){
    this.effects?.clear();
    this.smoke?.clear();
    for(const chunk of this.chunks.values()) this.remove(chunk);
    this.chunks.clear();
    this.lastBounds='';
  }

  private remove(chunk:SceneChunk){
    for(const object of chunk.objects) object.destroy();
    if(chunk.texture) this.scene.textures.remove(chunk.texture);
  }


  private draw(id:string,col:number,row:number):SceneChunk{
    const objects:SceneChunk['objects']=[];
    const roofs:SceneChunk['roofs']=[];
    const x=col*side,y=row*side;
    const cells=Array.from({length:side*side},(_,i)=>({x:x+i%side,y:y+Math.floor(i/side)}));
    let texture='';
    if(cells.some(p=>!regionAt(p))){
      texture='freixo-terrain:'+id;
      const floor=this.scene.textures.createCanvas(texture,span,span)!;
      for(const p of cells) paintFloor(floor.context,p.x,p.y,p.x-x,p.y-y);
      floor.refresh();
      objects.push(this.scene.add.image(x*tile,y*tile,texture).setOrigin(0).setDepth(-1_000_000));
    }
    for(const prop of this.propsBySector.get(id)??[]){
      const {display,shade}=mapProp(this.scene,prop);
      objects.push(shade,display);
      if('cover' in scenery[prop.art]) roofs.push(display);
    }
    for(const wall of this.wallsBySector.get(id)??[]) objects.push(stoneWall(this.scene,wall));
    return {texture,objects,roofs};
  }
}
