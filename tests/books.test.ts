import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {test} from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {creditItem} from '../server/inventory.js';
import {landmarks} from '../shared/adventure.js';
import {books,bookForSkill,bookSkill} from '../shared/books.js';
import {encounter,spawns,stats,type Class} from '../shared/game.js';
import {bagUsed,stackDefinition,stackQuantity} from '../shared/inventory.js';
import {regions,spot} from '../shared/regions.js';
import {activeSkills,knowsSkill,migrateLearnedSkills,skillsFor} from '../shared/skills.js';

function verifyImages(folder:string,expected:string[]){
  const root=new URL('../client/'+folder+'/',import.meta.url);
  assert.deepEqual(readdirSync(root,{recursive:true,encoding:'utf8'}).filter(name=>name.endsWith('.png')).sort(),[...new Set(expected)].sort());
  for(const src of expected){
    const png=readFileSync(new URL(src,root));
    assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a',src);
    assert.equal(png[25],6,src);
  }
}

test('catálogo registra os 15 livros originais e quatro novos sem alterar os índices antigos',()=>{
  assert.equal(books.length,19);
  assert.equal(new Set(books.map(book=>book.id)).size,19);
  verifyImages('book-art',books.map(book=>book.image));
  const techniques=Object.values(skillsFor).flat();
  assert.equal(techniques.length,28);
  assert.equal(new Set(techniques.map(skill=>skill.id)).size,28);
  verifyImages('skill-art',techniques.map(skill=>skill.icon));
  for(const skills of Object.values(skillsFor)){
    assert.deepEqual(skills.slice(0,8).map(skill=>skill.level),[1,5,10,15,20,25,35,45]);
    assert.ok(skills.slice(0,3).every(skill=>!bookForSkill(skill.id)));
    for(const skill of skills.slice(3)){
      const book=bookForSkill(skill.id)!;
      assert.equal(bookSkill(book),skill);
      assert.equal(stackDefinition(book.id)?.kind,'book');
    }
  }
});

test('consumo valida propriedade, classe, nível, combate e aprendizado duplicado com a mesma pilha',()=>{
  const p=newPlayer('Iara','mago',true);
  const book=bookForSkill(skillsFor.mago[3].id)!;
  const stack=stackDefinition(book.id)!;
  const learn=()=>apply(p,{action:'learnSkill',id:book.id});
  assert.throws(learn,/mochila/);
  const starterSlots=bagUsed(p);
  creditItem(p,{kind:'stack',id:book.id,quantity:2},1);
  creditItem(p,{kind:'stack',id:book.id,quantity:1},2);
  assert.equal(bagUsed(p),starterSlots+1);
  const reserved=structuredClone(p);
  assert.throws(learn,/Nível 15/);
  assert.deepEqual(p,reserved);
  p.level=15;
  p.class='arqueiro';
  assert.throws(learn,/incompatível/);
  p.class='mago';
  p.battle={spawn:0,hp:40,poison:0};
  assert.throws(learn,/batalha/);
  p.battle=null;
  const initial=activeSkills(p).map(skill=>skill.id);
  learn();
  assert.equal(stackQuantity(p,stack),2);
  assert.ok(knowsSkill(p,bookSkill(book)));
  assert.deepEqual(activeSkills(p).map(skill=>skill.id),initial);
  assert.throws(learn,/já aprendeu/);
  assert.equal(stackQuantity(p,stack),2);
  assert.equal(p.skillRanks,undefined);
});

test('mercador vende livros da classe, recompra repetidos e protege favoritos',()=>{
  const p=newPlayer('Lina','arqueiro',true);
  const book=bookForSkill(skillsFor.arqueiro[3].id)!;
  p.pos={...landmarks.merchant};
  p.gold=1000;
  assert.throws(()=>apply(p,{action:'purchase',id:bookForSkill(skillsFor.mago[3].id)!.id}),/classe/);
  assert.throws(()=>apply(p,{action:'purchase',id:bookForSkill(skillsFor.arqueiro[7].id)!.id}),/indisponível/);
  for(let i=0;i<2;i++) apply(p,{action:'purchase',id:book.id});
  p.level=15;
  apply(p,{action:'learnSkill',id:book.id});
  apply(p,{action:'favoriteItem',id:book.id,favorite:true});
  assert.throws(()=>apply(p,{action:'sellBook',id:book.id,quantity:1}),/favorito/);
  apply(p,{action:'favoriteItem',id:book.id,favorite:false});
  apply(p,{action:'sellBook',id:book.id,quantity:1});
  assert.equal(stackQuantity(p,stackDefinition(book.id)!),0);
  assert(book.cost!==undefined&&book.price!==undefined);
  assert.equal(p.gold,1000-2*book.cost+book.price);
});

test('loot e expedição entregam livros da classe, com recuperação para mochila cheia',()=>{
  const p=newPlayer('Lina','arqueiro',true);
  p.level=30;
  p.hp=stats(p)[0];
  const spawn=spawns.findIndex((_,i)=>encounter(i).tier==='common'&&encounter(i).level===16);
  p.battle={spawn,hp:1,poison:0};
  const book=bookForSkill(skillsFor.arqueiro[3].id)!;
  assert.equal(apply(p,{action:'attack'},()=>.01).reward?.book,book.id);
  assert.equal(stackQuantity(p,stackDefinition(book.id)!),1);
  const target=regions.find(region=>region.level===50)!;
  const starter=p.items[0];
  while(bagUsed(p)<40) p.items.push({...starter,id:'bag-'+p.items.length});
  p.pos=spot(target,'quest');
  p.world!.quests={[target.id]:{kills:3,claimed:false}};
  const legendary=bookForSkill(skillsFor.arqueiro[7].id)!;
  const reply=apply(p,{action:'regionClaim'});
  assert.ok(p.backpack?.recovery.some(item=>item.kind==='stack'&&item.id===legendary.id));
  assert.ok(reply.events.some(event=>event.includes(legendary.name)));
  assert.throws(()=>apply(p,{action:'regionClaim'}),/indisponível/);
  p.items.pop();
  apply(p,{action:'claimRecovery',id:legendary.id});
  assert.equal(stackQuantity(p,stackDefinition(legendary.id)!),1);
});

test('limite de quatro, combate restrito à seleção, graus anteriores e migração',()=>{
  const p=newPlayer('Lina','arqueiro',true);
  p.level=50;
  p.hp=stats(p)[0];
  p.mp=stats(p)[1];
  p.skillRanks=[1,0,0,1];
  migrateLearnedSkills(p);
  assert.deepEqual(p.learnedSkills,[skillsFor.arqueiro[3].id]);
  assert.deepEqual(activeSkills(p).map(skill=>skill.index),[0,1,2]);
  const choose=(index:number,active:boolean)=>apply(p,{action:'setActiveSkill',id:skillsFor.arqueiro[index].id,active});
  const book=bookForSkill(skillsFor.arqueiro[5].id)!;
  creditItem(p,{kind:'stack',id:book.id,quantity:1},1);
  apply(p,{action:'learnSkill',id:book.id});
  choose(3,true);
  assert.throws(()=>choose(5,true),/quatro/);
  choose(2,false);
  choose(5,true);
  assert.deepEqual(activeSkills(p).map(skill=>skill.index),[0,1,3,5]);
  p.battle={spawn:6,hp:2000,poison:0};
  assert.throws(()=>choose(3,false),/batalha/);
  assert.throws(()=>apply(p,{action:'skill',skill:2}),/Selecione/);
  const oldMana=p.mp;
  const battle=apply(p,{action:'skill',skill:5},()=>.5);
  assert.equal(battle.feedback.filter(event=>event.target==='foe').length,3);
  assert.equal(oldMana-p.mp,25);
});

test('as habilidades ensinadas executam seus efeitos de combate',()=>{
  for(const role of ['guerreiro','mago','arqueiro'] as const){
    for(const definition of skillsFor[role].slice(3)){
      const p=newPlayer('Rhea',role as Class,false);
      p.level=50;
      const [maxHp,maxMp]=stats(p);
      p.hp=maxHp-100;
      p.mp=maxMp;
      const book=bookForSkill(definition.id)!;
      creditItem(p,{kind:'stack',id:book.id,quantity:1},1);
      apply(p,{action:'learnSkill',id:book.id});
      apply(p,{action:'setActiveSkill',id:definition.id,active:true});
      p.battle={spawn:6,hp:2000,poison:0};
      const turn=apply(p,{action:'skill',skill:definition.index},()=>.1);
      assert.equal(maxMp-p.mp,definition.cost,definition.name);
      assert.equal(turn.feedback.filter(e=>e.target==='foe').length,definition.hits,definition.name);
      const effect=definition.effect?.kind;
      if(effect==='burn'||effect==='bleed'){
        assert.equal(p.battle[effect]?.turns,3);
        assert.ok(apply(p,{action:'defend'},()=>.5).feedback.some(event=>event.effect===effect));
      }
      if(effect==='stun'||effect==='freeze'){
        assert.ok(!turn.feedback.some(event=>event.target==='hero'));
        const next=apply(p,{action:'skill',skill:definition.index},()=>.1);
        assert.ok(next.feedback.some(event=>event.target==='hero'));
      }
      if(effect==='guard') assert.equal(p.battle.guard?.turns,1);
      if(effect==='power') assert.equal(p.battle.power?.turns,3);
      if(effect==='drain') assert.ok(turn.feedback.some(event=>event.kind==='heal'));
    }
  }
});
