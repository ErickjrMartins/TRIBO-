import {challenges,legacyBossKey} from './challenges.js';
import type {Player} from './game.js';
import {mapRegions,type MapRegionId,type RegionId} from './regions.js';

const requirements=[
  {destination:'esmeralda',boss:'rei-floresta',legacyKey:'guardiao-freixo'},
  {destination:'pantano',boss:'legacy-esmeralda',name:'Guardião Ancestral',legacyArea:'esmeralda'},
  {destination:'deserto',boss:'hidra-pantano'},
  {destination:'gelo',boss:'farao-arenito',legacyArea:'deserto'},
  {destination:'cemiterio',boss:'dragao-glacial',legacyArea:'gelo'},
  {destination:'cinza',boss:'rei-mortos'},
  {destination:'sombras',boss:'dragao-magma',legacyArea:'cinza'},
] satisfies readonly {destination:MapRegionId;boss:string;name?:string;legacyArea?:RegionId;legacyKey?:string}[];

export const portalProgression=requirements.map(entry=>({
  ...entry,region:mapRegions.find(region=>region.id===entry.destination)!,
  name:entry.name??challenges.find(boss=>boss.id===entry.boss)!.name,
}));

type Progress=Pick<Player,'challengeLog'|'world'>;
function defeated(p:Progress,gate:typeof portalProgression[number]){
  const wins=(key:string)=>(p.challengeLog?.[key]?.wins??0)>0;
  const region=gate.legacyArea;
  return wins(gate.boss)||Boolean(gate.legacyKey&&wins(gate.legacyKey))||
    Boolean(region&&wins(legacyBossKey(region)));
}

export function portalStates(p:Progress){
  let firstMissing:string|undefined;
  return portalProgression.map(entry=>{
    if(!firstMissing&&!defeated(p,entry)) firstMissing=entry.name;
    return {region:entry.region,unlocked:!firstMissing,requiredBoss:firstMissing};
  });
}

export function syncPortals(p:Progress){
  const available=portalStates(p).filter(state=>state.unlocked).map(state=>state.region);
  const previous=p.world?.fastTravel??[];
  if(available.length||previous.length) (p.world??={}).fastTravel=available.map(region=>region.id);
  return available.filter(region=>!previous.includes(region.id));
}

export const portalRequirement=(boss:string,region:string)=>
  'Derrote '+(boss.startsWith('Hidra')?'a ':'o ')+boss+' para desbloquear a viagem rápida para '+region+'. Você ainda pode chegar à região caminhando.';
