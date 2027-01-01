import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {chromium,devices} from 'playwright';

const url=process.env.TRIBO_WARRIOR_STUDIO_URL;
const captures=process.env.TRIBO_WARRIOR_STUDIO_CAPTURES;
const only=process.env.TRIBO_WARRIOR_STUDIO_EFFECT;
const scenarios=[
  {id:'attack',name:'Atacar',profile:'Desktop Chrome',sample:675,encounter:'0'},
  {id:'ataque_sangrento',name:'Ataque Sangrento',profile:'Pixel 7',sample:920,weapon:'armas03-flail-ferro'},
  {id:'golpe_poderoso',name:'Golpe Poderoso',profile:'Pixel 7 landscape',sample:1020,weapon:'armas03-machado-batalha'},
  {id:'golpe_devastador',name:'Golpe Devastador',profile:'Desktop Chrome',sample:730,loadout:'1',weapon:'armas03-martelo-guerra',encounter:'2'},
  {id:'impacto_escudo',name:'Impacto de Escudo',profile:'Pixel 7',sample:730,weapon:'armas03-morning-star-ferro',shield:'armas03-escudo-aco'},
  {id:'postura_defensiva',name:'Postura Defensiva',profile:'Desktop Chrome',sample:1050,loadout:'1',shield:'armas03-escudo-dourado'},
  {id:'furia_guerreiro',name:'Fúria do Guerreiro',profile:'Pixel 7 landscape',sample:1375,loadout:'1'},
  {id:'golpe_giratorio',name:'Golpe Giratório',profile:'Pixel 7',sample:650},
  {id:'special',name:'Espada da Justiça',profile:'Desktop Chrome',sample:2740,weapon:'armas03-espada-aco'},
  {id:'special',name:'Espada da Justiça',profile:'Pixel 7 landscape',sample:2750},
];

test('dez efeitos do Guerreiro em arenas individuais, grupos e chefes', {skip:!url,timeout:180_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  if(captures) await mkdir(captures,{recursive:true});
  try{
    for(const [index,scenario] of scenarios.entries()){
      if(only&&scenario.id!==only) continue;
      const page=await browser.newPage(devices[scenario.profile]);
      page.setDefaultTimeout(12_000);
      try{
        const mobile=scenario.profile!=='Desktop Chrome';
        await page.addInitScript('globalThis.__name = value => value');
        await page.goto(url+'/laboratorio');
        const frame=page.frameLocator('iframe');
        const arena=frame.getByRole('main',{name:'Batalha'});
        await arena.waitFor();
        await page.getByText('Cenários de teste',{exact:true}).click();
        await page.getByLabel('Campeão').selectOption(mobile?'1':'0');
        await page.getByLabel('Encontro').selectOption(scenario.encounter??'1');
        await page.locator('select[name=loadout]').selectOption(scenario.loadout??'0');
        await page.locator('select[name=staff]').selectOption(scenario.weapon??'');
        await page.locator('select[name=shield]').selectOption(scenario.shield??'');
        const reset=page.waitForEvent('framenavigated',{predicate:child=>Boolean(child.parentFrame())});
        await page.getByRole('button',{name:'Reiniciar batalha'}).click();
        await reset;
        await arena.waitFor();
        const response=page.waitForResponse(result=>result.url().endsWith('/api/player/action')&&
          ['attack','skill','special'].includes(result.request().postDataJSON().action));
        const art=arena.locator('.hero .fighter-art');
        const origin=await art.boundingBox();
        assert(origin);
        if(scenario.id==='special'){
          await arena.getByRole('button',{name:/Espada da Justiça · Fúria 100%/}).click();
          const activation=arena.locator('canvas[data-studio-effect="guerreiro:special@activation"]');
          await activation.first().waitFor();
          assert.equal(await arena.locator('.damage-number.outgoing').count(),0);
          if(captures){
            await page.waitForTimeout(1500);
            await arena.screenshot({path:join(captures,`${index}-ativacao.jpg`),type:'jpeg',quality:58,scale:'css'});
          }
        }else if(scenario.id==='attack'){
          await arena.getByRole('button',{name:'Atacar',exact:true}).click();
        }else{
          const skills=arena.getByRole('button',{name:'Habilidades',exact:true});
          if(mobile) await skills.tap();
          else await skills.click();
          await frame.getByRole('button',{name:new RegExp('^'+scenario.name+' ·')}).click();
          if(scenario.id==='golpe_giratorio'){
            assert.equal(await arena.locator('.foe.area-eligible').count(),4);
            assert.match(await arena.locator('.area-skill-summary').innerText(),/1,15× ATQ por alvo/);
            await arena.getByRole('button',{name:'Executar',exact:true}).tap();
          }
        }
        const reply=await response;
        assert(reply.ok(),scenario.name);
        const payload=await reply.json();
        const source=arena.locator(`canvas[data-studio-effect="guerreiro:${scenario.id}"][data-studio-frame]`);
        const persistent=['furia_guerreiro','postura_defensiva'].includes(scenario.id);
        const rendered=persistent?arena.locator(`canvas[data-studio-effect="guerreiro:${scenario.id}"]`).first():source;
        await rendered.waitFor();
        const probe=await rendered.evaluateHandle(canvas=>{
          const data={start:performance.now(),end:0,frames:0,bytes:0,earlyCounter:false};
          const root=canvas.closest('main')!;
          function tick(){
            if(!canvas.isConnected){data.end=performance.now();return;}
            data.frames++;
            data.bytes=Math.max(data.bytes,[...root.querySelectorAll<HTMLCanvasElement>('canvas[data-studio-effect]')]
              .reduce((sum,layer)=>sum+4*layer.width*layer.height,0));
            data.earlyCounter||=Boolean(root.querySelector('.damage-number.incoming'));
            requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
          return data;
        });
        await page.waitForTimeout(scenario.sample);
        if(scenario.id==='golpe_giratorio'){
          assert.equal(payload.result.areaCast.impactIndices.length,4);
          const body=arena.locator('.hero .fighter-body');
          assert.equal(await body.getAttribute('data-studio-pose'),'giro');
          assert.equal(await art.evaluate(image=>getComputedStyle(image).visibility),'hidden');
          const position=await art.evaluate(image=>image.getBoundingClientRect().x);
          assert(position>origin.x+20);
        }
        if(captures) await page.screenshot({path:join(captures,`${index}-${scenario.id}.jpg`),type:'jpeg',quality:58,scale:'css'});
        if(!persistent){
          await rendered.waitFor({state:'detached'});
          assert.equal(await art.evaluate(image=>getComputedStyle(image).visibility),'visible');
          await page.waitForTimeout(100);
          const data=await probe.evaluate(value=>value);
          assert.equal(data.earlyCounter,false,scenario.name);
          assert(data.frames>10,scenario.name);
          if(data.end>data.start) console.log(scenario.name,scenario.profile,
            Math.round(data.frames*1000/(data.end-data.start))+' fps',
            (data.bytes/2**20).toFixed(1)+' MiB RGBA');
        }else{
          assert(payload.save.state.battle?.[scenario.id==='postura_defensiva'?'guard':'power']?.turns>0);
        }
        await probe.dispose();
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});

test('duas auras convivem e a arena encerra as superfícies ao reiniciar', {skip:!url||Boolean(only),timeout:55_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:920,height:620}});
    page.setDefaultTimeout(12_000);
    await page.goto(url+'/laboratorio');
    const frame=page.frameLocator('iframe');
    const arena=frame.getByRole('main',{name:'Batalha'});
    await arena.waitFor();
    const open=page.getByText('Cenários de teste',{exact:true});
    const reset=page.getByRole('button',{name:'Reiniciar batalha'});
    await open.click();
    await page.locator('select[name=loadout]').selectOption('1');
    await reset.click();
    await frame.getByRole('button',{name:/Corte Duplo/}).first().waitFor();
    const cast=async(name:string)=>{
      await arena.getByRole('button',{name:'Habilidades',exact:true}).click();
      await frame.getByRole('button',{name:new RegExp('^'+name+' ·')}).click();
    };
    const aura=(id:string)=>arena.locator(`canvas[data-studio-effect="guerreiro:${id}"]`).first();
    const attack=aura('furia_guerreiro');
    const guard=aura('postura_defensiva');
    await cast('Fúria do Guerreiro');
    await attack.waitFor();
    await arena.locator('.technique-status').filter({hasText:'Ataque ↑ 3'}).waitFor();
    await cast('Postura Defensiva');
    await guard.waitFor();
    assert.equal(await attack.count(),1);
    const width=await guard.evaluate(canvas=>(canvas as HTMLCanvasElement).width);
    await page.setViewportSize({width:430,height:790});
    await page.waitForTimeout(200);
    assert.notEqual(await guard.evaluate(canvas=>(canvas as HTMLCanvasElement).width),width);
    await open.click();
    await page.locator('select[name=quality]').selectOption('legacy');
    await reset.click();
    await guard.waitFor({state:'detached'});
    await attack.waitFor({state:'detached'});
    await cast('Corte Duplo');
    assert.equal(await arena.locator('canvas[data-studio-effect]').count(),0);
  }finally{await browser.close();}
});
