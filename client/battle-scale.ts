import type {Player} from '../shared/game.js';

export type PhysicalPose='preparo'|'mira'|'golpe'|'guarda';
type Body={length:number;feet:number;baseline:number};
type Profile={idle:{height:number;length:number};physical?:Record<PhysicalPose,Body>};

const body=(length:number,feet:number,baseline=264):Body=>({length,feet,baseline});
// Head to soles, excluding bows, raised swords, cape ends, and spell effects.
const championProfiles:Record<Player['class'],readonly [Profile,Profile]>={
  guerreiro:[
    {idle:{height:300,length:285},physical:{
      preparo:body(217,.51),mira:body(216,.46),golpe:body(194,.39),guarda:body(217,.51),
    }},
    {idle:{height:264,length:227},physical:{
      preparo:body(231,.52),mira:body(222,.49,263),golpe:body(223,.60,263),guarda:body(227,.56,263),
    }},
  ],
  arqueiro:[
    {idle:{height:300,length:269},physical:{
      preparo:body(224,.47),mira:body(232,.48),golpe:body(232,.48),guarda:body(232,.48),
    }},
    {idle:{height:264,length:226},physical:{
      preparo:body(232,.51),mira:body(226,.48),golpe:body(225,.47),guarda:body(226,.47),
    }},
  ],
  mago:[{idle:{height:300,length:278}},{idle:{height:300,length:282}}],
};

export const battleScale=(player:Pick<Player,'class'|'female'>)=>
  championProfiles[player.class][Number(player.female)];

export function fitAttackPose(image:HTMLImageElement,idle:HTMLImageElement,profile:Profile,pose:PhysicalPose){
  const frame=profile.physical?.[pose];
  if(!frame) return;
  const box=idle.getBoundingClientRect();
  const aspect=idle.naturalWidth/idle.naturalHeight||1;
  const cap=Math.min(box.height,box.width/aspect);
  const length=cap*profile.idle.length/profile.idle.height;
  const height=length*264/frame.length;
  const ground=idle.closest('.fighter-body')?.getBoundingClientRect().bottom??box.bottom;
  image.style.setProperty('--attack-height',height+'px');
  image.style.setProperty('--attack-foot',(-frame.feet*100)+'%');
  image.style.setProperty('--attack-offset',(box.bottom-ground+(264-frame.baseline)*height/264)+'px');
  image.dataset.bodyHeight=String(length);
}
