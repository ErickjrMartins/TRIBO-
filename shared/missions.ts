import {economy} from './economy.js';
import {enlarged} from './map-scale.js';
import {npcDefinition,type NpcId} from './npcs.js';
import {landmarks,quest as legacyValeQuest} from './adventure.js';
import {questBook} from './books.js';
import {challenges} from './challenges.js';
import {dungeonInfo,type DungeonId} from './dungeons.js';
import {distance,type Player,type Point} from './game.js';
import {stackDefinition,stackQuantity,type StackId} from './inventory.js';
import {isExpansion,mapRegions,spot,type MapRegionId,type RegionId} from './regions.js';

export type MissionRegion=MapRegionId|'vale';
export type MissionCategory='main'|'side'|'daily';
export type MissionState='locked'|'available'|'accepted'|'active'|'ready'|'claimed';
export type MissionEventKind='win'|'kill'|'challenge'|'rest'|'forge'|'bag'|'visit'|'visitInn'|'visitForge'|'gather'|'dungeon';
type Target={kind:MissionEventKind;region?:MissionRegion;id?:string;rare?:true};
export type MissionEvent=Target&{amount?:number};
type QuestItem='erva_medicinal'|'carta_selada'|'mapa_antigo'|'pingente_perdido';
type Objective=({located:'discoveries'|'chests';site:string}|{event:Target}|{weapon:true}|{item:QuestItem}|{delivery:true}|{material:StackId})&{label:string;count:number};
type MissionReward={xp:number;gold:number;items?:readonly (readonly [StackId,number])[];bookLevel?:number};
export type Mission={id:string;name:string;description:string;category:MissionCategory;region:MissionRegion;level:number;
  after?:string;objectives:readonly Objective[];reward:MissionReward};
export type MissionRecord={acceptedAt:number;progress:number[];collected?:string[];
  items?:Partial<Record<QuestItem,number>>;readyAt?:number;claimedAt?:number};
export type MissionJournal={records:Record<string,MissionRecord>;daily?:{period:string;ids:string[]};
  tracked?:string[];minimized?:boolean};
export type MissionView={key:string;mission:Mission;state:MissionState;record?:MissionRecord;
  progress:number[];missing:string[];expires?:number};

export const missionCategory={main:'Principal',side:'Secundária',daily:'Diária'} as const;
export const missionStatus={locked:'Bloqueada',available:'Disponível',accepted:'Aceita',active:'Em andamento',
  ready:'Objetivos concluídos',claimed:'Recompensa resgatada'} as const;
export const missionBalance={trackLimit:3,dailyCount:3,day:86_400_000} as const;
const npcNames:Record<MissionRegion,string>={vale:landmarks.ranger.name,esmeralda:'Patrulheira Esmeralda',
  pantano:'Patrulheira do Pântano',deserto:'Vigia do Deserto',gelo:'Batedora do Gelo',
  cemiterio:'Vigia das Almas',cinza:'Patrulheiro da Cinza',sombras:'Vigia das Sombras'};
const regionsById=new Map(mapRegions.map(region=>[region.id,region]));
export const missionRegionName=(id:MissionRegion)=>id==='vale'?'Vale do Freixo':regionsById.get(id)!.name;
export const missionNpc=(id:MissionRegion)=>({name:npcNames[id],position:id==='vale'?landmarks.ranger:spot(regionsById.get(id)!,'quest')});
export const missionRegions:MissionRegion[]=['vale',...mapRegions.map(region=>region.id)];
const event=(label:string,count:number,kind:MissionEventKind,details:Omit<Target,'kind'>={}):Objective=>({label,count,event:{kind,...details}});
const item=(label:string,count:number,id:QuestItem):Objective=>({label,count,item:id});
const reward=(xp:number,gold:number,items?:MissionReward['items']):MissionReward=>({xp,gold,items});
const quest=(region:MissionRegion,id:string,name:string,description:string,level:number,objectives:Objective[],
  prizes:MissionReward,category:MissionCategory='side',after?:string):Mission=>({region,id,name,description,level,objectives,reward:prizes,category,after});
const hunt=(region:MapRegionId,id:string,name:string,label:string)=>{
  const level=regionsById.get(region)!.level;
  return quest(region,id,name,'Ajude a patrulha a manter os caminhos da região seguros.',level,
    [event(label,5,'kill',{region})],reward(level*18,level*6,[['supply:health',2]]));
};
const challenge=(id:string,key:string,name:string)=>{
  const foe=challenges.find(entry=>entry.id===id)!;
  return quest(foe.region,key,name,'Encontre '+foe.name+' em seu reduto e conte à patrulha como foi a caçada.',
    foe.level,[event('Derrote '+foe.name,1,'challenge',{id})],reward(foe.level*27,foe.level*10,
      [[foe.category==='boss'?'supply:mana':'supply:health',2]]));
};
const expedition=(id:DungeonId,key:string,name:string)=>{
  const target=dungeonInfo(id);
  return quest(target.region,key,name,'Chegue ao último salão de '+target.name+' e vença a batalha final.',target.level,
    [event('Conclua '+target.name,1,'dungeon',{id})],reward(Math.ceil(target.xp*.55),Math.ceil(target.gold*.6),[[`key:${target.key}`,1]]));
};

export const permanentMissions:readonly Mission[]=[
  quest('vale','primeiros-passos','Primeiros passos','Lia precisa de ajuda para proteger os caminhos perto do acampamento.',1,
    [event('Vença batalhas contra monstros comuns no Vale',3,'win',{region:'vale'})],reward(85,economy.quest.firstHuntGold,[['supply:health',1]]),'main'),
  quest('vale','preparando-campeao','Preparando o campeão','Conheça a mochila e confira se você está pronto para lutar.',1,
    [event('Abra a mochila',1,'bag'),{label:'Tenha uma arma compatível equipada',count:1,weapon:true}],
    reward(55,35),'main','primeiros-passos'),
  quest('vale','recuperando-forcas','Recuperando as forças','Faça uma pausa na hospedaria do acampamento para recuperar vida e mana.',1,
    [event('Visite a hospedaria do Vale',1,'visitInn',{region:'vale'}),event('Descanse na hospedaria do Vale',1,'rest',{region:'vale'})],
    reward(70,economy.quest.firstGearGold,[['supply:mana',1]]),'main','preparando-campeao'),
  quest('vale','arte-ferreiro','A arte do ferreiro','Visite Dorian. Abra a caixa ao lado da forja para receber os recursos do primeiro aprimoramento.',1,
    [event('Visite Dorian, o Ferreiro',1,'visitForge',{region:'vale'}),event('Aprimore um equipamento com Dorian',1,'forge',{region:'vale'})],
    reward(125,70),'main','recuperando-forcas'),
  quest('vale','ervas-medicinais','Ervas medicinais','Colha as ervas perto das trilhas do acampamento e leve-as a Lia.',1,
    [item('Colha ervas medicinais',5,'erva_medicinal')],reward(100,30,[['supply:health',3]])),
  quest('vale','mensagem-perdida','A mensagem perdida','Uma carta foi perdida na trilha ao sul da entrada da Caverna dos Ancestrais.',2,
    [item('Encontre a carta selada',1,'carta_selada'),{label:'Entregue a carta a Lia',count:1,delivery:true}],
    reward(100,50)),
  quest('vale','ecos-pedras','Ecos nas pedras','Observe o marco antigo nas Ruínas do Freixo.',3,
    [{label:'Descubra o Marco das Ruínas do Freixo',count:1,located:'discoveries',site:'ruina-freixo'}],reward(65,25)),
  quest('vale','tesouro-bosque','O tesouro do Bosque','Siga a trilha no Bosque Ocidental e procure o baú oculto perto da margem.',3,
    [{label:'Abra o Baú oculto do Bosque',count:1,located:'chests',site:'bau-ponte'}],reward(75,35)),
  challenge('rei-floresta','ameaca-floresta','A ameaça da floresta'),
  expedition('caverna_ancestrais','segredos-subterraneos','Segredos subterrâneos'),
  hunt('esmeralda','ronda-esmeralda','Ronda Esmeralda','Derrote monstros da Floresta Esmeralda'),
  hunt('pantano','criaturas-pantano','Criaturas do pântano','Derrote monstros do Pântano Sombrio'),
  challenge('cogumelo-venenoso','veneno-gruta','O veneno da gruta'),
  challenge('hidra-pantano','ameaca-hidra','A ameaça da Hidra'),
  expedition('gruta_venenosa','exploracao-venenosa','Exploração venenosa'),
  hunt('deserto','perigos-areia','Perigos da areia','Derrote monstros do deserto'),
  quest('deserto','mapa-antigo','Mapa antigo','Procure o pergaminho caído perto do posto da patrulha e devolva-o ao vigia.',20,
    [item('Encontre o pergaminho antigo',1,'mapa_antigo')],{...reward(320,120),bookLevel:20}),
  challenge('farao-arenito','segredos-farao','Segredos do Faraó'),
  expedition('tumba_farao','tumba-esquecida','A tumba esquecida'),
  hunt('gelo','sobrevivendo-frio','Sobrevivendo ao frio','Derrote criaturas glaciais'),
  quest('gelo','cristais-congelados','Cristais congelados','Reúna cristais glaciais no ponto de coleta ou em batalhas e entregue-os à batedora.',30,
    [{label:'Tenha cristais glaciais para entregar',count:3,material:'region:gelo'}],reward(490,210,[['supply:mana',2]])),
  challenge('dragao-glacial','terror-montanhas','O terror das montanhas'),
  expedition('caverna_glacial','expedicao-glacial','Expedição glacial'),
  hunt('cemiterio','almas-inquietas','Almas inquietas','Derrote mortos-vivos do Cemitério das Almas'),
  quest('cemiterio','amuleto-perdido','O amuleto perdido','Localize o pingente perto do vigia das almas e devolva-o.',30,
    [item('Localize o pingente perdido',1,'pingente_perdido')],reward(470,195,[['supply:health',2]])),
  challenge('rei-mortos','reino-mortos','O reino dos mortos'),
  expedition('cripta_condenados','cripta-proibida','A cripta proibida'),
  hunt('cinza','criaturas-chamas','Criaturas das chamas','Derrote monstros vulcânicos'),
  quest('cinza','vidro-vulcanico','Vidro vulcânico','Entregue duas porções de obsidiana à patrulha.',40,
    [{label:'Tenha obsidiana para entregar',count:2,material:'region:cinza'}],reward(520,235,[['supply:healthLarge',1]])),
  challenge('minotauro-obsidiana','forcas-obsidiana','As forças da obsidiana'),
  challenge('dragao-magma','senhor-magma','O senhor do magma'),
  expedition('fortaleza_magma','fortaleza-chamas','Fortaleza em chamas'),
  hunt('sombras','ronda-sombras','Patrulha do Abismo','Derrote monstros do Reino das Sombras'),
];

const daily=(id:string,name:string,description:string,level:number,objective:Objective,prizes:MissionReward,region:MissionRegion='vale')=>
  quest(region,id,name,description,level,[objective],prizes,'daily');
const dailyMissions:readonly Mission[]=[
  daily('caca','Caçador do Vale','Proteja as trilhas do Vale do Freixo.',1,event('Derrote monstros do Vale',5,'kill',{region:'vale'}),reward(75,40,[['supply:health',1]])),
  daily('patrulha','Patrulha do Vale','Vença três encontros de monstros comuns.',1,event('Vença batalhas comuns no Vale',3,'win',{region:'vale'}),reward(65,35)),
  daily('descanso','Pausa na jornada','Descanse em uma hospedaria.',1,event('Descanse em uma hospedaria',1,'rest'),reward(45,20,[['supply:mana',1]])),
  daily('ronda','Ronda do acampamento','Passe pela hospedaria do Vale.',1,event('Visite a hospedaria do Vale',1,'visitInn',{region:'vale'}),reward(42,20)),
  daily('valente','Inimigo de valor','Encontre um adversário raro ou de elite.',4,event('Derrote um raro ou elite',1,'kill',{rare:true}),reward(95,45)),
  daily('miniboss','Duelo do Freixo','Desafie o Javali Blindado no Vale.',5,event('Derrote o Javali Blindado',1,'challenge',{id:'javali-blindado'}),reward(115,55)),
  daily('caverna','Descida aos Ancestrais','Conclua a masmorra inicial.',6,event('Conclua a Caverna dos Ancestrais',1,'dungeon',{id:'caverna_ancestrais'}),reward(130,60)),
  ...mapRegions.flatMap(region=>{
    const name=missionRegionName(region.id);
    return [
      daily('visita-'+region.id,'Ronda · '+name,'Visite a região durante o período.',region.level,
        event('Visite '+name,1,'visit',{region:region.id}),reward(region.level*8,region.level*3),region.id),
      ...(!isExpansion(region)?[daily('coleta-'+region.id,'Coleta · '+name,'Faça três coletas na região.',region.level,
        event('Colete recursos em '+name,3,'gather',{region:region.id}),reward(region.level*12,region.level*4),region.id)]:[]),
    ];
  }),
];
const definitions=new Map([...permanentMissions,...dailyMissions].map(mission=>[mission.id,mission]));
const dayKey=(now:number)=>new Date(now).toISOString().slice(0,10);
export const nextMissionRenewal=(now:number)=>Math.floor(now/missionBalance.day)*missionBalance.day+missionBalance.day;
const dailyKey=(period:string,id:string)=>period+'/'+id;

export function dailyRotation(p:Player,now:number){
  const period=dayKey(now);
  if(p.missions?.daily?.period===period) return p.missions.daily;
  const eligible=dailyMissions.filter(mission=>p.level>=mission.level);
  const seed=Array.from(p.name+p.class).reduce((hash,char)=>(Math.imul(hash,31)+char.codePointAt(0)!)>>>0,0);
  const first=(seed+Math.floor(now/missionBalance.day))%eligible.length;
  const rotated=[...eligible.slice(first),...eligible.slice(0,first)];
  return {period,ids:rotated.slice(0,missionBalance.dailyCount).map(mission=>mission.id)};
}

export function syncMissionDay(p:Player,now:number){
  const journal=p.missions??={records:{}};
  const next=dailyRotation(p,now);
  if(journal.daily?.period===next.period) return journal;
  for(const [key,record] of Object.entries(journal.records)){
    if(key.includes('/')&&!key.startsWith(next.period+'/')&&record.readyAt===undefined&&record.claimedAt===undefined) delete journal.records[key];
  }
  journal.tracked=journal.tracked?.filter(key=>Boolean(journal.records[key]));
  journal.daily=next;
  return journal;
}

export function missionView(p:Player,key:string,now:number):MissionView|undefined{
  const [period,dailyId]=key.split('/');
  const mission=definitions.get(dailyId??key);
  if(!mission||(mission.category==='daily')!==Boolean(dailyId)||(dailyId&&key!==dailyKey(period,dailyId))) return;
  const record=p.missions?.records[key];
  const rotation=dailyId?dailyRotation(p,now):undefined;
  const current=Boolean(dailyId&&rotation?.period===period&&rotation.ids.includes(dailyId));
  if(dailyId&&!current&&record?.readyAt===undefined&&record?.claimedAt===undefined) return;
  const missing:string[]=[];
  if(p.level<mission.level) missing.push('Alcance o nível '+mission.level+'.');
  if(mission.after&&p.missions?.records[mission.after]?.claimedAt===undefined)
    missing.push('Resgate a recompensa de '+definitions.get(mission.after)!.name+'.');
  const progress=mission.objectives.map((goal,index)=>{
    if(record?.claimedAt!==undefined) return goal.count;
    if(!record) return 0;
    if('weapon' in goal) return Number(p.items.some(gear=>gear.id===p.equipped['Arma principal']&&
      gear.slot==='Arma principal'&&(!gear.class||gear.class===p.class)&&gear.level<=p.level));
    if('item' in goal){
      const gathered=goal.item==='erva_medicinal'?stackQuantity(p,stackDefinition('gather:erva_medicinal')!):0;
      return Math.min(goal.count,(record.items?.[goal.item]??0)+gathered);
    }
    if('located' in goal) return Number(p.exploration?.[goal.located]?.[goal.site]!==undefined);
    if('material' in goal) return Math.min(goal.count,stackQuantity(p,stackDefinition(goal.material)!));
    if('delivery' in goal) return 0;
    return record.progress[index]??0;
  });
  const ready=mission.objectives.every((goal,index)=>'delivery' in goal||progress[index]>=goal.count);
  const state:MissionState=record?.claimedAt!==undefined?'claimed':record?(ready?'ready':progress.some(Boolean)?'active':'accepted'):
    missing.length?'locked':'available';
  return {mission,key,state,record,progress,missing,expires:current?nextMissionRenewal(now):undefined};
}

export function missionsFor(p:Player,now:number){
  const {ids,period}=dailyRotation(p,now);
  const keys=new Set([...permanentMissions.map(mission=>mission.id),...ids.map(id=>dailyKey(period,id)),
    ...Object.keys(p.missions?.records??{})]);
  return [...keys].flatMap(key=>{const view=missionView(p,key,now);return view?[view]:[];});
}

export function missionRewardItems(mission:Mission,role:Player['class']):readonly (readonly [StackId,number])[]{
  const book=mission.reward.bookLevel&&questBook(role,mission.reward.bookLevel);
  return [...(mission.reward.items??[]),...(book?[[book.id,1] as const]:[])];
}

type ObjectArt=QuestItem|'caixa_suprimentos'|'fragmento_cristal';
export type MissionObject={id:string;mission:string;art:ObjectArt;name:string;position:Point};
const offset=(point:Point,x:number,y:number):Point=>({x:point.x+x,y:point.y+y});
export const missionObjects:readonly MissionObject[]=[
  ...[[-3,5],[-1,8],[1,12],[5,14],[1,16]].map(([x,y],i)=>({
    id:'erva-'+i,mission:'ervas-medicinais',art:'erva_medicinal' as const,name:'Erva medicinal',position:enlarged({x,y})})),
  {id:'carta',mission:'mensagem-perdida',art:'carta_selada',name:'Carta selada',position:enlarged({x:4,y:0})},
  {id:'caixa',mission:'arte-ferreiro',art:'caixa_suprimentos',name:'Caixa de suprimentos',position:offset(landmarks.forge,1,0)},
  {id:'mapa',mission:'mapa-antigo',art:'mapa_antigo',name:'Mapa antigo',position:offset(missionNpc('deserto').position,1,1)},
  {id:'cristal',mission:'cristais-congelados',art:'fragmento_cristal',name:'Cristal glacial',position:spot(regionsById.get('gelo')!,'collect')},
  {id:'pingente',mission:'amuleto-perdido',art:'pingente_perdido',name:'Pingente perdido',position:offset(missionNpc('cemiterio').position,1,1)},
];

export function activeMissionObjects(p:Player){
  return missionObjects.filter(object=>{
    const record=p.missions?.records[object.mission];
    if(!record||record.claimedAt!==undefined||record.collected?.includes(object.id)) return false;
    if(object.art==='caixa_suprimentos') return !record.progress[1];
    if(object.art==='fragmento_cristal') return stackQuantity(p,stackDefinition('region:gelo')!)<3;
    return true;
  });
}

export const nearMissionNpc=(p:Player,region:MissionRegion)=>distance(p.pos,missionNpc(region).position)<=1;

const assignments:Readonly<Partial<Record<string,readonly NpcId[]>>>={
  'primeiros-passos':['aldren'],'preparando-campeao':['aldren'],'recuperando-forcas':['aldren'],'arte-ferreiro':['aldren'],
  'ervas-medicinais':['elara'],'ecos-pedras':['aldren'],'tesouro-bosque':['aldren'],'mensagem-perdida':['aldren'],'ameaca-floresta':['aldren'],'segredos-subterraneos':['aldren'],
  'criaturas-pantano':['thoren'],'veneno-gruta':['thoren'],'ameaca-hidra':['thoren','mirella'],'exploracao-venenosa':['mirella'],
  'perigos-areia':['rashan'],'mapa-antigo':['rashan','naima'],'segredos-farao':['naima'],'tumba-esquecida':['naima'],
  'sobrevivendo-frio':['bjorn'],'cristais-congelados':['freya'],'terror-montanhas':['bjorn'],'expedicao-glacial':['bjorn'],
  'almas-inquietas':['morvan'],'amuleto-perdido':['selene'],'reino-mortos':['selene','morvan'],'cripta-proibida':['morvan'],
  'criaturas-chamas':['darius'],'vidro-vulcanico':['darius'],'forcas-obsidiana':['darius'],'senhor-magma':['darius'],'fortaleza-chamas':['lyra'],
};
export const missionIssuers=(id:string)=>assignments[id]??[];
export function nearMissionIssuer(p:Player,mission:Mission){
  return nearMissionNpc(p,mission.region)||missionIssuers(mission.id).some(id=>distance(p.pos,npcDefinition(id).position)<=1);
}
export function storyNpcIndicator(views:MissionView[],id:NpcId){
  const assigned=views.filter(view=>missionIssuers(view.mission.id).includes(id));
  if(assigned.some(view=>view.state==='ready')) return {art:'missao_entrega',label:'Entrega'};
  if(assigned.some(view=>view.state==='available'&&view.mission.category==='main'))
    return {art:'missao_principal',label:'Principal'};
  if(assigned.some(view=>view.state==='available')) return {art:'missao_secundaria',label:'Secundária'};
  if(assigned.some(view=>view.state==='active'||view.state==='accepted')) return {art:'diario_missoes',label:'Em andamento'};
}


export function missionIndicator(p:Player,region:MissionRegion,now:number,views=missionsFor(p,now)){
  const relevant=views.filter(view=>view.mission.region===region);
  const area=region==='vale'?undefined:regionsById.get(region);
  const legacy=region==='vale'?p.quest:p.world?.quests?.[region as RegionId];
  if(relevant.some(view=>view.state==='ready')||(legacy&&!legacy.claimed&&legacy.kills>=(region==='vale'?legacyValeQuest.count:3)))
    return {art:'missao_entrega',label:'Entrega'};
  if(relevant.some(view=>view.state==='available'&&view.mission.category==='main'))
    return {art:'missao_principal',label:'Principal'};
  if(relevant.some(view=>view.state==='available'&&view.mission.category==='side')||
    (!legacy&&(region==='vale'||area&&!isExpansion(area)&&p.level>=area.level)))
    return {art:'missao_secundaria',label:'Secundária'};
  if(relevant.some(view=>view.state==='available'&&view.mission.category==='daily'))
    return {art:'missao_secundaria',label:'Diária',daily:true};
  if(relevant.some(view=>view.state==='active'||view.state==='accepted')) return {art:'diario_missoes',label:'Em andamento'};
}
