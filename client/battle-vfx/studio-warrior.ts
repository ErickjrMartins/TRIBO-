import {battleScale,fitAttackPose,type PhysicalPose} from '../battle-scale.js';
import {physicalPoseFrames} from '../physical-attacks.js';
import {visiblePoint} from '../spell-effects.js';
import {battleVfxManifest,createVfxRegistry} from './registry.js';
import {battleVfxScope,frameLoop,runBattleVfx} from './runtime.js';
import type {VfxBox,VfxImpact,VfxPhase,VfxPoint,VfxQuality,VfxRig,VfxTarget} from './contracts.js';

type Layer='ground'|'behind'|'impact'|'projectile'|'particles';
type Pose={body:VfxPoint;sword:VfxPoint;swordGrip:VfxPoint;leftHand:VfxPoint};
type State={female:boolean;weapon?:string;hasShield:boolean;bleeding:boolean;guard:HTMLImageElement};
type Frame={box:VfxBox;offset:VfxPoint;hideOriginal?:boolean;arrivals?:number[];contacts?:{index:number;at:number}[]};
type Renderer={
  playback?:{present:(from:number,to:number,authorized:{direct:readonly number[]},show:(index:number)=>void)=>void};
  render:(time:number,hero:VfxBox,foes:VfxBox[],selected:VfxBox[],state:State,
    anchors:(box:VfxBox,time:number)=>Pose)=>Frame;
  command?:(action:'activate'|'hit'|'deactivate',time:number)=>void;
};
type Module={createEffect:(surfaces:Record<Layer,CanvasRenderingContext2D>)=>Renderer};
type Config={id:string;version:number;parameters:{fadeMs?:number};events:{phase:string;start:number;end:number}[]};
type Source={effect:Module;config:Config};

const modules=import.meta.glob<Module>('./studio/guerreiro-*/*/effect.ts');
const configs=import.meta.glob<Config>('./studio/guerreiro-*/*/config.json',{import:'default'});
const registry=createVfxRegistry<Source>(Object.fromEntries(battleVfxManifest.versions.flatMap(entry=>{
  if(entry.champion!=='guerreiro'||entry.status!=='integrated'||!entry.localDirectory) return [];
  const path='./'+entry.localDirectory;
  return [[entry.effectId+'@'+entry.version,async()=>{
    const [effect,config]=await Promise.all([modules[path+'/effect.ts'](),configs[path+'/config.json']()]);
    if(config.id!==entry.effectId||config.version!==entry.version) throw new Error('Versão do efeito incompatível.');
    return {effect,config};
  }]];
})));

type Setup={
  scene:HTMLElement;caster:HTMLElement;female:boolean;weapon?:string;shield?:string;
  facing:'left'|'right';quality:VfxQuality;opponents:readonly HTMLElement[];
};
type Cast=Setup&{
  actionId:string;phase:VfxPhase;impacts:readonly VfxImpact[];bleeding?:boolean;
  body:(target:VfxTarget)=>HTMLElement|undefined;release:()=>void;repeatRelease?:()=>void;impact:(index:number)=>void;
};
export const warriorGuard='guerreiro:postura_defensiva';
export const warriorPower='guerreiro:furia_guerreiro';
type AuraId=typeof warriorGuard|typeof warriorPower;
type Aura={formed:Promise<void>;contact:()=>void;end:()=>Promise<void>};
const auras=new WeakMap<HTMLElement,Map<AuraId,Aura>>();
export function warriorAura(body:HTMLElement,id:AuraId){
  return auras.get(body)?.get(id);
}

const lookup=(id:string,phase:VfxPhase,quality:VfxQuality)=>
  registry.renderer(id,phase,{development:import.meta.env.DEV,search:location.search,quality});
const sprite=(body:HTMLElement)=>body.querySelector<HTMLImageElement>('.fighter-art');
function rig(image:HTMLImageElement,scene:DOMRect,mirror:boolean):VfxRig{
  const top=visiblePoint(image,0,0,scene);
  const bottom=visiblePoint(image,1,1,scene);
  const box={x:mirror?scene.width-bottom.x:top.x,y:top.y,width:bottom.x-top.x,height:bottom.y-top.y};
  return {box,facing:mirror?'left':'right',anchors:weaponAnchors(box)};
}
function weaponAnchors(box:VfxBox):VfxRig['anchors']{
  const at=(x:number,y:number)=>({x:box.x+box.width*x,y:box.y+box.height*y});
  return {weaponGrip:at(.71,.53),weaponTip:at(.98,.31),rightHand:at(.71,.53),
    leftHand:at(.36,.55),head:at(.53,.23),torso:at(.53,.51),feet:at(.5,.98)};
}
function createScene(setup:Setup,source:Source,aura?:AuraId){
  const {scene,caster,quality}=setup;
  const image=sprite(caster);
  if(!image?.naturalWidth||!scene.isConnected||typeof Path2D==='undefined') return;
  const scope=battleVfxScope(scene,quality);
  const motion=new MutationObserver(()=>{
    if(document.body.dataset.reducedEffects==='true') scope.cancel();
  });
  motion.observe(document.body,{attributes:true,attributeFilter:['data-reduced-effects']});
  scope.signal.addEventListener('abort',()=>motion.disconnect(),{once:true});
  const mirror=setup.facing==='left';
  try{
    const layers={
      ground:scope.surface('ground'),behind:scope.surface('behind'),
      impact:aura?document.createElement('canvas').getContext('2d')!:scope.surface('impact'),
      projectile:scope.surface(aura===warriorGuard?'shield':aura===warriorPower?'furyAura':'projectile'),
      particles:scope.surface('particles'),
    };
    for(const {canvas} of Object.values(layers)){
      if(mirror) canvas.style.scale='-1 1';
      canvas.dataset.studioEffect=source.config.id;
      canvas.dataset.studioVersion=String(source.config.version);
    }
    const surface=layers.projectile.canvas;
    const art=image.parentElement instanceof HTMLPictureElement?image.parentElement:image;
    const state={female:setup.female,weapon:setup.weapon,hasShield:Boolean(setup.shield),bleeding:false,guard:image};
    return {scope,image,art,surface,mirror,state,renderer:source.effect.createEffect(layers)};
  }catch{
    scope.cancel();
  }
}
const poseFor=(box:VfxBox):Pose=>{
  const a=weaponAnchors(box);
  return {body:a.torso!,sword:a.weaponTip!,swordGrip:a.weaponGrip!,leftHand:a.leftHand!};
};

export async function playStudioWarrior(input:Cast):Promise<boolean>{
  const source=await lookup(input.actionId,input.phase,input.quality);
  if(!source) return false;
  const targets=input.impacts.flatMap(impact=>{
    const body=input.body(impact.target);
    const image=body&&sprite(body);
    return image?[{image,impact}]:[];
  });
  if(input.phase==='cast'&&!targets.length) return false;
  // The legacy action frames have a baked starter sword. Keep the equipped actor
  // visible for custom loadouts until the Studio supports layered poses for them.
  const starter=!input.weapon||input.weapon==='guerreiro-iniciante';
  const actor={class:'guerreiro' as const,female:input.female};
  const frames=input.phase==='cast'&&starter&&input.caster.closest('.hero,.pvp-foe')?
    await physicalPoseFrames(actor).catch(()=>undefined):undefined;
  const view=createScene(input,source);
  if(!view) return false;
  const {scope,image,art,surface,mirror,state,renderer}=view;
  const {scene,caster}=input;
  const alternate=frames?document.createElement('img'):undefined;
  if(alternate){
    alternate.className='physical-action-art';
    alternate.alt='';
    alternate.hidden=true;
    caster.append(alternate);
  }
  let lastPose:PhysicalPose|undefined;
  const original={translate:art.style.translate,visibility:art.style.visibility,camera:scene.style.translate};
  scope.signal.addEventListener('abort',()=>{
    art.style.translate=original.translate;
    art.style.visibility=original.visibility;
    scene.style.translate=original.camera;
    alternate?.remove();
    delete caster.dataset.studioPose;
  },{once:true});
  const rows=source.config.events;
  const releases=rows.filter(row=>row.phase==='Execução').map(row=>row.start);
  const release=releases[0];
  const hit=rows.find(row=>row.phase==='Impacto')?.start??release;
  const end=rows.at(-1)!.end;
  const spin=input.actionId==='guerreiro:golpe_giratorio';
  const sky=input.actionId==='guerreiro:special'&&input.phase==='cast';
  const moving=!sky&&input.phase==='cast';
  state.bleeding=Boolean(input.bleeding);
  const contacts={direct:targets.map(({impact})=>impact.feedbackIndex)};
  let previous=-1;
  let bounds:{hero:VfxBox;selected:VfxBox[];foes:VfxBox[];width:number;height:number}|undefined;
  await runBattleVfx(scope,{
    role:'guerreiro',female:input.female,weaponId:input.weapon,actionId:input.actionId,phase:input.phase,
    quality:input.quality,impacts:input.impacts,rig:target=>{
      const body=input.body(target);
      const targetImage=body&&sprite(body);
      return targetImage?rig(targetImage,scene.getBoundingClientRect(),mirror):undefined;
    },release:input.release,impact:input.impact,
  },cues=>frameLoop(scope,time=>{
    const area=scene.getBoundingClientRect();
    if(!bounds||bounds.width!==area.width||bounds.height!==area.height){
      art.style.translate=original.translate;
      const hero=rig(image,area,mirror).box;
      const selected=targets.map(target=>rig(target.image,area,mirror).box);
      const foes=spin||sky?selected:input.opponents.flatMap(body=>{
        const other=sprite(body);
        return other?[rig(other,area,mirror).box]:[];
      });
      bounds={hero,selected,foes,width:area.width,height:area.height};
      lastPose=undefined;
    }
    const {hero,selected,foes}=bounds;
    const frame=renderer.render(time,hero,foes,selected,state,poseFor);
    if(time>=release) cues.release();
    if(renderer.playback&&!spin&&!sky){
      renderer.playback.present(previous,time,contacts,cues.impact);
      for(const [index,at] of releases.entries()){
        if(index>0&&index<contacts.direct.length&&previous<at&&time>=at) input.repeatRelease?.();
      }
    }else for(const [index,target] of targets.entries()){
      const at=spin?frame.contacts?.find(contact=>contact.index===index)?.at:
        sky?frame.arrivals?.[index]:hit;
      if(at!==undefined&&time>=at) cues.impact(target.impact.feedbackIndex);
    }
    previous=time;
    const phase=rows.find(row=>time<row.end)?.phase??'Retorno';
    const dx=moving?(mirror?-1:1)*(frame.box.x-hero.x):0;
    const dy=moving?frame.box.y-hero.y:0;
    const windingSecond=input.actionId==='guerreiro:corte_duplo'&&time>=releases[1]&&time<releases[1]+70;
    const pose:PhysicalPose=phase==='Arma'||phase==='Conjuração'||windingSecond?'mira':
      phase==='Execução'||phase==='Queda'||phase==='Impacto'?'golpe':
      phase==='Preparação'||phase==='Avanço'?'preparo':'guarda';
    const useFrame=alternate&&frames&&!spin&&pose!=='guarda';
    if(alternate){
      alternate.hidden=!useFrame;
      if(useFrame){
        if(lastPose!==pose){
          art.style.translate=original.translate;
          fitAttackPose(alternate,image,battleScale(actor),pose);
          alternate.src=frames[pose];
          lastPose=pose;
        }
        alternate.style.translate=dx+'px '+dy+'px';
        if(mirror) alternate.style.scale='-1 1';
      }
    }
    art.style.translate=dx+'px '+dy+'px';
    art.style.visibility=frame.hideOriginal||useFrame?'hidden':original.visibility;
    caster.dataset.studioPose=frame.hideOriginal?'giro':phase;
    surface.dataset.studioFrame=phase;
    scene.style.translate=(mirror?-frame.offset.x:frame.offset.x)+'px '+frame.offset.y+'px';
    return time<end;
  }));
  // The runtime already delivered the authoritative cues if the renderer failed mid-cast.
  return true;
}

export async function startWarriorAura(input:Setup,id:AuraId,restored=false):Promise<Aura|undefined>{
  const source=await lookup(id,'cast',input.quality);
  if(!source||!input.scene.isConnected) return;
  const active=warriorAura(input.caster,id);
  if(active&&!restored) await active.end();
  else if(active) return active;
  const view=createScene(input,source,id);
  if(!view) return;
  const {scope,image,mirror,state,renderer}=view;
  const form=source.config.events.at(-1)!.end;
  let elapsed=restored?form:0;
  let end=Infinity;
  let ready!:()=>void;
  const formed=new Promise<void>(resolve=>{ready=resolve;});
  renderer.command?.('activate',elapsed);
  const finished=frameLoop(scope,time=>{
    elapsed=time+(restored?form:0);
    if(elapsed>=form) ready();
    const hero=rig(image,input.scene.getBoundingClientRect(),mirror).box;
    renderer.render(elapsed,hero,[],[],state,poseFor);
    return elapsed<end;
  }).catch(()=>{}).finally(scope.cancel);
  const aura={
    formed,contact:()=>renderer.command?.('hit',elapsed),
    end(){
      if(end===Infinity){
        renderer.command?.('deactivate',elapsed);
        end=elapsed+Number(source.config.parameters.fadeMs??0);
      }
      return finished;
    },
  };
  const current=auras.get(input.caster)??new Map<AuraId,Aura>();
  current.set(id,aura);
  auras.set(input.caster,current);
  scope.signal.addEventListener('abort',()=>{
    current.delete(id);
    ready();
  },{once:true});
  return aura;
}
