import type Phaser from 'phaser';
import type {Point} from '../shared/game.js';
import {outdoorTile as tile} from '../shared/map-scale.js';
import {expansionApproaches,expansionRegions} from '../shared/expansion-regions.js';
import {coastMargin,containsRegion,landscapeAt,mapRegions,regionAt,type MapRegionId} from '../shared/regions.js';
import {areas,freixoSurface} from '../shared/world-map.js';
import {mapLabelDepth} from './map-scenery.js';
import {terrainColors} from './region-scene.js';
import {groundSeed} from './terrain-paint.js';

export type MapExtent=Point&{width:number;height:number};
export function enclosing(regions:readonly MapExtent[],margin=0):MapExtent{
  const x=Math.min(...regions.map(region=>region.x))-margin;
  const y=Math.min(...regions.map(region=>region.y))-margin;
  const right=Math.max(...regions.map(region=>region.x+region.width))+margin;
  const bottom=Math.max(...regions.map(region=>region.y+region.height))+margin;
  return {x,y,width:right-x,height:bottom-y};
}

export const freixoExtent={...enclosing(areas),id:'vale' as const,name:'Vale do Freixo'};
export const atlasRegions=[freixoExtent,...mapRegions];
export const atlasExtent=enclosing(atlasRegions,coastMargin);
type AtlasRegion=typeof atlasRegions[number];
const center=(region:MapExtent)=>({x:region.x+region.width/2,y:region.y+region.height/2});

export function atlasRegionAt(point:Point):AtlasRegion|undefined{
  return regionAt(point)??(areas.some(area=>point.x>=area.x&&point.x<area.x+area.width&&
    point.y>=area.y&&point.y<area.y+area.height)?freixoExtent:undefined);
}

export function nearestRegions(point:Point){
  const distance=(area:MapExtent)=>{
    const origin=center(area);
    return Math.hypot(point.x-origin.x,point.y-origin.y);
  };
  const current=atlasRegionAt(point);
  return [...atlasRegions].sort((a,b)=>Number(b===current)-Number(a===current)||distance(a)-distance(b)).slice(0,3);
}

const valeColors={grass:'#527553',path:'#b4a372',stone:'#a89a7c',ruins:'#676b5b',water:'#498388'};

export class MapAtlas{
  private layer?:Phaser.GameObjects.Container;
  private labels=new Map<AtlasRegion,Phaser.GameObjects.Text>();
  private selection:readonly AtlasRegion[]=[];
  constructor(private scene:Phaser.Scene){}

  show(regions:readonly AtlasRegion[],open:Set<MapRegionId>){
    if(!this.layer) this.create();
    this.selection=regions;
    for(const [region,label] of this.labels){
      label.setVisible(regions.includes(region));
      label.setText(region.name+(region.id!=='vale'&&!open.has(region.id)?'\n🔒 Portal':''));
    }
    this.fitLabels();
    this.layer!.setVisible(true);
    this.scene.game.canvas.setAttribute('aria-label','Mapa com '+regions.map(region=>region.name).join(', '));
    this.scene.game.canvas.parentElement?.classList.add('atlas-shown');
  }

  fitLabels(){
    const zoom=this.scene.cameras.main.zoom;
    const scale=11/zoom/56;
    for(const region of this.selection){
      this.labels.get(region)?.setScale(scale).setWordWrapWidth(region.width*tile*.95/scale,true);
    }
  }

  hide(){
    this.layer?.setVisible(false);
    this.scene.game.canvas.removeAttribute('aria-label');
    this.scene.game.canvas.parentElement?.classList.remove('atlas-shown');
  }

  private create(){
    const {x,y,width,height}=atlasExtent;
    const terrain=this.scene.textures.createCanvas('world-atlas',width,height)!;
    const ctx=terrain.context;
    for(const area of areas){
      for(let row=area.y;row<area.y+area.height;row++) for(let col=area.x;col<area.x+area.width;col++){
        const surface=freixoSurface({x:col,y:row});
        ctx.fillStyle=valeColors[surface];
        ctx.fillRect(col-x,row-y,1,1);
      }
    }
    ctx.fillStyle='#9b8660';
    for(const region of expansionRegions) for(const approach of expansionApproaches(region)){
      ctx.fillRect(approach.x-x-1,approach.y-y,3,region.y-approach.y+1);
    }
    for(const region of mapRegions){
      const colors=terrainColors(region);
      for(let row=region.y;row<region.y+region.height;row++) for(let col=region.x-coastMargin;col<region.x+region.width+coastMargin;col++){
        if(!containsRegion(region,col,row)) continue;
        const ground=landscapeAt(region,col,row);
        ctx.fillStyle=colors[ground];
        ctx.fillRect(col-x,row-y,1,1);
        if(ground==='ground'&&groundSeed(col,row)%6===0){
          ctx.fillStyle='#d1c19d24';
          ctx.fillRect(col-x,row-y,1,1);
        }
      }
    }
    terrain.refresh();
    const overview=this.scene.add.image(x*tile,y*tile,'world-atlas').setOrigin(0).setScale(tile);
    this.layer=this.scene.add.container(0,0,[overview]).setDepth(mapLabelDepth+10);
    for(const region of atlasRegions){
      const at=center(region);
      const label=this.scene.add.text(at.x*tile,at.y*tile,'',{
        fontFamily:'system-ui',fontSize:'56px',align:'center',fontStyle:'bold',color:'#fff3cd',
        stroke:'#20251d',strokeThickness:12,
      }).setOrigin(.5);
      this.layer.add(label);
      this.labels.set(region,label);
    }
  }
}
