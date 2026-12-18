// Offline only. Input is an exported array of characters rows, never a database connection.
import {readFileSync} from 'node:fs';
import {armorCatalog} from '../../shared/armors.js';
import {canSocket,isSocketGem} from '../../shared/enhancements.js';
import {equippedSlot,fitsSlot,isEquipmentSlot,type EquipmentSlot} from '../../shared/equipment.js';
import {type Player,type Item} from '../../shared/game.js';
import {backpackTiers,bagCapacity,bagUsed,equipmentKey,stackDefinition} from '../../shared/inventory.js';
import {worldMapVersion} from '../../shared/map-scale.js';
import {rarityRule} from '../../shared/rarity.js';
import {regions} from '../../shared/regions.js';
import {gearResale,legacyShopGear} from '../../shared/shop.js';

const clothing=new Set<EquipmentSlot>(['Cabeça','Peitoral','Braços','Luvas','Pernas','Botas','Capa']);
type Reference={definition:string;slot:EquipmentSlot;source:string;level:number;rarity:string;job?:string};
const catalog:Reference[]=armorCatalog.map(({gear,source})=>({...gear,source,job:gear.class}));
const known=new Set(catalog.map(row=>row.definition));
const references:Reference[]=[
  ...catalog,
  ...legacyShopGear.filter(({gear})=>clothing.has(gear.slot)&&!known.has(gear.definition))
    .map(({gear})=>({...gear,source:'shopGear'})),
  {definition:'wolf-armor',slot:'Capa',source:'loot',level:3,rarity:'variável'},
  {definition:'goblin-armor',slot:'Peitoral',source:'loot',level:1,rarity:'variável'},
  ...regions.map(({id,level})=>({definition:id+'-armadura',slot:'Peitoral' as const,source:'loot',level,rarity:'variável'})),
];
const mapping=new Map(references.map(row=>[row.definition,row]));
if(mapping.size!==references.length) throw Error('ID repetido no mapa de referência');

export function mappingCsv(){
  const rows=references.map(r=>[r.definition,r.slot,r.job??'*',r.level,r.rarity,r.source,'C1','pendente'].join(','));
  return ['definition,slot,classe,nivel,raridadeBase,fontePrimaria,proposta,aprovacao',...rows.sort()].join('\n')+'\n';
}

type Row={owner:string;revision:number;state:Player|string};
const validId=(s:unknown)=>typeof s==='string'&&s.trim().length>0;
const validNumber=(n:number)=>Number.isSafeInteger(n)&&n>=0;
function inspect({state,revision}:Row,index:number){
  const p:Player=typeof state==='string'?JSON.parse(state):state;
  const bag=p.backpack;
  if(!validNumber(revision)||!Array.isArray(p.items)||!p.equipped||typeof p.equipped!=='object'||
    Array.isArray(p.equipped)||(bag!==undefined&&(!validNumber(bag.tier)||!backpackTiers[bag.tier]||
    !Array.isArray(bag.favorites)||!Array.isArray(bag.recovery)))) throw Error('Estrutura de save incompatível');
  const issues=new Set<string>();
  const seen=new Set<string>();
  const counts=new Map<string,number>();
  const locations={equipado:0,mochila:0,recuperacao:0};
  const candidates=[];
  let protectedCount=0;
  if(p.battle||p.multiplayerMatch||p.dungeon||p.walking) issues.add('atividade-em-curso');
  if(p.world?.mapVersion!==worldMapVersion) issues.add('versao-mapa');
  for(const [slot,id] of Object.entries(p.equipped)){
    const item=p.items.find(i=>i.id===id);
    if(!item||!isEquipmentSlot(slot)||!fitsSlot(item,slot)||equippedSlot(p.equipped,item)!==slot)
      issues.add('vinculo-invalido');
  }
  const entries:{item:Item;recovery:boolean}[]=p.items.map(item=>({item,recovery:false}));
  for(const entry of bag?.recovery??[]){
    if(entry.kind==='equipment') entries.push({item:entry.item,recovery:true});
    else if(entry.kind!=='stack'||!stackDefinition(entry.id)||!validNumber(entry.quantity)||!entry.quantity)
      issues.add('recuperacao-invalida');
  }
  for(const {item,recovery} of entries){
    if(!validId(item.id)||!validId(item.definition)||!isEquipmentSlot(item.slot)) throw Error('Item inválido');
    if(seen.has(item.id)){issues.add('instancia-duplicada');continue;}
    seen.add(item.id);
    const ref=mapping.get(item.definition);
    if(!clothing.has(item.slot)){
      if(ref) issues.add('slot-divergente');
      protectedCount++;
      continue;
    }
    const location=recovery?'recuperacao':equippedSlot(p.equipped,item)?'equipado':'mochila';
    locations[location]++;
    const rarity=rarityRule(item.rarity)?.name??'desconhecida';
    counts.set(rarity,(counts.get(rarity)??0)+1);
    if(!ref) issues.add('sem-mapa');
    else if(ref.slot!==item.slot||ref.job!==item.class||ref.level!==item.level) issues.add('definicao-divergente');
    if(!rarityRule(item.rarity)||!validNumber(item.price)||!validId(item.origin)) issues.add('metadados-invalidos');
    if((item.upgrade!==undefined&&(!validNumber(item.upgrade)||item.upgrade>5))||
      (item.socket!==undefined&&(!canSocket(item)||!isSocketGem(item.socket)))) issues.add('forja-invalida');
    candidates.push({id:item.id,definition:item.definition,location,rarity,
      proposed:ref&&ref.slot===item.slot&&ref.job===item.class&&ref.level===item.level?'C1':null,
      price:item.price,resale:validNumber(item.price)?gearResale(item):null,
      favorite:bag?.favorites.includes(equipmentKey(item))??false,
      acquiredAt:item.acquiredAt??null,origin:item.origin,upgrade:item.upgrade??0,
      forgeBase:item.forgeBase??null,socket:item.socket??null});
  }
  const used=bagUsed(p),capacity=bagCapacity(p);
  if(used>capacity) issues.add('acima-da-capacidade');
  return {row:index+1,revision,used,capacity,full:used>=capacity,protectedCount,
    locations,byRarity:Object.fromEntries(counts),issues:[...issues],candidates};
}

export function audit(rows:Row[]){
  if(!Array.isArray(rows)||!rows.length) throw Error('Exportação vazia ou inválida');
  const owners=new Set<string>();
  const players=rows.map((row,index)=>{
    if(!validId(row.owner)||owners.has(row.owner)) throw Error('Owner ausente ou duplicado');
    owners.add(row.owner);
    return inspect(row,index);
  });
  return {migrationId:'exp03-vestuario-v1',mode:'dry-run',approved:false,writes:0,
    references:mapping.size,players,total:players.reduce((n,p)=>n+p.candidates.length,0)};
}

if(import.meta.main){
  try{
    const args=process.argv.slice(2);
    if(args.length===1&&args[0]==='--mapa') process.stdout.write(mappingCsv());
    else if(args.length===1&&args[0]==='--json'){
      const report=audit(JSON.parse(readFileSync(0,'utf8')));
      console.log(JSON.stringify(report,null,2));
      if(report.players.some(p=>p.issues.length)) process.exitCode=2;
    }else throw Error();
  }catch{
    console.error('Entrada inválida. Use --mapa ou --json com um array de characters via stdin. Nenhuma gravação.');
    process.exitCode=1;
  }
}
