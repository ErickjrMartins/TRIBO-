import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,type Page} from 'playwright';
import {battleScale,type PhysicalPose} from '../client/battle-scale.js';
import {encounter,encounterParty,home,route,spawns,stats,walkable,type Class,type Player,type Point} from '../shared/game.js';
import {mapRegions,spot} from '../shared/regions.js';
import {localInn} from '../shared/services.js';
import {skillsFor} from '../shared/skills.js';
import {mapPoint} from './map-pointer.js';

const url=process.env.TRIBO_FINAL_URL;
const database=process.env.TRIBO_FINAL_DB;
const captures=process.env.TRIBO_FINAL_CAPTURES;
const ready='#world[aria-busy=false] canvas';
const browserOptions={executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']};
const names:Class[]=['guerreiro','arqueiro','mago'];

async function capture(page:Page,name:string){
  if(!captures) return;
  await mkdir(captures,{recursive:true});
  await page.screenshot({path:join(captures,name+'.jpg'),type:'jpeg',quality:80});
}

async function player(page:Page):Promise<Player>{
  return page.evaluate(async()=>{
    const token=sessionStorage.getItem('tribo.session');
    return (await(await fetch('/api/player',{headers:{Authorization:'Bearer '+token}})).json()).save.state;
  });
}

function fixture(email:string,change:(p:Player)=>void){
  const db=new DatabaseSync(database!);
  try{
    const row=db.prepare('SELECT characters.owner, characters.state FROM characters JOIN accounts USING(owner) WHERE email=?').get(email)!;
    const player=JSON.parse(String(row.state)) as Player;
    change(player);
    db.prepare('UPDATE characters SET state=?,revision=revision+1 WHERE owner=?').run(JSON.stringify(player),row.owner);
  }finally{db.close();}
}

function action(page:Page,operation:string){
  return page.waitForResponse(reply=>reply.url().endsWith('/api/player/action')&&
    reply.request().postDataJSON().action===operation,{timeout:9000});
}

test('o zoom distante passa do Vale para três regiões e depois para o mundo',{skip:!url,timeout:45_000},async()=>{
  const browser=await chromium.launch(browserOptions);
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const email=crypto.randomUUID()+'@localhost.test';
    const auth=await page.request.post(url+'/api/auth/register',{data:{email,password:'Teste-mapa-ampliado'}});
    assert.ok(auth.ok());
    const {token}=await auth.json();
    const headers={Authorization:'Bearer '+token};
    assert.ok((await page.request.post(url+'/api/player',{headers,data:{name:'Nara',class:'guerreiro',female:true}})).ok());
    assert.ok((await page.request.post(url+'/api/player/action',{headers,data:{revision:0,action:'tutorialSkip'}})).ok());
    await page.addInitScript(session=>sessionStorage.setItem('tribo.session',session),token);
    await page.goto(url!);
    const canvas=page.locator(ready);
    await canvas.waitFor();
    const origin=(await player(page)).pos;
    await capture(page,'vale-com-grama-e-loja');
    await page.getByRole('button',{name:'Ver região inteira'}).click();
    assert.equal(await canvas.getAttribute('aria-label'),'Mapa com Vale do Freixo');
    await page.getByRole('button',{name:'Afastar mapa'}).click();
    const nearby=(await canvas.getAttribute('aria-label'))!.replace('Mapa com ','').split(', ');
    assert.equal(nearby.length,3);
    assert.ok(nearby.includes('Vale do Freixo'));
    await capture(page,'tres-regioes');
    await page.setViewportSize({width:844,height:390});
    await page.getByRole('button',{name:'Afastar mapa'}).click();
    const world=(await canvas.getAttribute('aria-label'))!.replace('Mapa com ','').split(', ');
    assert.equal(world.length,8);
    assert.ok(nearby.every(region=>world.includes(region)));
    assert.equal(await page.locator('#screen').isVisible(),false);
    await capture(page,'mapa-mundi');
    await page.getByRole('button',{name:'Aproximar mapa'}).click();
    assert.equal((await canvas.getAttribute('aria-label'))!.split(', ').length,1);
    await page.getByRole('button',{name:'Centralizar no personagem'}).click();
    assert.equal(await canvas.getAttribute('aria-label'),null);
    assert.equal(await page.locator('#screen').isVisible(),true);
    assert.deepEqual((await player(page)).pos,origin);
  }finally{await browser.close();}
});

test('campeão e inimigo conservam a escala entre o duelo e um grupo de três',{skip:!url||!database,timeout:65_000},async()=>{
  const browser=await chromium.launch(browserOptions);
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const email=crypto.randomUUID()+'@localhost.test';
    const auth=await page.request.post(url+'/api/auth/register',{data:{email,password:'Escala-formacao-tribo'}});
    assert.ok(auth.ok());
    const {token}=await auth.json();
    const headers={Authorization:'Bearer '+token};
    assert.ok((await page.request.post(url+'/api/player',{headers,data:{name:'Ayla',class:'arqueiro',female:true}})).ok());
    await page.addInitScript(session=>sessionStorage.setItem('tribo.session',session),token);
    const spawn=spawns.findIndex(enemy=>!enemy.region&&enemy.groupSize===4);
    const opponents=encounterParty(spawn).slice(0,3).map(id=>({spawn:id,hp:encounter(id).hp,poison:0}));
    const [leader,...companions]=opponents;
    const spriteSize=(selector:string)=>page.locator(selector).evaluate(async (image:HTMLImageElement)=>{
      await image.decode();
      const width=image.clientWidth,height=image.clientHeight;
      return Math.min(height,width*image.naturalHeight/image.naturalWidth);
    });
    for(const [width,height] of [[1280,720],[800,360],[390,844]]){
      await page.setViewportSize({width,height});
      fixture(email,p=>{p.battle=leader;});
      await page.goto(url!);
      const single=[await spriteSize('.hero .fighter-art'),await spriteSize('.foe .fighter-art')];
      fixture(email,p=>{p.battle={...leader,companions};});
      await page.reload();
      const group=[await spriteSize('.hero .fighter-art'),await spriteSize('.foe .fighter-art >> nth=0')];
      for(const [index,size] of group.entries()) assert.ok(Math.abs(size-single[index])<1,
        width+'×'+height+' '+JSON.stringify({single,group}));
      const buttons=await page.locator('.battle-actions').boundingBox();
      const targets=await page.locator('.foe-stack').boundingBox();
      assert.ok(buttons&&targets&&targets.y+targets.height<buttons.y,width+'×'+height+' '+JSON.stringify({buttons,targets}));
    }
  }finally{await browser.close();}
});

test('conta nova, WASD e setas, cancelamento, janelas, clique, pouso nas oito hospedarias e sessão', {skip:!url||!database,timeout:190_000},async()=>{
  const browser=await chromium.launch(browserOptions);
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    page.setDefaultTimeout(10_000);
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    const email=crypto.randomUUID()+'@localhost.test';
    const password='Auditoria-final-22';
    await page.goto(url!);
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Senha').fill(password);
    await page.getByRole('button',{name:'Criar conta'}).click();
    await page.getByLabel('Nome do personagem').fill('Nara');
    await page.getByRole('button',{name:/^Guerreira /}).click();
    await page.getByRole('button',{name:'Entrar no mapa'}).click();
    await page.getByRole('button',{name:'Pular tutorial',exact:true}).click();
    await page.locator(ready).waitFor();
    const board=page.locator('#world');
    const first=action(page,'moveDirection');
    await page.keyboard.down('KeyD');
    assert.ok((await first).ok());
    await page.locator('#world[data-pose=walk_right]').waitFor();
    const idleTransitions=await board.evaluateHandle(element=>{
      const result={count:0};
      new MutationObserver(()=>{
        if(element.getAttribute('data-pose')==='idle_right') result.count++;
      }).observe(element,{attributes:true,attributeFilter:['data-pose']});
      return result;
    });
    await page.waitForTimeout(1120);
    assert.ok((await player(page)).pos.x>=home.x+5);
    assert.equal((await idleTransitions.jsonValue()).count,0);
    await idleTransitions.dispose();
    const stop=action(page,'stopWalk');
    await page.keyboard.up('KeyD');
    assert.ok((await stop).ok());
    await page.locator('#world[data-pose=idle_right]').waitFor();
    const stopped=(await player(page)).pos;
    assert.ok(stopped.x>home.x);
    await page.waitForTimeout(410);
    assert.deepEqual((await player(page)).pos,stopped);

    const aimed={x:stopped.x+5,y:stopped.y};
    const clicked=action(page,'move');
    await page.mouse.click(...await mapPoint(page,(aimed.x-stopped.x)*32,0));
    assert.ok((await clicked).ok());
    const turn=action(page,'moveDirection');
    await page.keyboard.down('ArrowLeft');
    assert.ok((await turn).ok());
    await page.locator('#world[data-pose=walk_left]').waitFor();
    await page.keyboard.up('ArrowLeft');
    await page.locator('#world[data-pose=idle_left]').waitFor();

    const menu=page.getByRole('button',{name:'Menu',exact:true});
    const dialog=page.getByRole('dialog');
    await menu.click();
    await dialog.getByRole('button',{name:'Multiplayer',exact:true}).click();
    await dialog.getByRole('button',{name:'Chat',exact:true}).click();
    await dialog.getByRole('button',{name:'Regional',exact:true}).click();
    const chat=dialog.getByRole('textbox',{name:'Mensagem'});
    await chat.pressSequentially('wasd');
    const input=await chat.inputValue();
    assert.equal(input,'wasd');
    assert.equal(await board.getAttribute('data-walking'),'false');
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    const positionBeforeOffline=(await player(page)).pos;
    await page.context().setOffline(true);
    await page.getByText('Conexão perdida. O jogo tentará sincronizar quando a rede voltar.',{exact:true}).waitFor();
    await page.context().setOffline(false);
    await page.getByText('Conexão restabelecida. Progresso sincronizado.',{exact:true}).waitFor();
    assert.deepEqual((await player(page)).pos,positionBeforeOffline);

    await menu.click();
    await dialog.getByRole('button',{name:'Mapa-múndi',exact:true}).click();
    await dialog.getByRole('button',{name:'Ver todas as regiões',exact:true}).click();
    await page.getByRole('button',{name:'Centralizar no personagem'}).click();
    await page.getByRole('button',{name:'Aproximar mapa'}).click();
    await capture(page,'vila-zoom-proximo');
    await page.getByRole('button',{name:'Ver região inteira'}).click();
    await capture(page,'vale-zoom-distante');

    for(const [name,position] of [['Vale do Freixo',localInn],...mapRegions.map(region=>[region.name,spot(region,'inn')] as const)] as const){
      const from=[{x:position.x,y:position.y+4},{x:position.x,y:position.y+3},{x:position.x+1,y:position.y+4}]
        .find(candidate=>walkable(candidate)&&route(candidate,position).length>1)!;
      assert.ok(from,name);
      fixture(email,p=>{p.pos=from;p.hp=1;p.mp=1;p.gold=500;delete p.walking;});
      await page.reload();
      await page.locator(ready).waitFor();
      await page.getByRole('button',{name:'Centralizar no personagem'}).click();
      if(name==='Vale do Freixo'){
        await page.getByRole('button',{name:'Afastar mapa'}).click();
        await capture(page,'hospedaria-freixo');
        await page.getByRole('button',{name:'Aproximar mapa'}).click();
      }
      const click=action(page,'move');
      await page.mouse.click(...await mapPoint(page,(position.x-from.x)*32,(position.y-from.y)*32-78));
      assert.ok((await click).ok(),name);
      await dialog.getByRole('heading',{name:'Hospedaria · '+name,exact:true}).waitFor();
      assert.deepEqual((await player(page)).pos,position,name);
      const rest=action(page,'rest');
      await dialog.getByRole('button',{name:'Descansar',exact:true}).click();
      assert.ok((await rest).ok());
      const saved=(await (await rest).json()).save.state as Player;
      assert.deepEqual([saved.hp,saved.mp],stats(saved).slice(0,2),name);
      await dialog.getByRole('button',{name:'Fechar',exact:true}).click();
    }
    const before=await player(page);
    await menu.click();
    await dialog.getByRole('button',{name:'Sair',exact:true}).click();
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Senha').fill(password);
    await page.getByRole('button',{name:'Entrar',exact:true}).click();
    await page.locator(ready).waitFor();
    const resumed=await player(page);
    assert.deepEqual([resumed.pos,resumed.items,resumed.gold,resumed.hp,resumed.mp],
      [before.pos,before.items,before.gold,before.hp,before.mp]);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('escala e apoio dos seis campeões durante ataque e habilidade', {skip:!url||!database,timeout:180_000},async()=>{
  const browser=await chromium.launch(browserOptions);
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const email=crypto.randomUUID()+'@localhost.test';
    const auth=await page.request.post(url+'/api/auth/register',{data:{email,password:'Teste-escala-22'}});
    assert.ok(auth.ok());
    const {token}=await auth.json();
    const headers={Authorization:'Bearer '+token};
    assert.ok((await page.request.post(url+'/api/player',{headers,data:{name:'Nara',class:'guerreiro',female:true}})).ok());
    assert.ok((await page.request.post(url+'/api/player/action',{headers,data:{revision:0,action:'tutorialSkip'}})).ok());
    await page.addInitScript(session=>sessionStorage.setItem('tribo.session',session),token);
    const spawn=spawns.findIndex(enemy=>enemy.regional?.id==='crocodilo_musgo');
    const arena=page.getByRole('main',{name:'Batalha'});
    for(const role of names) for(const female of [false,true]){
      fixture(email,p=>{p.class=role;p.female=female;p.level=13;p.fury=0;p.learnedSkills=[skillsFor[role][0].id];
        p.activeSkills=p.learnedSkills;p.battle={spawn,hp:encounter(spawn).hp,poison:0};[p.hp,p.mp]=stats(p);});
      await page.goto(url!);
      const stance=arena.locator('.hero .fighter-art');
      await stance.evaluate((image:HTMLImageElement)=>image.decode());
      const assets=battleScale({class:role,female});
      const reference=await stance.evaluate((image:HTMLImageElement)=>{
        const rect=image.getBoundingClientRect();
        return {height:Math.min(rect.height,rect.width*image.naturalHeight/image.naturalWidth),feet:rect.bottom};
      });
      assert.ok(reference.height>=80,role);
      if(role==='guerreiro'&&female) await capture(page,'guerreira-espera');
      for(const operation of ['attack','skill']){
        const stage=await arena.locator('.battle-stage').elementHandle();
        const command=operation==='attack'?arena.getByRole('button',{name:'Atacar',exact:true}):arena.locator('.battle-actions button').first();
        if(role!=='mago'){
          const [strike]=await Promise.all([page.waitForFunction(()=>{
            const image=document.querySelector<HTMLImageElement>('#battle .hero .physical-action-art[data-pose="golpe"]');
            if(!image) return;
            const box=image.getBoundingClientRect();
            if(box.height) return {height:box.height,feet:box.bottom,pose:image.dataset.pose};
          }),command.click()]);
          const body=(await strike.jsonValue())!;
          await strike.dispose();
          const frame=assets.physical![body.pose as PhysicalPose];
          const planted=body.feet-(264-frame.baseline)*body.height/264;
          assert.ok(Math.abs(planted-reference.feet)<2,role+' apoio dos pés: '+planted+' contra '+reference.feet);
          assert.ok(Math.abs(body.height*frame.length/264-reference.height*assets.idle.length/assets.idle.height)<2,role+' escala');
          if(role==='guerreiro'&&female&&operation==='attack') await capture(page,'guerreira-ataque');
        }else{
          await command.click();
          const motion=await stance.boundingBox();
          assert.ok(motion&&Math.abs(motion.height-reference.height)<8);
        }
        await stage!.waitForElementState('hidden');
        await arena.locator('.hero[data-animation="battle-idle"]').waitFor();
      }
    }
  }finally{await browser.close();}
});

test('mapa, mochila, chat e arena em resoluções de PC, tablet e Android emulado',{skip:!url||!database,timeout:125_000},async()=>{
  const browser=await chromium.launch(browserOptions);
  try{
    const email=crypto.randomUUID()+'@localhost.test';
    const desktop=await browser.newPage({viewport:{width:1280,height:720}});
    const auth=await desktop.request.post(url+'/api/auth/register',{data:{email,password:'Tela-tribo-22'}});
    assert.ok(auth.ok());
    const {token}=await auth.json();
    const headers={Authorization:'Bearer '+token};
    assert.ok((await desktop.request.post(url+'/api/player',{headers,data:{name:'Ayla',class:'mago',female:true}})).ok());
    assert.ok((await desktop.request.post(url+'/api/player/action',{headers,data:{revision:0,action:'tutorialSkip'}})).ok());
    const mobile=await browser.newPage({viewport:{width:800,height:360},hasTouch:true,isMobile:true});
    const formats=[
      [desktop,[[1280,720],[1366,768],[1600,900],[1920,1080],[1130,680]]],
      [mobile,[[640,360],[800,360],[915,412],[844,390],[1024,768],[1280,800]]],
    ] as const;
    const within=async(page:Page,selector:string)=>{
      const viewport=page.viewportSize()!;
      const box=await page.locator(selector).boundingBox();
      assert.ok(box&&box.width>0&&box.height>0&&box.x>=0&&box.y>=0&&
        box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,selector+' '+JSON.stringify(viewport));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
    };
    for(const [page,sizes] of formats){
      await page.addInitScript(session=>sessionStorage.setItem('tribo.session',session),token);
      fixture(email,p=>{p.battle=null;[p.hp,p.mp]=stats(p);});
      await page.goto(url!);
      await page.locator(ready).waitFor();
      const dialog=page.getByRole('dialog');
      await page.getByRole('button',{name:'Inventário',exact:true}).click();
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height});
        await within(page,'#modal[open] .dialog-close');
        await within(page,'#modal[open]');
      }
      await dialog.getByRole('button',{name:'Fechar',exact:true}).click();
      await page.getByRole('button',{name:'Multiplayer',exact:true}).click();
      await dialog.getByRole('button',{name:/^Chat/}).click();
      await within(page,'#modal[open]');
      await dialog.getByRole('button',{name:'Fechar',exact:true}).click();
      await capture(page,page===desktop?'computador-janela':'tablet-horizontal');
      const spawn=spawns.findIndex(enemy=>enemy.regional?.id==='crocodilo_musgo');
      fixture(email,p=>{p.battle={spawn,hp:encounter(spawn).hp,poison:0};});
      await page.reload();
      await page.getByRole('main',{name:'Batalha'}).waitFor();
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height});
        await within(page,'.battle-actions');
        await within(page,'#battle .hero .shield');
        await within(page,'#battle .hero .mp');
        assert.ok(await page.locator('#battle .hero .shield').evaluate(shield=>{
          const mana=shield.parentElement!.querySelector('.mp')!;
          return shield.getBoundingClientRect().top>=mana.getBoundingClientRect().bottom;
        }));
        await page.getByRole('button',{name:'Itens',exact:true}).click();
        await within(page,'#modal[open].battle-items');
        assert.ok(await page.locator('#modal').evaluate(panel=>{
          const box=panel.getBoundingClientRect();
          const fighter=document.querySelector('#battle .hero .fighter-body')!.getBoundingClientRect();
          const arena=document.querySelector('#battle')!.getBoundingClientRect();
          return box.left>=fighter.right&&box.width<arena.width/2&&box.height<arena.height/2;
        }));
        await dialog.getByRole('button',{name:'Fechar',exact:true}).click();
      }
      if(page===mobile){
        await page.setViewportSize({width:800,height:360});
        await capture(page,'combate-mobile');
      }
    }
  }finally{await browser.close();}
});
