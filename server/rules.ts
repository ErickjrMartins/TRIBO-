import { randomUUID } from 'node:crypto';
import {classes, damage, distance, home, monsters, route, skill, skillUpgradeRequirement, spawns, stats, xpRequired, type Class, type Item, type Player} from '../shared/game.js';

export function insist(condition:unknown,message:string): asserts condition {
  if(!condition) throw new Error(message);
}

export function newPlayer(name:string,c:Class,female:boolean):Player {
  const weapon:Item={id:randomUUID(),definition:c+'-iniciante',name:classes[c].weapon+' de aprendiz',slot:'Arma principal',level:1,class:c,stat:c==='mago'?3:2,bonus:2,rarity:'Comum',origin:'Inicial',price:0,twoHanded:c==='arqueiro'};
  const items=[weapon];
  const equipped:Player['equipped']={'Arma principal':weapon.id};
  if(c==='guerreiro'){
    const shield:Item={id:randomUUID(),definition:'escudo-inicial',name:'Escudo de madeira',slot:'Mão secundária',class:c,level:1,stat:4,bonus:2,rarity:'Comum',origin:'Inicial',price:0};
    items.push(shield);
    equipped[shield.slot]=shield.id;
  }
  return {name,class:c,female,level:1,xp:0,gold:0,hp:classes[c].base[0],mp:classes[c].base[1],pos:{...home},items,equipped,battle:null,respawn:{},potions:3};
}

export function gainXp(p:Player,amount:number) {
  const previous=p.level;
  p.xp+=amount;
  while(p.level<50 && p.xp>=xpRequired(p.level)){
    p.xp-=xpRequired(p.level++);
  }
  if(p.level===50) p.xp=0;
  if(p.level>previous) [p.hp,p.mp]=stats(p);
  return p.level-previous;
}

export function loot(c:Class,spawn:number,random:()=>number):Item|undefined {
  const source=spawns[spawn].kind;
  if(source!=='guardian'&&random()>=0.15) return;
  const roll=random()*100;
  const rarity=['Comum','Incomum','Raro','Épico','Lendário'];
  const rank=[60,85,95,99,100].findIndex(limit=>roll<limit);
  if(source==='guardian'){
    return {id:randomUUID(),definition:'guardian-weapon-'+c,name:classes[c].weapon+' do Guardião',slot:'Arma principal',class:c,level:10,stat:c==='mago'?3:2,bonus:10+rank,rarity:rarity[rank],origin:monsters[source].name,price:30+5*rank,twoHanded:c==='arqueiro'};
  }
  if(source==='slime'||source==='skeleton'){
    return {id:randomUUID(),definition:source+'-weapon-'+c,name:classes[c].weapon+(source==='slime'?' do Bosque':' das Ruínas'),slot:'Arma principal',class:c,level:source==='slime'?1:8,stat:c==='mago'?3:2,bonus:6+rank,rarity:rarity[rank],origin:monsters[source].name,price:10+5*rank,twoHanded:c==='arqueiro'};
  }
  return {id:randomUUID(),definition:source+'-armor',name:source==='wolf'?'Capa de peles':'Colete do batedor',slot:source==='wolf'?'Capa':'Peitoral',level:source==='wolf'?3:1,stat:4,bonus:4+rank,rarity:rarity[rank],origin:monsters[source].name,price:12+5*rank};
}

export function apply(p:Player,input:Record<string,unknown>,random=Math.random,now=Date.now()) {
  const result={path:[] as Player['pos'][],events:[] as string[],outcome:''};
  if(input.action==='move'){
    insist(!p.battle,'Termine a batalha primeiro.');
    insist(typeof input.x==='number'&&typeof input.y==='number','Destino inválido.');
    result.path=route(p.pos,{x:input.x,y:input.y});
    insist(result.path.length,'Escolha um destino livre.');
    p.pos=result.path[result.path.length-1];
    return result;
  }
  if(input.action==='rest'){
    insist(!p.battle&&distance(home,p.pos)<=1,'Aproxime-se do acampamento.');
    [p.hp,p.mp]=stats(p);
    result.events.push('HP e MP restaurados.');
    return result;
  }
  if(input.action==='equip'){
    insist(!p.battle,'Termine a batalha primeiro.');
    const item=p.items.find(i=>i.id===input.id);
    insist(item&&p.level>=item.level&&(!item.class||item.class===p.class),'Equipamento incompatível.');
    const weapon=p.items.find(i=>i.id===p.equipped['Arma principal']);
    insist(item.slot!=='Mão secundária'||!weapon?.twoHanded,'A arma ocupa as duas mãos.');
    p.equipped[item.slot]=item.id;
    if(item.twoHanded) delete p.equipped['Mão secundária'];
    result.events.push(item.name+' equipado.');
    return result;
  }
  if(input.action==='upgradeSkill'){
    insist(!p.battle,'Termine a batalha primeiro.');
    const index=input.skill;
    insist(typeof index==='number'&&Number.isInteger(index)&&index>=0&&index<3,'Habilidade inválida.');
    const requirement=skillUpgradeRequirement(p,index);
    insist(!requirement,requirement);
    p.skillRanks??=[0,0,0];
    p.skillRanks[index]++;
    result.events.push(classes[p.class].skills[index]+' aprimorada.');
    return result;
  }
  const a=stats(p);
  const enemyTurn=(guard=false)=>{
    const match=p.battle!;
    const m=monsters[spawns[match.spawn].kind];
    const hit=damage(m.atk,1,a[4],random(),false,guard);
    p.hp=Math.max(0,p.hp-hit);
    result.events.push(m.name+' causou '+hit+' de dano.');
    if(p.hp===0){
      p.pos={...home};
      p.hp=Math.ceil(a[0]/2);
      p.mp=Math.ceil(a[1]/2);
      p.battle=null;
      result.outcome='Derrota';
    }
  };
  if(input.action==='fight'){
    const id=input.spawn;
    insist(typeof id==='number'&&Number.isInteger(id)&&spawns[id],'Encontro inválido.');
    const spawn=spawns[id];
    insist(!p.battle&&distance(p.pos,spawn)<=1&&(p.respawn[id]??0)<=now,'O monstro precisa estar disponível e ao alcance.');
    const m=monsters[spawn.kind];
    p.battle={spawn:id,hp:m.hp,poison:0};
    if(m.agi>a[6]) enemyTurn();
    return result;
  }
  const battle=p.battle;
  insist(battle,'Nenhuma batalha ativa.');
  const m=monsters[spawns[battle.spawn].kind];
  let stun=false;
  switch(input.action){
    case 'flee':
      p.battle=null;
      result.outcome='Retirada';
      return result;
    case 'defend': break;
    case 'potion':
      insist(p.potions>0 && p.hp<a[0],'Nenhuma poção disponível ou HP cheio.');
      p.potions--;
      p.hp=Math.min(a[0],p.hp+40);
      result.events.push('Poção utilizada.');
      break;
    case 'attack':
    case 'skill': {
      const useSkill=input.action==='skill';
      const index=input.skill;
      insist(!useSkill || (typeof index==='number'&&Number.isInteger(index)&&index>=0&&index<3),'Habilidade inválida.');
      const s=useSkill?skill(p.class,index as number,p.skillRanks?.[index as number]):{level:1,cost:0,multiplier:1,hits:1,name:'Ataque'};
      insist(p.level>=s.level&&p.mp>=s.cost,'Nível ou mana insuficiente.');
      const shieldSkill=useSkill&&p.class==='guerreiro'&&index===2;
      insist(!shieldSkill||p.equipped['Mão secundária'],'Equipe um escudo.');
      p.mp-=s.cost;
      const magic=p.class==='mago';
      for(let i=0;i<s.hits&&battle.hp>0;i++){
        const factor=random();
        const critical=random()<Math.min(50,a[7])/100;
        const hit=damage(a[magic?3:2],s.multiplier,m[magic?'res':'def'],factor,critical);
        battle.hp=Math.max(0,battle.hp-hit);
        result.events.push(s.name+' causou '+hit+' de dano'+(critical?' crítico.':'.'));
      }
      if(shieldSkill) stun=random()<0.2;
      if(useSkill&&p.class==='arqueiro'&&index===2) battle.poison=3;
      break;
    }
    default: throw new Error('Ação inválida.');
  }
  if(battle.hp>0&&battle.poison>0){
    battle.poison--;
    battle.hp=Math.max(0,battle.hp-5);
    result.events.push('Veneno causou 5 de dano.');
  }
  if(battle.hp===0){
    p.battle=null;
    p.respawn[battle.spawn]=now+8_000;
    p.gold+=m.gold;
    const levels=gainXp(p,m.xp);
    const item=loot(p.class,battle.spawn,random);
    if(item&&p.items.length<24) p.items.push(item);
    if(random()<0.12){
      p.potions++;
      result.events.push('Poção de vida obtida.');
    }
    result.outcome='Vitória';
    result.events.push('+'+m.xp+' XP · +'+m.gold+' ouro');
    if(item) result.events.push(p.items.includes(item)?item.name+' · '+item.rarity:'Inventário cheio. Equipamento não recolhido.');
    if(levels) result.events.push('Você chegou ao nível '+p.level+'!');
  }else if(stun){
    result.events.push(m.name+' ficou atordoado.');
  }else{
    enemyTurn(input.action==='defend');
  }
  return result;
}
