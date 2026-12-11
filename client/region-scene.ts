import {mapScale,outdoorTile as tile} from '../shared/map-scale.js';
import {regionalBuildings} from '../shared/map-scenery.js';
import {mapLabel,mapProp,roofAlpha,shadowDepth,visibleIn,type ViewBounds} from './map-scenery.js';
import type {Point} from '../shared/game.js';
import {reducedEffects} from './visual-effects.js';
import {missionNpc} from '../shared/missions.js';
import {dungeonForRegion,dungeonInfo} from '../shared/dungeons.js';
import {doorTexture} from './dungeon-art.js';
import type Phaser from 'phaser';
import {coastMargin,containsRegion,isExpansion,landscapeAt,regionServices,regions,services,spot,type EncounterRegion,type Region} from '../shared/regions.js';
import {expansionDecorationAt,isSwampBridge} from '../shared/expansion-regions.js';
import {drawMapSmith} from './map-forge.js';
import {groundSeed,paintMeadow,paintWater} from './terrain-paint.js';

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
const chunkSide=8;
const water={esmeralda:0x3d8791,deserto:0x568583,gelo:0x77b8d4,cinza:0xb13d1c,sombras:0x49365e};
const mapColors={
  esmeralda:['#41653a','#a0a16a','#224c35','#586258'],
  deserto:['#b38b4e','#dab980','#68623a','#89724f'],
  gelo:['#a0bec7','#dce5dc','#43667a','#70899c'],
  cinza:['#554742','#8a6a57','#6a493b','#38353d'],
  sombras:['#514761','#886e8c','#3b3553','#675577'],
} as const;

export function terrainColors(region:Region){
  const [ground,path,vegetation,rock,pond]=isExpansion(region)?region.palette:
    [...mapColors[region.id],'#'+water[region.id].toString(16).padStart(6,'0')] as const;
  return {ground,path,vegetation,rock,water:pond};
}

const canopyByRegion={
  esmeralda:[['freixo',0xe3f0bc],['pinheiro',0xc9e1af],['arvore_outono',0xe3d792]],
  deserto:[['arvore-seca',0xcda779],['arvore-seca',0xa88461]],
  gelo:[['pinheiro',0xc8e4f2],['pinheiro',0xa5c5d8]],
  cinza:[['arvore-seca',0x92675b],['arvore-seca',0x8a786d]],
  sombras:[['arvore-seca',0x9e87ae],['pinheiro',0x968db6]],
} as const;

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

const serviceArt={collect:'collect',chest:'chest',secret:'collect',dungeon:'portal',boss:'boss'} as const;
type Chunk={objects:Phaser.GameObjects.GameObject[];texture:string;canopies:Phaser.GameObjects.Image[]};

export class RegionalMap{
  private chunks=new Map<string,Chunk>();
  private stations:(Phaser.GameObjects.Image|Phaser.GameObjects.Text|Phaser.GameObjects.Ellipse)[]=[];
  private roofs:Phaser.GameObjects.Image[]=[];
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
    for(const prop of regionalBuildings(region)){
      const {display,shade}=mapProp(this.scene,prop);
      this.stations.push(shade,display);
      if(prop.art==='portal') this.portal=display;
      if(prop.art==='ferreiro'||prop.art==='hospedaria'||prop.art==='mercador') this.roofs.push(display);
    }
    for(const id of regionServices(region)){
      const point=spot(region,id);
      const x=(point.x+.5)*tile,y=(point.y+.5)*tile;
      const expansion=isExpansion(region);
      const dungeon=id==='dungeon'?dungeonForRegion(region.id):undefined;
      if(id==='forge') this.stations.push(drawMapSmith(this.scene,x,y));
      else if(id==='quest'){
        const person=this.scene.add.image(x,y,'arqueiro-f').setOrigin(.5,1).setDepth(y);
        person.setScale(40/person.height);
        this.stations.push(person);
      }else if(id==='portal'){
        this.portalGlow=this.scene.add.image(x,y-tile-21,'portal-glow')
          .setDisplaySize(52,59).setDepth(y-tile+1).setAlpha(.32);
        this.stations.push(this.portalGlow);
      }else if(id!=='shop'&&id!=='inn'){
        const key=dungeon?doorTexture(dungeon):!expansion?region.id+'/'+serviceArt[id]:
          id==='boss'&&region.id==='cemiterio'?region.id+'/estatua_ruinas':region.id+'/arco_ruinas';
        if(this.scene.textures.exists(key)){
          const sprite=this.scene.add.image(x,id==='boss'?y-27:y,key).setOrigin(.5,1).setDepth(id==='boss'?y-27:y);
          const size=id==='boss'?112:id==='collect'||id==='chest'||id==='secret'?34:92;
          sprite.setScale(Math.min(size/sprite.width,size/sprite.height));
          this.stations.push(sprite);
        }
      }
      if(id!=='secret'&&!(id==='boss'&&expansion)){
        const caption=dungeon?dungeonInfo(dungeon).name:id==='quest'?missionNpc(region.id).name:services[id].label;
        const label=mapLabel(this.scene,point,caption);
        this.stations.push(label);
        if(id==='portal') this.portalLabel=label;
      }
    }
    this.setPortalActive(this.portalActive);
  }

  suspend(){
    for(const key of this.chunks.keys()) this.remove(key);
    for(const station of this.stations) station.destroy();
    this.stations=[];
    this.roofs=[];
    this.portal=this.portalGlow=undefined;
    this.portalLabel=undefined;
    this.visible='';
  }

  update(view:ViewBounds,hero?:Point){
    const region=this.region;
    const span=tile*chunkSide;
    const left=(region.x-coastMargin)*tile;
    if(view.right<left-span||view.left>(region.x+region.width+coastMargin)*tile+span||
      view.bottom<region.y*tile-span||view.top>(region.y+region.height)*tile+span){
      if(this.visible) this.suspend();
      return;
    }
    this.requestArt();
    if(!this.ready) return;
    if(!this.stations.length) this.createStations(region);
    for(const station of this.stations) station.setVisible(visibleIn(view,station.x,station.y));
    if(this.portalGlow) this.portalGlow.setVisible(this.portalGlow.visible&&this.portalActive&&!reducedEffects());
    for(const roof of this.roofs) if(roof.visible) roof.setAlpha(roofAlpha(roof,hero));
    for(const chunk of this.chunks.values()) for(const canopy of chunk.canopies) canopy.setAlpha(roofAlpha(canopy,hero));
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
    const canopies:Phaser.GameObjects.Image[]=[];
    const waterAt=(x:number,y:number)=>containsRegion(region,x,y)&&(landscapeAt(region,x,y)==='water'||
      region.id==='pantano'&&isSwampBridge(x-region.x,y-region.y));
    for(let dy=0;dy<chunkSide&&y0+dy<region.y+region.height;dy++) for(let dx=0;dx<chunkSide&&x0+dx<region.x+region.width+coastMargin;dx++){
      const x=x0+dx,y=y0+dy;
      if(!containsRegion(region,x,y)) continue;
      const land=landscapeAt(region,x,y);
      const left=dx*tile,top=dy*tile;
      ctx.fillStyle=land==='rock'||land==='vegetation'?colors.ground:colors[land];
      ctx.fillRect(left,top,tile,tile);
      const watery=land==='water'||region.id==='pantano'&&isSwampBridge(x-region.x,y-region.y);
      if(watery) paintWater(ctx,left,top,x,y,region.id,waterAt);
      if(expansion){
        const localX=x-region.x,localY=y-region.y;
        if(!watery){
          if(region.id==='pantano'&&land!=='path') paintMeadow(ctx,left,top,x,y,'pantano');
          else drawExpansionTile(ctx,region,left,top,localX,localY,land);
        }
        const decoration=expansionDecorationAt(region,localX,localY);
        const key=decoration&&region.id+'/'+decoration.asset;
        if(decoration&&key&&textures.exists(key)){
          const foot=(y+.5)*tile;
          const bridge=decoration.asset==='ponte_madeira';
          const prop=this.scene.add.image((x+.5)*tile,foot+(decoration.offset??0),key)
            .setOrigin(.5,bridge?.5:1).setDepth(bridge?shadowDepth:foot);
          const size=bridge?tile*(2*mapScale+1):decoration.asset.startsWith('arvore')?112:decoration.size;
          prop.setScale(Math.min(size/prop.width,size/prop.height));
          objects.push(prop);
          if(decoration.asset.startsWith('arvore')) canopies.push(prop);
        }
      }else if(land!=='water'){
        // Sample the interior so transparent sprite borders never turn into grid lines.
        const texture=land==='path'?trail:floor;
        if(region.id==='esmeralda'&&land!=='path'){
          paintMeadow(ctx,left,top,x,y,'esmeralda');
        }else if(texture){
          const variation=((x*17+y*13)%5)*.014;
          ctx.drawImage(texture,texture.width*(.14+variation),texture.height*(.21-variation),
            texture.width*.64,texture.height*.64,left,top,tile,tile);
        }
        if(land==='path'){
          ctx.fillStyle='#d4b99255';
          for(let dot=0;dot<7;dot++) ctx.fillRect(left+(x*7+dot*11)%28,top+(y*19+dot*7)%29,2,1);
        }
        if((land==='vegetation'||land==='rock')&&textures.exists(region.id+'/'+land)){
          const foot=(y+.5)*tile;
          const seed=groundSeed(x,y);
          const variants=canopyByRegion[region.id];
          const tree=region.id==='esmeralda'||(region.id==='deserto'?seed%2===0:seed%4!==0);
          const canopy=land==='vegetation'&&tree?variants[seed%variants.length]:undefined;
          const texture=canopy?'scenery/'+canopy[0]:region.id+'/'+land;
          const prop=this.scene.add.image((x+.5)*tile,foot,texture).setOrigin(.5,1).setDepth(foot);
          const size=canopy?(region.id==='deserto'||region.id==='cinza'?62:89)+seed%37:land==='vegetation'?43:37;
          prop.setScale(Math.min(size/prop.width,size/prop.height));
          if(canopy) prop.setTint(canopy[1]);
          objects.push(this.scene.add.ellipse(prop.x,foot,prop.displayWidth*.65,12,0x171c1c,.4).setDepth(shadowDepth),prop);
          if(canopy) canopies.push(prop);
        }
      }
    }
    canvas.refresh();
    objects.push(this.scene.add.image(x0*tile,y0*tile,texture).setOrigin(0).setDepth(-900_000));
    return {objects,texture,canopies};
  }
}


function drawExpansionTile(ctx:CanvasRenderingContext2D,region:Extract<Region,{assetDirectory:string}>,
  left:number,top:number,x:number,y:number,terrain:ReturnType<typeof landscapeAt>){
  const seed=x*139+y*197+x*y*37;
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
