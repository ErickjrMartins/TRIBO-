import {apply,newPlayer} from '../server/rules.js';
import {armorCatalog} from '../shared/armors.js';
import {encounter,dungeonSpawn,spawns,stats,maxFury,type Class,type Item} from '../shared/game.js';
import {skillsFor} from '../shared/skills.js';
import {weaponCatalog} from '../shared/weapons.js';
import {creatures} from '../shared/creatures.js';

const original=(match:(spawn:typeof spawns[number])=>boolean)=>spawns.findIndex(spawn=>!spawn.inside&&spawn.copyOf===undefined&&match(spawn));
const cases=[
  {name:'Slime',level:7,id:0},{name:'Lobo cinzento',level:7,id:4},
  {name:'Barata Gigante',level:7,id:original(s=>s.creature===creatures.cockroach&&s.level===8)},
  {name:'Crocodilo do Musgo',level:7,id:original(s=>s.regional?.id==='crocodilo_musgo')},
  {name:'Crocodilo do Musgo',level:15,id:original(s=>s.regional?.id==='crocodilo_musgo')},
  {name:'Javali Blindado',level:7,id:original(s=>s.challenge?.id==='javali-blindado')},
  {name:'Rei da Floresta',level:9,id:original(s=>s.challenge?.id==='rei-floresta')},
  {name:'Caverna dos Ancestrais, sala 1',level:7,id:dungeonSpawn({id:'caverna_ancestrais',room:0})},
  {name:'Caverna dos Ancestrais, chefão',level:9,id:dungeonSpawn({id:'caverna_ancestrais',room:2})},
  {name:'Dragão de Magma',level:50,id:original(s=>s.challenge?.id==='dragao-magma')},
  {name:'Fortaleza de Magma, chefão',level:50,id:dungeonSpawn({id:'fortaleza_magma',room:5})},
];

const jobs:Class[]=['guerreiro','arqueiro','mago'];
const profiles=['básico','adequado','aprimorado'] as const;
const tactics=['ataque','habilidades','fúria e críticos'] as const;
function rng(seed:number){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/0x100000000;};
}
export function simulate(test:typeof cases[number],role:Class,profile:typeof profiles[number],tactic:typeof tactics[number]){
  const p=newPlayer('Matriz',role,false);
  p.level=test.level;
  if(profile!=='básico'){
    const weapon=weaponCatalog.filter(w=>w.gear.class===role&&w.gear.slot==='Arma principal'&&w.gear.level<=p.level)
      .sort((a,b)=>b.gear.bonus-a.gear.bonus)[0];
    const gear:[Item['slot'],Omit<Item,'origin'|'id'>][]=[];
    if(weapon) gear.push(['Arma principal',weapon.gear]);
    for(const {gear:armor} of armorCatalog){
      if(armor.class!==role||armor.level>p.level||gear.some(([slot])=>slot===armor.slot)) continue;
      gear.push([armor.slot,armor]);
    }
    for(const [slot,item] of gear){
      const id='matriz-'+slot;
      p.items.push({...item,id,origin:'Matriz',...(profile==='aprimorado'&&item.stat!==undefined?{upgrade:2,forgeBase:item.bonus}:{})});
      p.equipped[slot]=id;
      if(item.twoHanded) delete p.equipped['Mão secundária'];
    }
  }
  if(tactic==='fúria e críticos') p.fury=maxFury;
  [p.hp,p.mp]=stats(p);
  const heroHp=p.hp;
  const enemy=encounter(test.id);
  p.battle={spawn:test.id,hp:enemy.hp,poison:0};
  const random=rng(51+test.level);
  let turn=0, potions=0, outcome='Limite da simulação', playerDamage=0, enemyDamage=0, hits=0, enemyHits=0, attacks=0;
  while(p.battle&&turn<60){
    turn++;
    const usePotion=p.hp<=heroHp*.46&&p.potions>0&&tactic!=='ataque';
    const action=usePotion?{action:'potion'}:tactic==='fúria e críticos'&&p.fury===maxFury?{action:'special'}:
      tactic!=='ataque'&&p.mp>=skillsFor[role][0].cost&&turn%2!==0?{action:'skill',skill:0}:{action:'attack'};
    if(usePotion) potions++;
    const events=apply(p,action,random,Date.UTC(2026,11,7)+turn);
    let landed=false;
    for(const event of events.feedback){
      if(event.kind!=='hit') continue;
      if(event.target==='foe'){
        playerDamage+=event.amount;
        hits++;
        if(!event.effect) landed=true;
      }else{
        enemyDamage+=event.amount;
        enemyHits++;
      }
    }
    if(landed&&!usePotion) attacks++;
    if(events.outcome) outcome=events.outcome;
  }
  return [test.name,role,test.level,enemy.level,profile,tactic,heroHp,enemy.hp,
    (hits?playerDamage/hits:0).toFixed(1),(enemyHits?enemyDamage/enemyHits:0).toFixed(1),turn,attacks,potions,outcome,p.hp,p.mp];
}

const lines=[['Encontro','Classe','Nível campeão','Nível inimigo','Equipamento','Estratégia','HP inicial campeão','HP inicial inimigo',
  'Dano médio campeão','Dano médio inimigo','Turnos','Ações ofensivas efetivas','Poções usadas','Resultado','HP restante','Mana restante']];
for(const test of cases) for(const role of jobs) for(const profile of profiles) for(const tactic of tactics)
  lines.push(simulate(test,role,profile,tactic).map(String));
for(const line of lines) process.stdout.write(line.map(value=>'"'+value.replaceAll('"','""')+'"').join(',')+'\n');
