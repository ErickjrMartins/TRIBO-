import {reducedEffects} from './visual-effects.js';
import {missionNpc} from '../shared/missions.js';
import {dungeonForRegion,dungeonInfo} from '../shared/dungeons.js';
import {doorTexture} from './dungeon-art.js';
import type Phaser from 'phaser';
import {coastMargin,containsRegion,isExpansion,landscapeAt,regionServices,regions,services,spot,type EncounterRegion,type Region} from '../shared/regions.js';
import {expansionDecorationAt,isSwampBridge} from '../shared/expansion-regions.js';
import {drawMapForge} from './map-forge.js';

const art=import.meta.glob<string>('./region-art/*/*.png',{eager:true,query:'?url',import:'default'});
const expansionArt=import.meta.glob<string>('./expansion-art/*/*.png',{eager:true,query:'?url',import:'default'});

export function preloadRegionCreatures(loader:Phaser.Loader.LoaderPlugin){
  for(const region of regions) loader.image(region.id+'/creature',art['./region-art/'+region.id+'/creature.png']);
}

export function regionBossArt(id:EncounterRegion['id']){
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
} as const;

function terrainColors(region:Region){
  const [ground,path,vegetation,rock,pond]=isExpansion(region)?region.palette:
    [...mapColors[region.id],'#'+water[region.id].toString(16).padStart(6,'0')] as const;
  return {ground,path,vegetation,rock,water:pond};
}

export function regionMiniMap(region:Region){
  const canvas=document.createElement('canvas');
  canvas.width=region.width;
  canvas.height=region.height;
  canvas.className='region-mini-map';
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  if(!ctx) return canvas;
  const colors=terrainColors(region);
  for(let y=0;y<region.height;y++) for(let x=0;x<region.width;x++){
    if(!containsRegion(region,x+region.x,y)) continue;
    ctx.fillStyle=colors[landscapeAt(region,x+region.x,y)];
    ctx.fillRect(x,y,1,1);
  }
  return canvas;
}

const serviceArt={portal:'portal',shop:'shop',inn:'inn',quest:'inn',collect:'collect',
  chest:'chest',secret:'collect',dungeon:'portal',boss:'boss'} as const;
type Chunk={objects:Phaser.GameObjects.GameObject[];texture:string};

export class RegionalMap{
  private chunks=new Map<string,Chunk>();
  private stations:Phaser.GameObjects.GameObject[]=[];
  private visible='';
  private requested=false;
  private ready=false;
  private portalActive=false;
  private portal?:Phaser.GameObjects.Image;
  private portalLabel?:Phaser.GameObjects.Text;
  private portalGlow?:Phaser.GameObjects.Image;

  setPortalActive(active:boolean){
    this.portalActive=active;
    this.portal?.setAlpha(active?1:.65);
    this.portalLabel?.setText(active?'Portal':'🔒 Portal');
  }
  constructor(private scene:Phaser.Scene,private region:Region){}

  private requestArt(){
    if(this.requested) return;
    this.requested=true;
    const region=this.region;
    const inputs=isExpansion(region)
      ?Object.entries(expansionArt).filter(([path])=>path.startsWith('./expansion-art/'+region.assetDirectory+'/'))
      :Object.entries(art).filter(([path])=>path.startsWith('./region-art/'+region.id+'/')&&
        !path.endsWith('/forge.png')&&!path.endsWith('/creature.png'));
    const {load}=this.scene;
    for(const [path,url] of inputs){
      const file=path.slice(path.lastIndexOf('/')+1,-4);
      load.image(region.id+'/'+file,url);
    }
    load.once('complete',()=>{this.ready=true;});
    if(!load.isLoading()) load.start();
  }

  private remove(id:string){
    const chunk=this.chunks.get(id)!;
    for(const object of chunk.objects) object.destroy();
    this.scene.textures.remove(chunk.texture);
    this.chunks.delete(id);
  }

  private createStations(region:Region){
    for(const id of regionServices(region)){
      const point=spot(region,id);
      const x=(point.x+.5)*tile,y=(point.y+.5)*tile;
      const expansion=isExpansion(region);
      const dungeon=id==='dungeon'?dungeonForRegion(region.id):undefined;
      if(id==='forge'){
        this.stations.push(...drawMapForge(this.scene,x,y,52));
      }else if(id==='quest'){
        const person=this.scene.add.image(x,y,'arqueiro-f').setDepth(y);
        person.setScale(30/person.height);
        this.stations.push(person);
      }else{
        const key=dungeon?doorTexture(dungeon):!expansion?region.id+'/'+serviceArt[id]:
          id==='portal'?'freixo-crypt':id==='shop'?'freixo-shop':
          id==='inn'?(region.id==='pantano'?region.id+'/cabana':'freixo-camp'):
          id==='dungeon'&&region.id==='cemiterio'?region.id+'/entrada_cripta':
          id==='dungeon'?region.id+'/arco_ruinas':
          id==='boss'&&region.id==='cemiterio'?region.id+'/estatua_ruinas':region.id+'/arco_ruinas';
        if(this.scene.textures.exists(key)){
          const sprite=this.scene.add.image(x,y+8,key).setOrigin(.5,.84).setDepth(y);
          const size=id==='boss'?72:id==='collect'||id==='chest'||id==='secret'?34:54;
          sprite.setScale(Math.min(size/sprite.width,size/sprite.height));
          if(id==='boss'&&expansion) sprite.setY(y-20).setDepth(y-1);
          this.stations.push(sprite);
          if(id==='portal'){
            this.portal=sprite;
            this.portalGlow=this.scene.add.image(x,y-4,'portal-glow').setDisplaySize(46,48).setDepth(y+1).setAlpha(.38);
            this.stations.push(this.portalGlow);
          }
        }
      }
      if(id!=='secret'&&!(id==='boss'&&expansion)){
        const caption=dungeon?dungeonInfo(dungeon).name:id==='quest'?missionNpc(region.id).name:services[id].label;
        const label=this.scene.add.text(x,y+13,caption,
          {fontSize:'11px',color:'#ffe0a0',stroke:'#101b14',strokeThickness:3}).setOrigin(.5,0).setDepth(3500);
        this.stations.push(label);
        if(id==='portal') this.portalLabel=label;
      }
    }
    this.setPortalActive(this.portalActive);
  }

  update(view:{left:number;top:number;right:number;bottom:number}){
    const region=this.region;
    const span=tile*chunkSide;
    const left=(region.x-coastMargin)*tile;
    if(view.right<left-span||view.left>(region.x+region.width+coastMargin)*tile+span||
      view.bottom<region.y*tile-span||view.top>(region.y+region.height)*tile+span){
      if(this.visible){
        for(const key of this.chunks.keys()) this.remove(key);
        for(const station of this.stations) station.destroy();
        this.stations=[];
        this.portal=this.portalGlow=undefined;
        this.portalLabel=undefined;
        this.visible='';
      }
      return;
    }
    this.requestArt();
    if(!this.ready) return;
    if(!this.stations.length) this.createStations(region);
    this.portalGlow?.setVisible(this.portalActive&&!reducedEffects());
    const col0=Math.max(0,Math.floor((view.left-left)/span)-1);
    const col1=Math.min(Math.ceil((region.width+coastMargin*2)/chunkSide)-1,Math.floor((view.right-left)/span)+1);
    const row0=Math.max(0,Math.floor((view.top-region.y*tile)/span)-1);
    const row1=Math.min(Math.ceil(region.height/chunkSide)-1,Math.floor((view.bottom-region.y*tile)/span)+1);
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
    const textures=this.scene.textures;
    const imageFor=(key:string)=>textures.exists(key)?textures.get(key).getSourceImage() as HTMLImageElement:undefined;
    const expansion=isExpansion(region);
    const colors=terrainColors(region);
    const floor=imageFor(region.id+'/ground');
    const trail=imageFor(region.id+'/path');
    const x0=region.x-coastMargin+cx*chunkSide,y0=region.y+cy*chunkSide;
    const objects:Phaser.GameObjects.GameObject[]=[];
    for(let dy=0;dy<chunkSide&&y0+dy<region.y+region.height;dy++) for(let dx=0;dx<chunkSide&&x0+dx<region.x+region.width+coastMargin;dx++){
      const x=x0+dx,y=y0+dy;
      if(!containsRegion(region,x,y)) continue;
      const land=landscapeAt(region,x,y);
      const left=dx*tile,top=dy*tile;
      ctx.fillStyle=expansion&&land==='rock'?colors.ground:colors[land];
      ctx.fillRect(left,top,tile,tile);
      if(expansion){
        const localX=x-region.x,localY=y-region.y;
        drawExpansionTile(ctx,region,left,top,localX,localY,land);
        const decoration=expansionDecorationAt(region,localX,localY);
        const key=decoration&&region.id+'/'+decoration.asset;
        if(decoration&&key&&textures.exists(key)){
          const prop=this.scene.add.image((x+.5)*tile,(y+.8)*tile+(decoration.offset??0),key)
            .setOrigin(.5,.88).setDepth(y*tile+(decoration.asset==='ponte_madeira'?2:18));
          prop.setScale(Math.min(decoration.size/prop.width,decoration.size/prop.height));
          objects.push(prop);
        }
      }else if(land!=='water'){
        // Sample the interior so transparent sprite borders never turn into grid lines.
        const texture=land==='path'?trail:floor;
        if(texture){
          const variation=((x*17+y*13)%5)*.014;
          ctx.drawImage(texture,texture.width*(.14+variation),texture.height*(.21-variation),
            texture.width*.64,texture.height*.64,left,top,tile,tile);
        }
        if((land==='vegetation'||land==='rock')&&textures.exists(region.id+'/'+land)){
          const prop=this.scene.add.image((x+.5)*tile,(y+.66)*tile,region.id+'/'+land).setOrigin(.5,.8).setDepth(y*tile+16);
          const size=land==='vegetation'?44:30;
          prop.setScale(Math.min(size/prop.width,size/prop.height));
          objects.push(prop);
        }
      }else{
        ctx.fillStyle='#ffffff28';
        ctx.fillRect(left+3,top+12,19,2);
      }
    }
    canvas.refresh();
    objects.push(this.scene.add.image(x0*tile,y0*tile,texture).setOrigin(0).setDepth(-900_000));
    return {objects,texture};
  }
}


function drawExpansionTile(ctx:CanvasRenderingContext2D,region:Extract<Region,{assetDirectory:string}>,
  left:number,top:number,x:number,y:number,terrain:ReturnType<typeof landscapeAt>){
  const seed=x*139+y*197+x*y*37;
  if(terrain==='water'||(region.id==='pantano'&&isSwampBridge(x,y))){
    ctx.fillStyle=region.palette[4];
    ctx.fillRect(left,top,tile,tile);
    ctx.fillStyle='#83917435';
    ctx.fillRect(left+seed%11,top+7+seed%15,15+seed%7,1);
    ctx.fillRect(left+6,top+24,7+seed%9,1);
    return;
  }
  if(terrain==='path'&&region.id==='cemiterio'){
    ctx.fillStyle='#505351';
    ctx.fillRect(left,top,tile,1);
    ctx.fillRect(left,top+16,tile,1);
    ctx.fillRect(left+((x+y)%2)*12,top,1,16);
    ctx.fillRect(left+((x+y+1)%2)*12+8,top+16,1,16);
  }
  ctx.fillStyle=terrain==='path'?'#d1c39450':region.palette[2];
  for(let index=0;index<4;index++){
    ctx.fillRect(left+2+(seed+index*13)%26,top+2+(seed+index*7)%27,2+(seed+index)%3,1);
  }
}
