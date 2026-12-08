import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium,type Page} from 'playwright';
import {home,spawns,type Player,type Point} from '../shared/game.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {worldPortal} from '../shared/regions.js';

const base=process.env.TRIBO_TEST_URL;
const requestIs=(action:string)=>(reply:{url():string;request():{postDataJSON():{action:string}}})=>
  reply.url().endsWith('/api/player/action')&&reply.request().postDataJSON().action===action;

async function savedPlayer(page:Page):Promise<Player>{
  return page.evaluate(async()=>{
    const token=sessionStorage.getItem('tribo.session');
    return (await (await fetch('/api/player',{headers:{authorization:'Bearer '+token}})).json()).save.state;
  });
}

test('um chefão distante aguarda a caminhada, pode ser cancelado e abre a confirmação fora do próprio tile',{skip:!base,timeout:65_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:430,height:844},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(9_000);
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',log=>{if(log.type()==='error') errors.push(log.text());});
    await page.goto(base!);
    await page.getByLabel('E-mail').fill(crypto.randomUUID()+'@example.test');
    await page.getByLabel('Senha').fill('teste-tribo-2026');
    await page.getByRole('button',{name:'Criar conta'}).tap();
    await page.getByLabel('Nome do personagem').fill('Runa');
    await page.getByRole('button',{name:/^Guerreira /}).tap();
    await page.getByRole('button',{name:'Entrar no mapa'}).tap();
    await page.getByRole('button',{name:'Pular tutorial',exact:true}).tap();
    const canvas=page.locator('#world[aria-busy=false] canvas');
    await canvas.waitFor();
    const dialog=page.getByRole('dialog');
    const boss=spawns.findIndex(spawn=>spawn.challenge?.id==='rei-floresta');
    const character=await savedPlayer(page);
    const bossPoint=spawnPosition(character,boss);
    const request=await page.evaluate(async({x,y})=>{
      const token=sessionStorage.getItem('tribo.session');
      const headers={authorization:'Bearer '+token,'content-type':'application/json'};
      const current=await (await fetch('/api/player',{headers})).json();
      const reply=await fetch('/api/player/action',{method:'POST',headers,
        body:JSON.stringify({action:'move',x,y,revision:current.save.revision})});
      return reply.json();
    },{x:bossPoint.x-6,y:bossPoint.y});
    assert.ok(request.result.path.length);
    await page.waitForTimeout(request.result.path.length*105+45);
    await page.reload();
    await canvas.waitFor();
    const origin=(await savedPlayer(page)).pos;
    await page.getByRole('button',{name:'Afastar mapa'}).tap();
    const tap=(point:Point,from:Point)=>page.touchscreen.tap(
      215+(point.x-from.x)*32*1.05/1.28,422+(point.y-from.y)*32*1.05/1.28,
    );
    await page.evaluate(()=>{
      const board=document.getElementById('world')!;
      const phases:string[]=[];
      const observer=new MutationObserver(()=>{if(board.dataset.walking==='true') phases.push(board.dataset.pose+':'+board.dataset.walkFrame);});
      observer.observe(board,{attributes:true,attributeFilter:['data-walk-frame']});
      board.addEventListener('tribo-test-capture',()=>{board.dataset.observedPhases=phases.join(',');});
    });
    const move=page.waitForResponse(requestIs('move'));
    await tap(bossPoint,origin);
    const first=await (await move).json();
    assert.equal(first.save.state.battle,null);
    assert.equal(first.result.path.length>4,true);
    await page.locator('#world[data-walking=true]').waitFor();
    assert.equal(await dialog.isVisible(),false);
    const stop=page.waitForResponse(requestIs('stopWalk'));
    await page.getByRole('button',{name:'Parar caminhada'}).tap();
    assert.equal((await stop).status(),200);
    assert.equal(await dialog.isVisible(),false);
    const halted=await savedPlayer(page);
    assert.equal(halted.walking,undefined);
    assert.notDeepEqual(halted.pos,bossPoint);
    await page.getByRole('button',{name:'Centralizar no personagem'}).tap();
    await tap(bossPoint,halted.pos);
    await dialog.getByRole('heading',{name:/Rei da Floresta/}).waitFor();
    const p=await savedPlayer(page);
    assert.equal(Math.abs(p.pos.x-bossPoint.x)+Math.abs(p.pos.y-bossPoint.y),1);
    assert.equal(p.battle,null);
    await page.evaluate(()=>document.getElementById('world')!.dispatchEvent(new Event('tribo-test-capture')));
    const direction=await page.locator('#world').getAttribute('data-pose');
    assert.match(direction??'',/^idle_(up|down|right|left)$/);
    const frames=(await page.locator('#world').getAttribute('data-observed-phases')??'').split(',');
    assert.ok(new Set(frames.filter(frame=>frame.startsWith('walk_'))).size>=3);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('o menu caminha até o portal e mostra requisitos dos destinos bloqueados',{skip:!base,timeout:45_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await page.goto(base!);
    await page.getByLabel('E-mail').fill(crypto.randomUUID()+'@example.test');
    await page.getByLabel('Senha').fill('teste-tribo-2026');
    await page.getByRole('button',{name:'Criar conta'}).tap();
    await page.getByLabel('Nome do personagem').fill('Dara');
    await page.getByRole('button',{name:/^Arqueira /}).tap();
    await page.getByRole('button',{name:'Entrar no mapa'}).tap();
    await page.getByRole('button',{name:'Pular tutorial',exact:true}).tap();
    await page.locator('#world[aria-busy=false]').waitFor();
    await page.getByRole('button',{name:'Menu',exact:true}).tap();
    await page.getByRole('button',{name:'Efeitos visuais'}).tap();
    await page.getByRole('checkbox',{name:'Reduzir efeitos visuais'}).check();
    assert.equal(await page.locator('body').getAttribute('data-reduced-effects'),'true');
    await page.getByRole('button',{name:'Voltar ao menu'}).tap();
    await page.getByRole('button',{name:'Mapa-múndi'}).tap();
    await page.getByRole('button',{name:'Portal de viagem'}).tap();
    const modal=page.getByRole('dialog');
    await modal.getByRole('heading',{name:'Portal de viagem'}).waitFor();
    assert.equal(await modal.locator('.portal-locked').count(),7);
    const esmeralda=modal.locator('.portal-locked').filter({hasText:'Floresta Esmeralda'});
    assert.match(await esmeralda.innerText(),/Rei da Floresta/);
    assert.equal(await esmeralda.getByRole('button',{name:'Viajar'}).count(),0);
    assert.deepEqual((await savedPlayer(page)).pos,worldPortal);
    await page.reload();
    await page.locator('#world[aria-busy=false]').waitFor();
    assert.equal(await page.locator('body').getAttribute('data-reduced-effects'),'true');
  }finally{await browser.close();}
});

test('os seis campeões percorrem quatro sentidos com seis quadros e mantêm a pose ao parar',{skip:!base,timeout:80_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const role of ['guerreiro','arqueiro','mago'] as const) for(const female of [false,true]){
      const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      try{
        const state={name:'Quadros',female,class:role,level:1,xp:0,gold:0,hp:80,mp:50,pos:home,
          items:[],equipped:{},battle:null,respawn:{},potions:3};
        await page.route('**/api/player',route=>route.fulfill({json:{save:{revision:0,state}}}));
        const trace=Array.from({length:32},(_,index):Point=>{
          const tile=index%8+1;
          if(index<8) return {x:home.x+tile,y:home.y};
          if(index<16) return {x:home.x+8,y:home.y+tile};
          if(index<24) return {x:home.x+8-tile,y:home.y+8};
          return {x:home.x,y:home.y+8-tile};
        });
        await page.route('**/api/player/action',route=>route.fulfill({
          json:{save:{revision:1,state},result:{path:trace,events:[],outcome:'',feedback:[]}},
        }));
        await page.addInitScript(()=>sessionStorage.setItem('tribo.session','quadros-p18'));
        await page.goto(base!);
        await page.locator('#world[aria-busy=false] canvas').waitFor();
        await page.evaluate(()=>{
          const board=document.getElementById('world')!;
          const poses=new Set<string>();
          new MutationObserver(()=>{
            const {pose,walkFrame}=board.dataset;
            if(pose?.startsWith('walk_')) poses.add(pose+':'+walkFrame);
          }).observe(board,{attributeFilter:['data-walk-frame','data-pose']});
          board.addEventListener('tribo-test-capture',()=>{board.dataset.observedPhases=[...poses].join(',');});
        });
        await page.touchscreen.tap(195+2*32*1.05,422);
        await page.locator('#world[data-walking=true]').waitFor();
        await page.locator('#world[data-walking=false][data-pose=idle_up]').waitFor();
        const phases=await page.locator('#world').evaluate(node=>{
          node.dispatchEvent(new Event('tribo-test-capture'));
          return (node as HTMLElement).dataset.observedPhases!;
        });
        assert.equal(new Set(phases.split(',')).size,24,role+(female?' F':' M'));
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});
