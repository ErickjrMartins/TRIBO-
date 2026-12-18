import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {chromium} from 'playwright';
import {artifactDefinition} from '../shared/artifacts.js';
import type {Player} from '../shared/game.js';
import {npcDefinition} from '../shared/npcs.js';

const url=process.env.TRIBO_FUSION_URL;
const dbPath=process.env.TRIBO_FUSION_DB;
const captures=process.env.TRIBO_FUSION_CAPTURES;

test('Elara oferece seleção, confirmação, fusão e histórico com mouse e toque', {skip:!url||!dbPath,timeout:90_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const mobile of [false,true]){
      const viewport=mobile?{width:390,height:844}:{width:1280,height:720};
      const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile});
      try{
        page.setDefaultTimeout(12000);
        const email=crypto.randomUUID()+'@localhost.test';
        const auth=await page.request.post(url+'/api/auth/register',{data:{email,password:'Fusao-navegador'}});
        assert.ok(auth.ok());
        const {token}=await auth.json();
        const headers={Authorization:'Bearer '+token};
        assert.ok((await page.request.post(url+'/api/player',{headers,data:{name:'Ayla',class:'arqueiro',female:true}})).ok());
        assert.ok((await page.request.post(url+'/api/player/action',{headers,data:{revision:0,action:'tutorialSkip'}})).ok());
        const db=new DatabaseSync(dbPath!);
        try{
          const row=db.prepare('SELECT state,owner FROM characters JOIN accounts USING(owner) WHERE email=?').get(email)!;
          const p=JSON.parse(String(row.state)) as Player;
          Object.assign(p,{level:35,gold:2500,runeCoins:2,pos:npcDefinition('elara').position,npcsMet:['elara']});
          for(const [index,key] of ['rubi-forca-1','rubi-forca-1','rubi-forca-1','rubi-forca-1','gema-vitalidade-2','runa-resistencia-2'].entries()){
            p.items.push({...artifactDefinition('exp03-artefato-'+key)!.gear,id:'demo-'+index,origin:'Teste de fusão',
              ...(index===0?{fusionLocked:true}:{})});
          }
          db.prepare('UPDATE characters SET state=?,revision=revision+1 WHERE owner=?').run(JSON.stringify(p),row.owner);
        }finally{db.close();}
        await page.addInitScript(session=>sessionStorage.setItem('tribo.session',session),token);
        await page.goto(url!);
        await page.locator('#world[aria-busy=false] canvas').waitFor();
        const tap=async(name:string)=>{const button=page.getByRole('button',{name,exact:true});await (mobile?button.tap():button.click());};
        const shot=async(name:string)=>{
          if(!captures) return;
          await mkdir(captures,{recursive:true});
          await page.screenshot({path:join(captures,(mobile?'android-':'pc-')+name+'.jpg'),type:'jpeg',quality:83});
        };
        const open=async()=>{
          await tap('Menu');
          await tap('Ir à Alquimista Elara');
          await tap('Fusão de artefatos');
        };
        if(mobile) await tap('Girar para vertical');
        await open();
        const dialog=page.getByRole('dialog');
        const boxes=dialog.getByRole('checkbox');
        assert.equal(await boxes.count(),4);
        assert.ok(await boxes.first().isDisabled());
        assert.ok(await dialog.getByText('Cópia 1 · Protegido').isVisible());
        assert.ok(await dialog.getByRole('button',{name:'Revisar fusão'}).isDisabled());
        for(let index=1;index<=3;index++){
          if(mobile) await boxes.nth(index).tap();
          else await boxes.nth(index).check();
          assert.ok(await boxes.nth(index).isChecked());
        }
        await dialog.getByText('Comparar com o equipamento em uso').click();
        assert.match(await dialog.getByRole('row',{name:/Força física/}).innerText(),/\+12/);
        await shot('previa');
        await tap('Revisar fusão');
        await dialog.getByRole('heading',{name:'Confirmar fusão'}).waitFor();
        assert.ok(await dialog.getByText('3 × Rubi da Força · Incomum').isVisible());
        await tap('Confirmar fusão');
        await dialog.getByRole('heading',{name:'Fusão concluída'}).waitFor();
        assert.ok(await dialog.getByText('Artefato entregue na mochila.').isVisible());
        assert.ok(await page.locator('.fusion-success-art img').first().evaluate((image:HTMLImageElement)=>image.complete&&image.naturalWidth===264));
        await shot('resultado');
        await tap('Voltar às receitas');
        await tap('Receitas especiais');
        assert.equal(await dialog.getByRole('combobox',{name:'Receita de artefato'}).inputValue(),'tesseracto-guardiao');
        const hybrids=dialog.getByRole('checkbox');
        for(const checkbox of await hybrids.all()){
          if(mobile) await checkbox.tap();
          else await checkbox.check();
        }
        await tap('Revisar fusão');
        await tap('Confirmar fusão');
        await dialog.getByRole('heading',{name:'Fusão concluída'}).waitFor();
        assert.ok(await dialog.getByRole('heading',{name:'Tesseracto do Guardião'}).isVisible());
        await page.reload();
        await page.locator('#world[aria-busy=false] canvas').waitFor();
        if(mobile){
          await page.setViewportSize({width:844,height:390});
          if(await page.locator('html').getAttribute('data-layout')==='portrait') await tap('Girar para horizontal');
        }
        await open();
        await tap('Histórico');
        assert.equal(await dialog.locator('.fusion-history-entry').count(),2);
        assert.ok(await dialog.getByText('Tesseracto do Guardião',{exact:true}).isVisible());
        assert.ok(await dialog.getByText('Rubi da Força · Raro',{exact:true}).isVisible());
        assert.ok(await dialog.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
        await shot('historico');
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});
