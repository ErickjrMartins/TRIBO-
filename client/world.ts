import {artwork,creatureAssets,figureKey} from './world-art.js';
import type {Presence} from '../shared/social.js';
import {LocalMap} from './local-map.js';
import {FreixoMap,mapLabel,mapLabelDepth,preloadScenery,shadowDepth,visibleIn,type ViewBounds} from './map-scenery.js';
import {outdoorTile as tile} from '../shared/map-scale.js';
import {explorationFrame} from './creature-scale.js';
import {drawWeather} from './weather.js';
import {effectURL,reducedEffects} from './visual-effects.js';
import {portalStates} from '../shared/portals.js';
import {directionBetween,movement,type Direction} from '../shared/movement.js';
import {buildWalkAtlas,directionalPose,walkFrameAt,walkOrigin} from './walking-art.js';
import {championMotion} from './champion-animation.js';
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
import {drawMapSmith,preloadMapForge} from './map-forge.js';
import {expansionApproaches,expansionRegions} from '../shared/expansion-regions.js';
import {creatureTexture} from '../shared/creatures.js';
import {staffStyle} from '../shared/shop.js';
import Phaser from 'phaser';
import {preloadRegionCreatures,RegionalMap} from './region-scene.js';
import {isExpansion,mapRegions,regionAt,regionServices,spot,worldPortal,type MapRegionId,type Region,type Service} from '../shared/regions.js';
import {distance,dungeonSpawn,encounter,spawnRank, monsters, spawns, type Player, type Point} from '../shared/game.js';
import {landmarks,type Landmark} from '../shared/adventure.js';
import {areaAt,areas,worldBounds} from '../shared/world-map.js';
import {hitsConstruction,regionalBuildings,villageProps} from '../shared/map-scenery.js';
import {innAt,localInn} from '../shared/services.js';
import {MapAtlas,atlasExtent,atlasRegionAt,atlasRegions,enclosing,freixoExtent,nearestRegions,type MapExtent} from './map-atlas.js';

const initialZoom=1.05;
const explorationPitch=.22;
const prefersLessMotion=matchMedia('(prefers-reduced-motion: reduce)');
const mapAngles=[0,-.38,.38];
const angleBetween=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x);
const angleDelta=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

function fitSprite(sprite:Phaser.GameObjects.Image,width:number,height:number){
  sprite.setScale(Math.min(width/sprite.width,height/sprite.height));
}
const center=(p:Point)=>({x:p.x*tile+tile/2,y:p.y*tile+tile/2});
const separation=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const average=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});

export class World extends Phaser.Scene {
  player?:Phaser.GameObjects.Image;
  readonly minimap=new LocalMap();
  enemies:Phaser.GameObjects.GameObject[]=[];
  private position?:Point;
  private staff?:string;
  private regional=mapRegions.map(region=>new RegionalMap(this,region));
  private regionalStructures=mapRegions.map(region=>({region,buildings:regionalBuildings(region)}));
  private zoomBeforePreview?:number;
  private automaticZoom=true;
  private overview?:'region'|'nearby'|'world';
  private framedExtent?:MapExtent;
  private atlas=new MapAtlas(this);
  private portalFlags=new Set<MapRegionId>();
  private angle=0;
  private yaw=0;
  private pitch=explorationPitch;
  private mapZoom=initialZoom;
  private perspective={scale:1,vertical:1,depth:0};
  private freixo=new FreixoMap(this);
  private encounters:{enemy:(typeof spawns)[number];id:number;rank:ReturnType<typeof spawnRank>;position:Point;waiting:boolean}[]=[];
  private visibleSector='';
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
  private motion?:{trail:Point[];at:number;elapsed:number;from:Point;keyboard?:Direction;requested?:boolean};
  private facing:Direction='down';
  private stride=0;
  private playerKey='';
  private weather?:Phaser.GameObjects.Graphics;
  private weatherTime=0;
  private lastWeather=0;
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
  private party=new Map<string,{sprite:Phaser.GameObjects.Image;label:Phaser.GameObjects.Text;
    shade:Phaser.GameObjects.Ellipse;presence:Presence;elapsed:number;atlas?:string;walking:boolean}>();
  private remoteAtlases=new Set<string>();
  onPlayer=(profile:Presence)=>{};
  private landmarks=new Map<Landmark,Phaser.GameObjects.Text>();
  onMove=(p:Point)=>{};
  onMapSelection=(select:()=>void)=>select();
  onMonster=(id:number)=>{};
  onLandmark=(id:Landmark)=>{};
  onRest=()=>{};
  onReady=()=>{};
  onWalk=(moving:boolean)=>{};
  onWalkSoon=()=>{};
  preload(){
    for(const [key,url] of Object.entries(artwork)) this.load.image(key,url);
    preloadRegionCreatures(this.load);
    preloadMapForge(this.load);
    preloadScenery(this.load);
    preloadRegionalMonsters(this.load);
    preloadChallenges(this.load);
    preloadDungeons(this.load);
    preloadQuestArt(this.load);
    preloadNpcs(this.load);
    preloadResources(this.load);
    for(const [path,url] of Object.entries(creatureAssets)){
      this.load.image(creatureTexture(Number(path.slice(-7,-5))),url);
    }
    this.load.image('portal-glow',effectURL('portal'));
  }
  create(){
    this.drawStoryNpcs();
    this.drawExplorePoints();
    mapLabel(this,localInn,'Hospedaria');
    for(const [id,spot] of Object.entries(landmarks) as [Landmark,typeof landmarks[Landmark]][]){
      const {x,y}=center(spot);
      if(id==='ranger'){
        const sprite=this.add.image(x,y,'arqueiro-f').setOrigin(.5,1).setDepth(y);
        fitSprite(sprite,34,40);
      }else if(id==='forge') drawMapSmith(this,x,y);
      else if(id==='dungeon'){
        const art=this.add.image(x,y,doorTexture(dungeonForRegion('vale')!)).setOrigin(.5,1).setDepth(y);
        fitSprite(art,70,87);
      }
      this.landmarks.set(id,mapLabel(this,spot,spot.label));
    }
    const portal=center(worldPortal);
    this.portalGlow=this.add.image(portal.x,portal.y-tile-26,'portal-glow')
      .setDisplaySize(55,60).setDepth(portal.y-tile+1).setAlpha(.33);
    mapLabel(this,worldPortal,'Portal de viagem');
    const camera=this.cameras.main;
    this.mapZoom=this.standardZoom();
    this.applyCamera();
    this.applyBounds();
    let viewport={width:camera.width,height:camera.height};
    this.scale.on(Phaser.Scale.Events.RESIZE,()=>{
      const x=camera.scrollX+viewport.width/2,y=camera.scrollY+viewport.height/2;
      viewport={width:camera.width,height:camera.height};
      if(this.interior){
        this.fitDungeon();
        this.recenter();
      }else{
        if(this.automaticZoom) this.mapZoom=this.standardZoom();
        if(this.framedExtent){this.centerAtlas(this.framedExtent);return;}
        this.applyCamera();
        camera.centerOn(x,y);
      }
    });
    const trails=this.add.graphics().setDepth(-999_990);
    for(const region of expansionRegions){
      for(const approach of expansionApproaches(region)){
        const {x,y}=center(approach);
        trails.fillStyle(0x615b43,.92).fillRect(x-32,y,64,region.y*tile-y)
          .fillStyle(0x857756).fillRect(x-21,y,42,region.y*tile-y);
        const gate=center({x:approach.x,y:region.y});
        this.add.text(gate.x,gate.y-48,region.name+' ↓\nNível '+region.levelRange, {fontSize:'11px',color:'#ffe0a0',
          stroke:'#171915',strokeThickness:3}).setOrigin(.5,1).setDepth(mapLabelDepth);
      }
    }
    this.registerGestures();
    this.onReady();
  }

  update(time:number,delta:number){
    this.walk(delta);
    if(!this.motion&&this.player){this.stride+=delta;this.championPose(false);}
    this.updateRemotePoses(delta);
    if(this.player){
      const point={x:Math.floor(this.player.x/tile),y:Math.floor(this.player.y/tile)};
      const trail=this.motion?.trail.at(-1);
      this.minimap.draw(this.interior?{x:point.x-dungeonOffset,y:point.y}:point,trail?{
        x:Math.floor(trail.x/tile)-(this.interior?dungeonOffset:0),
        y:Math.floor(trail.y/tile),
      }:undefined);
    }
    if(this.interior||this.overview) return;
    const view=this.viewBounds();
    this.portalGlow?.setVisible(!reducedEffects());
    this.weatherTime+=delta;
    if(time-this.lastWeather>=45){
      this.lastWeather=time;
      if(reducedEffects()||this.cameras.main.zoom<.45) this.weather?.clear();
      else{
        this.weather??=this.add.graphics().setDepth(mapLabelDepth-1);
        drawWeather(this.weather,view,this.weatherTime);
      }
    }
    const hero=this.player?{x:this.player.x,y:this.player.y}:undefined;
    this.freixo.update(view,hero,time);
    for(const region of this.regional) region.update(view,hero);
    this.drawEncounters(view);
    for(const {sprite} of this.exploreSprites) sprite.setVisible(visibleIn(view,sprite.x,sprite.y));
    for(const npc of this.people) npc.setVisible(visibleIn(view,npc.x,npc.y));
  }

  private viewBounds():ViewBounds{
    const camera=this.cameras.main;
    const x=camera.scrollX+camera.width/2,y=camera.scrollY+camera.height/2;
    const cos=Math.abs(Math.cos(this.yaw)),sin=Math.abs(Math.sin(this.yaw));
    const dx=(camera.width*cos+camera.height*sin)/(2*camera.zoomX);
    const dy=(camera.width*sin+camera.height*cos)/(2*camera.zoomY);
    return {left:x-dx,top:y-dy,right:x+dx,bottom:y+dy};
  }

  private applyBounds(){
    const camera=this.cameras.main;
    if(this.interior){camera.removeBounds();return;}
    const {left,top,right,bottom}=worldBounds;
    camera.setBounds(left*tile,top*tile,(right-left)*tile,(bottom-top)*tile);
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
    if(this.overview) return 'O mapa distante usa vista de cima';
    this.angle=(this.angle+1)%3;
    this.yaw=mapAngles[this.angle];
    this.pitch=this.angle?.92:explorationPitch;
    this.applyCamera();
    return ['Vista elevada','Vista inclinada à esquerda','Vista inclinada à direita'][this.angle];
  }

  private zoomAt(factor:number,previous:Point,next=previous,yaw=0,pitch=0){
    const camera=this.cameras.main;
    camera.stopFollow();
    this.following=false;
    const anchor=this.worldPoint(previous);
    const point={x:Math.floor(anchor.x/tile),y:Math.floor(anchor.y/tile)};
    if(this.overview&&factor!==1){
      if(factor<1){
        if(this.overview==='region') this.previewNearby();
        else if(this.overview==='nearby') this.previewWorld();
      }else if(this.overview==='region') this.focusDetail(anchor);
      else this.previewRegion(atlasRegionAt(point)??nearestRegions(point)[0]);
      return;
    }
    const minimum=this.interior?this.fitExtent(this.currentExtent()):this.detailMinimum();
    if(!this.interior&&factor<1&&this.mapZoom*factor<=minimum){this.fitRegion();return;}
    this.automaticZoom=false;
    if(!this.overview){
      this.mapZoom=Phaser.Math.Clamp(this.mapZoom*factor,minimum,Math.max(3.8,this.standardZoom()*1.6));
      this.yaw=angleDelta(0,this.yaw+yaw);
      this.pitch=Phaser.Math.Clamp(this.pitch+pitch,0,1);
    }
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
    if(this.overview){
      this.clearOverview();this.automaticZoom=true;this.mapZoom=this.standardZoom();
      this.pitch=this.interior?0:explorationPitch;
    }
    this.applyCamera();
    if(this.interior) camera.centerOn((dungeonOffset+roomSize.width/2)*tile,roomSize.height*tile/2);
    else camera.centerOn(this.player.x,this.player.y);
  }

  previewRegion(region:typeof atlasRegions[number]){
    this.frameExtent(region,'region');
    this.atlas.show([region],this.portalFlags);
  }

  fitRegion(){
    if(this.interior){this.fitDungeon();this.recenter();return;}
    const point=this.position;
    this.previewRegion(point?atlasRegionAt(point)??nearestRegions(point)[0]:freixoExtent);
  }

  private previewNearby(){
    const origin=this.framedExtent??freixoExtent;
    const nearby=nearestRegions({x:origin.x+origin.width/2,y:origin.y+origin.height/2});
    this.frameExtent(enclosing(nearby,8),'nearby');
    this.atlas.show(nearby,this.portalFlags);
  }

  previewWorld(){
    this.frameExtent(atlasExtent,'world');
    this.atlas.show(atlasRegions,this.portalFlags);
  }

  private detailMinimum(){
    const camera=this.cameras.main;
    return Math.max(camera.width/(65*tile),camera.height/(52*tile));
  }

  private focusDetail(point:Point){
    this.clearOverview();
    this.mapZoom=this.detailMinimum()*1.25;
    this.zoomBeforePreview=undefined;
    this.pitch=explorationPitch;
    this.applyCamera();
    this.cameras.main.centerOn(point.x,point.y);
  }

  private standardZoom(){return Math.max(initialZoom,this.cameras.main.height*.115/(82*.51));}

  private currentExtent():MapExtent{
    if(this.interior) return {x:dungeonOffset,y:0,width:roomSize.width,height:roomSize.height};
    const area=this.position&&areaAt(this.position);
    return (this.position&&regionAt(this.position))??areas.find(candidate=>candidate===area)??freixoExtent;
  }

  private fitExtent(bounds:MapExtent){
    const camera=this.cameras.main;
    return .87*Math.min(camera.width/(bounds.width*tile),camera.height/(bounds.height*tile));
  }

  private centerAtlas(bounds:MapExtent){
    const camera=this.cameras.main;
    const inset={left:Math.min(20,camera.width*.08),right:Math.min(56,camera.width*.2),
      top:Math.min(26,camera.height*.12),bottom:Math.min(60,camera.height*.2)};
    this.mapZoom=.94*Math.min((camera.width-inset.left-inset.right)/(bounds.width*tile),
      (camera.height-inset.top-inset.bottom)/(bounds.height*tile));
    this.applyCamera();
    camera.centerOn((bounds.x+bounds.width/2)*tile+(inset.right-inset.left)/(2*this.mapZoom),
      (bounds.y+bounds.height/2)*tile+(inset.bottom-inset.top)/(2*this.mapZoom));
    this.atlas.fitLabels();
  }

  private frameExtent(bounds:MapExtent,mode:NonNullable<World['overview']>){
    this.clearOverview();
    this.zoomBeforePreview??=this.mapZoom;
    this.cameras.main.stopFollow();
    this.cameras.main.removeBounds();
    this.following=false;
    this.automaticZoom=false;
    this.overview=mode;
    this.framedExtent=bounds;
    this.yaw=this.pitch=0;
    this.centerAtlas(bounds);
    this.weather?.clear();
    this.freixo.suspend();
    for(const region of this.regional) region.suspend();
    for(const enemy of this.enemies){
      if('setVisible' in enemy) (enemy as Phaser.GameObjects.Image).setVisible(false);
    }
    this.visibleSector='';
  }

  private clearOverview(){
    if(this.overview) this.applyBounds();
    this.overview=undefined;
    this.framedExtent=undefined;
    this.atlas.hide();
  }

  private select(point:Point){
    const tilePoint={x:Math.floor(point.x/tile),y:Math.floor(point.y/tile)};
    if(this.overview){
      const region=atlasRegionAt(tilePoint);
      if(region){
        if(this.overview==='region') this.focusDetail(point);
        else this.previewRegion(region);
      }
      return;
    }
    const peer=[...this.party.values()].find(({sprite})=>
      Math.abs(point.x-sprite.x)<=14&&point.y>=sprite.y-38&&point.y<=sprite.y+8);
    if(peer){this.onPlayer(peer.presence);return;}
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
    const local=villageProps.find(prop=>hitsConstruction(prop,point));
    if(local?.art==='hospedaria'){this.onRest();return;}
    if(local?.art==='ferreiro'){this.onLandmark('forge');return;}
    if(local?.art==='mercador'){this.onLandmark('merchant');return;}
    if(local?.art==='alquimista'){this.onNpc('elara');return;}
    for(const entry of this.regionalStructures){
      const structure=entry.buildings.find(prop=>hitsConstruction(prop,point));
      const id=structure?.art==='hospedaria'?'inn':structure?.art==='ferreiro'?'forge':structure?.art==='mercador'?'shop':undefined;
      if(id){this.onRegionService(id,entry.region);return;}
    }
    const region=regionAt(tilePoint);
    if(region){
      for(const id of regionServices(region)){
        const anchor=center(spot(region,id));
        const building=id==='inn'||id==='forge'||id==='shop';
        const hit=building?Math.abs(point.x-anchor.x)<=52&&point.y>=anchor.y-145&&point.y<=anchor.y+16:
          id==='portal'?Math.abs(point.x-anchor.x)<=29&&point.y>=anchor.y-108&&point.y<=anchor.y+12:
          separation(point,anchor)<=19;
        if(id!=='boss'&&hit){this.onRegionService(id,region);return;}
      }
    }else if(Math.abs(point.x-center(worldPortal).x)<=28&&
      point.y>=center(worldPortal).y-107&&point.y<=center(worldPortal).y+12){
      this.onRegionService('portal');
      return;
    }
    const forge=center(landmarks.forge);
    if(Math.abs(point.x-forge.x)<50&&point.y>=forge.y-86&&point.y<=forge.y+18){
      this.onLandmark('forge');return;
    }
    const market=center(landmarks.merchant);
    if(Math.abs(point.x-market.x)<=45&&point.y>=market.y-91&&point.y<=market.y+15){
      this.onLandmark('merchant');return;
    }
    const alchemist=center(npcDefinition('elara').position);
    if(Math.abs(point.x-alchemist.x)<=42&&point.y>=alchemist.y-90&&point.y<=alchemist.y+12){
      this.onNpc('elara');return;
    }
    for(const [id,position] of Object.entries(landmarks) as [Landmark,typeof landmarks[Landmark]][]){
      if(separation(point,center(position))<=14){this.onLandmark(id);return;}
    }
    const candidates=[...this.visibleSpawns];
    const closest=candidates.find(([,position])=>separation(point,center(position))<=15)??
      candidates.reverse().find(([id,position])=>{
        const foot=center(position);
        const [width,height]=explorationFrame(spawns[id]);
        return Math.abs(point.x-foot.x)<width*.39&&point.y>=foot.y-height*.85&&point.y<=foot.y;
      });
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
      if(point&&!dragged&&!pointers.size){
        const mapPoint=this.worldPoint(point);
        this.onMapSelection(()=>this.select(mapPoint));
      }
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
      this.tweens.killTweensOf(actor.sprite);
      actor.sprite.destroy();
      actor.label.destroy();
      actor.shade.destroy();
      this.party.delete(id);
    }
    for(const player of players){
      const {x,y}=center(this.interior?indoorPoint(player.pos):player.pos);
      const key=figureKey(player.class,player.female);
      let actor=this.party.get(player.id);
      if(!actor){
        const sprite=this.add.image(x,y,key).setOrigin(.5,1).setDepth(y+1);
        const shade=this.add.ellipse(x,y,24,9,0x111d14,.5).setDepth(shadowDepth);
        const label=this.add.text(x,y+7,'',{fontSize:'10px',color:'#9eeadd',stroke:'#10221d',strokeThickness:3})
          .setOrigin(.5,0).setDepth(mapLabelDepth);
        actor={sprite,label,shade,presence:player,elapsed:0,walking:false};
        this.party.set(player.id,actor);
      }
      const {sprite,label,shade}=actor;
      actor.presence=player;
      label.setText(player.name+' · '+player.level+(player.battling?' · Em batalha':''));
      label.setColor(player.battling?'#ffd08a':'#9eeadd');
      const length=Math.hypot(x-sprite.x,y-sprite.y);
      if(length<1) continue;
      this.tweens.killTweensOf(sprite);
      if(length>tile*10){
        sprite.setPosition(x,y).setDepth(y+1);
        shade.setPosition(x,y);
        label.setPosition(x,y+7);
        actor.walking=false;
      }else{
        actor.walking=true;
        this.tweens.add({targets:sprite,x,y,duration:Math.max(movement.tileMs,Math.min(1400,length/tile*movement.tileMs)),
          onUpdate:()=>{
            sprite.setDepth(sprite.y+1);
            shade.setPosition(sprite.x,sprite.y);
            label.setPosition(sprite.x,sprite.y+7);
          },onComplete:()=>{actor.walking=false;}});
      }
    }
    for(const key of this.remoteAtlases){
      if([...this.party.values()].some(actor=>actor.atlas===key)) continue;
      this.textures.remove(key);
      this.remoteAtlases.delete(key);
    }
  }

  private updateRemotePoses(delta:number){
    for(const actor of this.party.values()){
      const {sprite,presence}=actor;
      const facing=presence.direction;
      const profile=facing==='left'||facing==='right';
      const base=figureKey(presence.class,presence.female)+directionalPose(facing);
      const style=presence.staff?base+'-'+presence.staff:base;
      const source=this.textures.exists(style)?style:base;
      const reduced=prefersLessMotion.matches;
      const animated=(actor.walking||presence.moving)&&!presence.battling&&!reduced;
      const flip=profile&&((facing==='right')===(presence.class==='guerreiro'));
      actor.elapsed+=delta;
      const motion=!reduced&&!presence.staff&&championMotion(this,figureKey(presence.class,presence.female),
        animated?'run':'idle',facing,actor.elapsed);
      if(motion){
        actor.atlas=undefined;
        sprite.setTexture(motion.key,motion.index).setOrigin(motion.origin.x,motion.origin.y).setScale(motion.scale).setFlipX(motion.flip);
        continue;
      }
      if(animated){
        const atlas='remote-walk-'+source;
        buildWalkAtlas(this.textures,atlas,source,profile);
        this.remoteAtlases.add(atlas);
        actor.atlas=atlas;
        sprite.setTexture(atlas,walkFrameAt(actor.elapsed)).setOrigin(walkOrigin.x,walkOrigin.y).setScale(.5);
      }else{
        actor.atlas=undefined;
        sprite.setTexture(source).setOrigin(.5,1);
        fitSprite(sprite,33,40);
      }
      sprite.setFlipX(flip);
    }
  }

  private fitDungeon(){
    this.mapZoom=Phaser.Math.Clamp((this.cameras.main.height-92)/(roomSize.height*tile),.65,1.28);
  }

  private updateInterior(run:DungeonRun|undefined){
    if(Boolean(run)!==Boolean(this.interior)){
      this.updatePresence([]);
      const camera=this.cameras.main;
      this.stopWalking();
      this.zoomBeforePreview=undefined;
      if(run){
        this.weather?.clear();
        this.freixo.suspend();
        for(const region of this.regional) region.suspend();
        for(const enemy of this.enemies){this.tweens.killTweensOf(enemy);enemy.destroy();}
        this.enemies=[];
        this.visibleSpawns.clear();
        this.enemyLayout='';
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
    this.applyBounds();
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
    this.indoorObjects=drawDungeonRoom(this,run,tile,{texture,name:encounter(id).name,frame:explorationFrame(foe)});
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
      const shade=this.add.ellipse(x,y,24,9,0x101715,.5).setDepth(shadowDepth);
      const figure=this.add.image(x,y,npcTexture(id)).setOrigin(.5,1).setDepth(y);
      fitSprite(figure,31,40);
      const label=this.add.text(x,y+12,npc.name,{fontSize:'9px',color:'#ffe0a0',stroke:'#101b14',strokeThickness:3})
        .setOrigin(.5,0).setDepth(mapLabelDepth);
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
    }).setOrigin(.5,1).setDepth(mapLabelDepth+5);
    marker.setPosition(x,y-42).setVisible(true);
  }

  private placeChampion(point:Point){
    this.player!.setPosition(point.x,point.y).setDepth(point.y+1);
    this.playerShadow!.setPosition(point.x,point.y);
  }

  private championPose(walking:boolean){
    const player=this.player!;
    const direction=this.facing;
    const profile=direction==='left'||direction==='right';
    const flip=profile&&((direction==='right')===this.warriorFlip);
    const plain=this.playerKey+directionalPose(direction);
    const styled=this.staff?plain+'-'+this.staff:plain;
    const source=this.textures.exists(styled)?styled:plain;
    const reduced=prefersLessMotion.matches;
    const motion=!reduced&&!this.staff&&championMotion(this,this.playerKey,walking?'run':'idle',direction,this.stride);
    if(motion){
      const signature=motion.key+'/'+motion.index+'/'+motion.flip;
      if(signature===this.poseSignature) return;
      this.poseSignature=signature;
      player.setTexture(motion.key,motion.index).setOrigin(motion.origin.x,motion.origin.y).setScale(motion.scale).setFlipX(motion.flip);
      this.onPose((walking?'walk_':'idle_')+direction,motion.frame);
      return;
    }
    const animate=walking&&!reduced;
    const frame=animate?walkFrameAt(this.stride):0;
    const breath=!walking&&!reduced?Math.floor(this.stride/120)%12:0;
    const signature=[source,direction,walking,animate,frame,breath].join('/');
    if(signature===this.poseSignature) return;
    this.poseSignature=signature;
    if(animate){
      const key='walk-'+source;
      buildWalkAtlas(this.textures,key,source,profile);
      this.activeAtlas.add(key);
      player.setTexture(key,frame).setOrigin(walkOrigin.x,walkOrigin.y).setScale(.5);
    }else{
      player.setTexture(source).setOrigin(.5,1);
      fitSprite(player,33,40);
      if(!reduced) player.scaleY*=1+.021*Math.sin(breath*Math.PI/6);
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
      if(motion.keyboard&&!motion.requested&&motion.trail.length-motion.at<=movement.keyboardLead){
        motion.requested=true;
        this.onWalkSoon();
      }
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
    if(this.motion) this.stride=0;
    this.motion=undefined;
    if(this.player&&this.playerKey) this.championPose(false);
  }

  updateState(p:Player,path:Point[]=[],now=Date.now()){
    const run=p.dungeon?.run;
    this.updateInterior(run);
    this.minimap.update(p,now);
    const position=run?indoorPoint(run.pos):p.pos;
    if(!path.length&&!this.motion&&p.walking) path=p.walking.path;
    if(run) path=path.map(indoorPoint);
    this.updateMissions(p,now);
    this.updateExploration(p,now);
    this.updateTutorialTarget(p,now);
    const gates=portalStates(p);
    this.portalFlags=new Set(gates.filter(gate=>gate.unlocked).map(gate=>gate.region.id));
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
    this.playerShadow??=this.add.ellipse(spawn.x,spawn.y,28,10,0x11221a,.65).setDepth(shadowDepth);
    this.player??=this.add.image(spawn.x,spawn.y,key).setOrigin(.5,1).setDepth(spawn.y+1);
    this.position=position;
    if(path.length){
      if(this.overview) this.recenter();
      const trail=path.map(center);
      const keyboard=p.walking?.keyboard;
      const motion=this.motion;
      const previousEnd=motion?.trail.at(-1);
      const overlap=keyboard&&motion?.keyboard===keyboard&&previousEnd
        ?trail.findIndex(point=>point.x===previousEnd.x&&point.y===previousEnd.y):-1;
      if(motion&&overlap>=0){
        const extension=trail.slice(overlap+1);
        if(extension.length){
          motion.trail=[...motion.trail.slice(motion.at),...extension];
          motion.at=0;
          motion.requested=false;
        }
      }else{
        if(p.walking) this.placeChampion(spawn);
        this.motion={trail,at:0,elapsed:p.walking?Math.max(0,now-p.walking.startedAt):0,
          from:{x:this.player.x,y:this.player.y},keyboard};
      }
      if(!run){
        this.cameras.main.startFollow(this.player,true,.13,.13);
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
    this.encounters=markers;
    this.visibleSector='';
  }

  private drawEncounters(view:ViewBounds){
    const distant=this.mapZoom<.48;
    const sector=Number(distant)+'/'+[view.left,view.top,view.right,view.bottom].map(value=>Math.floor(value/128)).join('/');
    if(sector===this.visibleSector) return;
    this.visibleSector=sector;
    const markers=this.encounters.filter(({position})=>{
      const {x,y}=center(position);
      return visibleIn(view,x,y,254);
    });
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
      if(!waiting){
        const [width,height]=explorationFrame(enemy);
        const shadow=this.add.ellipse(x,y,width*.69,Math.min(23,height*.22),0x15201b,.54).setDepth(shadowDepth);
        const custom=enemy.challenge?challengeTexture(enemy.challenge.id):enemy.regional?regionalMonsterTexture(enemy.regional):
          enemy.creature?creatureTexture(enemy.creature):enemy.region&&enemy.index===5?enemy.region+'/creature':'';
        const sprite=this.add.image(x,y,custom||enemy.kind).setOrigin(.5,1).setDepth(y);
        fitSprite(sprite,width,height);
        if(!distant&&category!=='boss'&&!prefersLessMotion.matches) this.tweens.add({
          targets:sprite,y:y-2,duration:1350,yoyo:true,repeat:-1,delay:(id*137)%450,ease:'Sine.inOut',
        });
        this.enemies.push(shadow,sprite);
      }
      if(distant&&category==='common'||enemy.pack&&labeledPacks.has(enemy.pack)) continue;
      if(enemy.pack) labeledPacks.add(enemy.pack);
      const labelName=(tag.icon?tag.icon+' ':'')+m.name+' · '+m.level+
        (waiting?' · Em retorno':category==='common'?'':' · '+tag.name)+(enemy.groupSize&&enemy.groupSize>1?' · '+enemy.groupSize+'×':'');
      const label=this.add.text(x,y+9,labelName,
        {fontSize:'10px',fontStyle:'bold',color:tag.color,stroke:'#171915',strokeThickness:3}).setOrigin(.5,0).setDepth(mapLabelDepth);
      if(waiting) label.setAlpha(.68);
      this.enemies.push(label);
    }
  }
}

export function mountWorld(scene:World){
  return new Phaser.Game({type:Phaser.CANVAS,parent:'world',pixelArt:true,backgroundColor:'#101513',scene,
    scale:{mode:Phaser.Scale.RESIZE,width:document.querySelector('#world')?.clientWidth||window.innerWidth,height:document.querySelector('#world')?.clientHeight||window.innerHeight},audio:{noAudio:true},input:false});
}
