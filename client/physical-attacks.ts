import {effectImage} from './visual-effects.js';
import {weaponDefinition} from '../shared/weapons.js';
import type {Player} from '../shared/game.js';
import {visiblePoint} from './spell-effects.js';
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

function arrow(stage:Element,shooter:HTMLImageElement,target:HTMLImageElement,delay:number,duration:number,crossbow:boolean,miss:boolean){
  const area=stage.getBoundingClientRect();
  const start=visiblePoint(shooter,.84,.30,area);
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
  ],{delay,duration,fill:'both',easing:'linear'}).finished.catch(()=>{}).finally(()=>projectile.remove());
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

export async function animatePhysicalAttack(stage:Element,player:Player,targets:readonly {spawn:number;miss:boolean}[],onRelease?:(index:number)=>void){
  const role=player.class;
  if(role==='mago') return;
  const body=stage.querySelector<HTMLElement>('.hero .fighter-body');
  const shooter=body?.querySelector<HTMLImageElement>('.fighter-art');
  if(!body||!shooter||!targets.length||!frame(player,'golpe')) return;
  try{await Promise.all([...poses.map(pose=>preloadPose(frame(player,pose))),shooter.decode()]);}catch{return;}
  if(!body.isConnected) return;
  const gear=player.items.find(item=>item.id===player.equipped['Arma principal']);
  const kind=(gear&&weaponDefinition(gear.definition)?.type)??(role==='guerreiro'?'sword':'bow');
  const {release,flight,recover}=attackMotion[role];
  const releases=targets.map((_,index)=>release+index*attackInterval);
  const impacts=releases.map(at=>at+flight);
  const image=new Image();
  image.alt='';
  image.className='physical-action-art';
  image.setAttribute('aria-hidden','true');
  const profile=battleScale(player);
  let active:PhysicalPose='preparo';
  const paint=(pose:PhysicalPose)=>{
    active=pose;
    fitAttackPose(image,shooter,profile,pose);
    image.src=frame(player,pose);
    image.dataset.pose=pose;
  };
  paint(active);
  body.append(image);
  body.dataset.attacking='true';
  const resize=new ResizeObserver(()=>fitAttackPose(image,shooter,profile,active));
  resize.observe(shooter);

  const effects=targets.flatMap<Promise<unknown>>(({spawn,miss},index)=>{
    if(role==='guerreiro') return [swing(body,image,releases[index],kind)];
    const target=stage.querySelector<HTMLImageElement>(`.foe[data-enemy="${spawn}"] .fighter-art`);
    return target?[arrow(stage,shooter,target,releases[index],flight,kind==='crossbow',miss)]:[];
  });
  const duration=Math.max(releases[releases.length-1]+recover,impacts[impacts.length-1]+25);
  const finished=Promise.all([playPoses(image,poseTimeline(releases,recover),duration,paint,onRelease),...effects]).finally(()=>{
    resize.disconnect();
    delete body.dataset.attacking;
    image.remove();
  });
  return {impacts,duration,finished};
}
