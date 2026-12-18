import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {newPlayer,loot} from '../server/rules.js';
import {armorCatalog} from '../shared/armors.js';
import {legacyShopGear} from '../shared/shop.js';
import {spawns,type Item} from '../shared/game.js';
import {audit,mappingCsv} from '../tools/expansao03/auditoria.js';

const robe=(id:string):Item=>({...legacyShopGear.find(r=>r.gear.definition==='robe-traveler')!.gear,id,origin:'Loja'});

test('Exp03 · mapa fixado com 95 IDs inclui conjuntos, avulsos e drops gerados pelo servidor',()=>{
  const csv=mappingCsv();
  assert.equal(csv,readFileSync(new URL('../docs/tribo/expansao03/MAPA.csv',import.meta.url),'utf8'));
  const ids=new Set(csv.trim().split('\n').slice(1).map(row=>row.split(',')[0]));
  assert.equal(ids.size,95);
  const expected=new Set(armorCatalog.map(a=>a.gear.definition));
  for(const {gear} of legacyShopGear) if(['Capa','Peitoral','Luvas','Botas','Braços','Cabeça','Pernas'].includes(gear.slot))
    expected.add(gear.definition);
  for(const [index] of spawns.entries()){
    let roll=0;
    const item=loot('guerreiro',index,()=>roll++===0?0:.81);
    if(item?.legacyEquipment) expected.add(item.legacyEquipment.definition);
  }
  assert.deepEqual(ids,expected);
});

test('Exp03 · contagem repetível, por personagem e raridade, inclui a recuperação e preserva mochila cheia',()=>{
  const p=newPlayer('Exemplo','guerreiro',false);
  const plate:Item={...armorCatalog.find(a=>a.gear.definition==='armaduras04-guerreiro-aco-peitoral')!.gear,
    id:'a',origin:'Masmorra',upgrade:3,forgeBase:18,socket:'rubi',acquiredAt:77};
  p.level=20;
  p.items.push(plate,...Array.from({length:39},(_,i)=>robe('r'+i)));
  p.equipped.Peitoral='a';
  p.backpack!.favorites.push('equipment:a');
  p.backpack!.recovery.push({kind:'equipment',item:{...robe('b'),rarity:'Lendário'}},
    {kind:'stack',id:'supply:health',quantity:3});
  const other=newPlayer('Outro','mago',true);
  delete other.backpack;
  other.items.push(robe('a'));
  const rows=[{owner:'local-1',revision:12,state:p},{owner:'local-2',revision:0,state:JSON.stringify(other)}];
  const before=structuredClone(rows);
  const report=audit(rows);
  assert.deepEqual(report,audit(rows));
  assert.deepEqual(rows,before);
  assert.equal(report.writes,0);
  assert.equal(report.approved,false);
  assert.equal(report.total,42);
  const [first,second]=report.players;
  assert.deepEqual(first.issues,[]);
  assert.equal(first.protectedCount,2);
  assert.equal(first.full,true);
  assert.deepEqual(first.locations,{equipado:1,mochila:39,recuperacao:1});
  assert.deepEqual(first.byRarity,{Raro:1,Incomum:39,Lendário:1});
  assert.equal(first.candidates[0].favorite,true);
  assert.equal(first.candidates[0].socket,'rubi');
  assert.equal(first.candidates[0].acquiredAt,77);
  assert.deepEqual(second.byRarity,{Incomum:1});
  assert.equal(second.candidates[0].acquiredAt,null);
  assert.ok(!JSON.stringify(report).includes('local-1'));
});

test('Exp03 · duplicatas, referências quebradas, batalha e IDs desconhecidos bloqueiam a revisão automática',()=>{
  const p=newPlayer('Teste','arqueiro',true);
  p.items.push({...robe('x'),definition:'desconhecida',rarity:'Outra'});
  p.backpack!.recovery.push({kind:'equipment',item:robe('x')});
  p.equipped.Capa='ausente';
  p.multiplayerMatch='partida';
  const row={owner:'local',revision:0,state:p};
  const result=audit([row]).players[0];
  assert.equal(result.candidates.length,1);
  assert.equal(result.candidates[0].proposed,null);
  assert.deepEqual(result.issues,['atividade-em-curso','vinculo-invalido','sem-mapa','metadados-invalidos','instancia-duplicada']);
  assert.throws(()=>audit([row,row]));
  assert.throws(()=>audit([{...row,state:'{'}]));
  assert.throws(()=>audit([]));
});
