import {effectImage} from './visual-effects.js';
import {weaponDefinition} from '../shared/weapons.js';
import type {Player} from '../shared/game.js';
import {visiblePoint} from './spell-effects.js';
import {atBattleCue} from './battle-vfx/turn-presentation.js';
import {battleScale,fitAttackPose,type PhysicalPose} from './battle-scale.js';

type AttackFrame={pose:PhysicalPose;at:number;release?:number};

const artwork=import.meta.glob<string>('./attack-art/*.webp',{eager:true,query:'?url',import:'default'});
const preloaded=new Map<string,Promise<void>>();
const attackInterval=155;
const poses=['preparo','mira','golpe','guarda'] as const;

const attackMotion={
  arqueiro:{release:230,flight:215,recover:140},
  guerreiro:{release:185,flight:48,recover:175},
} as const;

function frame(player:Pick<Player,'class'|'female'>,pose:PhysicalPose|'guarda-animada'){
  return artwork['./attack-art/'+player.class+(player.female?'-f':'')+'-'+pose+'.webp'];
}

function preloadPose(src:string){
  const cached=preloaded.get(src);
  if(cached) return cached;
  const image=new Image();
  image.src=src;
  const loading=image.decode().catch(error=>{preloaded.delete(src);throw error;});
  preloaded.set(src,loading);
  return loading;
}

export async function physicalPoseFrames(player:Pick<Player,'class'|'female'>){
  const frames=Object.fromEntries(poses.map(pose=>[pose,frame(player,pose)])) as Record<PhysicalPose,string>;
  await Promise.all(Object.values(frames).map(preloadPose));
  return frames;
}

export function physicalBattleArt(player:Player){
  for(const pose of poses) void preloadPose(frame(player,pose)).catch(()=>{});
  return {still:frame(player,'guarda'),idle:player.female?frame(player,'guarda-animada'):undefined};
}

function poseTimeline(releases:readonly number[],recover:number):AttackFrame[]{
  return [
    {pose:'preparo',at:0},
    {pose:'mira',at:releases[0]-110},
    ...releases.flatMap((at,index)=>[
      {pose:'golpe',at,release:index},
      index<releases.length-1?{pose:'mira',at:at+75}:{pose:'guarda',at:at+recover-40},
    ] satisfies AttackFrame[]),
  ];
}

function playPoses(image:HTMLImageElement,frames:readonly AttackFrame[],duration:number,paint:(pose:PhysicalPose)=>void,onRelease?:(index:number)=>void){
  const start=performance.now();
  let index=0;
  paint(frames[0].pose);
  return new Promise<void>(resolve=>{
    const timeout=window.setTimeout(resolve,duration+100);
    const draw=(now:number)=>{
      const elapsed=now-start;
      if(!image.isConnected||elapsed>=duration){clearTimeout(timeout);resolve();return;}
      const previous=index;
      while(index+1<frames.length&&frames[index+1].at<=elapsed){
        const release=frames[++index].release;
        if(release!==undefined) onRelease?.(release);
      }
      if(previous!==index) paint(frames[index].pose);
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  });
}

function arrow(stage:Element,shooter:HTMLImageElement,target:HTMLImageElement,delay:number,duration:number,crossbow:boolean,miss:boolean,impact:()=>void){
  const area=stage.getBoundingClientRect();
  const left=target.getBoundingClientRect().left<shooter.getBoundingClientRect().left;
  const start=visiblePoint(shooter,left?.16:.84,.30,area);
  const end=visiblePoint(target,miss?.84:.49,miss?.24:.49,area);
  const angle=Math.atan2(end.y-start.y,end.x-start.x);
  const projectile=document.createElement('span');
  projectile.className='physical-arrow '+(crossbow?'physical-bolt':'');
  projectile.append(effectImage('flecha','flight-sprite'));
  projectile.setAttribute('aria-hidden','true');
  stage.append(projectile);
  const position=(point:{x:number;y:number})=>
    'translate('+point.x+'px,'+point.y+'px) translate(-50%,-50%) rotate('+angle+'rad)';
  return projectile.animate([
    {transform:position(start),opacity:0},
    {opacity:1,offset:.08},
    {transform:position(end),opacity:1},
  ],{delay,duration,fill:'both',easing:'linear'}).finished.then(()=>{if(stage.isConnected) impact();},()=>{}).finally(()=>projectile.remove());
}

function swing(body:HTMLElement,image:HTMLImageElement,delay:number,kind:string){
  const orbit=kind==='flail';
  const heavy=orbit||kind==='morningStar'||kind==='hammer'||kind==='axe';
  const trail=effectImage(heavy?'impacto_pesado':'corte_espada','weapon-swing '+(orbit?'flail-swing':heavy?'heavy-swing':'blade-swing'));
  trail.setAttribute('aria-hidden','true');
  body.append(trail);
  const advance=Math.min(20,image.getBoundingClientRect().height*.16);
  const motion=image.animate([
    {translate:'0'},{translate:advance+'px',offset:.28},{translate:advance*.76+'px',offset:.55},{translate:'0'},
  ],{delay:Math.max(0,delay-44),duration:175,easing:'ease-out'});
  const impact=trail.animate([
    {rotate:orbit?'-160deg':'-40deg',scale:.72,opacity:0},
    {rotate:orbit?'35deg':'10deg',scale:1.05,opacity:.9,offset:.45},
    {rotate:orbit?'190deg':'53deg',scale:1.16,opacity:0},
  ],{delay,duration:156,fill:'both',easing:'ease-out'});
  return Promise.all([motion.finished.catch(()=>{}),impact.finished.catch(()=>{})]).finally(()=>trail.remove());
}

export async function animatePhysicalAttack(stage:Element,player:Player,targets:readonly {body:HTMLElement;miss:boolean}[],
  onRelease:(index:number)=>void,onImpact:(index:number)=>void,
  {caster,remote,weapon}:{caster:HTMLElement;remote:boolean;weapon?:string}){
  const role=player.class;
  if(role==='mago'||!targets.length) return;
  const shooter=caster.querySelector<HTMLImageElement>('.fighter-art');
  if(!shooter) return;
  let frames:Record<PhysicalPose,string>|undefined;
  try{
    await shooter.decode();
    if(!remote) frames=await physicalPoseFrames(player);
  }catch{return;}
  if(!caster.isConnected) return;
  const gear=remote?weapon:player.items.find(item=>item.id===player.equipped['Arma principal'])?.definition;
  const kind=weaponDefinition(gear??'')?.type??(role==='guerreiro'?'sword':'bow');
  const {release,flight,recover}=attackMotion[role];
  const releases=targets.map((_,index)=>release+index*attackInterval);
  const impacts=releases.map(at=>at+flight);
  const duration=Math.max(releases.at(-1)!+recover,impacts.at(-1)!+25);
  const clock=stage.animate([{},{}],{duration});
  const effects:Promise<unknown>[]=[];
  let image:HTMLImageElement|undefined;
  let resize:ResizeObserver|undefined;
  if(frames){
    const poseArt=new Image();
    image=poseArt;
    poseArt.alt='';
    poseArt.className='physical-action-art';
    poseArt.setAttribute('aria-hidden','true');
    const profile=battleScale(player);
    let active:PhysicalPose='preparo';
    const paint=(pose:PhysicalPose)=>{
      active=pose;
      fitAttackPose(poseArt,shooter,profile,pose);
      poseArt.src=frames[pose];
      poseArt.dataset.pose=pose;
    };
    paint(active);
    caster.append(poseArt);
    caster.dataset.attacking='true';
    resize=new ResizeObserver(()=>fitAttackPose(poseArt,shooter,profile,active));
    resize.observe(shooter);
    effects.push(playPoses(poseArt,poseTimeline(releases,recover),duration,paint));
  }
  for(const [index,{body,miss}] of targets.entries()){
    effects.push(atBattleCue(stage,clock,releases[index],()=>onRelease(index)));
    const target=body.querySelector<HTMLImageElement>('.fighter-art');
    if(role==='arqueiro'&&target) effects.push(arrow(stage,shooter,target,releases[index],flight,kind==='crossbow',miss,()=>onImpact(index)));
    else{
      effects.push(atBattleCue(stage,clock,impacts[index],()=>onImpact(index)));
      if(role==='guerreiro') effects.push(swing(caster,image??shooter,releases[index],kind));
    }
  }
  const finished=Promise.all([clock.finished.catch(()=>{}),...effects]).finally(()=>{
    resize?.disconnect();
    if(image) delete caster.dataset.attacking;
    image?.remove();
  });
  return {finished};
}
