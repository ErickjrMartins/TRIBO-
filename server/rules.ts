import { randomUUID } from 'node:crypto';
import {classes, damage, distance, encounter, home, monsters, route, skill, skillUpgradeRequirement, spawns, stats, xpRequired, type Class, type Item, type Player} from '../shared/game.js';

import {dungeonReward,dungeonStages,landmarks,materials,potionPrice,quest,questStatus,rarities,type Reward,type TurnFeedback} from '../shared/adventure.js';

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
  const rarity=rarities;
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
  const result={path:[] as Player['pos'][],events:[] as string[],outcome:'',feedback:[] as TurnFeedback[],reward:undefined as Reward|undefined};
  if(input.action==='move'){
    insist(!p.battle&&!p.dungeon,'Termine o combate ou saia da masmorra primeiro.');
    insist(typeof input.x==='number'&&typeof input.y==='number','Destino inválido.');
    result.path=route(p.pos,{x:input.x,y:input.y});
    insist(result.path.length,'Escolha um destino livre.');
    p.pos=result.path[result.path.length-1];
    return result;
  }
  if(input.action==='acceptQuest'||input.action==='claimQuest'){
    insist(!p.battle&&!p.dungeon&&distance(p.pos,landmarks.ranger)<=1,'Aproxime-se de Lia para falar com ela.');
    if(input.action==='acceptQuest'){
      insist(!p.quest,'Missão já aceita.');
      p.quest={kills:0,claimed:false};
      result.events.push('Missão aceita.');
    }else{
      insist(p.quest&&questStatus(p)==='ready','A missão ainda não está pronta para entrega.');
      p.quest.claimed=true;
      p.gold+=quest.gold;
      p.potions+=quest.potions;
      const levels=gainXp(p,quest.xp);
      result.events.push('Missão concluída. +'+quest.xp+' XP · +'+quest.gold+' ouro · +'+quest.potions+' poções.');
      if(levels) result.events.push('Você chegou ao nível '+p.level+'!');
    }
    return result;
  }
  if(input.action==='leaveDungeon'){
    insist(p.dungeon&&!p.battle,'Nenhuma etapa entre combates.');
    delete p.dungeon;
    result.events.push('Você saiu da cripta.');
    return result;
  }
  if(input.action==='buyPotion'||input.action==='sell'){
    insist(!p.battle&&!p.dungeon&&distance(p.pos,landmarks.merchant)<=1,'Aproxime-se da loja de Bento.');
    if(input.action==='buyPotion'){
      insist(p.gold>=potionPrice,'Ouro insuficiente.');
      p.gold-=potionPrice;
      p.potions++;
      result.events.push('Poção de vida comprada.');
    }else{
      const item=p.items.find(i=>i.id===input.id);
      insist(item&&item.price>0&&p.equipped[item.slot]!==item.id,'O item precisa estar na mochila e ter valor de venda.');
      p.items=p.items.filter(i=>i.id!==item.id);
      p.gold+=item.price;
      result.events.push(item.name+' vendido por '+item.price+' ouro.');
    }
    return result;
  }
  if(input.action==='unequip'){
    insist(!p.battle,'Termine a batalha primeiro.');
    const item=p.items.find(i=>i.id===input.id);
    insist(item&&p.equipped[item.slot]===item.id,'Esse item não está equipado.');
    delete p.equipped[item.slot];
    result.events.push(item.name+' desequipado.');
    return result;
  }
  if(input.action==='rest'){
    insist(!p.battle&&!p.dungeon&&distance(home,p.pos)<=1,'Aproxime-se do acampamento.');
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
    const m=encounter(match.spawn);
    const hit=damage(m.atk,1,a[4],random(),false,guard);
    p.hp=Math.max(0,p.hp-hit);
    result.events.push(m.name+' causou '+hit+' de dano.');
    result.feedback.push({target:'hero',amount:hit,kind:'hit'});
    if(p.hp===0){
      p.pos=p.dungeon?{x:landmarks.dungeon.x,y:landmarks.dungeon.y}:{...home};
      delete p.dungeon;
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
    insist(!p.battle&&!p.dungeon&&distance(p.pos,spawn)<=1&&(p.respawn[id]??0)<=now,'O monstro precisa estar disponível e ao alcance.');
    const m=encounter(id);
    p.battle={spawn:id,hp:m.hp,poison:0};
    if(m.agi>a[6]) enemyTurn();
    return result;
  }
  if(input.action==='dungeon'){
    insist(!p.battle&&distance(p.pos,landmarks.dungeon)<=1,'Aproxime-se da entrada da cripta.');
    p.dungeon??={stage:0};
    const spawn=dungeonStages[p.dungeon.stage];
    const monster=encounter(spawn);
    p.battle={spawn,hp:monster.hp,poison:0};
    if(monster.agi>a[6]) enemyTurn();
    return result;
  }
  if(input.action==='potion'&&!p.battle){
    insist(p.potions>0&&p.hp<a[0],'Nenhuma poção disponível ou HP cheio.');
    p.potions--;
    p.hp=Math.min(a[0],p.hp+40);
    result.events.push('Poção utilizada.');
    return result;
  }
  const battle=p.battle;
  insist(battle,'Nenhuma batalha ativa.');
  const m=encounter(battle.spawn);
  let stun=false;
  switch(input.action){
    case 'flee':
      p.battle=null;
      delete p.dungeon;
      result.outcome='Retirada';
      return result;
    case 'defend': result.events.push('Você assumiu uma posição defensiva.'); break;
    case 'potion':
      insist(p.potions>0 && p.hp<a[0],'Nenhuma poção disponível ou HP cheio.');
      p.potions--;
      const healed=Math.min(a[0]-p.hp,40);
      p.hp+=healed;
      result.feedback.push({target:'hero',amount:healed,kind:'heal'});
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
        result.feedback.push({target:'foe',amount:hit,critical,kind:'hit'});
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
    result.feedback.push({target:'foe',amount:5,kind:'hit'});
  }
  if(battle.hp===0){
    p.battle=null;
    if(!p.dungeon) p.respawn[battle.spawn]=now+8_000;
    const kind=spawns[battle.spawn].kind;
    const stash=p.materials??={};
    stash[kind]=(stash[kind]??0)+1;
    const dungeonStage=p.dungeon?++p.dungeon.stage:undefined;
    const dungeonComplete=dungeonStage===dungeonStages.length;
    if(dungeonComplete) delete p.dungeon;
    const xp=m.xp+(dungeonComplete?dungeonReward.xp:0);
    const gold=m.gold+(dungeonComplete?dungeonReward.gold:0);
    p.gold+=gold;
    const levels=gainXp(p,xp);
    const item=loot(p.class,battle.spawn,random);
    const received=item&&p.items.length<24?item:undefined;
    if(received) p.items.push(received);
    const potions=random()<0.12?1:0;
    p.potions+=potions;
    let questProgress:number|undefined;
    if(p.quest&&!p.quest.claimed&&kind===quest.target&&p.quest.kills<quest.count){
      questProgress=++p.quest.kills;
    }
    result.reward={monster:m.name,xp,gold,material:materials[kind],item:received,potions,levels,questProgress,dungeonStage,dungeonComplete};
    result.outcome='Vitória';
    if(item&&!received) result.events.push('Inventário cheio. Equipamento não recolhido.');
    result.events.push('+'+xp+' XP · +'+gold+' ouro');
    if(levels) result.events.push('Você chegou ao nível '+p.level+'!');

  }else if(stun){
    result.events.push(m.name+' ficou atordoado.');
  }else{
    enemyTurn(input.action==='defend');
  }
  return result;
}
