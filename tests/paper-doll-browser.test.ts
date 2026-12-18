import {equivalentArtifact} from '../shared/equipment-cutover.js';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {chromium,type Locator,type Page} from 'playwright';
import {armorDefinition} from '../shared/armors.js';
import {stats,walkable,type Player} from '../shared/game.js';
import {cardinal,movement} from '../shared/movement.js';
import {equipmentAppearance} from '../shared/paper-doll.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {tutorialProgress} from '../shared/tutorial.js';
import {weaponDefinition} from '../shared/weapons.js';
import manifest from '../tools/paper-doll/manifest.js';

const url=process.env.TRIBO_PAPER_DOLL_URL;
const database=process.env.TRIBO_PAPER_DOLL_DB;
const captures=process.env.TRIBO_PAPER_DOLL_CAPTURES;
const openBrowser=()=>chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']});
async function capture(page:Page,name:string){
  if(!captures) return;
  await mkdir(captures,{recursive:true});
  await page.screenshot({path:join(captures,name+'.jpg'),quality:90});
}

test('o piloto combina e remove as cinco peças em 243 composições diferentes no Chromium',{skip:!url,timeout:60_000},async()=>{
  const browser=await openBrowser();
  try{
    const page=await browser.newPage({viewport:{width:980,height:760}});
    await page.goto(url+'/tools/paper-doll/');
    await page.locator('#hero[data-ready=true]').waitFor();
    const compositions=await page.evaluate(()=>{
      const canvas=document.querySelector<HTMLCanvasElement>('#hero')!;
      const slots=[...new Set([...document.querySelectorAll<HTMLButtonElement>('[data-slot]')].map(button=>button.dataset.slot!))];
      const options=['none','aco','dragao'];
      const renders=new Set<string>();
      for(let combination=0;combination<3**slots.length;combination++){
        let value=combination;
        for(const [index,slot] of slots.entries()){
          const before=slots.map(key=>document.querySelector<HTMLElement>(`[data-slot="${key}"][aria-pressed="true"]`)?.dataset.visual);
          const visual=options[value%3];
          value=Math.floor(value/3);
          if(before[index]===visual) continue;
          document.querySelector<HTMLButtonElement>(`[data-slot="${slot}"][data-visual="${visual}"]`)!.click();
          const after=slots.map(key=>document.querySelector<HTMLElement>(`[data-slot="${key}"][aria-pressed="true"]`)?.dataset.visual);
          if(after[index]!==visual||before.some((part,i)=>i!==index&&part!==after[i])) throw Error('Slot alterado em conjunto');
        }
        renders.add(canvas.toDataURL());
      }
      return renders.size;
    });
    assert.equal(compositions,243);
    await page.evaluate(slots=>{
      const canvas=document.querySelector<HTMLCanvasElement>('#hero')!;
      const context=canvas.getContext('2d')!;
      const {width,height}=canvas;
      for(const [slot,definition] of Object.entries(slots)){
        for(const visual of ['aco','dragao','none']){
          const before=context.getImageData(0,0,width,height).data;
          document.querySelector<HTMLButtonElement>(`[data-slot="${slot}"][data-visual="${visual}"]`)!.click();
          const after=context.getImageData(0,0,width,height).data;
          for(let offset=0;offset<before.length;offset+=4){
            if(before[offset]===after[offset]&&before[offset+1]===after[offset+1]
              &&before[offset+2]===after[offset+2]&&before[offset+3]===after[offset+3]) continue;
            const pixel=offset/4;
            const x=pixel%width,y=Math.floor(pixel/width);
            if(!definition.pieces.some(({rect:[left,top,w,h]})=>x>=left&&x<left+w&&y>=top&&y<top+h)){
              throw Error(`Pixel alterado fora da peça ${slot} em ${x},${y}`);
            }
          }
        }
      }
    },manifest.slots);
    for(const label of ['Capacete','Luvas','Arma']) await page.getByRole('button',{name:label+' · Dragão'}).click();
    await page.getByRole('button',{name:'Peitoral · Aço'}).click();
    await page.getByRole('button',{name:'Botas · Aço'}).click();
    await capture(page,'piloto-aco-dragao');
  }finally{await browser.close();}
});

const password='teste-paper-doll-tribo';
async function temporaryChampion(page:Page,name:string){
  const email=crypto.randomUUID()+'@example.test';
  const registration=await page.request.post(url+'/api/auth/register',{data:{email,password}});
  assert.ok(registration.ok());
  const {token}=await registration.json();
  const headers={authorization:'Bearer '+token};
  const created=await page.request.post(url+'/api/player',{headers,data:{name,class:'guerreiro',female:false}});
  assert.ok(created.ok());
  const {save}=await created.json() as {save:{revision:number;state:Player}};
  return {email,headers,save};
}

async function appearance(node:Locator){
  assert.equal(await node.getAttribute('data-paper-doll'),'original');
  return JSON.parse((await node.getAttribute('data-paper-doll-equipment'))!);
}

test('ficha, mapa, presença e arena usam o equipamento real do mesmo save',{skip:!url||!database,timeout:110_000},async()=>{
  const browser=await openBrowser();
  try{
    const context=await browser.newContext({viewport:{width:940,height:640},hasTouch:true,isMobile:true});
    const page=await context.newPage();
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    const champion=await temporaryChampion(page,'Ardan');
    const peer=await temporaryChampion(page,'Breno');
    const p=champion.save.state;
    p.level=20;
    p.fury=100;
    [p.hp,p.mp]=stats(p);
    p.tutorial=tutorialProgress('skipped');
    const boss=6;
    const encounter=spawnPosition(p,boss);
    p.pos=cardinal(encounter).find(walkable)!;
    assert.ok(p.pos);
    const steel=['capacete','peitoral','luvas','botas'].map(piece=>armorDefinition('armaduras04-guerreiro-aco-'+piece)!.gear);
    const sword=weaponDefinition('armas03-espada-aco')!.gear;
    const supplied=[...steel,sword].map(gear=>equivalentArtifact({...gear,id:crypto.randomUUID(),origin:'Teste Paper Doll'}));
    p.items.push(...supplied);
    const gloves=supplied.find(item=>item.slot==='Orbe')!;
    const db=new DatabaseSync(database!);
    try{
      const owner=db.prepare('SELECT owner FROM accounts WHERE email=?');
      const update=db.prepare('UPDATE characters SET state=? WHERE owner=?');
      const self=owner.get(champion.email);
      const other=owner.get(peer.email);
      assert.ok(self&&other,'Use apenas o banco SQLite temporário que o servidor deste teste está usando.');
      assert.equal(update.run(JSON.stringify(p),self.owner).changes,1);
      assert.equal(update.run(JSON.stringify({...peer.save.state,pos:p.pos}),other.owner).changes,1);
    }finally{db.close();}
    let revision=champion.save.revision;
    async function action(type:string,data:object){
      const result=await page.request.post(url+'/api/player/action',{headers:champion.headers,data:{action:type,revision,...data}});
      assert.ok(result.ok(),await result.text());
      const {save}=await result.json();
      revision=save.revision;
      return save.state as Player;
    }
    const competing=supplied.slice(0,2);
    const concurrent=await Promise.all(competing.map(piece=>page.request.post(url+'/api/player/action',{
      headers:champion.headers,data:{action:'equip',revision,id:piece.id},
    })));
    assert.deepEqual(concurrent.map(response=>response.status()).sort(),[200,409]);
    const applied=(await concurrent.find(response=>response.ok())!.json()).save as {revision:number;state:Player};
    revision=applied.revision;
    for(const piece of supplied.filter(part=>part!==gloves&&!Object.values(applied.state.equipped).includes(part.id))){
      await action('equip',{id:piece.id});
    }
    await page.goto(url+'/?paper-doll=1');
    await page.getByLabel('E-mail').fill(champion.email);
    await page.getByLabel('Senha').fill(password);
    await page.getByRole('button',{name:'Entrar',exact:true}).tap();
    const map=page.locator('#world');
    await page.locator('#world[aria-busy=false] canvas').waitFor();
    const before=await appearance(map);
    assert.equal(before.Peitoral,undefined);
    assert.equal(before['Arma principal'],sword.definition);
    const dialog=page.getByRole('dialog');
    await page.getByRole('button',{name:'Campeão',exact:true}).tap();
    const sheet=dialog.locator('.paper-doll');
    await sheet.waitFor();
    assert.deepEqual(await appearance(sheet),before);
    const orbs=dialog.getByRole('group',{name:'Espaços de artefatos'});
    const empty=orbs.getByRole('button',{name:'Orbe · Vazio',exact:true});
    const worn=orbs.getByRole('button',{name:'Orbe · '+gloves.name,exact:true});
    await empty.tap();
    await dialog.getByRole('button',{name:gloves.name,exact:true}).tap();
    await dialog.getByRole('button',{name:'Equipar',exact:true}).tap();
    await worn.waitFor();
    const after=before;
    assert.deepEqual(await appearance(sheet),after);
    assert.deepEqual(await appearance(map),after);
    await worn.tap();
    await dialog.getByRole('button',{name:'Desequipar',exact:true}).tap();
    await empty.waitFor();
    assert.deepEqual(await appearance(sheet),before);
    await empty.tap();
    await dialog.getByRole('button',{name:gloves.name,exact:true}).tap();
    await dialog.getByRole('button',{name:'Equipar',exact:true}).tap();
    await worn.waitFor();
    assert.deepEqual(await appearance(sheet),after);
    await capture(page,'jogo-ficha');
    await dialog.getByRole('button',{name:'Fechar',exact:true}).tap();
    await capture(page,'jogo-mapa');

    await map.evaluate(node=>{
      const board=node as HTMLElement;
      const frames=new Map<string,Set<string>>();
      new MutationObserver(()=>{
        const {pose,walkFrame}=board.dataset;
        if(!pose?.startsWith('walk_')||walkFrame===undefined) return;
        if(!frames.has(pose)) frames.set(pose,new Set());
        frames.get(pose)!.add(walkFrame);
        board.setAttribute('data-tested-'+pose, String(frames.get(pose)!.size));
      }).observe(board,{attributeFilter:['data-pose','data-walk-frame']});
    });
    for(const [key,direction] of [['ArrowRight','right'],['ArrowLeft','left'],['ArrowDown','down'],['ArrowUp','up']]){
      await page.keyboard.down(key);
      try{
        await page.locator(`#world[data-tested-walk_${direction}="6"]`).waitFor({timeout:8_000});
      }finally{await page.keyboard.up(key);}
      await page.locator(`#world[data-walking=false][data-pose=idle_${direction}]`).waitFor({timeout:8_000});
      assert.deepEqual(await appearance(map),after);
    }

    const nearby=url+'/api/player/nearby';
    assert.ok((await page.request.get(nearby,{headers:champion.headers})).ok());
    const visible=await page.request.get(nearby,{headers:peer.headers});
    assert.ok(visible.ok());
    const {players}=await visible.json();
    assert.deepEqual(players.find((player:{name:string})=>player.name==='Ardan')?.equipment,after);
    const actual=await page.request.get(url+'/api/player',{headers:champion.headers});
    const saved=await actual.json();
    revision=saved.save.revision;
    assert.deepEqual(equipmentAppearance(saved.save.state),after);
    if(saved.save.state.pos.x!==p.pos.x||saved.save.state.pos.y!==p.pos.y){
      const walked=await action('move',p.pos);
      await page.waitForTimeout((walked.walking?.path.length??0)*movement.tileMs+100);
    }
    await action('fight',{spawn:boss});
    await page.evaluate(()=>sessionStorage.removeItem('tribo.session'));
    await page.reload();
    await page.getByLabel('E-mail').fill(champion.email);
    await page.getByLabel('Senha').fill(password);
    await page.getByRole('button',{name:'Entrar',exact:true}).tap();
    const fighter=page.locator('#battle .hero');
    await fighter.waitFor();
    assert.deepEqual(await appearance(fighter),after);
    const art=fighter.locator('img.fighter-art');
    await art.evaluate(async(img:HTMLImageElement)=>{await img.decode();});
    assert.match(await art.evaluate((img:HTMLImageElement)=>img.currentSrc),/guerreiro-espera/);
    await capture(page,'jogo-combate');
    await page.getByRole('button',{name:'Atacar',exact:true}).tap();
    await page.waitForFunction(()=>document.querySelector('#battle .hero')?.getAttribute('data-animation')==='attack');
    await fighter.locator('img.physical-action-art').waitFor();
    await capture(page,'jogo-ataque');
    await page.waitForFunction(()=>document.querySelector('#battle .hero')?.getAttribute('data-animation')==='battle-idle');
    assert.deepEqual(await appearance(fighter),after);
    const furyResponse=page.waitForResponse(response=>response.url().endsWith('/api/player/action')
      &&response.request().postDataJSON()?.action==='special');
    await page.getByRole('button',{name:/Espada da Justiça · Fúria/}).tap();
    const fury=await (await furyResponse).json();
    assert.ok(fury.result.feedback.length);
    await page.locator('canvas.fury-sequence[data-fury=guerreiro]').waitFor();
    assert.deepEqual(await appearance(fighter),after);
    assert.match(await art.evaluate((img:HTMLImageElement)=>img.currentSrc),/guerreiro-espera/);
    await page.locator('canvas.fury-sequence[data-fury=guerreiro]').waitFor({state:'detached'});
    if(fury.result.outcome==='Vitória'||fury.result.outcome==='Derrota'){
      await page.getByRole('heading',{name:fury.result.outcome,exact:true}).waitFor();
      assert.deepEqual(await appearance(map),after);
    }else{
      await page.waitForFunction(()=>document.querySelector('#battle .hero')?.getAttribute('data-animation')==='battle-idle');
      assert.deepEqual(await appearance(fighter),after);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});
