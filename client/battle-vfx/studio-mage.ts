import {visiblePoint} from '../spell-effects.js';
import type {VfxBox,VfxImpact,VfxPhase,VfxPoint,VfxQuality,VfxTarget} from './contracts.js';
import {battleVfxManifest,createVfxRegistry} from './registry.js';
import {battleVfxScope,frameLoop,runBattleVfx} from './runtime.js';

type StudioLayer='ground'|'circle'|'behind'|'aura'|'impact'|'projectile'|'particles'|'debug';
type StageTime={phase:string;start:number;end:number};
type Parameters=Record<string,string|number|boolean>;
type MagePose={staff:VfxPoint;rightHand:VfxPoint;leftHand:VfxPoint;head:VfxPoint;body:VfxPoint;feet:VfxPoint};
type Plan={plan:{target:number|null;hit:number}[]};
type StudioCommand='activate'|'hit'|'destroy'|'deactivate';
type AuthorizedContacts={direct:readonly number[];heal?:number};
type StudioRenderer={
  playback?:{present:(from:number,to:number,authorized:AuthorizedContacts,show:(index:number)=>void)=>void};
  command?:(action:StudioCommand,time:number,contact?:VfxPoint)=>void;
  render:(time:number,hero:VfxBox,enemies:VfxBox[],selected?:VfxBox[],allies?:VfxBox[],pose?:MagePose,authorized?:{heal?:number})=>
    {count:number;offset:VfxPoint};
};
type Geometry=(hero:VfxBox,foes:VfxBox[],allies:VfxBox[],w:number,h:number,params:Parameters,rows:StageTime[])=>Plan|undefined;
type StudioModule={
  createEffect:(layers:Record<StudioLayer,CanvasRenderingContext2D>)=>StudioRenderer;
  magePose?:(box:VfxBox,female:boolean,staff:string)=>MagePose;
  rainGeometry:Geometry;
  stormGeometry:Geometry;
  wrathPlan?:Geometry;
};
type StudioConfig={id:string;version:number;events:StageTime[];mode:string;parameters:Parameters};
type StudioExport={effect:StudioModule;config:StudioConfig};
type Scope=ReturnType<typeof battleVfxScope>;

const effects=import.meta.glob<StudioModule>('./studio/*/*/effect.ts');
const configs=import.meta.glob<StudioConfig>('./studio/*/*/config.json',{import:'default'});
const registry=createVfxRegistry<StudioExport>(Object.fromEntries(battleVfxManifest.versions.flatMap(entry=>{
  if(entry.champion!=='mago'||entry.status!=='integrated'||!entry.localDirectory) return [];
  const path='./'+entry.localDirectory;
  return [[entry.effectId+'@'+entry.version,async()=>{
    const [effect,config]=await Promise.all([effects[path+'/effect.ts'](),configs[path+'/config.json']()]);
    if(config.id!==entry.effectId||config.version!==entry.version) throw new Error('Versão do efeito incompatível.');
    return {effect,config};
  }]];
})));

export function studioMageQuality(reduced:boolean):VfxQuality{
  const option=new URLSearchParams(location.search).get('battle-vfx-quality');
  if(reduced) return 'reduced';
  if(option==='standard'||option==='high') return option;
  return matchMedia('(pointer: coarse)').matches?'standard':'high';
}
const lookup=(actionId:string,phase:VfxPhase,quality:VfxQuality)=>
  registry.renderer(actionId,phase,{development:import.meta.env.DEV,search:location.search,quality});

type Setup={
  scene:HTMLElement;caster:HTMLElement;female:boolean;staff?:string;facing:'left'|'right';
  quality:VfxQuality;allies:readonly HTMLElement[];opponents:readonly HTMLElement[];
};
type Cast=Setup&{
  actionId:string;phase:VfxPhase;impacts:readonly VfxImpact[];recovery?:VfxImpact;
  body:(target:VfxTarget)=>HTMLElement|undefined;
  release:()=>void;impact:(index:number)=>void;
};
const shieldId='mago:escudo_magico';

function sprite(body:HTMLElement){
  return body.querySelector<HTMLImageElement>('img.fighter-art');
}
function box(image:HTMLImageElement,scene:DOMRect):VfxBox{
  const first=visiblePoint(image,0,0,scene),last=visiblePoint(image,1,1,scene);
  return {...first,width:last.x-first.x,height:last.y-first.y};
}
function relative(b:VfxBox,x:number,y:number){
  return {x:b.x+x*b.width,y:b.y+y*b.height};
}
function matchBoxes(scene:DOMRect,list:readonly HTMLElement[]){
  return list.flatMap(body=>{const image=sprite(body);return image?[box(image,scene)]:[];});
}

function createScene(setup:Setup,source:StudioExport){
  const {scene,caster,quality,female,staff,facing}=setup;
  const image=sprite(caster);
  if(!image?.naturalWidth||!scene.isConnected||typeof Path2D==='undefined') return;
  // The Studio itself halves the fog and halo layer for sky effects.
  const scope=battleVfxScope(scene,quality,source.config.mode==='sky'?{behind:.5}:{});
  const motion=new MutationObserver(()=>{
    if(document.body.dataset.reducedEffects==='true') scope.cancel();
  });
  motion.observe(document.body,{attributes:true,attributeFilter:['data-reduced-effects']});
  scope.signal.addEventListener('abort',()=>motion.disconnect(),{once:true});
  const mirror=facing==='left';
  try{
    const ground=scope.surface('ground');
    const debug=document.createElement('canvas');
    debug.width=debug.height=1;
    const layers={
      ground,circle:scope.surface('cast'),behind:scope.surface('behind'),
      aura:scope.surface(source.config.id===shieldId?'shield':'furyAura'),
      impact:scope.surface('impact'),projectile:scope.surface('projectile'),
      particles:scope.surface('particles'),debug:debug.getContext('2d')!,
    };
    if(mirror) for(const context of Object.values(layers)) context.canvas.style.scale='-1 1';
    for(const {canvas} of Object.values(layers)){
      canvas.dataset.studioEffect=source.config.id;
      canvas.dataset.studioVersion=String(source.config.version);
    }
    const renderer=source.effect.createEffect(layers);
    const originalCamera=scene.style.translate;
    scope.signal.addEventListener('abort',()=>{
      if(source.config.id!==shieldId) scene.style.translate=originalCamera;
    },{once:true});
    const rect=()=>scene.getBoundingClientRect();
    const orient=(b:VfxBox,area:DOMRect)=>mirror?{...b,x:area.width-b.x-b.width}:b;
    const bounds=(bodies:readonly HTMLElement[],area:DOMRect)=>matchBoxes(area,bodies).map(b=>orient(b,area));
    const hero=(area:DOMRect)=>orient(box(image,area),area);
    const equippedStaff=staff?.startsWith('staff-');
    const poseFor=(b:VfxBox):MagePose=>{
      const fallback={
        staff:relative(b,equippedStaff ? .76 : .90,equippedStaff&&!female ? .13 : .22),
        rightHand:relative(b,.75,.40),leftHand:relative(b,.38,.51),head:relative(b,.46,.19),
        body:relative(b,.5,.49),feet:relative(b,.5,.98),
      };
      const pose=source.effect.magePose?.(b,female,staff??'default')??fallback;
      // The starter sprite's crystal extends farther than the generic Studio anchor.
      return equippedStaff?pose:{...pose,staff:fallback.staff};
    };
    return {scope,rect,bounds,hero,poseFor,orient,image,mirror,renderer,scene,surface:layers.projectile.canvas};
  }catch{
    scope.cancel();
  }
}

const timing=(config:StudioConfig)=>{
  const rows=config.events;
  const release=rows.find(row=>row.phase==='Queda'||row.phase==='Execução')?.start??rows[0].end;
  return {release,hit:rows.find(row=>row.phase==='Impacto')?.start??release,end:rows.at(-1)!.end};
};
function impactGeometry({config:{parameters:p},effect}:StudioExport){
  return p.meteorRain?effect.rainGeometry:p.wrath?effect.wrathPlan:p.storm||p.hail?effect.stormGeometry:undefined;
}
function impactTimes(source:StudioExport,geometry:Geometry|undefined,b:VfxBox,targets:VfxBox[],allies:VfxBox[],area:DOMRect){
  const {config}=source;
  const plan=geometry?.(b,targets,allies,area.width,area.height,config.parameters,config.events)?.plan;
  const {hit,end}=timing(config);
  return targets.map((_,index)=>{
    const contacts=plan?.filter(contact=>contact.target===index)??[];
    const actual=contacts.length?Math.min(...contacts.map(contact=>contact.hit)):hit;
    return Math.min(end,actual);
  });
}



// The sprite and its staff are one image. The small rotation uses the feet as
// pivot and applies the same transform to the original Studio anchors.
function animatePose(view:NonNullable<ReturnType<typeof createScene>>,source:StudioExport,signal:AbortSignal){
  const {image,mirror}=view;
  const art=image.parentElement instanceof HTMLPictureElement?image.parentElement:image;
  const originalTransform=art.style.rotate;
  const originalOrigin=art.style.transformOrigin;
  signal.addEventListener('abort',()=>{
    art.style.rotate=originalTransform;
    art.style.transformOrigin=originalOrigin;
  },{once:true});
  const {release,end}=timing(source.config);
  let lastWidth=0,lastHeight=0,base:VfxBox|undefined;
  function readHero(area:DOMRect){
    if(!base||area.width!==lastWidth||area.height!==lastHeight){
      art.style.rotate=originalTransform;
      base=view.hero(area);
      const feet=view.poseFor(base).feet;
      const actualX=mirror?area.width-feet.x:feet.x;
      const bounds=art.getBoundingClientRect();
      art.style.transformOrigin=(actualX-(bounds.left-area.left))+'px '+(feet.y-(bounds.top-area.top))+'px';
      lastWidth=area.width;
      lastHeight=area.height;
    }
    return base;
  }
  return (time:number,area:DOMRect)=>{
    const body=readHero(area);
    const pose=view.poseFor(body);
    const stage=Math.min(1,time/release);
    const returnTime=Math.min(1,Math.max(0,(time-release)/Math.min(720,end-release||280)));
    const degrees=(-5*Math.sin(Math.PI*stage/2)+3*Math.sin(Math.PI*returnTime*2))*(1-returnTime);
    art.style.rotate=(mirror?-degrees:degrees)+'deg';
    const radians=degrees*Math.PI/180;
    const cos=Math.cos(radians),sin=Math.sin(radians),feet=pose.feet;
    const move=(p:VfxPoint)=>({x:feet.x+(p.x-feet.x)*cos-(p.y-feet.y)*sin,y:feet.y+(p.x-feet.x)*sin+(p.y-feet.y)*cos});
    return {body,pose:{staff:move(pose.staff),rightHand:move(pose.rightHand),leftHand:move(pose.leftHand),
      head:move(pose.head),body:move(pose.body),feet}};
  };
}

export async function playStudioMage(input:Cast):Promise<boolean>{
  const source=await lookup(input.actionId,input.phase,input.quality);
  if(!source) return false;
  const targets=input.impacts.flatMap(impact=>{
    const body=input.body(impact.target);
    return body&&sprite(body)?[{impact,body}]:[];
  });
  if(input.phase==='cast'&&!targets.length) return false;
  const view=createScene(input,source);
  if(!view) return false;
  const {scope,renderer,rect,bounds,scene,surface}=view;
  const pose=animatePose(view,source,scope.signal);
  const {release,end}=timing(source.config);
  const contacts={direct:targets.map(({impact})=>impact.feedbackIndex),heal:input.recovery?.feedbackIndex};
  const impacts=input.recovery?[...input.impacts,input.recovery]:input.impacts;
  const projectile=['fireball','iceLance','arcane'].includes(String(source.config.parameters.mage));
  const geometry=impactGeometry(source);
  // Sky exports may also include a single-target playback helper. Their geometry
  // is authoritative for visual arrival times when the server resolves a formation.
  const playback=geometry?undefined:renderer.playback;
  await runBattleVfx(scope,{
    role:'mago',female:input.female,weaponId:input.staff,actionId:input.actionId,phase:input.phase,
    quality:input.quality,impacts,rig:()=>undefined,release:input.release,impact:input.impact,
  },context=>{
    let hitAt:number[]=[];
    let width=0,height=0,previous=-1;
    let phase:string|undefined;
    return frameLoop(scope,time=>{
      const area=rect();
      const {body,pose:anchors}=pose(time,area);
      const enemies=bounds(targets.map(target=>target.body),area);
      const allies=bounds(input.allies,area);
      let selected=enemies;
      if(projectile&&targets[0]?.impact.kind==='miss'){
        const target=enemies[0];
        selected=[{...target,x:target.x+.14*target.width,y:target.y-.25*target.height}];
      }
      if(!playback&&(width!==area.width||height!==area.height)){
        hitAt=impactTimes(source,geometry,body,enemies,allies,area);
        width=area.width;
        height=area.height;
      }
      if(time>=release) context.release();
      const frame=renderer.render(time,body,projectile?bounds(input.opponents,area):enemies,selected,allies,anchors,contacts);
      if(playback) playback.present(previous,time,contacts,context.impact);
      else for(const [index,target] of targets.entries()){
        if(time>=hitAt[index]) context.impact(target.impact.feedbackIndex);
      }
      previous=time;
      const current=source.config.events.find(row=>time<row.end)?.phase;
      if(current&&phase!==current){
        surface.dataset.studioFrame=current;
        phase=current;
      }
      scene.style.translate=(view.mirror?-frame.offset.x:frame.offset.x)+'px '+frame.offset.y+'px';
      return time<end;
    });
  });
  return true;
}

type Shield={
  formed:Promise<void>;
  contact:()=>void;
  end:(broken?:boolean)=>Promise<void>;
};
const shields=new WeakMap<HTMLElement,Shield>();
export const activeStudioShield=(body:HTMLElement)=>shields.get(body);

export async function studioMageShield(input:Setup,restored=false):Promise<Shield|undefined>{
  if(shields.has(input.caster)) return shields.get(input.caster)!;
  const source=await lookup(shieldId,'cast',input.quality);
  if(!source||!input.caster.isConnected) return;
  if(shields.has(input.caster)) return shields.get(input.caster);
  const view=createScene(input,source);
  if(!view) return;
  const {scope,renderer,rect,hero,poseFor}=view;
  if(!renderer.command){scope.cancel();return;}
  const {end:form}=timing(source.config);
  const pose=restored?undefined:animatePose(view,source,scope.signal);
  let elapsed=restored?form:0;
  let removeAt=Infinity;
  let bodyPose=pose;
  let formDone:()=>void;
  const formed=new Promise<void>(resolve=>{formDone=resolve;});
  renderer.command('activate',elapsed);
  const finished=frameLoop(scope,time=>{
    elapsed=time+(restored?form:0);
    if(elapsed>=form+(restored?0:280)) formDone();
    const area=rect();
    const animated=bodyPose?.(elapsed,area);
    if(elapsed>=form+280) bodyPose=undefined;
    const b=animated?.body??hero(area);
    renderer.render(elapsed,b,[],[],[],animated?.pose??poseFor(b));
    return elapsed<removeAt;
  }).catch(()=>{}).finally(scope.cancel);
  const shield:Shield={
    formed,
    contact(){
      const area=rect(),b=hero(area);
      renderer.command?.('hit',elapsed,relative(b,.8,.44));
    },
    end(broken=false){
      if(removeAt===Infinity){
        renderer.command?.(broken?'destroy':'deactivate',elapsed);
        removeAt=elapsed+Number(source.config.parameters.fadeMs)+(broken?Number(source.config.parameters.breakMs):0);
      }
      return finished;
    },
  };
  shields.set(input.caster,shield);
  scope.signal.addEventListener('abort',()=>{shields.delete(input.caster);formDone();},{once:true});
  return shield;
}
