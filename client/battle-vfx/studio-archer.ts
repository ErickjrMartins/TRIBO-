import {battleScale,fitAttackPose,type PhysicalPose} from '../battle-scale.js';
import {physicalPoseFrames} from '../physical-attacks.js';
import {visiblePoint} from '../spell-effects.js';
import type {BattleStatus} from '../../shared/adventure.js';
import type {VfxBox,VfxImpact,VfxPhase,VfxPoint,VfxQuality,VfxRig,VfxTarget} from './contracts.js';
import {battleVfxManifest,createVfxRegistry} from './registry.js';
import {battleVfxScope,frameLoop,runBattleVfx} from './runtime.js';

type Parameters=Record<string,number|string|boolean>;
type Phase={phase:string;start:number;end:number};
type BowPose={arrow:VfxPoint;bow:VfxPoint;rightHand:VfxPoint};
type Shot={index:number;prepare:number;launch:number;hit:number};
type Layers=Record<'behind'|'impact'|'projectile'|'particles',CanvasRenderingContext2D>&{
  ground?:CanvasRenderingContext2D;silhouette?:HTMLCanvasElement;
};
type Source={
  config:{id:string;version:number;mode:string;parameters:Parameters;events:Phase[]};
  effect:{
    shotsAt:(parameters:Parameters)=>Shot[];
    createEffect:(layers:Layers)=>{
      condition?:(index:number,active:boolean,now:number)=>void;
      render:(time:number,hero:VfxBox,foes:VfxBox[],selected:VfxBox[],
        state:{weapon?:string;female:boolean;now:number},sample:(ms:number)=>BowPose)=>
          {offset:VfxPoint;arrivals?:{target:number;hit:number}[]};
    };
  };
};
type Cast={
  scene:HTMLElement;caster:HTMLElement;female:boolean;weapon?:string;facing:'left'|'right';
  quality:VfxQuality;opponents:readonly HTMLElement[];
  actionId:string;phase:VfxPhase;impacts:readonly VfxImpact[];
  body:(target:VfxTarget)=>HTMLElement|undefined;
  release:()=>void;repeatRelease:()=>void;impact:(index:number)=>void;
  statuses:(index:number)=>readonly BattleStatus[];
};

const modules=import.meta.glob<Source['effect']>('./studio/arqueiro-*/*/effect.ts');
const configs=import.meta.glob<Source['config']>('./studio/arqueiro-*/*/config.json',{import:'default'});
const registry=createVfxRegistry<Source>(Object.fromEntries(battleVfxManifest.versions.flatMap(entry=>{
  if(entry.champion!=='arqueiro'||entry.status!=='integrated'||!entry.localDirectory) return [];
  const path='./'+entry.localDirectory;
  return [[entry.effectId+'@'+entry.version,async()=>{
    const [effect,config]=await Promise.all([modules[path+'/effect.ts'](),configs[path+'/config.json']()]);
    if(config.id!==entry.effectId||config.version!==entry.version) throw new Error('Versão do efeito incompatível.');
    return {effect,config};
  }]];
})));

function bounds(image:HTMLImageElement,area:DOMRect,mirror:boolean):VfxBox{
  const first=visiblePoint(image,0,0,area),last=visiblePoint(image,1,1,area);
  return {x:mirror?area.width-last.x:first.x,y:first.y,width:last.x-first.x,height:last.y-first.y};
}

function shotPose(box:VfxBox,shot:Shot|undefined,ms:number,female:boolean,bolt:boolean,angle:number){
  const at=(x:number,y:number)=>({x:box.x+x*box.width,y:box.y+y*box.height});
  const rightHand=at(female?.51:.53,bolt?.45:.46);
  const rise=shot&&ms<shot.launch?Math.min(1,Math.max(0,(ms-shot.prepare)/(shot.launch-shot.prepare))):1;
  const yaw=angle*Math.PI/180*rise;
  const extension=box.height*(bolt?.39:.45);
  const arrow={x:rightHand.x+Math.cos(yaw)*extension,y:rightHand.y-Math.sin(yaw)*extension-box.height*.13};
  return {arrow,rightHand,bow:at(bolt?.73:.72,bolt?.36:.41)};
}

export async function playStudioArcher(input:Cast):Promise<boolean>{
  const source=await registry.renderer(input.actionId,input.phase,{
    development:import.meta.env.DEV,search:location.search,quality:input.quality,
  });
  const image=input.caster.querySelector<HTMLImageElement>('.fighter-art');
  if(!source||!image||typeof Path2D==='undefined') return false;
  try{await image.decode();}catch{return false;}
  if(!input.scene.isConnected) return false;
  const {config,effect}=source;
  const targets=input.impacts.flatMap(impact=>{
    const body=input.body(impact.target);
    const image=body?.querySelector<HTMLImageElement>('.fighter-art');
    return image?[{image,impact}]:[];
  });
  if(input.phase==='cast'&&!targets.length) return false;
  const actor={class:'arqueiro' as const,female:input.female};
  const bolt=input.weapon?.includes('besta-')??false;
  const frames=input.caster.closest('.hero')&&!bolt&&input.phase==='cast'?
    await physicalPoseFrames(actor).catch(()=>undefined):undefined;
  if(!input.scene.isConnected) return false;
  const scope=battleVfxScope(input.scene,input.quality,config.mode==='sky'?{behind:.5}:{});
  const mirror=input.facing==='left';
  const previous=input.scene.style.translate;
  const art=image.parentElement instanceof HTMLPictureElement?image.parentElement:image;
  const visibility=art.style.visibility;
  const layers:Layers={
    behind:scope.surface(config.mode==='aura'?'furyAura':'behind'),projectile:scope.surface('projectile'),
    impact:scope.surface('impact'),particles:scope.surface('particles'),
  };
  if(config.mode==='sky') layers.ground=scope.surface('ground');
  for(const {canvas} of Object.values(layers) as CanvasRenderingContext2D[]){
    canvas.dataset.studioEffect=config.id;
    canvas.dataset.studioVersion=String(config.version);
    if(mirror) canvas.style.scale='-1 1';
  }
  if(config.mode==='aura') layers.silhouette=document.createElement('canvas');
  const poseArt=frames?document.createElement('img'):undefined;
  if(poseArt){
    poseArt.className='physical-action-art';
    poseArt.alt='';
    poseArt.hidden=true;
    input.caster.append(poseArt);
  }
  const motion=new MutationObserver(()=>{
    if(document.body.dataset.reducedEffects==='true') scope.cancel();
  });
  motion.observe(document.body,{attributes:true,attributeFilter:['data-reduced-effects']});
  scope.signal.addEventListener('abort',()=>{
    motion.disconnect();
    input.scene.style.translate=previous;
    art.style.visibility=visibility;
    poseArt?.remove();
  },{once:true});
  let renderer:ReturnType<typeof effect.createEffect>;
  try{renderer=effect.createEffect(layers);}
  catch{scope.cancel();return false;}
  const end=config.events.at(-1)!.end;
  const shots=effect.shotsAt(config.parameters);
  const sky=config.mode==='sky';
  const cueShots=shots.slice(0,Math.max(1,targets.length));
  const foeImages=sky?targets.map(target=>target.image):[...new Set([
    ...targets.map(target=>target.image),
    ...input.opponents.flatMap(body=>{
      const sprite=body.querySelector<HTMLImageElement>('.fighter-art');
      return sprite?[sprite]:[];
    }),
  ])];
  const done=new Set<number>();
  const launched=new Set<number>();
  let layout:{width:number;height:number;hero:VfxBox;foes:VfxBox[]}|undefined;
  let lastPose:PhysicalPose|undefined;
  const pose=(hero:VfxBox,time:number):BowPose=>{
    const shot=shots.findLast(item=>time>=item.prepare);
    return shotPose(hero,shot,time,input.female,bolt,Number(config.parameters.shotAngle??0));
  };
  const rig=(target:VfxTarget):VfxRig|undefined=>{
    const sprite=input.body(target)?.querySelector<HTMLImageElement>('.fighter-art');
    if(!sprite) return;
    const box=bounds(sprite,input.scene.getBoundingClientRect(),mirror);
    const anchors=pose(box,0);
    return {box,facing:input.facing,anchors:{weaponGrip:anchors.bow,weaponTip:anchors.arrow,rightHand:anchors.rightHand}};
  };
  await runBattleVfx(scope,{
    role:'arqueiro',female:input.female,weaponId:input.weapon,actionId:input.actionId,phase:input.phase,
    quality:input.quality,impacts:input.impacts,rig,release:input.release,impact:input.impact,
  },cues=>frameLoop(scope,time=>{
    const area=input.scene.getBoundingClientRect();
    if(!layout||area.width!==layout.width||area.height!==layout.height){
      const hero=bounds(image,area,mirror);
      layout={width:area.width,height:area.height,hero,foes:foeImages.map(sprite=>bounds(sprite,area,mirror))};
      lastPose=undefined;
      const silhouette=layers.silhouette;
      if(silhouette){
        silhouette.width=Math.max(1,Math.round(hero.width));
        silhouette.height=Math.max(1,Math.round(hero.height));
        silhouette.style.width=hero.width+'px';
        silhouette.style.height=hero.height+'px';
        silhouette.getContext('2d')?.drawImage(image,0,0,silhouette.width,silhouette.height);
      }
    }
    const {hero,foes}=layout;
    const active=shots.findLast(shot=>time>=shot.prepare);
    const phase=config.events.find(row=>time<row.end)?.phase??'Recuperação';
    if(poseArt&&frames&&active){
      const next:PhysicalPose=phase==='Recuperação'?'guarda':
        time<active.launch?time<active.prepare+Math.min(90,(active.launch-active.prepare)/2)?'preparo':'mira':
        time<active.launch+110?'golpe':'guarda';
      if(next!==lastPose){
        fitAttackPose(poseArt,image,battleScale(actor),next);
        poseArt.src=frames[next];
        poseArt.hidden=next==='guarda';
        art.style.visibility=poseArt.hidden?visibility:'hidden';
        lastPose=next;
      }
    }
    const selected=sky?foes:foes.slice(0,1);
    const visual=renderer.render(time,hero,foes,selected,{weapon:input.weapon,female:input.female,now:time},
      ms=>pose(hero,ms));
    for(const shot of cueShots){
      if(time<shot.launch||launched.has(shot.index)) continue;
      launched.add(shot.index);
      if(shot.index===0) cues.release();
      else input.repeatRelease();
    }
    for(const [order,{image,impact}] of targets.entries()){
      if(done.has(order)) continue;
      const foe=foeImages.indexOf(image);
      const hit=sky?visual.arrivals?.find(plan=>plan.target===foe)?.hit:shots[order]?.hit;
      if(hit===undefined||time<hit) continue;
      done.add(order);
      const status=input.statuses(impact.feedbackIndex);
      if(status.some(value=>value==='burn'||value==='poison'||value==='freeze')) renderer.condition?.(foe,true,time);
      cues.impact(impact.feedbackIndex);
      if(impact.kind==='hit'&&config.parameters.recoil){
        const dx=mirror?-8:8;
        scope.track(image.animate([{translate:'0'},{translate:dx+'px 0',offset:.26},{translate:'0'}],{duration:260,easing:'ease-out'}));
      }
    }
    layers.projectile.canvas.dataset.studioFrame=phase;
    input.scene.style.translate=(mirror?-visual.offset.x:visual.offset.x)+'px '+visual.offset.y+'px';
    return time<end;
  }));
  return true;
}
