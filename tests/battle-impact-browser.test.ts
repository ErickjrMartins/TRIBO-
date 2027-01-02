import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium,devices,type Locator,type Page} from 'playwright';
import type {TurnFeedback} from '../shared/adventure.js';

const archer=process.env.TRIBO_IMPACT_ARCHER_URL;
const mage=process.env.TRIBO_IMPACT_MAGE_URL;
const warrior=process.env.TRIBO_IMPACT_WARRIOR_URL;

async function arena(page:Page,url:string,{encounter='1',female=false,quality='',loadout='0',staff}:
  {encounter?:string;female?:boolean;quality?:string;loadout?:string;staff?:string}={}){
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
  if(staff) await page.locator('select[name=staff]').selectOption(staff);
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
    const report={initial,impacts:[] as {target:string;bar:number;label:string;incoming:boolean;periodic:boolean;at:number}[]};
    const observer=new MutationObserver(records=>{
      for(const record of records) for(const node of record.addedNodes){
        if(!(node instanceof HTMLElement)||!node.classList.contains('damage-number')) continue;
        const fighter=node.closest<HTMLElement>('.fighter');
        if(!fighter) continue;
        report.impacts.push({target:fighter.dataset.enemy??'hero',
          bar:Number(fighter.querySelector<HTMLProgressElement>('.hp progress')?.value),
          label:node.textContent??'',incoming:node.classList.contains('incoming'),periodic:node.classList.contains('periodic-damage'),at:performance.now()});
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

const archerStudio=process.env.TRIBO_ARCHER_STUDIO_URL;
const studioScenarios=[
  {id:'attack',name:'Atacar',loadout:'0'},
  {id:'tiro_preciso',name:'Tiro Preciso',loadout:'0'},
  {id:'tiro_duplo',name:'Tiro Duplo',loadout:'0',contacts:2},
  {id:'flecha_venenosa',name:'Flecha Venenosa',loadout:'0'},
  {id:'chuva_flechas',name:'Chuva de Flechas',loadout:'0',contacts:3},
  {id:'flecha_flamejante',name:'Flecha Flamejante',loadout:'1'},
  {id:'flecha_congelante',name:'Flecha Congelante',loadout:'1'},
  {id:'tiro_perfurante',name:'Tiro Perfurante',loadout:'1'},
  {id:'disparo_fatal',name:'Disparo Fatal',loadout:'1'},
  {id:'special',name:'Chuva Mortal',loadout:'0',contacts:4},
] as const;

test('onze exports do Arqueiro preservam os contatos declarados pelo servidor', {skip:!archerStudio,timeout:240_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const [index,scenario] of studioScenarios.entries()){
      const profile=['Desktop Chrome','Pixel 7','Pixel 7 landscape'][index%3];
      const page=await browser.newPage(devices[profile]);
      page.setDefaultTimeout(20_000);
      try{
        const area=scenario.id==='special';
        const {frame,battle}=await arena(page,archerStudio!,{
          encounter:area?'1':'0',female:index%2===1,loadout:scenario.loadout,
        });
        if(index===4||index===7){
          await page.locator('summary').click();
          const weapons=page.locator('select[name=staff]');
          const values=await weapons.locator('option').evaluateAll(options=>options.map(option=>(option as HTMLOptionElement).value));
          await weapons.selectOption(values.find(value=>value.includes('besta-'))!);
          const nav=page.waitForEvent('framenavigated',{predicate:child=>Boolean(child.parentFrame())});
          await page.getByRole('button',{name:'Reiniciar batalha'}).click();
          await nav;
          await battle.waitFor();
        }
        const result=await check(page,battle,async()=>{
          if(area) await battle.getByRole('button',{name:/Chuva Mortal · Fúria 100%/}).click();
          else if(scenario.id==='attack') await battle.getByRole('button',{name:'Atacar',exact:true}).click();
          else{
            await battle.getByRole('button',{name:'Habilidades',exact:true}).click();
            await frame.getByRole('button',{name:new RegExp('^'+scenario.name+' ·')}).click();
          }
        },async()=>{
          if(area){
            await battle.locator('canvas[data-studio-effect="arqueiro:special@activation"]').first().waitFor();
            assert.equal(await battle.locator('.damage-number.outgoing').count(),0);
          }
          const rendered=battle.locator(`canvas[data-studio-effect="arqueiro:${scenario.id}"][data-studio-frame]`);
          await rendered.waitFor();
          await rendered.waitFor({state:'detached',timeout:10_000});
        });
        const outgoing=result.seen.impacts.filter(impact=>!impact.incoming&&!impact.periodic);
        assert.equal(result.direct.length,'contacts' in scenario?scenario.contacts:1,scenario.name);
        assert.equal(outgoing.length,result.direct.length,scenario.name);
        const bars=new Map(result.seen.initial);
        for(const [order,impact] of outgoing.entries()){
          const direct=area?result.direct.find(event=>String(event.enemy)===impact.target)!:result.direct[order];
          const hp=Math.max(0,bars.get(impact.target)!-direct.amount);
          assert.equal(impact.bar,hp,scenario.name);
          bars.set(impact.target,hp);
        }
        const counter=result.seen.impacts.findIndex(impact=>impact.incoming);
        assert(counter===-1||counter>=outgoing.length,scenario.name);
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});

const socialUrl=process.env.TRIBO_IMPACT_SOCIAL_URL;
test('duelo mostra o mesmo dano e reduz a vida nos dois navegadores', {skip:!socialUrl,timeout:90_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    async function player(name:string,role:string,profile:string){
      const page=await browser.newPage(devices[profile]);
      const auth=await page.request.post(socialUrl+'/api/auth/register',{
        data:{email:crypto.randomUUID()+'@tribo.test',password:'local-tribo-2027'},
      });
      assert(auth.ok(),await auth.text());
      const {token}=await auth.json();
      const headers={Authorization:'Bearer '+token};
      assert((await page.request.post(socialUrl+'/api/player',{headers,data:{name,class:role,female:true}})).ok());
      const social=async(data?:object)=>{
        const url=socialUrl+'/api/player/multiplayer';
        const response=data?await page.request.post(url,{headers,data}):await page.request.get(url,{headers});
        assert(response.ok(),await response.text());
        return (await response.json()).social as import('../shared/social.js').SocialView;
      };
      const {self}=await social();
      await page.addInitScript(token=>sessionStorage.setItem('tribo.session',token),token);
      await page.goto(socialUrl!);
      await page.getByRole('button',{name:'Pular tutorial',exact:true}).click({timeout:20_000});
      await page.locator('#world[aria-busy=false] canvas').waitFor({timeout:15_000});
      return {social,self,battle:page.getByRole('main',{name:'Batalha'})};
    }
    const a=await player('Taina','arqueiro','Desktop Chrome');
    const b=await player('Clara','mago','Pixel 7 landscape');
    await a.social({op:'duel-invite',target:b.self});
    const pending=(await b.social()).invitations.find(row=>row.from===a.self&&row.kind==='duel');
    assert(pending);
    await b.social({op:'invite-accept',id:pending.id});
    const attack=(player:typeof a)=>player.battle.getByRole('button',{name:'Atacar',exact:true});
    await Promise.all([attack(a).waitFor(),attack(b).waitFor()]);
    const mine=(player:typeof a)=>player.battle.locator('.hero .hp progress');
    const other=(player:typeof a)=>player.battle.locator('.pvp-foe .hp progress');
    let confirmedDamage=false;
    for(let attempt=0;attempt<5&&!confirmedDamage;attempt++){
      const {combat}=await a.social();
      assert(combat);
      const [actor,rival]=combat.actor===a.self?[a,b]:[b,a];
      const hpBefore=Number(await mine(rival).getAttribute('data-current'));
      const sent=await actor.social({op:'turn',id:combat.id,turn:combat.turn,action:'attack'});
      const direct=sent.combat?.last?.feedback.find(event=>event.target==='foe');
      assert(direct);
      const health=Math.max(0,hpBefore-direct.amount);
      const outgoing=actor.battle.locator('.damage-number.outgoing').first();
      const incoming=rival.battle.locator('.damage-number.incoming').first();
      await Promise.all([
        outgoing.waitFor({timeout:12_000}).then(async()=>assert.equal(Number(await other(actor).getAttribute('data-current')),health)),
        incoming.waitFor({timeout:12_000}).then(async()=>assert.equal(Number(await mine(rival).getAttribute('data-current')),health)),
      ]);
      confirmedDamage=direct.amount>0;
      await Promise.all([outgoing.waitFor({state:'detached'}),incoming.waitFor({state:'detached'})]);
    }
    assert(confirmedDamage);
  }finally{await browser.close();}
});

const syncScenarios=[
  {id:'mago:attack',version:1,name:'Atacar',url:mage,profile:'Desktop Chrome'},
  {id:'mago:bola_fogo',version:3,name:'Bola de Fogo',url:mage,profile:'Pixel 7',staff:'staff-red'},
  {id:'mago:explosao_arcana',version:2,name:'Ira dos Deuses',url:mage,profile:'Pixel 7 landscape',fury:true,contacts:4},
  {id:'guerreiro:corte_duplo',version:1,name:'Corte Duplo',url:warrior,profile:'Pixel 7',loadout:'1',contacts:2},
  {id:'guerreiro:corte_duplo',version:1,name:'Corte Duplo',url:warrior,profile:'Desktop Chrome',loadout:'1',staff:'armas03-machado-batalha',lethal:true},
  {id:'arqueiro:special',version:2,name:'Chuva Mortal',url:archer,profile:'Desktop Chrome',fury:true,contacts:4,activation:3},
] as const;

test('VFX-I.05.3 usa as cinco versões aprovadas e reduz HP em cada contato autorizado',
  {skip:!mage||!warrior||!archer,timeout:200_000},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    try{
      for(const scenario of syncScenarios){
        const page=await browser.newPage(devices[scenario.profile]);
        page.setDefaultTimeout(20_000);
        try{
          const {battle,frame}=await arena(page,scenario.url!,{
            loadout:'loadout' in scenario?scenario.loadout:'0',female:scenario.profile!=='Desktop Chrome',
            encounter:'lethal' in scenario?'3':'1',
            ...('staff' in scenario?{staff:scenario.staff}:{}),
          });
          const version=battle.locator(`canvas[data-studio-effect="${scenario.id}"][data-studio-version="${scenario.version}"]`).first();
          const result=await check(page,battle,async()=>{
            if('fury' in scenario){
              await battle.getByRole('button',{name:new RegExp('^'+scenario.name+' · Fúria 100%')}).click();
            }else if(scenario.name==='Atacar'){
              await battle.getByRole('button',{name:'Atacar',exact:true}).click();
            }else{
              await battle.getByRole('button',{name:'Habilidades',exact:true}).click();
              await frame.getByRole('button',{name:new RegExp('^'+scenario.name+' ·')}).press('Enter');
            }
          },async()=>{
            if('activation' in scenario){
              await battle.locator('canvas[data-studio-effect="arqueiro:special@activation"][data-studio-version="3"]').first().waitFor();
              assert.equal(await battle.locator('.damage-number.outgoing').count(),0);
            }
            await version.waitFor();
            await version.waitFor({state:'detached',timeout:12_000});
          });
          const expected='lethal' in scenario?(result.direct[0].kind==='hit'?1:2):'contacts' in scenario?scenario.contacts:1;
          const outgoing=result.seen.impacts.filter(event=>!event.incoming&&!event.periodic);
          assert.equal(result.direct.length,expected,scenario.name);
          assert.equal(outgoing.length,expected,scenario.name);
          const hp=new Map(result.seen.initial);
          for(const [index,impact] of outgoing.entries()){
            const feedback='fury' in scenario?
              result.direct.find(event=>String(event.enemy)===impact.target)!:result.direct[index];
            const value=Math.max(0,hp.get(impact.target)!-feedback.amount);
            assert.equal(impact.bar,value,scenario.name);
            hp.set(impact.target,value);
            if(value===0) assert(!result.incoming.some(event=>String(event.enemy)===impact.target),scenario.name);
          }
          if(expected>1) assert(outgoing.at(-1)!.at-outgoing[0].at>50,scenario.name);
          const counter=result.seen.impacts.findIndex(event=>event.incoming&&!event.periodic);
          assert(counter<0||counter>=expected,scenario.name);
        }catch(error){throw new Error('Falha em '+scenario.name,{cause:error});}
        finally{await page.close();}
      }
    }finally{await browser.close();}
  });
