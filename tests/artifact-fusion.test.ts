import assert from 'node:assert/strict';
import {spawn,type ChildProcess} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {apply,newPlayer} from '../server/rules.js';
import {artifactDefinition} from '../shared/artifacts.js';
import {fusionLight,fusionNpc,fusionPreview,fusionRecipe,fusionRecipes,fusionRecipeVersion,type FusionRecipe} from '../shared/artifact-fusion.js';
import {itemStats,spawns,encounter,type Item,type Player} from '../shared/game.js';
import {bagUsed} from '../shared/inventory.js';
import {npcDefinition} from '../shared/npcs.js';

const key=()=>randomBytes(16).toString('hex');
const baseRecipe=fusionRecipe('elevar-rubi-forca-2')!;
const forgePosition=npcDefinition(fusionNpc).position;
function prepare(p:Player,recipe:FusionRecipe){
  p.pos={...forgePosition};
  p.level=50;
  p.gold=5_000;
  p.runeCoins=8;
  const ingredients=recipe.ingredients.flatMap((line,index)=>
    Array.from({length:line.quantity},(_,copy)=>{
      const gear=artifactDefinition(line.definition)!.gear;
      return {...gear,id:'input-'+index+'-'+copy,origin:'Teste'} satisfies Item;
    }));
  p.items.push(...ingredients);
  return {action:'fuseArtifacts',requestKey:key(),recipe:recipe.id,recipeVersion:fusionRecipeVersion,
    inputs:ingredients.map(item=>item.id)};
}

test('receitas configuradas cobrem cada família de I a VI e dois resultados híbridos',()=>{
  assert.equal(new Set(fusionRecipes.map(recipe=>recipe.id)).size,72);
  assert.equal(fusionRecipes.filter(recipe=>recipe.kind==='hybrid').length,2);
  for(const recipe of fusionRecipes){
    assert.ok(recipe.enabled&&recipe.costs.gold>0);
    const output=fusionPreview(recipe);
    assert.ok(output.level<=50&&(!output.class)&&output.artifact);
    for(const line of recipe.ingredients) assert.ok(artifactDefinition(line.definition));
    if(recipe.kind==='upgrade'){
      const [line]=recipe.ingredients;
      const ingredient=artifactDefinition(line.definition)!.gear;
      assert.equal(line.quantity,3);
      assert.equal(ingredient.artifact.tier+1,output.artifact.tier);
      assert.equal(ingredient.stat,output.stat);
      assert.ok(output.bonus>ingredient.bonus);
      assert.ok(ingredient.artifact.tier>=1&&output.artifact.tier<=6);
    }else assert.equal(itemStats(output).length,3);
  }
});

test('fusão garantida funciona com mochila cheia e a prévia coincide com a instância persistível',()=>{
  const p=newPlayer('Elena','mago',true);
  const request=prepare(p,baseRecipe);
  const starter=p.items[0];
  p.items.push(...Array.from({length:40-bagUsed(p)},(_,index)=>({...starter,id:'reserve-'+index})));
  assert.equal(bagUsed(p),40);
  const initialGold=p.gold;
  const result=apply(p,{...request,price:1,output:'fraude'},()=>.999,100).fusion!;
  assert.equal(bagUsed(p),38);
  assert.deepEqual(result.output,{...fusionPreview(baseRecipe),id:result.output.id,acquiredAt:100});
  assert.deepEqual(p.fusionHistory,[result]);
  assert.equal(p.gold,initialGold-baseRecipe.costs.gold);
  assert.equal(p.runeCoins,8);
  assert.ok(request.inputs.every(id=>!p.items.some(item=>item.id===id)));
  assert.equal(p.equipped['Arma principal'],starter.id);
  assert.equal(apply(p,{...request,inputs:[...request.inputs].reverse()},()=>{throw Error('RNG');},999).fusion!.output.id,result.output.id);
  assert.equal(p.fusionHistory!.length,1);
  assert.equal(p.gold,initialGold-baseRecipe.costs.gold);
});

test('valida proteção, saldo, materiais, posse, nível e entradas no servidor sem perdas parciais',()=>{
  const recipe=fusionRecipe('elevar-rubi-forca-6')!;
  const p=newPlayer('Artur','guerreiro',false);
  const request=prepare(p,recipe);
  p.gems={cristal_dourado:1};
  p.artifactMaterials={'essencia-luz':2};
  const failed=(patch:Partial<Player>,input:object,message:RegExp)=>{
    const player=structuredClone({...p,...patch});
    const before=structuredClone(player);
    assert.throws(()=>apply(player,{...request,...input}),message);
    assert.deepEqual(player.items,before.items);
    assert.equal(player.gold,before.gold);
    assert.equal(player.runeCoins,before.runeCoins);
    assert.deepEqual(player.gems,before.gems);
    assert.deepEqual(player.artifactMaterials,before.artifactMaterials);
    assert.equal(player.fusionHistory,undefined);
  };
  failed({level:45},{},/Alcance o nível 50/);
  failed({pos:{x:0,y:0}},{},/Aproxime-se/);
  failed({gold:0},{},/Ouro insuficiente/);
  failed({runeCoins:2},{},/Moedas Rúnicas insuficientes/);
  failed({artifactMaterials:{'essencia-luz':1}},{},/Essência de Luz/);
  failed({gems:{cristal_dourado:NaN}},{},/Cristal dourado/);
  failed({equipped:{...p.equipped,Pedra:request.inputs[0]}},{},/Equipado/);
  failed({backpack:{...p.backpack!,favorites:['equipment:'+request.inputs[0]]}},{},/Protegido/);
  failed({backpack:{...p.backpack!,favorites:[fusionLight]}},{},/Material protegido/);
  failed({}, {inputs:[request.inputs[0],request.inputs[0],request.inputs[2]]},/instâncias diferentes/);
  failed({}, {inputs:['other-owner',...request.inputs.slice(1)]},/indisponível na mochila/);
  failed({}, {recipe:'desativada'},/Receita indisponível/);
  failed({}, {recipeVersion:99},/Receita indisponível/);
  failed({items:[...p.items,...Array.from({length:10},(_,index)=>({...p.items[0],id:'extra-'+index})),
    ...Array.from({length:40},(_,index)=>({...p.items[0],id:'reserva-'+index}))]}, {},/Libere espaço/);
  apply(p,{action:'protectArtifact',id:request.inputs[0],protect:true});
  assert.throws(()=>apply(p,request),/Protegido/);
  apply(p,{action:'protectArtifact',id:request.inputs[0],protect:false});
  const receipt=apply(p,request).fusion!;
  assert.equal(p.gold,3750);
  assert.equal(p.runeCoins,5);
  assert.equal(p.gems.cristal_dourado,0);
  assert.equal(p.artifactMaterials['essencia-luz'],0);
  assert.deepEqual(receipt.costs,recipe.costs);
});

test('chefões elegíveis entregam moedas e material com a distribuição habilitada',t=>{
  t.mock.method(Date,'now',()=>500_000);
  const boss=spawns.findIndex((_,index)=>encounter(index).name==='Dragão de Magma');
  assert.ok(boss>=0);
  const player=()=>{const p=newPlayer('Artur','guerreiro',false);p.level=50;p.battle={spawn:boss,hp:0,poison:0};return p;};
  const previous=process.env.TRIBO_ARTIFACT_DROP_RATE;
  try{
    process.env.TRIBO_ARTIFACT_DROP_RATE='100';
    const p=player();
    const victory=apply(p,{action:'defend'},()=>.9,500_000,undefined,{settle:true});
    assert.equal(victory.reward?.runeCoins,1);
    assert.equal(victory.reward?.fusionMaterial,fusionLight);
    assert.equal(p.runeCoins,1);
    assert.equal(p.artifactMaterials?.['essencia-luz'],1);
    assert.throws(()=>apply(p,{action:'defend'}));
    assert.equal(p.runeCoins,1);
    process.env.TRIBO_ARTIFACT_DROP_RATE='0';
    assert.equal(apply(player(),{action:'defend'},()=>.9,500_000,undefined,{settle:true}).reward?.runeCoins,undefined);
  }finally{
    if(previous===undefined) delete process.env.TRIBO_ARTIFACT_DROP_RATE;
    else process.env.TRIBO_ARTIFACT_DROP_RATE=previous;
  }
});

test('seis PNGs de fusão têm 264 × 264 e canal alfa',async()=>{
  for(const name of ['rubi_forca_ii','tesseracto_guardiao','essencia_luz','cristal_dourado','ouro','moedas_runicas']){
    const image=await readFile(new URL('../client/artifact-art/'+name+'.png',import.meta.url));
    assert.equal(image.readUInt32BE(16),264);
    assert.equal(image.readUInt32BE(20),264);
    assert.equal(image[25],6);
  }
});

test('API grava consumo, resultado e histórico juntos, inclusive sob repetição, concorrência e falha SQL', {timeout:65_000},async()=>{
  const dir=await mkdtemp(join(tmpdir(),'tribo-fusion-'));
  const file=join(dir,'db.sqlite');
  const reserve=createServer().listen(0,'127.0.0.1');
  await once(reserve,'listening');
  const port=(reserve.address() as {port:number}).port;
  await new Promise<void>(resolve=>reserve.close(()=>resolve()));
  let server:ChildProcess|undefined;
  const start=async(enabled='1')=>{
    server=spawn(process.execPath,['--import','tsx','server/index.ts'],{env:{
      ...process.env,PORT:String(port),TRIBO_HOST:'127.0.0.1',TRIBO_DB:file,TRIBO_ARTIFACT_FUSION:enabled,
      SUPABASE_URL:'',SUPABASE_PUBLIC_KEY:'',DATABASE_URL:'',
    },stdio:['ignore','pipe','inherit']});
    await Promise.race([
      once(server.stdout!,'data'),
      once(server,'exit').then(()=>{throw Error('Servidor do teste não iniciou.');}),
    ]);
  };
  const stop=async()=>{
    if(!server||server.exitCode!==null||server.signalCode!==null) return;
    const stopped=once(server,'exit');
    server.kill();
    await stopped;
  };
  const api=async(path:string,token='',body?:object)=>{
    const response=await fetch('http://127.0.0.1:'+port+'/api'+path,{
      method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,
    });
    return {status:response.status,data:await response.json()};
  };
  const account=async(email:string)=>{
    const registration=await api('/auth/register','',{email,password:'ficticio-local'});
    assert.equal(registration.status,200);
    const token:string=registration.data.token;
    assert.equal((await api('/player',token,{name:'Ayla',class:'arqueiro',female:true})).status,200);
    return token;
  };
  const dbWrite=(operation:(db:DatabaseSync)=>void)=>{
    const db=new DatabaseSync(file);
    try{operation(db);}finally{db.close();}
  };
  try{
    await start();
    const email='fusao-conta@example.test';
    const owner=await account(email);
    const outsider=await account('outra-conta@example.test');
    const recipe=fusionRecipe('orbe-alvorecer')!;
    const initial=(await api('/player',owner)).data.save.state as Player;
    const request=prepare(initial,recipe);
    initial.artifactMaterials={'essencia-luz':3};
    dbWrite(db=>{
      db.prepare('UPDATE characters SET state=? WHERE owner=(SELECT owner FROM accounts WHERE email=?)').run(JSON.stringify(initial),email);
      db.exec(`CREATE TRIGGER simulate_failure BEFORE UPDATE ON characters BEGIN SELECT RAISE(ABORT, 'falha de teste'); END;`);
    });
    const send=(token:string,params:object={})=>api('/player/action',token,{...request,revision:0,...params});
    assert.equal((await send(outsider)).status,400);
    assert.equal((await send(owner)).status,500);
    const unchanged=(await api('/player',owner)).data.save;
    assert.equal(unchanged.revision,0);
    assert.equal(unchanged.state.gold,5_000);
    assert.equal(unchanged.state.runeCoins,8);
    assert.equal(unchanged.state.artifactMaterials['essencia-luz'],3);
    assert.ok(request.inputs.every(id=>unchanged.state.items.some((item:Item)=>item.id===id)));
    assert.equal(unchanged.state.fusionHistory,undefined);
    dbWrite(db=>db.exec('DROP TRIGGER simulate_failure'));

    const [first,replay]=await Promise.all([send(owner),send(owner)]);
    assert.deepEqual([first.status,replay.status],[200,200]);
    assert.deepEqual(first.data.result.fusion,replay.data.result.fusion);
    const receipt=first.data.result.fusion;
    assert.deepEqual(receipt.output,{...fusionPreview(recipe),id:receipt.output.id,acquiredAt:receipt.at});
    assert.equal((await send(owner,{recipe:baseRecipe.id})).status,409);
    const another=(await api('/player',outsider)).data.save.state as Player;
    const second=prepare(another,baseRecipe);
    dbWrite(db=>db.prepare("UPDATE characters SET state=? WHERE owner=(SELECT owner FROM accounts WHERE email='outra-conta@example.test')")
      .run(JSON.stringify(another)));
    const rivals=await Promise.all([
      api('/player/action',outsider,{...second,revision:0}),
      api('/player/action',outsider,{...second,requestKey:key(),revision:0}),
    ]);
    assert.deepEqual(rivals.map(reply=>reply.status).sort(),[200,409]);
    assert.equal((await api('/player',outsider)).data.save.state.gold,4850);
    await stop();
    await start('0');
    assert.equal((await api('/config')).data.artifactFusion,false);
    assert.deepEqual((await send(owner)).data.result.fusion,receipt);
    assert.match((await send(owner,{requestKey:key(),revision:1})).data.error,/temporariamente indisponíveis/);
    const loaded=(await api('/player',owner)).data.save;
    assert.equal(loaded.revision,1);
    assert.equal(loaded.state.gold,4150);
    assert.equal(loaded.state.runeCoins,7);
    assert.equal(loaded.state.artifactMaterials['essencia-luz'],2);
    assert.ok(request.inputs.every(id=>!loaded.state.items.some((item:Item)=>item.id===id)));
    assert.deepEqual(loaded.state.fusionHistory,[receipt]);
    assert.equal(loaded.state.items.filter((item:Item)=>item.id===receipt.output.id).length,1);
  }finally{
    await stop();
    await rm(dir,{recursive:true,force:true});
  }
});
