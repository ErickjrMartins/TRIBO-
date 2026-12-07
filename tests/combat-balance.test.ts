import assert from 'node:assert/strict';
import {test} from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {combatBalance,monsterAttributes} from '../shared/combat-balance.js';
import {damage,dungeonSpawn,encounter,encounterDifficulty,spawns,stats,type Class} from '../shared/game.js';
import {dungeonIds,dungeonInfo} from '../shared/dungeons.js';
import {weaponCatalog} from '../shared/weapons.js';
import {armorCatalog} from '../shared/armors.js';
import {creatures} from '../shared/creatures.js';

const roll=()=>.5;
const roles:Class[]=['guerreiro','arqueiro','mago'];
const idFor=(matcher:(entry:typeof spawns[number])=>boolean)=>spawns.findIndex(entry=>!entry.inside&&matcher(entry));

test('as três classes no nível 7 vencem a Barata Nv. 8 em 4 a 7 ações e o Crocodilo Nv. 15 exige preparo superior',()=>{
  const cockroach=idFor(entry=>entry.creature===creatures.cockroach&&entry.level===8);
  const crocodile=idFor(entry=>entry.regional?.id==='crocodilo_musgo');
  assert.equal(encounter(cockroach).level,8);
  assert.equal(encounter(crocodile).level,15);
  for(const role of roles){
    const p=newPlayer('Matriz',role,false);
    p.level=7;
    const weapon=weaponCatalog.filter(({gear})=>gear.class===role&&gear.level<=7&&gear.slot==='Arma principal')
      .sort((a,b)=>b.gear.bonus-a.gear.bonus)[0].gear;
    p.items.push({...weapon,id:'arma',origin:'Teste'});
    p.equipped['Arma principal']='arma';
    if(weapon.twoHanded) delete p.equipped['Mão secundária'];
    for(const {gear} of armorCatalog){
      if(gear.class!==role||gear.level>7||p.equipped[gear.slot]) continue;
      const id='armadura-'+gear.slot;
      p.items.push({...gear,id,origin:'Teste'});
      p.equipped[gear.slot]=id;
    }
    [p.hp,p.mp]=stats(p);
    const target=encounter(cockroach);
    p.battle={spawn:cockroach,hp:target.hp,poison:0};
    let turns=0;
    let outcome='';
    while(p.battle&&turns<10){
      turns++;
      outcome=apply(p,turns%2?{action:'skill',skill:0}:{action:'attack'},roll).outcome;
    }
    assert.equal(outcome,'Vitória',role);
    assert.ok(turns>=4&&turns<=7,role+' venceu em '+turns);
    const animal=encounter(crocodile);
    assert.equal(encounterDifficulty(p,[animal]),'Perigoso',role);
    [p.hp,p.mp]=stats(p);
    p.fury=0;
    p.battle={spawn:crocodile,hp:animal.hp,poison:0};
    for(let i=0;i<2;i++) apply(p,{action:'skill',skill:0},roll);
    assert.ok(p.battle&&p.battle.hp>animal.hp/2,role);
    assert.ok(p.hp<stats(p)[0]*.77);
  }
});

test('perfis de raridade e masmorra aplicam uma curva por encontro',()=>{
  const h=(level:number)=>monsterAttributes(level,'common');
  const kin=monsterAttributes(15,'elite');
  assert.ok(h(15).hp>2.5*h(7).hp&&h(15).atk>2*h(7).atk);
  assert.ok(Math.abs(kin.hp/h(15).hp-combatBalance.categories.elite[0])<.02);
  for(const id of dungeonIds){
    const info=dungeonInfo(id);
    const first=encounter(dungeonSpawn({id,room:0}));
    const last=encounter(dungeonSpawn({id,room:info.rooms.length-1}));
    assert.ok(first.hp>h(first.level).hp,id);
    assert.ok(last.hp>first.hp,id);
    const expected=last.level<=10?combatBalance.novice.final[0]:combatBalance.dungeon.boss[0];
    assert.ok(Math.abs(last.hp/h(last.level).hp-expected)<.02,id);
    const world=spawns.findIndex(s=>!s.inside&&s.challenge===spawns[dungeonSpawn({id,room:info.rooms.length-1})].challenge);
    assert.ok(last.hp>encounter(world).hp,id);
    assert.ok(damage(18,1,last.def,.5)>0);
  }
});
