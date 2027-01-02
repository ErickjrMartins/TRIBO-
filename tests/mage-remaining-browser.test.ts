import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {chromium,devices,type Page} from 'playwright';
import type {TurnFeedback} from '../shared/adventure.js';

const base=process.env.TRIBO_REMAINING_MAGE_URL;
const captures=process.env.TRIBO_REMAINING_CAPTURES;
const only=process.env.TRIBO_REMAINING_EFFECT;
const scenarios=[
  {id:'lanca_gelo',name:'Lança de Gelo',phase:'Impacto',profile:'Pixel 7',staff:'staff-ice',female:'1'},
  {id:'raio_eletrico',name:'Raio Elétrico',phase:'Impacto',profile:'Pixel 7 landscape',staff:'staff-red',female:'0'},
  {id:'meteoro',name:'Meteoro',phase:'Impacto',profile:'Desktop Chrome',staff:'staff-glacial',female:'1'},
  {id:'drenagem_vida',name:'Drenagem de Vida',phase:'Residual',profile:'Desktop Chrome',staff:'staff-mystic',female:'0'},
] as const;

async function setup(page:Page,settings:{female:string;staff:string;wounded?:boolean;quality?:string}){
  await page.addInitScript('globalThis.__name = value => value');
  await page.goto(base+'/laboratorio');
  const frame=page.frameLocator('iframe');
  const battle=frame.getByRole('main',{name:'Batalha'});
  await battle.waitFor();
  await page.locator('summary').click();
  await page.locator('select[name=hero]').selectOption(settings.female);
  await page.locator('select[name=loadout]').selectOption('3');
  await page.locator('select[name=staff]').selectOption(settings.staff);
  if(settings.quality) await page.locator('select[name=quality]').selectOption(settings.quality);
  if(settings.wounded) await page.locator('input[name=wounded]').check();
  const reset=page.waitForEvent('framenavigated',{predicate:child=>Boolean(child.parentFrame())});
  await page.getByRole('button',{name:'Reiniciar batalha'}).click();
  await reset;
  await battle.waitFor();
  return {battle,frame};
}

test('quatro magias individuais apresentam o resultado confirmado no contato do Studio',{skip:!base,timeout:130_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  if(captures) await mkdir(captures,{recursive:true});
  try{
    for(const scenario of scenarios){
      if(only&&scenario.id!==only) continue;
      const page=await browser.newPage(devices[scenario.profile]);
      page.setDefaultTimeout(15_000);
      try{
        const drain=scenario.id==='drenagem_vida';
        const {battle,frame}=await setup(page,{...scenario,wounded:drain});
        const selected=battle.locator('.foe-select').last();
        await selected.click();
        const boss=battle.locator('.foe').last();
        const id=String(await boss.getAttribute('data-enemy'));
        const observer=await battle.locator('.battle-stage').evaluateHandle(stage=>{
          const reading=()=>Object.fromEntries([...stage.querySelectorAll<HTMLElement>('.fighter')].map((actor)=>
            [actor.dataset.enemy??'hero',Number(actor.querySelector<HTMLProgressElement>('.hp progress')?.value)]));
          const stats={initial:reading(),contacts:[] as {target:string;bar:number;heal:boolean;incoming:boolean;phase?:string}[],
            first:0,last:0,frames:0,bytes:0,active:false};
          const scene=stage.parentElement!;
          const projectile=()=>scene.querySelector<HTMLCanvasElement>('canvas[data-studio-frame]');
          const watcher=new MutationObserver(list=>{
            for(const entry of list) for(const node of entry.addedNodes){
              if(!(node instanceof HTMLElement)||!node.classList.contains('damage-number')) continue;
              const unit=node.closest<HTMLElement>('.fighter');
              if(!unit) continue;
              const target=unit.dataset.enemy??'hero';
              stats.contacts.push({target,bar:reading()[target],heal:node.classList.contains('heal'),
                incoming:node.classList.contains('incoming'),phase:projectile()?.dataset.studioFrame});
            }
          });
          watcher.observe(stage,{childList:true,subtree:true});
          const sample=(now:number)=>{
            const surfaces=[...scene.querySelectorAll<HTMLCanvasElement>('canvas[data-studio-effect]')];
            if(surfaces.length){
              stats.active=true;
              stats.first||=now;
              stats.last=now;
              stats.frames++;
              stats.bytes=Math.max(stats.bytes,surfaces.reduce((sum,surface)=>sum+4*surface.width*surface.height,0));
            }
            if(stage.isConnected&&(!stats.active||surfaces.length)) requestAnimationFrame(sample);
          };
          requestAnimationFrame(sample);
          return stats;
        });
        const response=page.waitForResponse(result=>result.url().endsWith('/api/player/action')&&
          result.request().postDataJSON().action==='skill');
        await battle.getByRole('button',{name:'Habilidades',exact:true}).click();
        const ability=frame.getByRole('button',{name:new RegExp('^'+scenario.name+' ·')});
        const [reply]=await Promise.all([response,ability.press('Enter')]);
        assert(reply.ok());
        const payload=await reply.json();
        const events=payload.result.feedback as TurnFeedback[];
        const hit=events.find(event=>event.target==='foe'&&event.kind!=='heal'&&!event.effect);
        const heal=events.find(event=>event.target==='hero'&&event.kind==='heal');
        assert.equal(String(hit?.enemy),id);
        const surface=battle.locator(`canvas[data-studio-effect="mago:${scenario.id}"][data-studio-frame]`);
        const contact=battle.locator(`canvas[data-studio-effect="mago:${scenario.id}"][data-studio-frame="${scenario.phase}"]`);
        await contact.waitFor({timeout:8_000});
        if(captures) await page.screenshot({path:join(captures,scenario.id+'-jogo.jpg'),type:'jpeg',quality:68,scale:'css'});
        await surface.waitFor({state:'detached'});
        await battle.locator('.hero .hp progress[data-current="'+payload.save.state.hp+'"]').waitFor();
        await page.waitForTimeout(440);
        const seen=await observer.evaluate(value=>value);
        const damage=seen.contacts.filter(event=>!event.incoming);
        assert.equal(damage.length,1);
        assert.equal(damage[0].bar,Math.max(0,seen.initial[id]-hit!.amount));
        assert.equal(damage[0].phase,'Impacto');
        const recovery=seen.contacts.filter(event=>event.heal&&event.target==='hero');
        assert.equal(recovery.length,heal?1:0);
        if(heal){
          assert.equal(recovery[0].phase,'Recuperação');
          assert.equal(recovery[0].bar,seen.initial.hero+heal.amount);
          assert(seen.contacts.indexOf(recovery[0])>seen.contacts.indexOf(damage[0]));
          const counter=seen.contacts.find(event=>event.incoming&&!event.heal);
          if(counter) assert(seen.contacts.indexOf(counter)>seen.contacts.indexOf(recovery[0]));
        }
        const fps=Math.round((seen.frames-1)*1000/(seen.last-seen.first));
        console.log(scenario.name,scenario.profile,fps+' fps',(seen.bytes/2**20).toFixed(1)+' MiB RGBA');
        await observer.dispose();
      }catch(error){
        throw new Error('Falha em '+scenario.name,{cause:error});
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});

test('Drenagem mantém a cura do servidor após cancelamento e em movimento reduzido',{skip:!base||Boolean(only),timeout:75_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage(devices['Pixel 7 landscape']);
    for(const cancel of [true,false]){
      await page.emulateMedia({reducedMotion:cancel?'no-preference':'reduce'});
      const {battle,frame}=await setup(page,{female:'1',staff:'staff-ice',wounded:true});
      const response=page.waitForResponse(reply=>reply.url().endsWith('/api/player/action')&&
        reply.request().postDataJSON().action==='skill');
      await battle.getByRole('button',{name:'Habilidades',exact:true}).tap();
      await frame.getByRole('button',{name:/^Drenagem de Vida ·/}).tap();
      const {save,result}=await (await response).json();
      const set=battle.locator('canvas[data-studio-effect="mago:drenagem_vida"]');
      if(cancel){
        await set.first().waitFor();
        await page.emulateMedia({reducedMotion:'reduce'});
        await set.first().waitFor({state:'detached'});
      }else assert.equal(await set.count(),0);
      const hits=(result.feedback as TurnFeedback[]).filter(event=>event.target==='foe'&&!event.effect);
      assert.equal(hits.length,1);
      await battle.locator('.hero .hp progress[data-current="'+save.state.hp+'"]').waitFor();
      const enemy=save.state.battle;
      await battle.locator(`.foe[data-enemy="${enemy.spawn}"] .hp progress[data-current="${enemy.hp}"]`).waitFor();
    }
  }finally{await browser.close();}
});
