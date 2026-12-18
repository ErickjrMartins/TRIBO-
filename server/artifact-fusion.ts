import {randomUUID} from 'node:crypto';
import {fusionPreview,fusionRecipe,fusionRecipeVersion,fusionRestriction,type FusionReceipt,type FusionRequest} from '../shared/artifact-fusion.js';
import type {Player} from '../shared/game.js';
import {stackDefinition} from '../shared/inventory.js';
import {creditItem,debitStack} from './inventory.js';
import {insist} from './rules.js';

export const fusionEnabled=()=>process.env.TRIBO_ARTIFACT_FUSION!=='0';

export function parseFusionRequest(input:Record<string,unknown>):FusionRequest{
  const {requestKey,recipe,recipeVersion,inputs}=input;
  insist(typeof requestKey==='string'&&/^[a-f0-9]{32}$/.test(requestKey),'Identificador de fusão inválido.');
  insist(typeof recipe==='string'&&recipe.length>0&&recipe.length<=96&&
    typeof recipeVersion==='number'&&Number.isSafeInteger(recipeVersion),'Receita de fusão inválida.');
  insist(Array.isArray(inputs)&&inputs.length>0&&inputs.length<=16&&
    inputs.every(id=>typeof id==='string'&&id.length>0&&id.length<=128),'Seleção de artefatos inválida.');
  return {requestKey,recipe,recipeVersion,inputs:[...inputs].sort()};
}

export function fusionReplay(p:Player,request:FusionRequest){
  const receipt=p.fusionHistory?.find(entry=>entry.requestKey===request.requestKey);
  if(!receipt) return;
  const same=receipt.recipe===request.recipe&&receipt.recipeVersion===request.recipeVersion&&
    receipt.inputs.length===request.inputs.length&&receipt.inputs.every((id,index)=>id===request.inputs[index]);
  return {receipt,same};
}

export function fuseArtifacts(p:Player,request:FusionRequest,now:number):FusionReceipt{
  const previous=fusionReplay(p,request);
  if(previous){
    insist(previous.same,'Identificador já utilizado em outra fusão.');
    return previous.receipt;
  }
  insist(fusionEnabled(),'Fusões temporariamente indisponíveis.');
  const recipe=fusionRecipe(request.recipe);
  insist(recipe&&request.recipeVersion===fusionRecipeVersion,'Receita indisponível. Atualize a tela de fusão.');
  const restriction=fusionRestriction(p,recipe,request.inputs);
  insist(!restriction,restriction);
  const output={...fusionPreview(recipe),id:randomUUID(),acquiredAt:now};
  const receipt={...request,at:now,output,costs:recipe.costs};

  // All changes are written by the existing owner-and-revision CAS in one database row.
  p.items=p.items.filter(item=>!request.inputs.includes(item.id));
  p.gold-=recipe.costs.gold;
  if(recipe.costs.runeCoins) p.runeCoins=(p.runeCoins??0)-recipe.costs.runeCoins;
  for(const [id,quantity] of recipe.costs.materials) debitStack(p,stackDefinition(id)!,quantity);
  creditItem(p,{kind:'equipment',item:output},now);
  (p.fusionHistory??=[]).push(receipt);
  return receipt;
}
