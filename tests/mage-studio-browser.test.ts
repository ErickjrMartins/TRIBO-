import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {chromium,devices} from 'playwright';

const base=process.env.TRIBO_MAGE_STUDIO_URL;
const captures=process.env.TRIBO_MAGE_STUDIO_CAPTURES;
const only=process.env.TRIBO_MAGE_STUDIO_EFFECT;
const scenarios=[
  {name:'Chuva de Meteoros',id:'local-08d69d4c-425f-434e-a3a7-ecba11aa6a18',sample:2760,profile:'Desktop Chrome',area:true},
  {name:'Nevasca',id:'local-mago-nevasca',sample:2500,profile:'Pixel 7',area:true},
  {name:'Tempestade Elétrica',id:'local-mago-tempestade-eletrica',sample:2090,profile:'Pixel 7 landscape',area:true},
  {name:'Tempestade de Gelo',id:'local-mago-tempestade-gelo',sample:2450,profile:'Desktop Chrome',area:true},
  {name:'Ira de Thor',id:'local-de13abb5-e8b1-4313-b635-91c481dbccdc',sample:2040,profile:'Pixel 7 landscape',area:true,loadout:'2'},
  {name:'Bola de Fogo',id:'mago:bola_fogo',sample:1400,profile:'Desktop Chrome',loadout:'0'},
  {name:'Escudo Mágico',id:'mago:escudo_magico',sample:880,profile:'Pixel 7',loadout:'0',shield:true},
  {name:'Ira dos Deuses',id:'mago:explosao_arcana',sample:4500,profile:'Desktop Chrome',fury:true},
] as const;

test('nove exports do Studio desenham na arena e liberam os impactos antes do contra-ataque',
  {skip:!base,timeout:240_000},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    if(captures) await mkdir(captures,{recursive:true});
    try{
      for(const [index,scenario] of scenarios.entries()){
        if(only&&scenario.name!==only) continue;
        const page=await browser.newPage(devices[scenario.profile]);
        const touch=scenario.profile!=='Desktop Chrome';
        try{
          await page.addInitScript('globalThis.__name = value => value');
          await page.goto(base+'/laboratorio');
          const frame=page.frameLocator('iframe');
          const arena=frame.getByRole('main',{name:'Batalha'});
          await arena.waitFor();
          await page.getByText('Cenários de teste',{exact:true}).click();
          await page.getByLabel('Campeão').selectOption(touch?'1':'0');
          await page.getByLabel('Encontro').selectOption(identifier(scenario,'shield')?'2':'1');
          if('loadout' in scenario) await page.getByLabel('Habilidades').selectOption(scenario.loadout);
          await page.getByLabel('Cajado').selectOption(touch?'staff-glacial':'staff-ice');
          const reset=page.waitForEvent('framenavigated',{predicate:child=>Boolean(child.parentFrame())&&
            child.url().includes('battle-vfx-quality')});
          await page.getByRole('button',{name:'Reiniciar batalha'}).click();
          await reset;
          await arena.waitFor();
          const source=arena.locator('canvas[data-studio-effect="'+scenario.id+'"]');
          const beforeTurn=identifier(scenario,'shield')?await arena.locator('.battle-stage').elementHandle():null;
          const open=arena.getByRole('button',{name:'Habilidades',exact:true});
          const change=page.waitForResponse(response=>response.url().endsWith('/api/player/action')&&
            ['skill','special'].includes(response.request().postDataJSON().action));
          if(identifier(scenario,'fury')){
            await arena.getByRole('button',{name:/Ira dos Deuses · Fúria 100%/}).click();
            const activation=arena.locator('canvas[data-studio-effect="mago:explosao_arcana@activation"]');
            await activation.first().waitFor();
            assert.equal(await arena.locator('.damage-number.outgoing').count(),0);
            if(captures){
              await page.waitForTimeout(1780);
              await arena.screenshot({path:join(captures,'09-ativacao-jogo.jpg'),type:'jpeg',quality:62,scale:'css'});
            }
          }else{
            if(touch) await open.tap(); else await open.click();
            const option=frame.getByRole('button',{name:new RegExp('^'+scenario.name+' ·')});
            if(touch) await option.tap(); else await option.click();
            if(identifier(scenario,'area')){
              assert.equal(await arena.locator('.foe.area-eligible').count(),4);
              const submit=arena.getByRole('button',{name:'Conjurar',exact:true});
              if(touch) await submit.tap(); else await submit.click();
            }
          }
          const response=await change;
          assert(response.ok());
          const {save:{state}}=await response.json();
          await source.first().waitFor();
          const observation=await source.first().evaluateHandle(canvas=>{
            const state={starts:performance.now(),frames:0,peak:0,bytes:0,ends:0,incomingBeforeEnd:false};
            if(!(canvas instanceof HTMLCanvasElement)) return state;
            const arena=canvas.closest('#battle')!;
            const frame=()=>{
              const active=[...arena.querySelectorAll<HTMLCanvasElement>('canvas[data-studio-effect]')];
              state.peak=Math.max(state.peak,active.length);
              state.bytes=Math.max(state.bytes,active.reduce((bytes,surface)=>bytes+surface.width*surface.height*4,0));
              if(!canvas.isConnected){state.ends=performance.now();return;}
              state.frames++;
              state.incomingBeforeEnd||=!!arena.querySelector('.damage-number.incoming');
              requestAnimationFrame(frame);
            };
            requestAnimationFrame(frame);
            return state;
          });
          await page.waitForTimeout(scenario.sample);
          const size=await source.first().evaluate(canvas=>(canvas as HTMLCanvasElement).width);
          assert(size>=300);
          if(captures) await arena.screenshot({path:join(captures,String(index+1).padStart(2,'0')+'-jogo.jpg'),type:'jpeg',quality:62,scale:'css'});
          if(beforeTurn){
            // The guard meter changes on contact, before the battle accepts another action.
            await page.waitForFunction(stage=>!stage.isConnected,beforeTurn);
            await beforeTurn.dispose();
            await arena.locator('progress[aria-label="Escudo"][data-current="1"]').waitFor();
            await source.first().waitFor();
            const next=page.waitForResponse(response=>response.url().endsWith('/api/player/action')&&
              response.request().postDataJSON().action==='special');
            await arena.getByRole('button',{name:/Ira dos Deuses · Fúria 100%/}).click();
            assert((await next).ok());
            await arena.locator('canvas[data-studio-effect="mago:explosao_arcana@activation"]').first().waitFor();
            assert.equal(await source.count(),7);
            await source.first().waitFor({state:'detached'});
          }else{
            await source.first().waitFor({state:'detached'});
            const measure=await observation.evaluate(async state=>{
              await new Promise<void>(done=>requestAnimationFrame(()=>done()));
              return state;
            });
            assert.equal(measure.incomingBeforeEnd,false,scenario.name);
            assert(measure.frames>15,scenario.name);
            assert.equal(await arena.locator('canvas.fury-sequence,.area-provisional-impact').count(),0);
            if(state.battle){
              for(const unit of [state.battle,...state.battle.companions??[]]){
                await arena.locator(`.foe[data-enemy="${unit.spawn}"] .hp progress[data-current="${unit.hp}"]`).waitFor();
              }
            }
            if(captures) console.log(scenario.name,scenario.profile,Math.round(measure.frames*1000/(measure.ends-measure.starts))+' fps',
              measure.peak+' camadas',(measure.bytes/2**20).toFixed(1)+' MiB RGBA');
          }
          await observation.dispose();
        }finally{await page.close();}
      }
    }finally{await browser.close();}
  });

function identifier(scenario:object,flag:string){
  return flag in scenario;
}

test('a arena redimensiona o Canvas, cancela o efeito e usa o fallback com movimento reduzido',
  {skip:!base||Boolean(only),timeout:45_000},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    try{
      const page=await browser.newPage({viewport:{width:920,height:620}});
      await page.goto(base+'/laboratorio');
      const frame=page.frameLocator('iframe');
      const arena=frame.getByRole('main',{name:'Batalha'});
      const option=frame.getByRole('button',{name:/^Chuva de Meteoros ·/});
      const ground=arena.locator('canvas[data-layer="ground"][data-studio-effect]');
      const cast=async()=>{
        await arena.getByRole('button',{name:'Habilidades',exact:true}).click();
        await option.click();
        const reply=page.waitForResponse(response=>response.url().endsWith('/api/player/action')&&
          response.request().postDataJSON().action==='skill');
        await arena.getByRole('button',{name:'Conjurar',exact:true}).click();
        const response=await reply;
        assert(response.ok());
        return response.json();
      };
      const turn=await cast();
      await ground.waitFor();
      const width=await ground.getAttribute('width');
      await page.setViewportSize({width:780,height:560});
      await arena.locator('canvas[data-layer="ground"][data-studio-effect]:not([width="'+width+'"])').waitFor();
      await page.emulateMedia({reducedMotion:'reduce'});
      await ground.waitFor({state:'detached'});
      await arena.locator('.hero .mp progress[data-current="'+turn.save.state.mp+'"]').waitFor();
      await cast();
      assert.equal(await arena.locator('canvas[data-studio-effect]').count(),0);
    }finally{await browser.close();}
  });
