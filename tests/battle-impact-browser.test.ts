import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium,devices,type Locator,type Page} from 'playwright';
import type {TurnFeedback} from '../shared/adventure.js';

const archer=process.env.TRIBO_IMPACT_ARCHER_URL;
const mage=process.env.TRIBO_IMPACT_MAGE_URL;
const warrior=process.env.TRIBO_IMPACT_WARRIOR_URL;

async function arena(page:Page,url:string,{encounter='1',female=false,quality='',loadout='0'}={}){
  await page.addInitScript('globalThis.__name = value => value');
  await page.goto(url+'/laboratorio');
  const frame=page.frameLocator('iframe');
  const battle=frame.getByRole('main',{name:'Batalha'});
  await battle.waitFor();
  await page.locator('summary').click();
  await page.locator('select[name=encounter]').selectOption(encounter);
  await page.locator('select[name=hero]').selectOption(female?'1':'0');
  await page.locator('select[name=quality]').selectOption(quality);
  await page.locator('select[name=loadout]').selectOption(loadout);
  const ready=page.waitForEvent('framenavigated',{predicate:child=>Boolean(child.parentFrame())});
  await page.getByRole('button',{name:'Reiniciar batalha'}).click();
  await ready;
  await battle.waitFor();
  return {frame,battle};
}

async function monitor(battle:Locator){
  return battle.locator('.battle-stage').evaluateHandle(stage=>{
    const initial=new Map([...stage.querySelectorAll<HTMLElement>('.fighter')].map(fighter=>
      [fighter.dataset.enemy??'hero',Number(fighter.querySelector<HTMLProgressElement>('.hp progress')?.value)]));
    const report={initial,impacts:[] as {target:string;bar:number;label:string;incoming:boolean}[]};
    const observer=new MutationObserver(records=>{
      for(const record of records) for(const node of record.addedNodes){
        if(!(node instanceof HTMLElement)||!node.classList.contains('damage-number')) continue;
        const fighter=node.closest<HTMLElement>('.fighter');
        if(!fighter) continue;
        report.impacts.push({target:fighter.dataset.enemy??'hero',
          bar:Number(fighter.querySelector<HTMLProgressElement>('.hp progress')?.value),
          label:node.textContent??'',incoming:node.classList.contains('incoming')});
      }
    });
    observer.observe(stage,{childList:true,subtree:true});
    return report;
  });
}

async function check(browserPage:Page,battle:Locator,send:()=>Promise<void>,cut?:()=>Promise<void>){
  const observations=await monitor(battle);
  const waiting=browserPage.waitForResponse(response=>response.url().endsWith('/api/player/action')&&
    ['attack','skill','special'].includes(response.request().postDataJSON().action));
  await send();
  const response=await waiting;
  assert(response.ok());
  const payload=await response.json();
  const events=payload.result.feedback as TurnFeedback[];
  await cut?.();
  const confirmed=payload.save.state;
  const direct=events.filter(e=>e.target==='foe'&&!e.effect&&e.kind!=='heal');
  const incoming=events.filter(e=>e.target==='hero'&&e.kind!=='heal'&&!e.effect);
  if(confirmed.battle) for(const unit of [confirmed.battle,...confirmed.battle.companions??[]]){
    await battle.locator(`.foe[data-enemy="${unit.spawn}"] .hp progress[data-current="${unit.hp}"]`).waitFor({timeout:10_000});
  }
  await battle.locator(`.hero .hp progress[data-current="${confirmed.hp}"]`).waitFor({timeout:10_000});
  await browserPage.waitForTimeout(600);
  const seen=await observations.evaluate(report=>({initial:[...report.initial],impacts:report.impacts}));
  await observations.dispose();
  return {direct,incoming,seen};
}

test('Chuva de Flechas clássica atualiza cada resultado antes da resposta, em Android emulado', {skip:!archer,timeout:35_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage(devices['Pixel 7']);
    const {frame,battle}=await arena(page,archer!,{encounter:'0',female:true,quality:'legacy'});
    const result=await check(page,battle,async()=>{
      await battle.getByRole('button',{name:'Habilidades',exact:true}).tap();
      await frame.getByRole('button',{name:/^Chuva de Flechas ·/}).tap();
    });
    assert.equal(result.direct.length,3);
    assert(result.incoming.length>0);
    const outgoing=result.seen.impacts.filter(impact=>!impact.incoming);
    assert.equal(outgoing.length,3);
    let hp=new Map(result.seen.initial).get(outgoing[0].target)!;
    for(const [index,event] of result.direct.entries()){
      hp=Math.max(0,hp-event.amount);
      assert.equal(outgoing[index].bar,hp);
      assert.equal(outgoing[index].label,event.kind==='miss'?'Esquivou':String(event.amount));
    }
    assert(result.seen.impacts.findIndex(impact=>impact.incoming)>=3);
    const firstIncoming=result.seen.impacts.find(impact=>impact.incoming)!;
    assert.equal(firstIncoming.bar,new Map(result.seen.initial).get('hero')!-result.incoming[0].amount);
  }finally{await browser.close();}
});

test('Mago Studio sincroniza os alvos e preserva as barras ao cancelar no meio', {skip:!mage,timeout:45_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:720}});
    for(const cancel of [false,true]){
      await page.emulateMedia({reducedMotion:'no-preference'});
      const {frame,battle}=await arena(page,mage!,{encounter:'3',loadout:'1'});
      const result=await check(page,battle,async()=>{
        await battle.getByRole('button',{name:'Habilidades',exact:true}).click();
        await frame.getByRole('button',{name:/^Chuva de Meteoros ·/}).click();
        await battle.getByRole('button',{name:'Conjurar',exact:true}).click();
      },cancel?async()=>{
        await battle.locator('canvas[data-studio-effect]').first().waitFor();
        await page.emulateMedia({reducedMotion:'reduce'});
        await battle.locator('canvas[data-studio-effect]').first().waitFor({state:'detached'});
      }:undefined);
      const outgoing=result.seen.impacts.filter(impact=>!impact.incoming);
      assert.equal(outgoing.length,4);
      assert.equal(new Set(outgoing.map(impact=>impact.target)).size,4);
      const initial=new Map(result.seen.initial);
      for(const impact of outgoing){
        const authorized=result.direct.find(event=>String(event.enemy)===impact.target)!;
        assert.equal(impact.bar,Math.max(0,initial.get(impact.target)!-authorized.amount));
        if(impact.bar===0) assert(!result.incoming.some(event=>String(event.enemy)===impact.target));
      }
      const firstCounter=result.seen.impacts.findIndex(impact=>impact.incoming);
      assert(firstCounter===-1||firstCounter>=4);
    }
  }finally{await browser.close();}
});

test('Fúria clássica da Guerreira reduz todas as barras no contato real do efeito', {skip:!warrior,timeout:35_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage(devices['Pixel 7 landscape']);
    const {battle}=await arena(page,warrior!,{female:true,quality:'legacy'});
    const result=await check(page,battle,async()=>{
      await battle.getByRole('button',{name:/Espada da Justiça · Fúria 100%/}).tap();
    });
    const outgoing=result.seen.impacts.filter(impact=>!impact.incoming);
    assert.equal(outgoing.length,4);
    for(const impact of outgoing){
      const authorized=result.direct.find(event=>String(event.enemy)===impact.target)!;
      assert.equal(impact.bar,Math.max(0,new Map(result.seen.initial).get(impact.target)!-authorized.amount));
    }
  }finally{await browser.close();}
});
