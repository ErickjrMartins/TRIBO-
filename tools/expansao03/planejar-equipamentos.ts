import {readFileSync} from 'node:fs';
import {planEquipmentCutover} from '../../server/equipment-cutover.js';
import type {Player} from '../../shared/game.js';

try{
  const rows:unknown=JSON.parse(readFileSync(0,'utf8'));
  if(!Array.isArray(rows)) throw Error('Esperado um array de estados de personagem.');
  const summary={characters:rows.length,toMigrate:0,displaced:0,toRecovery:0,blocked:[] as {row:number;reason:string}[]};
  for(const [index,row] of rows.entries()){
    try{
      const state:Player=typeof row.state==='string'?JSON.parse(row.state):row.state;
      const plan=planEquipmentCutover(state);
      if(!plan) continue;
      summary.toMigrate++;
      summary.displaced+=plan.displaced;
      summary.toRecovery+=plan.toRecovery;
    }catch(error){summary.blocked.push({row:index+1,reason:(error as Error).message});}
  }
  console.log(JSON.stringify(summary,null,2));
  if(summary.blocked.length) process.exitCode=2;
}catch(error){
  console.error((error as Error).message);
  process.exitCode=1;
}
