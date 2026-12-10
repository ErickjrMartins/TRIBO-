import {supplies} from '../shared/consumables.js';
import type {Player} from '../shared/game.js';
import {activeSkills} from '../shared/skills.js';
import {classIntroductions,currentTutorialStep,difficultyLesson,difficultyNames,resourceLessons,tutorialGold,tutorialLessons,
  tutorialSteps,tutorialWelcome,type TutorialStep} from '../shared/tutorial.js';

type MakeNode=(tag:string,value:string,style?:string)=>HTMLElement;
type MakeButton=(label:string,run:()=>void,style?:string)=>HTMLButtonElement;
type Command=(action:string,data?:object)=>void;

export const healingPotions=['health','healthMedium','healthLarge'] as const;
const potionLines=()=>healingPotions.map(id=>supplies[id].name+' · '+supplies[id].short);
const rewardLesson='O XP aumenta seu nível. Use o ouro em lojas e aprimoramentos. Os equipamentos e materiais recebidos vão para a mochila.';

export function tutorialUI(root:HTMLElement,text:MakeNode,button:MakeButton,send:Command){
  const panel=text('aside','','tutorial-coach');
  panel.setAttribute('aria-label','Tutorial do TRIBO');
  panel.hidden=true;
  root.append(panel);
  let last='';
  let tucked=false;

  return {
    sync(p?:Player){
      const progress=p?.tutorial;
      const offered=progress?.mode==='offered'&&!p?.battle&&!p?.dungeon;
      const step=currentTutorialStep(progress);
      const skill=p&&activeSkills(p)[0];
      const key=offered?'offered':step==='victory'?step+Boolean(progress?.wonOpeningBattle):step==='skill'?step+skill?.name:step??'';
      document.body.dataset.lesson=step??'';
      if(key===last) return;
      last=key;
      tucked=false;
      panel.hidden=!key;
      panel.replaceChildren();
      if(offered){
        panel.append(text('strong','Sua primeira aventura'),
          text('p',tutorialWelcome),text('div','','tutorial-buttons'));
        panel.lastElementChild!.append(button('Iniciar tutorial',()=>send('tutorialStart')),
          button('Pular tutorial',()=>send('tutorialSkip'),'secondary'));
        return;
      }
      if(!step||!p||!progress) return;
      const {title,tip}=tutorialLessons[step];
      const indicator=text('span',(progress.step+1)+' de '+tutorialSteps.length,'tutorial-progress');
      const head=text('div','','tutorial-head');
      const titleText=text('strong',title);
      titleText.setAttribute('aria-live','polite');
      const collapse=button('−',()=>{
        tucked=!tucked;
        body.hidden=tucked;
        collapse.textContent=tucked?'+':'−';
        collapse.setAttribute('aria-label',tucked?'Expandir dica':'Recolher dica');
        collapse.setAttribute('aria-expanded',String(!tucked));
      },'secondary');
      collapse.setAttribute('aria-label','Recolher dica');
      collapse.setAttribute('aria-expanded','true');
      head.append(titleText,indicator,collapse);
      const body=text('div','','tutorial-body');
      body.append(text('p',tip));
      if(step==='skill'&&skill) body.append(text('p',skill.name+' · '+skill.cost+' MP. Use no seu turno e enquanto houver mana.'));
      if(step==='attributes') body.append(...resourceLessons.map(line=>text('p',line)));
      if(step==='victory'&&progress.wonOpeningBattle) body.append(text('p',rewardLesson));
      if(step==='potion') body.append(...potionLines().map(line=>text('p',line)));
      if(step==='difficulty') body.append(text('p',difficultyNames),text('p',difficultyLesson));
      const commands=text('div','','tutorial-buttons');
      if(step==='attributes'||step==='victory'&&progress.wonOpeningBattle){
        commands.append(button('Entendi',()=>send('tutorialInspect',{step})));
      }
      if(step==='finish') commands.append(button(progress.rewardClaimed?'Concluir':'Concluir · +'+tutorialGold+' ouro',()=>send('tutorialFinish')));
      else commands.append(button('Pular etapa',()=>send('tutorialSkipStep',{step}),'secondary'));
      body.append(commands);
      panel.append(head,body);
    },
  };
}

export function helpTopics(){
  return [
    ['Primeiros passos',tutorialLessons.move.tip,tutorialLessons.npc.tip,tutorialLessons.fight.tip],
    ['Combate',tutorialLessons.attack.tip,rewardLesson,'Defender reduz o dano recebido. Escolha Itens para usar um consumível.'],
    ['Classes',...Object.values(classIntroductions)],
    ['Atributos',...resourceLessons],
    ['Equipamentos',tutorialLessons.bag.tip,tutorialLessons.equip.tip],
    ['Habilidades',tutorialLessons.skill.tip,'Livros compatíveis ensinam habilidades. Selecione as que quer usar na árvore.'],
    ['Poções',tutorialLessons.potion.tip,...potionLines()],
    ['Ferreiro',tutorialLessons.forge.tip],
    ['Hospedaria',tutorialLessons.inn.tip],
    ['Missões',tutorialLessons.mission.tip],
    ['Monstros e chefões',difficultyNames,difficultyLesson,'Elites têm atributos maiores. Chefões anunciam ataques fortes.'],
    ['Masmorras','Siga os objetivos de cada sala, use baús e chaves, administre vida e mana e vença o chefe antes de sair pelo portal.'],
    ['Portais','Derrote o chefão da região anterior para ativar o destino. As estradas permanecem abertas.'],
    ['Multiplayer','Abra Multiplayer para convidar amigos, formar uma equipe ou aceitar um duelo. A campanha pode ser concluída individualmente.'],
    ['Raridades e efeitos','A borda e o nome indicam a raridade. Compare o nível, a classe e os atributos antes de equipar.','O veneno e a queimadura causam dano por turno. A proteção aparece abaixo da mana.'],
    ['Exploração',tutorialLessons.gather.tip,'O menu Descobertas guarda os lugares visitados. Baús únicos podem ser abertos uma vez.'],
  ];
}

export function lessonTarget<T extends HTMLElement>(node:T,lesson:TutorialStep){
  node.dataset.lessonTarget=lesson;
  return node;
}
