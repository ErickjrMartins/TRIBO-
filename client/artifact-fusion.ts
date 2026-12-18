import {artifactDefinition,artifactUtility} from '../shared/artifacts.js';
import {artifactGrade,fusionIngredientRestriction,fusionPreview,fusionRecipes,fusionRecipeVersion,fusionRestriction,
  type FusionCosts,type FusionReceipt,type FusionRecipe,type FusionRequest} from '../shared/artifact-fusion.js';
import {itemStats,type Player} from '../shared/game.js';
import {stackDefinition,stackQuantity} from '../shared/inventory.js';
import {equipmentComparison} from './champion.js';
import {equipmentIcon,fusionIcon,inventoryStackIcon} from './item-icon.js';
import {rarityBadge} from './rarity-badge.js';
import {burst} from './visual-effects.js';

type FusionUI={
  player:()=>Player;
  show:(title:string,content:HTMLElement[])=>void;
  submit:(request:FusionRequest)=>Promise<void>;
  back:()=>void;
};
const amount=(value:number)=>value.toLocaleString('pt-BR',{maximumFractionDigits:2});
const labels=['Vida','Mana','Força física','Poder mágico','Defesa física','Resistência mágica','Agilidade','Crítico','Precisão','Esquiva'];

function element<K extends keyof HTMLElementTagNameMap>(tag:K,label='',style=''){
  const node=document.createElement(tag);
  node.textContent=label;
  node.className=style;
  return node;
}
function button(label:string,run:()=>void,style='secondary'){
  const node=element('button',label,style);
  node.type='button';
  node.onclick=run;
  return node;
}
function priceList(costs:FusionCosts,p?:Player){
  const list=element('ul','','fusion-costs');
  const gold=element('li',amount(costs.gold)+' ouro');
  gold.prepend(fusionIcon('ouro'));
  list.append(gold);
  if(costs.runeCoins){
    const coins=element('li',amount(costs.runeCoins)+' Moedas Rúnicas');
    coins.prepend(fusionIcon('moedas_runicas'));
    list.append(coins);
  }
  for(const [id,count] of costs.materials){
    const stack=stackDefinition(id)!;
    const quantity=p?stackQuantity(p,stack)+' / '+count:String(count);
    const row=element('li',quantity+' · '+stack.name);
    row.prepend(id==='gem:cristal_dourado'?fusionIcon('cristal_dourado'):inventoryStackIcon(stack));
    list.append(row);
  }
  return list;
}

export function openArtifactFusion(ui:FusionUI){
  let tab:'upgrade'|'hybrid'|'history'='upgrade';
  let recipeId='';
  let targetGrade=2;
  const selected=new Set<string>();

  const show=()=>{
    const p=ui.player();
    const tabs=element('div','','fusion-tabs');
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','Seções da fusão');
    for(const [id,title] of [['upgrade','Evolução'],['hybrid','Receitas especiais'],['history','Histórico']] as const){
      const trigger=button(title,()=>{tab=id;recipeId='';selected.clear();show();});
      trigger.setAttribute('aria-pressed',String(id===tab));
      tabs.append(trigger);
    }
    const content=element('section','','fusion-content');
    if(tab==='history'){
      const entries=[...p.fusionHistory??[]].reverse();
      if(!entries.length) content.append(element('p','Você ainda não realizou fusões.'));
      for(const entry of entries){
        const card=element('article','','fusion-history-entry');
        const details=element('div');
        details.append(element('strong',entry.output.name),
          element('small',new Date(entry.at).toLocaleString('pt-BR')),
          priceList(entry.costs));
        card.append(equipmentIcon(entry.output),details);
        content.append(card);
      }
    }else{
      const wallet=element('div','','fusion-wallet');
      for(const [icon,label] of [['ouro',amount(p.gold)+' ouro'],['moedas_runicas',amount(p.runeCoins??0)+' Moedas Rúnicas']] as const){
        const balance=element('span',label);
        balance.prepend(fusionIcon(icon));
        wallet.append(balance);
      }
      const filters=element('div','','fusion-filters');
      if(tab==='upgrade'){
        const grade=element('select');
        grade.setAttribute('aria-label','Grau do resultado');
        const grades=[...new Set(fusionRecipes.filter(recipe=>recipe.enabled&&recipe.kind==='upgrade')
          .map(recipe=>fusionPreview(recipe).artifact!.tier))];
        for(const tier of grades) grade.add(new Option('Grau '+artifactGrade(tier),String(tier),tier===targetGrade,tier===targetGrade));
        grade.onchange=()=>{targetGrade=Number(grade.value);recipeId='';selected.clear();show();};
        filters.append(grade);
      }
      const choices=fusionRecipes.filter(recipe=>recipe.enabled&&recipe.kind===tab&&
        (tab==='hybrid'||fusionPreview(recipe).artifact?.tier===targetGrade));
      const canSupply=(recipe:FusionRecipe)=>recipe.ingredients.every(line=>
        p.items.filter(item=>item.definition===line.definition&&!fusionIngredientRestriction(p,item)).length>=line.quantity);
      const recipe=choices.find(entry=>entry.id===recipeId)??choices.find(canSupply)??choices[0];
      if(!recipe){
        content.append(wallet,filters,element('p','Nenhuma receita disponível nesta seção.'));
        ui.show('Fusão de artefatos',[tabs,content,button('Voltar para Elara',ui.back)]);
        return;
      }
      const selection=element('select');
      selection.setAttribute('aria-label','Receita de artefato');
      for(const entry of choices){
        selection.add(new Option(entry.name,entry.id,entry.id===recipe.id,entry.id===recipe.id));
      }
      selection.onchange=()=>{recipeId=selection.value;selected.clear();show();};
      filters.append(selection);
      content.append(wallet,filters);
      const output=fusionPreview(recipe);
      const columns=element('div','','fusion-columns');
      const inputs=element('section');
      const preview=element('section');
      inputs.append(element('h3','Ingredientes'));
      preview.append(element('h3','Resultado previsto'),equipmentIcon(output),element('strong',recipe.name),
        rarityBadge(output.rarity,true,output.artifact?.rarityId),
        element('p','Nível necessário '+output.level+' · '+output.slot));
      preview.append(...itemStats(output).map(([index,bonus])=>
        element('small','+'+amount(bonus)+(index>=7?' p.p. ':' ')+labels[index],'gain')));
      const utility=artifactUtility(output,p.class);
      if(utility) preview.append(element('small',utility));
      const comparison=element('details');
      comparison.append(element('summary','Comparar com o equipamento em uso'),equipmentComparison(p,output,output.slot));
      preview.append(comparison);
      const reason=element('p','','fusion-restriction');
      reason.setAttribute('role','status');
      const next=button('Revisar fusão',()=>confirm(recipe,[...selected]),'');
      const controls=element('div','','fusion-actions');
      controls.append(reason,next);
      const drawInputs=()=>{
        const all:HTMLElement[]=[];
        for(const ingredient of recipe.ingredients){
          const definition=artifactDefinition(ingredient.definition)!;
          const group=element('fieldset','','fusion-input');
          const options=p.items.filter(item=>item.definition===ingredient.definition);
          const chosen=options.filter(item=>selected.has(item.id)).length;
          group.append(element('legend',definition.gear.name+' · '+artifactGrade(definition.gear.artifact.tier)+' · '+chosen+'/'+ingredient.quantity));
          if(!options.length) group.append(element('small','Nenhuma cópia na mochila.'));
          for(const [index,item] of options.entries()){
            const restricted=fusionIngredientRestriction(p,item);
            const choice=element('input');
            choice.type='checkbox';
            choice.checked=selected.has(item.id);
            choice.disabled=Boolean(restricted)||!choice.checked&&chosen>=ingredient.quantity;
            const row=element('label','', 'fusion-choice');
            row.append(choice,equipmentIcon(item),element('span','Cópia '+(index+1)+(restricted?' · '+restricted:'')));
            choice.onchange=()=>{
              if(choice.checked) selected.add(item.id);
              else selected.delete(item.id);
              for(const [entryIndex,box] of [...group.querySelectorAll('input')].entries()){
                const entry=options[entryIndex];
                box.disabled=Boolean(fusionIngredientRestriction(p,entry))||
                  !box.checked&&options.filter(current=>selected.has(current.id)).length>=ingredient.quantity;
              }
              group.querySelector('legend')!.textContent=definition.gear.name+' · '+artifactGrade(definition.gear.artifact.tier)+
                ' · '+options.filter(current=>selected.has(current.id)).length+'/'+ingredient.quantity;
              updateRestriction();
            };
            group.append(row);
          }
          all.push(group);
        }
        inputs.append(...all,element('h3','Custo da fusão'),priceList(recipe.costs,p));
        updateRestriction();
      };
      function updateRestriction(){
        const blocked=fusionRestriction(p,recipe,[...selected]);
        reason.textContent=blocked||'Sucesso garantido.';
        next.disabled=Boolean(blocked);
      }
      drawInputs();
      columns.append(inputs,preview);
      content.append(columns,controls);
    }
    ui.show('Fusão de artefatos',[tabs,content,button('Voltar para Elara',ui.back)]);
  };

  function confirm(recipe:FusionRecipe,inputs:string[]){
    const p=ui.player();
    const output=fusionPreview(recipe);
    const requestKey=Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
    const request:FusionRequest={requestKey,inputs,recipe:recipe.id,recipeVersion:fusionRecipeVersion};
    const submit=button('Confirmar fusão',()=>{
      submit.disabled=true;
      void ui.submit(request).finally(()=>{submit.disabled=false;});
    },'');
    const consumed=element('ul');
    for(const ingredient of recipe.ingredients){
      consumed.append(element('li',ingredient.quantity+' × '+artifactDefinition(ingredient.definition)!.gear.name));
    }
    ui.show('Confirmar fusão',[equipmentIcon(output),element('strong',recipe.name),
      element('p','Os ingredientes serão consumidos. Você receberá um artefato com sucesso garantido.'),
      consumed,priceList(recipe.costs,p),submit,button('Voltar à seleção',show)]);
  }
  show();
}

export function showFusionReceipt(ui:FusionUI,receipt:FusionReceipt){
  const panel=element('section','','fusion-success');
  panel.setAttribute('role','status');
  const art=element('div','','fusion-success-art');
  art.append(equipmentIcon(receipt.output));
  panel.append(art,element('h3',receipt.output.name),
    rarityBadge(receipt.output.rarity,true,receipt.output.artifact?.rarityId),
    element('p','Artefato entregue na mochila.'));
  ui.show('Fusão concluída',[panel,button('Voltar às receitas',()=>openArtifactFusion(ui))]);
  burst(art,'brilho_lendario');
}
