import {expansionApproaches,expansionRegions} from '../shared/expansion-regions.js';
import {activeMissionObjects,missionNpc,missionRegions,missionsFor} from '../shared/missions.js';
import {landmarks} from '../shared/adventure.js';
import {mapEntrance,mapRegions,landscapeAt,regionAt,regionServices,spot,worldPortal} from '../shared/regions.js';
import {portalStates} from '../shared/portals.js';
import {npcDefinition,npcIds} from '../shared/npcs.js';
import {areaAt,freixoSurface,walkable} from '../shared/world-map.js';
import {roomSize,roomTerrain,roomObjects,roomPoints} from '../shared/dungeons.js';
import {localInn} from '../shared/services.js';
import type {Player,Point} from '../shared/game.js';

const radius=13;
const cell=4;
const side=radius*2+1;
const colors={
  grass:'#3f5d4a',stone:'#82765e',ruins:'#5c5e55',ground:'#4d5851',floor:'#595a52',
  path:'#a29570',water:'#335f75',vegetation:'#2e4b3b',rock:'#353c39',gate:'#886340',
  wall:'#262c2f',pool:'#335c63',void:'#141b1d',
};
type Marker={point:Point;color:string;shape:'dot'|'square'|'door'|'diamond'};

export class LocalMap{
  readonly canvas=document.createElement('canvas');
  private markers:Marker[]=[];
  private player?:Player;
  private invalid=true;
  private last='';
  constructor(){
    this.canvas.width=this.canvas.height=side*cell;
    this.canvas.className='exploration-minimap';
    this.canvas.setAttribute('role','img');
    const label='Minimapa. Branco indica o campeão, dourado indica serviços e missões, azul indica saídas e portais abertos, cinza indica portais bloqueados. O losango indica o destino.';
    this.canvas.setAttribute('aria-label',label);
    this.canvas.title=label;
  }

  update(p:Player,now:number){
    this.player=p;
    this.invalid=true;
    const run=p.dungeon?.run;
    if(run){
      this.markers=roomObjects(run).map(id=>({point:roomPoints[id],color:id==='enemy'?'#e38164':'#efd295',shape:'dot'}));
      return;
    }
    const mark=(point:Point,color='#efd295',shape:Marker['shape']='square'):Marker=>({point,color,shape});
    this.markers=[
      ...Object.values(landmarks).map(point=>mark(point)),
      mark(localInn),mark(worldPortal,'#7dc7e5','door'),
      ...expansionRegions.flatMap(region=>expansionApproaches(region).map(point=>mark(point,'#7dc7e5','dot'))),
      ...npcIds.map(id=>mark(npcDefinition(id).position,'#edc16d','dot')),
      ...portalStates(p).map(({region,unlocked})=>mark(spot(region,'portal'),unlocked?'#7dc7e5':'#a3a3a9','door')),
      ...mapRegions.flatMap(region=>[mark(mapEntrance(region),'#7dc7e5','dot'),
        ...regionServices(region).filter(id=>id==='shop'||id==='inn'||id==='forge'||id==='quest'||id==='dungeon')
          .map(id=>mark(spot(region,id),id==='dungeon'?'#7dc7e5':'#efd295'))]),
    ];
    const tracked=missionsFor(p,now).find(({key,state})=>p.missions?.tracked?.includes(key)&&(state==='active'||state==='ready'));
    if(tracked){
      const object=activeMissionObjects(p).find(point=>point.mission===tracked.mission.id);
      const issuer=missionRegions.find(region=>region===tracked.mission.region);
      if(object||issuer) this.markers.push(mark(object?.position??missionNpc(issuer!).position,'#ffde79','diamond'));
    }
  }

  draw(position:Point,destination?:Point){
    const p=this.player;
    if(!p) return;
    const run=p.dungeon?.run;
    const area=areaAt(position)?.name??'Vale do Freixo';
    const stamp=[position.x,position.y,destination?.x,destination?.y,run?.room,area].join('/');
    if(stamp===this.last&&!this.invalid) return;
    this.last=stamp;
    this.invalid=false;
    const ctx=this.canvas.getContext('2d')!;
    const left=run?Math.floor((roomSize.width-side)/2):position.x-radius;
    const top=run?Math.floor((roomSize.height-side)/2):position.y-radius;
    for(let dy=0;dy<side;dy++) for(let dx=0;dx<side;dx++){
      const point={x:left+dx,y:top+dy};
      const region=run?undefined:regionAt(point);
      const terrain=run?roomTerrain(run,point):region?landscapeAt(region,point.x,point.y):areaAt(point)?freixoSurface(point):'void';
      ctx.fillStyle=colors[terrain];
      ctx.fillRect(dx*cell,dy*cell,cell,cell);
      if(!run&&terrain!=='void'&&terrain!=='water'&&!walkable(point)){
        ctx.fillStyle='#111d2180';
        ctx.fillRect(dx*cell,dy*cell,cell,cell);
      }
    }
    const marker=({point,color,shape}:Marker)=>{
      const x=(point.x-left+.5)*cell,y=(point.y-top+.5)*cell;
      if(x<0||y<0||x>this.canvas.width||y>this.canvas.height) return;
      ctx.fillStyle=color;
      if(shape==='diamond'){
        ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+4,y);ctx.lineTo(x,y+4);ctx.lineTo(x-4,y);ctx.fill();
      }else if(shape==='door'){
        ctx.fillRect(x-3,y-4,6,7);
        ctx.clearRect(x-1,y-1,2,4);
      }else ctx.fillRect(x-2,y-2,shape==='dot'?4:5,shape==='dot'?4:5);
    };
    for(const item of this.markers) marker(item);
    if(destination) marker({point:destination,color:'#ffd471',shape:'diamond'});
    marker({point:position,color:'#fff9e4',shape:'diamond'});
    this.canvas.dataset.region=run?'masmorra':area;
    this.canvas.dataset.position=position.x+','+position.y;
  }
}
