import {spawnPosition} from '../shared/spawn-locations.js';
import {innCost,localInn} from '../shared/services.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {landmarks} from '../shared/adventure.js';
import {forgeLevels,itemName,socketBonuses,socketKeys,socketPrice,upgradeNumbers} from '../shared/enhancements.js';
import {furyCharge,home,itemStats,migrateFury,route,stats,type Player} from '../shared/game.js';
import {bagCapacity,bagUsed} from '../shared/inventory.js';
import {regionalDungeon,regions,spot} from '../shared/regions.js';
import {guardDuration} from '../shared/skills.js';

const act=(p:Player,input:Record<string,unknown>,roll=.5)=>apply(p,input,()=>roll,1000);
const smith=()=>{
  const p=newPlayer('Iara','guerreiro',false);
  const weapon=p.items[0];
  weapon.bonus=30;
  p.pos={x:landmarks.forge.x,y:landmarks.forge.y};
  return {p,weapon};
};

test('Dorian fica em um espaço acessível e os oito PNGs têm 264 pixels e transparência',async()=>{
  assert.ok(route(home,landmarks.forge).length);
  for(const name of ['aprimoramento','bigorna','encaixe_pedra','escudo','estabelecimento_ferreiro','furia','martelo','npc_ferreiro']){
    const png=await readFile(new URL('../client/forge-art/'+name+'.png',import.meta.url));
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.deepEqual([png.readInt32BE(16),png.readInt32BE(20),png[25]],[264,264,6]);
  }
});

test('ferreiro eleva o atributo original de +1 a +5, desconta os custos e preserva IDs',()=>{
  const {p,weapon}=smith();
  p.gold=forgeLevels.reduce((sum,step)=>sum+step.gold,0);
  p.materials={goblin:12};
  p.gems={cristal_aprimoramento:2,cristal_dourado:2,rubi:1};
  weapon.modifiers={4:7};
  const original=stats(p);
  const id=weapon.id;
  for(const [step,plan] of forgeLevels.entries()){
    const gold=p.gold;
    act(p,{action:'forge',id,step});
    assert.equal(p.gold,gold-plan.gold);
    assert.equal(weapon.upgrade,step+1);
    assert.equal(itemName(weapon),weapon.name+' +'+(step+1));
    assert.equal(weapon.id,id);
    assert.equal(weapon.bonus,30);
    assert.equal(stats(p)[2],original[2]+3*(step+1));
    assert.equal(stats(p)[4],original[4]);
    assert.equal(p.equipped['Arma principal'],id);
  }
  assert.equal(p.gold,0);
  assert.equal(p.materials.goblin,0);
  assert.equal(p.gems.cristal_aprimoramento,0);
  assert.equal(p.gems.cristal_dourado,0);
  assert.throws(()=>act(p,{action:'forge',id,step:5}),/máximo/);
  p.gold=socketPrice;
  act(p,{action:'socketGem',id,gem:'rubi'});
  assert.equal(stats(p)[2],original[2]+15+5);
});

test('forja revisa propriedade, contexto, saldo, pilha e nível esperado antes de gastar',()=>{
  const {p,weapon}=smith();
  const action={action:'forge',id:weapon.id,step:0};
  assert.throws(()=>act(p,{...action,id:'alheio'}),/não encontrado/);
  assert.throws(()=>act(p,action),/Ouro insuficiente/);
  p.gold=500;
  assert.throws(()=>act(p,action),/Materiais insuficientes/);
  p.materials={goblin:6};
  p.battle={spawn:0,hp:30,poison:0};
  assert.throws(()=>act(p,action),/Aproxime-se do ferreiro/);
  p.battle=null;
  p.dungeon={stage:2};
  assert.throws(()=>act(p,action),/masmorras/);
  delete p.dungeon;
  const checkpoint=structuredClone(p);
  assert.throws(()=>act(p,{...action,step:1}),/mudou/);
  assert.deepEqual(p,checkpoint);
  act(p,action);
  const upgraded=structuredClone(p);
  assert.throws(()=>act(p,action),/mudou/);
  assert.deepEqual(p,upgraded);
  p.pos={...home};
  assert.throws(()=>act(p,{...action,step:1}),/Aproxime-se/);
});

test('sete pedras aplicam só o atributo próprio e retornam à mochila ao substituir',()=>{
  const {p,weapon}=smith();
  p.gold=socketPrice*socketKeys.length;
  p.gems=Object.fromEntries(socketKeys.map(key=>[key,1]));
  const before=stats(p);
  let previous:typeof socketKeys[number]|undefined;
  for(const gem of socketKeys){
    const action={action:'socketGem',id:weapon.id,gem};
    if(previous) assert.throws(()=>act(p,action),/Confirme/);
    act(p,{...action,confirm:true});
    assert.equal(p.gems[gem],0);
    if(previous) assert.equal(p.gems[previous],1);
    const {stat,bonus}=socketBonuses[gem];
    assert.deepEqual(stats(p),before.map((value,index)=>index===stat?value+bonus:value));
    assert.throws(()=>act(p,{...action,confirm:true}),/já está inserida/);
    previous=gem;
  }
  assert.equal(p.gold,0);
  assert.throws(()=>act(p,{action:'socketGem',id:p.items[1].id,gem:'rubi'}),/não aceita/);
  assert.throws(()=>act(p,{action:'socketGem',id:weapon.id,gem:'cristal_dourado'}),/Pedra inválida/);
});

test('substituição bloqueia perda com a mochila cheia e pode reaproveitar a vaga da última pedra',()=>{
  const {p,weapon}=smith();
  weapon.socket='onix';
  p.hp=stats(p)[0];
  p.gold=100;
  p.gems={rubi:2};
  p.items.push(...Array.from({length:bagCapacity(p)-bagUsed(p)},(_,i)=>({...weapon,id:'legado-'+i})));
  const action={action:'socketGem',id:weapon.id,gem:'rubi',confirm:true};
  const before=structuredClone(p);
  assert.throws(()=>act(p,action),/Libere um espaço/);
  assert.deepEqual(p,before);
  p.gems.rubi=1;
  act(p,action);
  assert.equal(weapon.socket,'rubi');
  assert.equal(p.hp,stats(p)[0]);
  assert.equal(p.gems.onix,1);
  assert.equal(bagUsed(p),bagCapacity(p));
});

test('a peça aprimorada na forja antiga mantém valor e pode avançar com a nova tabela',()=>{
  const {p,weapon}=smith();
  weapon.upgrade=3;
  weapon.bonus=36;
  assert.deepEqual(upgradeNumbers(weapon),{base:30,improvement:6,total:36});
  assert.deepEqual(itemStats(weapon),[[2,36]]);
  p.gold=1000;
  p.gems={cristal_aprimoramento:2};
  act(p,{action:'forge',id:weapon.id,step:3});
  assert.deepEqual(upgradeNumbers(weapon),{base:30,improvement:12,total:42});
  assert.equal(weapon.upgrade,4);
});

test('hospedarias do Vale e de cada região restauram os dois recursos de uma vez e cobram o valor mostrado',()=>{
  for(const target of [localInn,...regions.map(region=>spot(region,'inn'))]){
    const p=newPlayer('Iara','mago',true);
    p.pos={x:target.x+1,y:target.y};
    p.fury=50;
    p.hp=1;
    p.mp=1;
    p.gold=22;
    const cost=innCost(p);
    act(p,{action:'rest'});
    assert.deepEqual([p.hp,p.mp],stats(p).slice(0,2));
    assert.equal(p.gold,22-cost);
    assert.equal(p.fury,50);
    p.dungeon={stage:0};
    assert.throws(()=>act(p,{action:'rest'}),/masmorra/);
    delete p.dungeon;
    p.battle={spawn:0,hp:1,poison:0};
    assert.throws(()=>act(p,{action:'rest'}),/batalha/);
  }
  assert.throws(()=>act(smith().p,{action:'rest'}),/Aproxime-se/);
});

test('Fúria persiste com 50% da vitória ao próximo encontro, entre etapas e após perder ou fugir',()=>{
  const {p}=smith();
  p.pos=spawnPosition(p,0);
  act(p,{action:'fight',spawn:0});
  p.battle!.hp=200;
  act(p,{action:'attack'});
  assert.equal(furyCharge(p),25);
  p.battle!.hp=1;
  act(p,{action:'attack'});
  assert.equal(p.battle,null);
  assert.equal(furyCharge(p),50);
  p.pos=spawnPosition(p,2);
  act(p,{action:'fight',spawn:2});
  assert.equal(furyCharge(p),50);
  act(p,{action:'flee'});
  assert.equal(furyCharge(p),50);
  p.hp=1;
  p.battle={spawn:6,hp:2000,poison:0};
  act(p,{action:'defend'});
  assert.equal(p.battle,null);
  assert.equal(furyCharge(p),50);
  const region=regions[0];
  p.pos=spot(region,'dungeon');
  p.battle={spawn:regionalDungeon(region)[0],hp:1,poison:0};
  p.dungeon={stage:0,region:region.id};
  act(p,{action:'attack'});
  assert.equal(p.dungeon.stage,1);
  assert.equal(furyCharge(p),75);
  act(p,{action:'dungeon'});
  assert.equal(furyCharge(p),75);
});

test('migração de Fúria recupera o valor de um combate antigo e preserva o novo valor',()=>{
  const {p}=smith();
  delete p.fury;
  p.battle={spawn:0,hp:1,poison:0,fury:50};
  migrateFury(p);
  assert.equal(p.fury,50);
  assert.equal(p.battle.fury,undefined);
  p.battle.fury=75;
  migrateFury(p);
  assert.equal(p.fury,50);
  assert.equal(p.battle.fury,undefined);
});

test('Escudo Mágico usa sua mitigação original, recupera a duração ao ser conjurado e expira',()=>{
  const p=newPlayer('Iara','mago',true);
  p.level=25;
  [p.hp,p.mp]=stats(p);
  p.activeSkills=p.learnedSkills=['mago:escudo_magico'];
  p.battle={spawn:6,hp:2000,poison:0};
  const natural=structuredClone(p);
  const hit=act(natural,{action:'defend'}).feedback[0];
  const full=act(p,{action:'skill',skill:5}).feedback[0];
  assert.equal(full.amount,hit.amount);
  assert.equal(p.battle.guard?.turns,guardDuration-1);
  act(p,{action:'skill',skill:5});
  assert.equal(p.battle.guard?.turns,guardDuration-1);
  act(p,{action:'defend'});
  assert.equal(p.battle.guard,undefined);
});
