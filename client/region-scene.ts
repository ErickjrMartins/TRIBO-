import type Phaser from 'phaser';
import {canEnterRegion,landscapeAt,services,spot,type Region,type Service} from '../shared/regions.js';

const art=import.meta.glob<string>('./region-art/*/*.png',{eager:true,query:'?url',import:'default'});
export function preloadRegions(loader:Phaser.Loader.LoaderPlugin){
  for(const [path,url] of Object.entries(art)){
    const key=path.slice('./region-art/'.length,-'.png'.length);
    loader.image(key,url);
  }
}

export function regionBossArt(id:Region['id']){
  const image=new Image();
  image.src=art['./region-art/'+id+'/creature.png'];
  image.alt='';
  return image;
}
const tile=32;
const chunkSide=8;
const water={esmeralda:0x3d8791,deserto:0x568583,gelo:0x77b8d4,cinza:0xb13d1c,sombras:0x49365e};
const mapColors={
  esmeralda:['#41653a','#a0a16a','#224c35','#586258'],
  deserto:['#b38b4e','#dab980','#68623a','#89724f'],
  gelo:['#a0bec7','#dce5dc','#43667a','#70899c'],
  cinza:['#554742','#8a6a57','#6a493b','#38353d'],
  sombras:['#514761','#886e8c','#3b3553','#675577'],
};

export function regionMiniMap(region:Region){
  const canvas=document.createElement('canvas');
  canvas.width=region.width;
  canvas.height=region.height;
  canvas.className='region-mini-map';
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  if(!ctx) return canvas;
  const [ground,path,vegetation,rock]=mapColors[region.id];
  const colors={ground,path,vegetation,rock,water:'#'+water[region.id].toString(16).padStart(6,'0')};
  for(let y=0;y<region.height;y++) for(let x=0;x<region.width;x++){
    ctx.fillStyle=colors[landscapeAt(region,x+region.x,y)];
    ctx.fillRect(x,y,1,1);
  }
  return canvas;
}

const serviceArt={portal:'portal',shop:'shop',forge:'forge',inn:'inn',quest:'inn',collect:'collect',
  chest:'chest',secret:'collect',dungeon:'portal',boss:'boss'} as const;
type Chunk={objects:Phaser.GameObjects.GameObject[];texture:string};

export class RegionalMap{
  private chunks=new Map<string,Chunk>();
  private stations:Phaser.GameObjects.GameObject[]=[];
  private active=false;
  private lock?:{shade:Phaser.GameObjects.Rectangle;label:Phaser.GameObjects.Text};
  private visible='';
  constructor(private scene:Phaser.Scene,private region:Region){}

  create(){
    const {x,y,width,height,name,level}=this.region;
    const left=x*tile,top=y*tile;
    const shade=this.scene.add.rectangle(left,top,width*tile,height*tile,0x0c131b,.57)
      .setOrigin(0).setDepth(4000);
    const label=this.scene.add.text(left+width*tile/2,top+height*tile/2,name+'\nBloqueada · Nível '+level,{
      fontFamily:'system-ui',fontSize:'14px',fontStyle:'bold',align:'center',
      color:'#f7e9ce',backgroundColor:'#141b22',padding:{x:9,y:5},
    }).setOrigin(.5).setDepth(4001);
    this.lock={shade,label};
  }

  setAccess(level:number,current?:Region){
    const unlocked=canEnterRegion(this.region,level);
    this.lock?.shade.setVisible(!unlocked);
    this.lock?.label.setVisible(!unlocked);
    const active=unlocked&&current===this.region;
    if(active===this.active) return;
    this.active=active;
    for(const prop of this.stations) prop.destroy();
    this.stations=[];
    if(active) this.createStations(this.region);
  }

  private remove(id:string){
    const chunk=this.chunks.get(id)!;
    for(const object of chunk.objects) object.destroy();
    this.scene.textures.remove(chunk.texture);
    this.chunks.delete(id);
  }

  private createStations(region:Region){
    for(const id of Object.keys(services) as Service[]){
      const point=spot(region,id);
      const x=(point.x+.5)*tile,y=(point.y+.5)*tile;
      if(id!=='quest'){
        const sprite=this.scene.add.image(x,y+8,region.id+'/'+serviceArt[id]).setOrigin(.5,.84).setDepth(y);
        const size=id==='boss'?72:id==='collect'||id==='chest'||id==='secret'?34:54;
        sprite.setScale(Math.min(size/sprite.width,size/sprite.height));
        this.stations.push(sprite);
      }else{
        const person=this.scene.add.image(x,y,'arqueiro-f').setDepth(y);
        person.setScale(30/person.height);
        this.stations.push(person);
      }
      if(id!=='secret'){
        const label=this.scene.add.text(x,y+13,(id==='quest'?'! ':'')+services[id].label,
          {fontSize:'11px',color:'#ffe0a0',stroke:'#101b14',strokeThickness:3}).setOrigin(.5,0).setDepth(3500);
        this.stations.push(label);
      }
    }
  }

  update(){
    const region=this.region;
    const camera=this.scene.cameras.main;
    if(this.lock?.label.visible) this.lock.label.setScale(1/camera.zoom);
    const x=camera.scrollX+camera.width/2,y=camera.scrollY+camera.height/2;
    const span=tile*chunkSide;
    const col0=Math.max(0,Math.floor((x-camera.width/(2*camera.zoom)-region.x*tile)/span)-1);
    const col1=Math.min(Math.ceil(region.width/chunkSide)-1,Math.floor((x+camera.width/(2*camera.zoom)-region.x*tile)/span)+1);
    const row0=Math.max(0,Math.floor((y-camera.height/(2*camera.zoom))/span)-1);
    const row1=Math.min(Math.ceil(region.height/chunkSide)-1,Math.floor((y+camera.height/(2*camera.zoom))/span)+1);
    const bounds=[col0,col1,row0,row1].join(',');
    if(this.visible===bounds) return;
    this.visible=bounds;
    const required=new Set<string>();
    for(let cy=row0;cy<=row1;cy++) for(let cx=col0;cx<=col1;cx++){
      const key=cx+','+cy;
      required.add(key);
      if(!this.chunks.has(key)) this.chunks.set(key,this.draw(region,cx,cy));
    }
    for(const key of this.chunks.keys()) if(!required.has(key)) this.remove(key);
  }

  private draw(region:Region,cx:number,cy:number):Chunk{
    const texture='terrain:'+region.id+':'+cx+':'+cy;
    const canvas=this.scene.textures.createCanvas(texture,tile*chunkSide,tile*chunkSide)!;
    const ctx=canvas.context;
    ctx.imageSmoothingEnabled=false;
    const floor=this.scene.textures.get(region.id+'/ground').getSourceImage() as HTMLImageElement;
    const trail=this.scene.textures.get(region.id+'/path').getSourceImage() as HTMLImageElement;
    const x0=region.x+cx*chunkSide,y0=cy*chunkSide;
    const objects:Phaser.GameObjects.GameObject[]=[];
    for(let dy=0;dy<chunkSide&&y0+dy<region.height;dy++) for(let dx=0;dx<chunkSide&&x0+dx<region.x+region.width;dx++){
      const x=x0+dx,y=y0+dy;
      const land=landscapeAt(region,x,y);
      ctx.fillStyle=land==='water'?'#'+water[region.id].toString(16).padStart(6,'0'):'#33382d';
      ctx.fillRect(dx*tile,dy*tile,tile,tile);
      if(land!=='water') ctx.drawImage(land==='path'?trail:floor,dx*tile,dy*tile,tile,tile);
      else{
        ctx.fillStyle='#ffffff28';
        ctx.fillRect(dx*tile+3,dy*tile+12,19,2);
      }
      if(land==='vegetation'||land==='rock'){
        const prop=this.scene.add.image((x+.5)*tile,(y+.66)*tile,region.id+'/'+land).setOrigin(.5,.8).setDepth(y*tile+16);
        const size=land==='vegetation'?44:30;
        prop.setScale(Math.min(size/prop.width,size/prop.height));
        objects.push(prop);
      }
    }
    canvas.refresh();
    objects.push(this.scene.add.image(x0*tile,y0*tile,texture).setOrigin(0).setDepth(-900_000));
    return {objects,texture};
  }
}
