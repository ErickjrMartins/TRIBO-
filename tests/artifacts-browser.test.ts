import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {chromium} from 'playwright';
import {artifactDefinition} from '../shared/artifacts.js';
import type {Player} from '../shared/game.js';

const url=process.env.TRIBO_ARTIFACTS_URL;
const dbPath=process.env.TRIBO_ARTIFACTS_DB;
const captures=process.env.TRIBO_ARTIFACTS_CAPTURES;

test('artefatos no navegador com mouse, toque, comparação, troca e recarga',{skip:!url||!dbPath,timeout:75_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const mobile of [false,true]){
      const viewport=mobile?{width:390,height:844}:{width:1280,height:720};
      const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
      try{
        page.setDefaultTimeout(12000);
        const email=crypto.randomUUID()+'@localhost.test';
        const auth=await page.request.post(url+'/api/auth/register',{data:{email,password:'Artefato-navegador'}});
        assert.ok(auth.ok());
        const {token}=await auth.json();
        const headers={Authorization:'Bearer '+token};
        assert.ok((await page.request.post(url+'/api/player',{headers,data:{name:'Ayla',class:'arqueiro',female:true}})).ok());
        assert.ok((await page.request.post(url+'/api/player/action',{headers,data:{revision:0,action:'tutorialSkip'}})).ok());
        const db=new DatabaseSync(dbPath!);
        try{
          const row=db.prepare('SELECT state,owner FROM characters JOIN accounts USING(owner) WHERE email=?').get(email)!;
          const state=JSON.parse(String(row.state)) as Player;
          state.level=15;
          for(const [index,key] of ['safira-agilidade-2','anel-ametista-7','rubi-forca-2'].entries()){
            const {gear}=artifactDefinition('exp03-artefato-'+key)!;
            state.items.push({...gear,id:'browser-'+index,origin:'Teste'});
          }
          state.artifactMaterials={'essencia-fogo':3};
          db.prepare('UPDATE characters SET state=?,revision=revision+1 WHERE owner=?').run(JSON.stringify(state),row.owner);
        }finally{db.close();}
        await page.addInitScript(session=>sessionStorage.setItem('tribo.session',session),token);
        await page.goto(url!);
        await page.locator('#world[aria-busy=false] canvas').waitFor();
        const tap=async(name:string|RegExp)=>{
          const button=page.getByRole('button',{name,exact:typeof name==='string'});
          await (mobile?button.tap():button.click());
        };
        const screenshot=async(name:string)=>{
          if(!captures) return;
          await mkdir(captures,{recursive:true});
          await page.screenshot({path:join(captures,(mobile?'celular-':'pc-')+name+'.jpg'),type:'jpeg',quality:83});
        };
        if(mobile) await tap('Girar para vertical');
        const layout=mobile?'portrait':'landscape';
        await page.waitForFunction(mode=>document.documentElement.dataset.layout===mode,layout);
        await tap('Campeão');
        const slots=page.getByRole('group',{name:'Espaços de artefatos'});
        assert.equal(await slots.getByRole('button').count(),8);
        assert.equal(await page.getByRole('group',{name:'Espaços de equipamento'}).getByRole('button').count(),12);
        await slots.getByRole('button',{name:'Pedra · Vazio'}).scrollIntoViewIfNeeded();
        const fits=await slots.evaluate(grid=>grid.scrollWidth<=grid.clientWidth);
        assert.ok(fits);
        await screenshot('ficha');
        await tap('Anel · Vazio');
        await tap(/Anel de Ametista/);
        assert.ok(await page.getByRole('button',{name:'Equipar',exact:true}).isDisabled());
        assert.ok(await page.getByText(/Nível 50 necessário/).isVisible());
        await tap('Fechar');
        await tap('Campeão');
        await tap('Pedra · Vazio');
        await tap(/Safira da Agilidade/);
        const agi=page.getByRole('row',{name:/Agilidade/});
        assert.match(await agi.innerText(),/\+10/);
        assert.ok(await page.getByRole('row',{name:/Precisão/}).isVisible());
        assert.ok(await page.getByRole('row',{name:/Esquiva/}).isVisible());
        assert.ok(await page.getByText(/Seus golpes físicos usam Força/).isVisible());
        const image=page.locator('img.bag-preview');
        assert.ok(await image.evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth===264));
        await screenshot('comparacao');
        await tap('Equipar');
        await slots.getByRole('button',{name:/Pedra · Safira/}).waitFor();
        await tap(/Pedra · Safira/);
        await tap('Trocar equipamento');
        await tap(/Rubi da Força/);
        assert.match(await page.getByRole('row',{name:/Agilidade/}).innerText(),/-10/);
        assert.match(await page.getByRole('row',{name:/Força física/}).innerText(),/\+12/);
        await tap('Equipar');
        await slots.getByRole('button',{name:/Pedra · Rubi/}).waitFor();
        await page.reload();
        await page.locator('#world[aria-busy=false] canvas').waitFor();
        await tap('Campeão');
        await slots.getByRole('button',{name:/Pedra · Rubi/}).waitFor();
        await tap('Fechar');
        await tap('Inventário');
        await tap('Artefatos');
        assert.equal(await page.locator('.bag-card').count(),2);
        await tap('Materiais');
        await tap(/Essência de Fogo/);
        assert.ok(await page.getByText(/Quantidade 3/).isVisible());
        assert.ok(await page.locator('img.bag-preview').evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth===264));
        if(mobile){
          await tap('Fechar');
          await page.setViewportSize({width:844,height:390});
          if(await page.locator('html').getAttribute('data-layout')==='portrait') await tap('Girar para horizontal');
          await page.waitForFunction(()=>document.documentElement.dataset.layout==='landscape');
          await tap('Campeão');
          await slots.getByRole('button',{name:/Pedra · Rubi/}).waitFor();
          assert.ok(await slots.evaluate(grid=>grid.scrollWidth<=grid.clientWidth));
          await screenshot('horizontal');
        }
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});
