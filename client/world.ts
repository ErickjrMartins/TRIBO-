import {drawWeather} from './weather.js';
import {effectURL,reducedEffects} from './visual-effects.js';
import {portalStates} from '../shared/portals.js';
import {directionBetween,movement,type Direction} from '../shared/movement.js';
import {buildWalkAtlas,directionalPose,walkFrameAt,walkOrigin} from './walking-art.js';
import {currentTutorialStep,openingEnemy} from '../shared/tutorial.js';
import {explorePoints,resourcePoints,type ExplorePoint} from '../shared/exploration.js';
import {preloadResources,resourceTexture} from './exploration-art.js';
import {npcDefinition,npcIds,type NpcId} from '../shared/npcs.js';
import {npcTexture,preloadNpcs} from './npc-art.js';
import {activeMissionObjects,missionIndicator,missionNpc,missionRegions,missionsFor,storyNpcIndicator,type MissionRegion,type MissionObject} from '../shared/missions.js';
import {preloadQuestArt,questTexture} from './quest-art.js';
import {dungeonForRegion,roomObjects,roomPoints,roomSize,type DungeonInteract,type DungeonRun} from '../shared/dungeons.js';
import {doorTexture,objectTexture,preloadDungeons} from './dungeon-art.js';
import {drawDungeonRoom,indoorPoint,dungeonOffset} from './dungeon-room.js';
import {enemyCategories,enemyCategory} from '../shared/enemy-categories.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {challengeTexture,preloadChallenges} from './challenge-art.js';
import {preloadRegionalMonsters,regionalMonsterTexture} from './regional-monster-art.js';
import {drawMapForge,preloadMapForge} from './map-forge.js';
import {expansionApproaches,expansionRegions} from '../shared/expansion-regions.js';
import {creatureTexture} from '../shared/creatures.js';
import {staffStyle} from '../shared/shop.js';
import Phaser from 'phaser';
import {preloadRegionCreatures,RegionalMap} from './region-scene.js';
import {isExpansion,mapRegions,regionAt,regionServices,spot,worldPortal,type Region,type Service} from '../shared/regions.js';
import treeArt from './map-art/freixo.webp';
import campArt from './map-art/acampamento.webp';
import shopArt from './map-art/mercador.webp';
import cryptArt from './map-art/cripta.webp';
import {distance,dungeonSpawn,encounter,spawnRank, home, monsters, spawns, type Player, type Point} from '../shared/game.js';
import {landmarks,type Landmark,type Presence} from '../shared/adventure.js';
import {areas, bridge, houses, river, trees, walls} from '../shared/world-map.js';
import {innAt} from '../shared/services.js';

const tile=32;
const initialZoom=1.05;
const minZoom=.12;
const mapAngles=[0,-.38,.38];
const grassSpan=512;
type ViewBounds={left:number;top:number;right:number;bottom:number};
const angleBetween=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x);
const angleDelta=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

export type FigureKind = Player['class'] | keyof typeof monsters;
const artwork = Object.fromEntries(
  Object.entries(import.meta.glob<string>('./art/*.webp',{eager:true,query:'?url',import:'default'}))
    .map(([path,url])=>[path.slice('./art/'.length,-'.webp'.length),url]),
);

const creatureAssets=import.meta.glob<string>('./creature-art/*.webp',{eager:true,query:'?url',import:'default'});
export function creatureArt(id:number){
  const image=new Image();
  const texture=creatureTexture(id);
  image.src=artwork[texture]??creatureAssets['./creature-art/'+String(id).padStart(2,'0')+'.webp'];
  image.alt='';
  return image;
}

function figureKey(kind:FigureKind,female=false){
  if(kind==='mago') return female?'maga-feminina':'mago-masculino';
  return kind+(female?'-f':'');
}

export function figure(kind:FigureKind,female=false,pose='',style?:string){
  const image=document.createElement('img');
  const key=figureKey(kind,female)+pose;
  image.src=(style&&artwork[key+'-'+style])||artwork[key];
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
  private staff?:string;
  private regional=mapRegions.map(region=>new RegionalMap(this,region));
  private zoomBeforePreview?:number;
  private angle=0;
  private yaw=0;
  private pitch=0;
  private mapZoom=initialZoom;
  private perspective={scale:1,vertical:1,depth:0};
  private grass=new Map<string,Phaser.GameObjects.Image>();
  private grassBounds='';
  onRegionService=(id:Service,region?:Region)=>{};
  onMissionObject=(object:MissionObject)=>{};
  onExplore=(point:ExplorePoint)=>{};
  private exploreSprites:{site:ExplorePoint;sprite:Phaser.GameObjects.Image}[]=[];
  private missionMarkers:Phaser.GameObjects.GameObject[]=[];
  private missionPoints:MissionObject[]=[];
  private missionNpcs:MissionRegion[]=[];
  private people:(Phaser.GameObjects.Ellipse|Phaser.GameObjects.Image|Phaser.GameObjects.Text)[]=[];
  onNpc=(id:NpcId)=>{};
  private tutorialMarker?:Phaser.GameObjects.Text;
  private missionSignature='';
  private playerShadow?:Phaser.GameObjects.Ellipse;
  private motion?:{trail:Point[];at:number;elapsed:number;from:Point};
  private facing:Direction='down';
  private stride=0;
  private playerKey='';
  private weather?:Phaser.GameObjects.Graphics;
  private weatherTime=0;
  private portalGlow?:Phaser.GameObjects.Image;
  private warriorFlip=false;
  private activeAtlas=new Set<string>();
  private poseSignature='';
  onPose=(state:string,frame:number)=>{};
  private visibleSpawns=new Map<number,Point>();
  private enemyLayout='';
  private interior?:DungeonRun;
  private roomSignature='';
  private indoorObjects:Phaser.GameObjects.GameObject[]=[];
  private outdoorCamera?:{zoom:number;yaw:number;pitch:number};
  onDungeonObject=(id:DungeonInteract)=>{};
  private following=false;
  private party=new Map<string,{sprite:Phaser.GameObjects.Image;label:Phaser.GameObjects.Text}>();
  private landmarks=new Map<Landmark,Phaser.GameObjects.Text>();
  onMove=(p:Point)=>{};
  onMonster=(id:number)=>{};
  onLandmark=(id:Landmark)=>{};
  onRest=()=>{};
  onReady=()=>{};
  onWalk=(moving:boolean)=>{};
  preload(){
    for(const [key,url] of Object.entries(artwork)) this.load.image(key,url);
    preloadRegionCreatures(this.load);
    preloadMapForge(this.load);
    preloadRegionalMonsters(this.load);
    preloadChallenges(this.load);
    preloadDungeons(this.load);
    preloadQuestArt(this.load);
    preloadNpcs(this.load);
    preloadResources(this.load);
    for(const [path,url] of Object.entries(creatureAssets)){
      this.load.image(creatureTexture(Number(path.slice(-7,-5))),url);
    }
    this.load.image('freixo-tree',treeArt);
    this.load.image('freixo-camp',campArt);
    this.load.image('freixo-shop',shopArt);
    this.load.image('freixo-crypt',cryptArt);
    this.load.image('portal-glow',effectURL('portal'));
  }
  create(){
    this.makeGrassTexture();
    this.drawStoryNpcs();
    this.drawExplorePoints();
    const ground=this.add.graphics().setDepth(-1_000_000);
    const decoration=new Phaser.Math.RandomDataGenerator(['vale-expandido']);
    for(const area of [...areas].reverse()){
      for(let y=area.y;y<area.y+area.height;y++) for(let x=area.x;x<area.x+area.width;x++){
        const left=x*tile,top=y*tile;
        const path=x===4||y===9||(y===5&&x>=4&&x<=7)||x===-4||(y===18&&x>=0&&x<=9);
        const ruins=area.terrain==='ruins';
        const colors=ruins?[0x4d5045,0x555747,0x595a49]:path?[0x8a7350,0x927b55,0x9a8159]:[0x3d5840,0x405b42,0x425e43,0x455e44];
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
    for(const water of river){
      const x=water.x*tile,y=water.y*tile;
      ground.fillStyle(0x23493e).fillRect(x,y,tile,tile);
      ground.fillStyle(0x2c5e63).fillRect(x+5,y,22,tile);
      ground.fillStyle(0x63a19c,.45).fillRect(x+8,y+6,4,2).fillRect(x+16,y+20,7,1);
      ground.fillStyle(0xabc7a5,.3).fillRect(x+5,y+26,13,1);
    }
    const crossing=center(bridge);
    ground.fillStyle(0x342c22).fillRect(crossing.x-20,crossing.y-10,40,20);
    for(let offset=-18;offset<=16;offset+=5){
      ground.fillStyle(decoration.pick([0x966d43,0xa0794c,0x765b3e])).fillRect(crossing.x+offset,crossing.y-7,4,14);
    }
    ground.fillStyle(0xc49961).fillRect(crossing.x-20,crossing.y-9,40,2).fillRect(crossing.x-20,crossing.y+7,40,2);
    for(const t of trees){
      const {x,y}=center(t);
      const variation=decoration.realInRange(.87,1.18);
      this.add.ellipse(x+5,y+11,34*variation,14*variation,0x13231c,.8).setDepth(y-1);
      const tree=this.add.image(x,y+8,'freixo-tree').setOrigin(.5,.88).setFlipX((t.x+t.y)%2===0).setDepth(y+1);
      fitSprite(tree,49*variation,55*variation);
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
    for(const house of houses){
      const {x,y}=center(house);
      this.add.ellipse(x+5,y+8,39,13,0x15241b,.78).setDepth(y-1);
      const building=this.add.image(x,y+5,'freixo-camp').setOrigin(.5,.84).setDepth(y);
      fitSprite(building,51,49);
    }
    const camp=this.add.image(home.x*tile+14,home.y*tile-9,'freixo-camp').setOrigin(.5,.8).setDepth(home.y*tile-5);
    fitSprite(camp,56,56);
    this.add.text(home.x*tile+14,home.y*tile-32,'Hospedaria',{fontSize:'10px',color:'#fff1c7',stroke:'#171915',strokeThickness:3}).setOrigin(.5).setDepth(2000);
    for(const [id,spot] of Object.entries(landmarks) as [Landmark,typeof landmarks[Landmark]][]){
      const {x,y}=center(spot);
      this.add.ellipse(x+2,y+8,27,13,0x101815,.7).setDepth(y-1);
      if(id==='ranger'){
        const art=this.add.graphics().setDepth(y);
        art.fillStyle(0x2a201b).fillRect(x-7,y-14,14,21);
        art.fillStyle(0x3c6b50).fillRect(x-5,y-4,10,8);
        art.fillStyle(0xd6a776).fillRect(x-4,y-11,8,7);
        art.fillStyle(0xb8894d).fillRect(x-8,y-13,16,4);
        art.fillStyle(0x735435).fillRect(x+6,y-5,2,12);
      }else if(id==='forge'){
        drawMapForge(this,x,y);
      }else{
        const art=this.add.image(x,y+5,id==='merchant'?'freixo-shop':doorTexture(dungeonForRegion('vale')!)).setOrigin(.5,.8).setDepth(y);
        fitSprite(art,42,44);
      }
      const label=this.add.text(x,y-22,spot.label,{fontFamily:'system-ui',fontSize:'10px',fontStyle:'bold',
        color:'#f2d083',stroke:'#151915',strokeThickness:3}).setOrigin(.5,1).setDepth(2000);
      this.landmarks.set(id,label);
    }
    const portal=center(worldPortal);
    this.add.image(portal.x,portal.y,'freixo-crypt').setDisplaySize(30,35).setDepth(portal.y);
    this.portalGlow=this.add.image(portal.x,portal.y-2,'portal-glow').setDisplaySize(32,37).setDepth(portal.y+1).setAlpha(.38);
    this.add.text(portal.x,portal.y+14,'Portal de viagem',{fontSize:'11px',color:'#ffe0a0',stroke:'#111915',strokeThickness:3}).setOrigin(.5,0).setDepth(3500);
    const camera=this.cameras.main;
    this.applyCamera();
    camera.disableCull=true;
    let viewport={width:camera.width,height:camera.height};
    this.scale.on(Phaser.Scale.Events.RESIZE,()=>{
      const x=camera.scrollX+viewport.width/2,y=camera.scrollY+viewport.height/2;
      viewport={width:camera.width,height:camera.height};
      if(this.interior){
        this.fitDungeon();
        this.recenter();
      }else{
        this.applyCamera();
        camera.centerOn(x,y);
      }
    });
    for(const region of expansionRegions){
      for(const approach of expansionApproaches(region)){
        const {x,y}=center(approach);
        ground.fillStyle(0x787457,.92).fillRect(x-10,y,20,region.y*tile-y);
        const gate=center({x:approach.x,y:region.y});
        this.add.text(gate.x,gate.y-48,region.name+' ↓\nNível '+region.levelRange, {fontSize:'11px',color:'#ffe0a0',
          stroke:'#171915',strokeThickness:3}).setOrigin(.5,1).setDepth(3500);
      }
    }
    this.registerGestures();
    this.onReady();
  }

  update(_time:number,delta:number){
    this.walk(delta);
    if(this.interior){this.weather?.clear();return;}
    const view=this.viewBounds();
    this.portalGlow?.setVisible(!reducedEffects());
    if(reducedEffects()||this.cameras.main.zoom<.45) this.weather?.clear();
    else if((this.weatherTime+=delta)>0){
      this.weather??=this.add.graphics().setDepth(3400);
      drawWeather(this.weather,view,this.weatherTime);
    }
    this.updateGrass(view);
    for(const region of this.regional) region.update(view);
  }

  private viewBounds():ViewBounds{
    const camera=this.cameras.main;
    const x=camera.scrollX+camera.width/2,y=camera.scrollY+camera.height/2;
    const cos=Math.abs(Math.cos(this.yaw)),sin=Math.abs(Math.sin(this.yaw));
    const dx=(camera.width*cos+camera.height*sin)/(2*camera.zoomX);
    const dy=(camera.width*sin+camera.height*cos)/(2*camera.zoomY);
    return {left:x-dx,top:y-dy,right:x+dx,bottom:y+dy};
  }

  private makeGrassTexture(){
    const texture=this.textures.createCanvas('background-grass',256,256)!;
    const ctx=texture.context;
    const random=new Phaser.Math.RandomDataGenerator(['campos-freixo']);
    ctx.fillStyle='#3e5140';
    ctx.fillRect(0,0,256,256);
    for(let dot=0;dot<6500;dot++){
      ctx.fillStyle=random.pick(['#495b45','#41523a','#4b5944','#384b3a','#566047']);
      ctx.fillRect(random.between(0,255),random.between(0,255),random.between(1,3),random.between(1,2));
    }
    texture.refresh();
  }

  private updateGrass({left,top,right,bottom}:ViewBounds){
    const x0=Math.floor(left/grassSpan),x1=Math.floor(right/grassSpan);
    const y0=Math.floor(top/grassSpan),y1=Math.floor(bottom/grassSpan);
    const bounds=[x0,x1,y0,y1].join(',');
    if(bounds===this.grassBounds) return;
    this.grassBounds=bounds;
    const visible=new Set<string>();
    for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){
      const key=x+','+y;
      visible.add(key);
      if(this.grass.has(key)) continue;
      this.grass.set(key,this.add.image(x*grassSpan,y*grassSpan,'background-grass')
        .setOrigin(0).setDisplaySize(grassSpan,grassSpan).setDepth(-1_010_000));
    }
    for(const [key,patch] of this.grass){
      if(visible.has(key)) continue;
      patch.destroy();
      this.grass.delete(key);
    }
  }

  private screenPoint(event:PointerEvent|WheelEvent):Point|undefined{
    const box=this.game.canvas.parentElement!.getBoundingClientRect();
    const camera=this.cameras.main;
    if(!camera||!box.width||!box.height) return;
    return {x:(event.clientX-box.left)*camera.width/box.width,y:(event.clientY-box.top)*camera.height/box.height};
  }

  private worldPoint(screen:Point):Point{
    const camera=this.cameras.main;
    const x=camera.width/2,y=camera.height/2;
    const {scale,vertical,depth}=this.perspective;
    // Undo the canvas perspective before applying the inverse Phaser rotation and zoom.
    const offset=screen.y-y;
    const dy=offset/(scale*vertical+depth*offset);
    const dx=(screen.x-x)*(1-depth*dy)/scale;
    const cos=Math.cos(this.yaw),sin=Math.sin(this.yaw);
    return {
      x:camera.scrollX+x+(dx*cos+dy*sin)/camera.zoomX,
      y:camera.scrollY+y+(-dx*sin+dy*cos)/camera.zoomY,
    };
  }

  private applyCamera(){
    const camera=this.cameras.main;
    const vertical=1-.36*this.pitch;
    const shear=.66*this.pitch;
    const scale=(1+shear/2)/vertical+.035*this.pitch;
    const depth=shear/Math.max(camera.height,1);
    this.perspective={scale,vertical,depth};
    this.game.canvas.style.transform=this.pitch?
      `matrix3d(${scale},0,0,0,0,${scale*vertical},0,${-depth},0,0,1,0,0,0,0,1)`:'';
    camera.setRotation(this.yaw).setZoom(this.mapZoom/scale);
  }

  cycleAngle(){
    this.angle=(this.angle+1)%3;
    this.yaw=mapAngles[this.angle];
    this.pitch=this.angle?.92:0;
    this.applyCamera();
    return ['Vista de cima','Vista inclinada à esquerda','Vista inclinada à direita'][this.angle];
  }

  private zoomAt(factor:number,previous:Point,next=previous,yaw=0,pitch=0){
    const camera=this.cameras.main;
    camera.stopFollow();
    this.following=false;
    const anchor=this.worldPoint(previous);
    this.mapZoom=Phaser.Math.Clamp(this.mapZoom*factor,minZoom,3.5);
    this.yaw=angleDelta(0,this.yaw+yaw);
    this.pitch=Phaser.Math.Clamp(this.pitch+pitch,0,1);
    this.applyCamera();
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
    if(this.zoomBeforePreview!==undefined){
      this.mapZoom=this.zoomBeforePreview;
      this.zoomBeforePreview=undefined;
    }
    this.applyCamera();
    if(this.interior) camera.centerOn((dungeonOffset+roomSize.width/2)*tile,roomSize.height*tile/2);
    else camera.centerOn(this.player.x,this.player.y);
  }

  previewRegion(region:Region){
    const camera=this.cameras.main;
    this.zoomBeforePreview??=this.mapZoom;
    camera.stopFollow();
    this.following=false;
    const width=region.width*tile,height=region.height*tile;
    this.mapZoom=Math.max(minZoom,Math.min((camera.width-36)/(width+72),(camera.height-96)/height));
    this.applyCamera();
    camera.centerOn(region.x*tile+width/2,region.y*tile+height/2);
  }

  private select(screen:Point){
    const point=this.worldPoint(screen);
    const tilePoint={x:Math.floor(point.x/tile),y:Math.floor(point.y/tile)};
    if(this.interior){
      const object=roomObjects(this.interior).find(id=>{
        const anchor=center(indoorPoint(roomPoints[id]));
        return Math.abs(point.x-anchor.x)<=16&&point.y>=anchor.y-20&&point.y<=anchor.y+14;
      });
      if(object) this.onDungeonObject(object);
      else this.onMove({x:tilePoint.x-dungeonOffset,y:tilePoint.y});
      return;
    }
    const object=this.missionPoints.find(item=>{
      const anchor=center(item.position);
      return Math.abs(point.x-anchor.x)<=13&&point.y>=anchor.y-23&&point.y<=anchor.y+10;
    });
    if(object){this.onMissionObject(object);return;}
    const issuer=this.missionNpcs.find(id=>{
      const anchor=center(missionNpc(id).position);
      return Math.abs(point.x-anchor.x)<=20&&point.y>=anchor.y-51&&point.y<=anchor.y-17;
    });
    if(issuer){
      if(issuer==='vale') this.onLandmark('ranger');
      else this.onRegionService('quest',mapRegions.find(area=>area.id===issuer));
      return;
    }
    const person=npcIds.find(id=>{
      const anchor=center(npcDefinition(id).position);
      return Math.abs(point.x-anchor.x)<=15&&point.y>=anchor.y-49&&point.y<=anchor.y+11;
    });
    if(person){this.onNpc(person);return;}
    const site=explorePoints.find(entry=>{
      const anchor=center(entry.position);
      return Math.abs(point.x-anchor.x)<=15&&point.y>=anchor.y-24&&point.y<=anchor.y+12;
    });
    if(site){this.onExplore(site);return;}
    const region=regionAt(tilePoint);
    if(region){
      for(const id of regionServices(region)){
        const anchor=center(spot(region,id));
        const building=id==='inn'||id==='forge'||id==='shop';
        const hit=building?Math.abs(point.x-anchor.x)<=24&&point.y>=anchor.y-36&&point.y<=anchor.y+16:
          separation(point,anchor)<=15;
        if(id!=='boss'&&hit){this.onRegionService(id,region);return;}
      }
    }else if(separation(point,center(worldPortal))<=15){
      this.onRegionService('portal');
      return;
    }
    const inn=center(home);
    if(Math.abs(point.x-inn.x)<23&&point.y>=inn.y-50&&point.y<=inn.y+12){
      this.onRest();return;
    }
    const forge=center(landmarks.forge);
    if(Math.abs(point.x-forge.x)<31&&point.y>=forge.y-45&&point.y<=forge.y+18){
      this.onLandmark('forge');return;
    }
    for(const [id,position] of Object.entries(landmarks) as [Landmark,typeof landmarks[Landmark]][]){
      if(separation(point,center(position))<=14){this.onLandmark(id);return;}
    }
    const closest=[...this.visibleSpawns].find(([,position])=>separation(point,center(position))<=15);
    if(closest){
      const [id,position]=closest;
      const {x,y}=center(position);
      const ring=this.add.ellipse(x,y+10,37,15).setStrokeStyle(2,0xefc987).setDepth(y+1);
      this.tweens.add({targets:ring,alpha:0,duration:620,onComplete:()=>ring.destroy()});
      this.onMonster(id);
      return;
    }
    this.onMove(tilePoint);
  }

  private registerGestures(){
    const canvas=this.game.canvas;
    const controller=new AbortController();
    const options={signal:controller.signal};
    const pointers=new Map<number,Point>();
    let origin:Point|undefined;
    let dragged=false;
    let gestureStart:{mid:Point;span:number;angle:number}|undefined;
    let gestureMode:'tilt'|'navigate'|undefined;
    canvas.addEventListener('pointerdown',event=>{
      if(event.button!==0||pointers.size>=2) return;
      const point=this.screenPoint(event);
      if(!point) return;
      canvas.setPointerCapture(event.pointerId);
      if(!pointers.size){origin=point;dragged=false;}
      else dragged=true;
      pointers.set(event.pointerId,point);
      if(pointers.size===2){
        const [a,b]=[...pointers.values()];
        gestureStart={mid:average(a,b),span:separation(a,b),angle:angleBetween(a,b)};
        gestureMode=undefined;
      }
    },options);
    canvas.addEventListener('pointermove',event=>{
      const before=pointers.get(event.pointerId);
      if(!before) return;
      const after=this.screenPoint(event);
      if(!after) return;
      pointers.set(event.pointerId,after);
      const other=[...pointers].find(([id])=>id!==event.pointerId)?.[1];
      if(other&&gestureStart){
        const [a,b]=[...pointers.values()];
        const previousMid=average(before,other),mid=average(after,other);
        const span=separation(a,b);
        if(!gestureMode){
          const movedY=mid.y-gestureStart.mid.y;
          const size=Math.abs(span-gestureStart.span);
          const turn=Math.abs(angleDelta(gestureStart.angle,angleBetween(a,b)));
          if(Math.abs(movedY)>14&&Math.abs(movedY)>Math.abs(mid.x-gestureStart.mid.x)*1.6&&size<8&&turn<.13){
            gestureMode='tilt';
          }else if(size>=10||turn>=.14||separation(mid,gestureStart.mid)>20){
            gestureMode='navigate';
          }else return;
        }
        if(gestureMode==='tilt'){
          this.zoomAt(1,previousMid,previousMid,0,(mid.y-previousMid.y)/145);
        }else{
          const previousSpan=separation(before,other);
          if(previousSpan>0) this.zoomAt(span/previousSpan,previousMid,mid,
            angleDelta(angleBetween(before,other),angleBetween(after,other)));
        }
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
      if(!point) return;
      const delta=Phaser.Math.Clamp(event.deltaY,-120,120);
      if(event.shiftKey) this.zoomAt(1,point,point,delta*.0035);
      else if(event.altKey) this.zoomAt(1,point,point,0,delta*.0035);
      else this.zoomAt(Math.exp(-delta*.0035),point);
    },{...options,passive:false});
    const teardown=()=>controller.abort();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,teardown);
    this.events.once(Phaser.Scenes.Events.DESTROY,teardown);
  }

  updatePresence(players:Presence[]){
    const ids=new Set(players.map(p=>p.id));
    for(const [id,actor] of this.party){
      if(ids.has(id)) continue;
      actor.sprite.destroy();
      actor.label.destroy();
      this.party.delete(id);
    }
    for(const player of players){
      const {x,y}=center(player.pos);
      const key=figureKey(player.class,player.female);
      let actor=this.party.get(player.id);
      if(!actor){
        const sprite=this.add.image(x,y,key).setOrigin(.5,.65).setDepth(y+1);
        fitSprite(sprite,32,38);
        const label=this.add.text(x,y-20,player.name+' · '+player.level,
          {fontSize:'10px',color:'#9eeadd',stroke:'#10221d',strokeThickness:3}).setOrigin(.5,1).setDepth(2000);
        actor={sprite,label};
        this.party.set(player.id,actor);
      }else{
        const {sprite,label}=actor;
        label.setText(player.name+' · '+player.level);
        if(sprite.x===x&&sprite.y===y) continue;
        const sideways=Math.abs(x-sprite.x)>Math.abs(y-sprite.y);
        const suffix=sideways?'-side':y<sprite.y?'-back':'';
        sprite.setTexture(key+suffix).setFlipX(sideways&&((x>sprite.x)===(player.class==='guerreiro')));
        fitSprite(sprite,32,38);
        this.tweens.killTweensOf(sprite);
        this.tweens.add({targets:sprite,x,y,duration:310,onUpdate:()=>{
          sprite.setDepth(sprite.y+1);
          label.setPosition(sprite.x,sprite.y-20);
        }});
      }
    }
  }

  private fitDungeon(){
    this.mapZoom=Phaser.Math.Clamp((this.cameras.main.height-92)/(roomSize.height*tile),.65,1.28);
  }

  private updateInterior(run:DungeonRun|undefined){
    if(Boolean(run)!==Boolean(this.interior)){
      const camera=this.cameras.main;
      this.stopWalking();
      this.zoomBeforePreview=undefined;
      if(run){
        this.outdoorCamera={zoom:this.mapZoom,yaw:this.yaw,pitch:this.pitch};
        this.fitDungeon();
        this.yaw=this.pitch=0;
        camera.setBackgroundColor('#131416');
      }else if(this.outdoorCamera){
        const {zoom,yaw,pitch}=this.outdoorCamera;
        this.mapZoom=zoom;
        this.yaw=yaw;
        this.pitch=pitch;
        camera.setBackgroundColor('#101513');
      }
    }
    this.interior=run;
    const signature=run?[run.attempt,run.room,run.cleared.length,run.openGates.length,run.chests.length,run.keyFound,run.shrineUsed,run.complete].join(':'):'';
    if(signature===this.roomSignature) return;
    this.roomSignature=signature;
    for(const item of this.indoorObjects) item.destroy();
    this.indoorObjects=[];
    if(!run) return;
    const id=dungeonSpawn(run);
    const foe=spawns[id];
    const texture=foe.challenge?challengeTexture(foe.challenge.id):foe.regional?regionalMonsterTexture(foe.regional):
      foe.creature?creatureTexture(foe.creature):foe.kind;
    this.indoorObjects=drawDungeonRoom(this,run,tile,{texture,name:encounter(id).name});
  }

  private drawExplorePoints(){
    for(const site of explorePoints){
      const {x,y}=center(site.position);
      const texture=site.kind==='resource'?resourceTexture(site.art):site.kind==='chest'?
        objectTexture('objetos/bau_'+(site.respawn?'comum':'especial')+'_fechado'):objectTexture('interativos/santuario');
      const sprite=this.add.image(x,y+6,texture).setOrigin(.5,.83).setDepth(y);
      fitSprite(sprite,site.kind==='chest'?25:36,36);
      this.exploreSprites.push({site,sprite});
    }
  }

  private updateExploration(p:Player,now:number){
    for(const {site,sprite} of this.exploreSprites){
      sprite.setVisible(!this.interior);
      if(this.interior) continue;
      if(site.kind==='resource'){
        const unavailable=(p.exploration?.resources?.[site.id]??0)>now;
        sprite.setAlpha(unavailable?.45:1);
        if(unavailable) sprite.setTint(0x9b958c);else sprite.clearTint();
      }else if(site.kind==='chest'){
        const opened=p.exploration?.chests?.[site.id];
        const spent=opened!==undefined&&(!site.respawn||opened+site.respawn>now);
        const texture=objectTexture('objetos/bau_'+(site.respawn?'comum':'especial')+'_'+(spent?'aberto':'fechado'));
        if(sprite.texture.key!==texture){
          sprite.setTexture(texture);
          fitSprite(sprite,25,36);
        }
      }else{
        sprite.setAlpha(p.exploration?.discoveries?.[site.id]!==undefined?.73:1);
      }
    }
  }

  private drawStoryNpcs(){
    for(const id of npcIds){
      const npc=npcDefinition(id);
      const {x,y}=center(npc.position);
      const shade=this.add.ellipse(x,y+8,24,9,0x101715,.7).setDepth(y-1);
      const figure=this.add.image(x,y+7,npcTexture(id)).setOrigin(.5,.94).setDepth(y);
      fitSprite(figure,31,40);
      const label=this.add.text(x,y+12,npc.name,{fontSize:'9px',color:'#ffe0a0',stroke:'#101b14',strokeThickness:3})
        .setOrigin(.5,0).setDepth(3500);
      this.people.push(shade,figure,label);
    }
  }

  private updateMissions(p:Player,now:number){
    const views=this.interior?[]:missionsFor(p,now);
    const old=this.interior?[]:missionRegions.flatMap(region=>{
      const marker=missionIndicator(p,region,now,views);
      return marker?[{region,id:region,position:missionNpc(region).position,marker}]:[];
    });
    const added=this.interior?[]:npcIds.flatMap(id=>{
      const marker=storyNpcIndicator(views,id);
      return marker?[{id,position:npcDefinition(id).position,marker}]:[];
    });
    const npcs=[...old,...added];
    const objects=this.interior?[]:activeMissionObjects(p);
    const signature=[Boolean(this.interior),...npcs.map(({id,marker})=>id+'/'+marker.label),...objects.map(object=>object.id)].join(',');
    if(signature===this.missionSignature) return;
    this.missionSignature=signature;
    for(const npc of this.people) npc.setVisible(!this.interior);
    for(const object of this.missionMarkers) object.destroy();
    this.missionMarkers=[];
    this.missionPoints=objects;
    this.missionNpcs=old.map(({region})=>region);
    for(const {position,marker} of npcs){
      const {x,y}=center(position);
      const icon=this.add.image(x,y-35,questTexture(marker.art)).setDepth(3600);
      fitSprite(icon,18,19);
      const caption=this.add.text(x,y-46,marker.label,{fontSize:'9px',color:'#fff1ce',stroke:'#131715',strokeThickness:3})
        .setOrigin(.5,1).setDepth(3600);
      this.missionMarkers.push(icon,caption);
      if('daily' in marker&&marker.daily){
        const timer=this.add.image(x+11,y-28,questTexture('ampulheta')).setDepth(3601);
        fitSprite(timer,10,12);
        this.missionMarkers.push(timer);
      }
    }
    for(const object of objects){
      const {x,y}=center(object.position);
      const art=this.add.image(x,y-4,questTexture(object.art)).setOrigin(.5,.66).setDepth(y+.5);
      fitSprite(art,23,26);
      const mark=this.add.ellipse(x,y+7,23,8).setStrokeStyle(1,0xffdd8d,.78).setDepth(y);
      this.missionMarkers.push(mark,art);
    }
  }

  updateTutorialTarget(p:Player,now:number){
    const step=p.dungeon||p.battle?undefined:currentTutorialStep(p.tutorial);
    let target:Point|undefined;
    if(step==='npc') target=npcDefinition('aldren').position;
    else if(step==='inn') target=innAt(p.pos);
    else if(step==='forge'){
      const region=regionAt(p.pos);
      target=region?spot(region,'forge'):landmarks.forge;
    }else if(step==='fight'||step==='attack'||step==='skill'||step==='victory'){
      let best=Infinity;
      for(const [id] of spawns.entries()){
        if((p.respawn[id]??0)>now||!openingEnemy(p,id)) continue;
        const point=spawnPosition(p,id);
        const gap=distance(p.pos,point);
        if(gap<best){best=gap;target=point;}
      }
    }else if(step==='gather'){
      let best=Infinity;
      for(const site of resourcePoints){
        if((p.exploration?.resources?.[site.id]??0)>now||regionAt(site.position)!==regionAt(p.pos)) continue;
        const gap=distance(p.pos,site.position);
        if(gap<best){best=gap;target=site.position;}
      }
    }
    if(!target){this.tutorialMarker?.setVisible(false);return;}
    const {x,y}=center(target);
    const marker=this.tutorialMarker??=this.add.text(0,0,'▼',{
      fontFamily:'system-ui',fontSize:'19px',color:'#ffe5a0',stroke:'#21170b',strokeThickness:4,
    }).setOrigin(.5,1).setDepth(3605);
    marker.setPosition(x,y-42).setVisible(true);
  }

  private placeChampion(point:Point){
    this.player!.setPosition(point.x,point.y).setDepth(point.y+1);
    this.playerShadow!.setPosition(point.x,point.y+10).setDepth(point.y-1);
  }

  private championPose(walking:boolean){
    const player=this.player!;
    const direction=this.facing;
    const profile=direction==='left'||direction==='right';
    const flip=profile&&((direction==='right')===this.warriorFlip);
    const plain=this.playerKey+directionalPose(direction);
    const styled=this.staff?plain+'-'+this.staff:plain;
    const source=this.textures.exists(styled)?styled:plain;
    const animate=walking&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame=animate?walkFrameAt(this.stride):0;
    const signature=[source,direction,walking,animate,frame].join('/');
    if(signature===this.poseSignature) return;
    this.poseSignature=signature;
    if(animate){
      const key='walk-'+source;
      buildWalkAtlas(this.textures,key,source,profile);
      this.activeAtlas.add(key);
      player.setTexture(key,frame).setOrigin(walkOrigin.x,walkOrigin.y).setScale(.5);
    }else{
      player.setTexture(source).setOrigin(.5,.65);
      fitSprite(player,33,40);
    }
    player.setFlipX(flip);
    this.onPose((walking?'walk_':'idle_')+direction,frame);
  }

  private walk(delta:number){
    const motion=this.motion;
    if(!motion||!this.player) return;
    this.stride+=delta;
    motion.elapsed+=delta;
    while(motion.at<motion.trail.length){
      const from=motion.from;
      const to=motion.trail[motion.at];
      const length=separation(from,to);
      const duration=length*movement.tileMs/tile;
      if(length) this.facing=directionBetween(from,to);
      if(motion.elapsed<duration){
        const ratio=motion.elapsed/duration;
        this.placeChampion({x:from.x+(to.x-from.x)*ratio,y:from.y+(to.y-from.y)*ratio});
        this.championPose(true);
        return;
      }
      this.placeChampion(to);
      motion.elapsed-=duration;
      motion.from=to;
      motion.at++;
    }
    this.stopWalking();
    if(this.following) this.recenter();
    this.onWalk(false);
  }

  stopWalking(){
    this.motion=undefined;
    if(this.player&&this.playerKey) this.championPose(false);
  }

  updateState(p:Player,path:Point[]=[],now=Date.now()){
    const run=p.dungeon?.run;
    this.updateInterior(run);
    const position=run?indoorPoint(run.pos):p.pos;
    if(!path.length&&!this.motion&&p.walking) path=p.walking.path;
    if(run) path=path.map(indoorPoint);
    this.updateMissions(p,now);
    this.updateExploration(p,now);
    this.updateTutorialTarget(p,now);
    const gates=portalStates(p);
    this.regional.forEach((region,index)=>region.setPortalActive(Boolean(gates.find(gate=>gate.region===mapRegions[index])?.unlocked)));
    this.landmarks.get('ranger')?.setText('Lia');
    const key=figureKey(p.class,p.female);
    const spawn=center(position);
    const previous=this.position;
    const staff=staffStyle(p);
    if(this.playerKey!==key||this.staff!==staff){
      for(const atlas of this.activeAtlas) this.textures.remove(atlas);
      this.activeAtlas.clear();
    }
    this.playerKey=key;
    this.warriorFlip=p.class==='guerreiro';
    const changedStaff=this.staff!==staff;
    this.staff=staff;
    this.playerShadow??=this.add.ellipse(spawn.x,spawn.y+10,29,12,0x11221a,.82).setDepth(spawn.y-1);
    this.player??=this.add.image(spawn.x,spawn.y,key).setOrigin(.5,.65).setDepth(spawn.y+1);
    this.position=position;
    if(path.length){
      if(p.walking) this.placeChampion(spawn);
      const from={x:this.player.x,y:this.player.y};
      const trail=path.map(center);
      this.motion={trail,at:0,elapsed:0,from};
      if(!run){
        this.cameras.main.startFollow(this.player,false,.18,.18);
        this.following=true;
      }
      this.onWalk(true);
      this.walk(0);
    }else if(!p.walking&&(this.motion||changedStaff||!previous||previous.x!==position.x||previous.y!==position.y||
      this.player.x!==spawn.x||this.player.y!==spawn.y)){
      this.stopWalking();
      this.placeChampion(spawn);
      this.championPose(false);
      this.recenter();
    }
    if(run) return;
    const markers=spawns.flatMap((enemy,id)=>{
      if(enemy.dungeonOnly) return [];
      const waiting=(p.respawn[id]??0)>now;
      if(waiting&&!enemy.challenge&&enemy.kind!=='guardian') return [];
      const position=spawnPosition(p,id);
      return [{enemy,id,rank:spawnRank(p,id),position,waiting}];
    });
    const layout=markers.map(({id,position,rank,waiting})=>[id,position.x,position.y,rank,waiting].join(',')).join('/');
    if(layout===this.enemyLayout) return;
    this.enemyLayout=layout;
    for(const enemy of this.enemies){this.tweens.killTweensOf(enemy);enemy.destroy();}
    this.enemies=[];
    this.visibleSpawns.clear();
    const labeledPacks=new Set<string>();
    for(const {enemy,id,rank,position,waiting} of markers){
      this.visibleSpawns.set(id,position);
      const {x,y}=center(position);
      const m=encounter(id,rank);
      const category=enemyCategory(m.tier,rank,enemy.challenge?.category==='miniboss');
      const tag=enemyCategories[category];
      const prominent=category==='boss'||category==='miniboss';
      if(!waiting){
        const shadow=this.add.ellipse(x,y+10,26,10,0x15201b,.72).setDepth(y-1);
        const custom=enemy.challenge?challengeTexture(enemy.challenge.id):enemy.regional?regionalMonsterTexture(enemy.regional):
          enemy.creature?creatureTexture(enemy.creature):enemy.region&&enemy.index===5?enemy.region+'/creature':'';
        const sprite=this.add.image(x,y,custom||enemy.kind).setDepth(y);
        fitSprite(sprite,prominent?tag.size:30,tag.size);
        if(category!=='boss'&&!matchMedia('(prefers-reduced-motion: reduce)').matches) this.tweens.add({
          targets:sprite,y:y-2,duration:1350,yoyo:true,repeat:-1,delay:(id*137)%450,ease:'Sine.inOut',
        });
        this.enemies.push(shadow,sprite);
      }
      if(enemy.pack&&labeledPacks.has(enemy.pack)) continue;
      if(enemy.pack) labeledPacks.add(enemy.pack);
      const labelName=(tag.icon?tag.icon+' ':'')+m.name+' · '+m.level+
        (waiting?' · Em retorno':category==='common'?'':' · '+tag.name)+(enemy.groupSize&&enemy.groupSize>1?' · '+enemy.groupSize+'×':'');
      const label=this.add.text(x,prominent&&!waiting?y-29:y+14,labelName,
        {fontSize:'10px',fontStyle:'bold',color:tag.color,stroke:'#171915',strokeThickness:3}).setOrigin(.5,0).setDepth(2000);
      if(waiting) label.setAlpha(.68);
      this.enemies.push(label);
    }
  }
}

export function mountWorld(scene:World){
  return new Phaser.Game({type:Phaser.CANVAS,parent:'world',pixelArt:true,backgroundColor:'#101513',scene,
    scale:{mode:Phaser.Scale.RESIZE,width:document.querySelector('#world')?.clientWidth||window.innerWidth,height:document.querySelector('#world')?.clientHeight||window.innerHeight},audio:{noAudio:true},input:false});
}
