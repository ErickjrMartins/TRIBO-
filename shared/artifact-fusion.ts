import {artifactCatalog,artifactDefinition} from './artifacts.js';
import {distance,type Item,type Player} from './game.js';
import {bagCapacity,bagUsed,equipmentKey,isFavorite,stackDefinition,stackQuantity,type StackId} from './inventory.js';
import {npcDefinition} from './npcs.js';

export const fusionRecipeVersion=1;
export const fusionNpc='elara';
export const fusionBossRewards={lightLevel:20,runeLevel:35} as const;
export const fusionLight='artifact-material:essencia-luz';
export type FusionCosts={gold:number;runeCoins:number;materials:readonly (readonly [StackId,number])[]};
export type FusionRecipe={
  id:string;kind:'upgrade'|'hybrid';name:string;enabled:boolean;
  ingredients:readonly {definition:string;quantity:number}[];output:string;costs:FusionCosts;
};
export type FusionRequest={requestKey:string;recipe:string;recipeVersion:number;inputs:string[]};
export type FusionReceipt=FusionRequest & {at:number;costs:FusionCosts;output:Item};

const roman=['','I','II','III','IV','V','VI','VII'];
export const artifactGrade=(tier:number)=>roman[tier]||String(tier);
const altarSteps:readonly (FusionCosts & {from:number})[]=[
  {from:1,gold:150,runeCoins:0,materials:[]},
  {from:2,gold:280,runeCoins:0,materials:[]},
  {from:3,gold:520,runeCoins:0,materials:[['gem:cristal_aprimoramento',1]]},
  {from:4,gold:850,runeCoins:1,materials:[[fusionLight,1]]},
  {from:5,gold:1250,runeCoins:3,materials:[[fusionLight,2],['gem:cristal_dourado',1]]},
];
const artifactsByFamily=new Map(artifactCatalog.map(entry=>[entry.family+'-'+entry.gear.artifact.tier,entry]));
const upgrades: FusionRecipe[]=artifactCatalog.flatMap(entry=>{
  const step=altarSteps.find(step=>step.from===entry.gear.artifact.tier);
  if(!step) return [];
  const {from,...costs}=step;
  const next=artifactsByFamily.get(entry.family+'-'+(from+1))!;
  return [{
    id:'elevar-'+entry.family+'-'+(from+1),name:next.label+' '+artifactGrade(from+1),
    kind:'upgrade',enabled:true,ingredients:[{definition:entry.gear.definition,quantity:3}],
    output:next.gear.definition,costs,
  }];
});
const hybrids:readonly FusionRecipe[]=[
  {id:'tesseracto-guardiao',name:'Tesseracto do Guardião',kind:'hybrid',enabled:true,
    ingredients:['rubi-forca-2','gema-vitalidade-2','runa-resistencia-2'].map(key=>({definition:'exp03-artefato-'+key,quantity:1})),
    output:'exp03-artefato-tesseracto-guardiao',costs:{gold:500,runeCoins:0,materials:[]}},
  {id:'orbe-alvorecer',name:'Orbe do Alvorecer',kind:'hybrid',enabled:true,
    ingredients:['gema-inteligencia-3','tiara-lunar-3','orbe-violeta-3'].map(key=>({definition:'exp03-artefato-'+key,quantity:1})),
    output:'exp03-artefato-orbe-alvorecer',costs:{gold:850,runeCoins:1,materials:[[fusionLight,1]]}},
];
export const fusionRecipes:readonly FusionRecipe[]=[...upgrades,...hybrids];
const recipesById=new Map(fusionRecipes.map(recipe=>[recipe.id,recipe]));
export function fusionRecipe(id:string){
  const recipe=recipesById.get(id);
  return recipe?.enabled?recipe:undefined;
}
export function fusionPreview(recipe:FusionRecipe):Item{
  return {...artifactDefinition(recipe.output)!.gear,id:'fusion-preview',origin:'Fusão com Elara'};
}

export function fusionIngredientRestriction(p:Player,item:Item){
  if(!item.artifact||!artifactDefinition(item.definition)) return 'Artefato incompatível.';
  if(Object.values(p.equipped).includes(item.id)) return 'Equipado';
  if(item.fusionLocked||isFavorite(p,equipmentKey(item))) return 'Protegido';
  if(p.level<item.level) return 'Nível '+item.level+' necessário';
  return '';
}

export function fusionRestriction(p:Player,recipe:FusionRecipe,inputs:readonly string[]){
  if(p.battle||p.dungeon||p.multiplayerMatch) return 'Volte à vila antes de fundir artefatos.';
  if(p.walking||distance(p.pos,npcDefinition(fusionNpc).position)>1) return 'Aproxime-se da Alquimista Elara.';
  const requiredLevel=fusionPreview(recipe).level;
  if(p.level<requiredLevel) return 'Alcance o nível '+requiredLevel+' para esta fusão.';

  const total=recipe.ingredients.reduce((sum,line)=>sum+line.quantity,0);
  if(new Set(inputs).size!==inputs.length) return 'Selecione instâncias diferentes.';
  if(total!==inputs.length) return 'Selecione todos os artefatos da receita.';
  const selected:Item[]=[];
  for(const id of inputs){
    const owned=p.items.filter(item=>item.id===id);
    if(owned.length!==1) return 'Artefato indisponível na mochila.';
    const item=owned[0];
    const restriction=fusionIngredientRestriction(p,item);
    if(restriction) return 'Ingrediente indisponível · '+restriction+'.';
    selected.push(item);
  }
  if(recipe.ingredients.some(line=>selected.filter(item=>item.definition===line.definition).length!==line.quantity)){
    return 'Os artefatos selecionados não correspondem à receita.';
  }

  const {gold,runeCoins,materials}=recipe.costs;
  const coins=p.runeCoins??0;
  if(!Number.isSafeInteger(p.gold)||p.gold<gold) return 'Ouro insuficiente.';
  if(!Number.isSafeInteger(coins)||coins<runeCoins) return 'Moedas Rúnicas insuficientes.';
  let releasedStacks=0;
  for(const [id,amount] of materials){
    const stack=stackDefinition(id)!;
    const stock=stackQuantity(p,stack);
    if(!Number.isSafeInteger(stock)||stock<amount) return 'Material insuficiente · '+stack.name+'.';
    if(isFavorite(p,id)) return 'Material protegido · '+stack.name+'.';
    if(stock===amount) releasedStacks++;
  }
  if(bagUsed(p)-selected.length-releasedStacks+1>bagCapacity(p)) return 'Libere espaço na mochila para a fusão.';
  return '';
}
