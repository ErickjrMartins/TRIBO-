import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {chromium} from 'playwright';
import {landmarks} from '../shared/adventure.js';
import {legacyShopGear} from '../shared/shop.js';
import type {Player} from '../shared/game.js';

const url=process.env.TRIBO_CUTOVER_URL;
const dbPath=process.env.TRIBO_CUTOVER_DB;
const captures=process.env.TRIBO_CUTOVER_CAPTURES;
const legacy=legacyShopGear.find(({gear})=>gear.definition==='robe-traveler')!.gear;
const tabs=['Armas','Artefatos','Poções','Materiais','Skins','Kits','Moedas Rúnicas'];

test('PC e Android exibem só os encaixes ativos e a loja separa os produtos pelas sete abas',
  {skip:!url||!dbPath,timeout:95_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const mobile of [false,true]){
      const viewport=mobile?{width:390,height:844}:{width:1280,height:720};
      const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile});
      try{
        page.setDefaultTimeout(12000);
        const email=crypto.randomUUID()+'@localhost.test';
        const registration=await page.request.post(url+'/api/auth/register',{data:{email,password:'equipamento-local'}});
        assert.ok(registration.ok());
        const {token}=await registration.json();
        const headers={Authorization:'Bearer '+token};
        assert.ok((await page.request.post(url+'/api/player',{headers,data:{name:'Elena',class:'mago',female:true}})).ok());
        assert.ok((await page.request.post(url+'/api/player/action',{headers,data:{revision:0,action:'tutorialSkip'}})).ok());
        const db=new DatabaseSync(dbPath!);
        try{
          const row=db.prepare('SELECT state,owner FROM characters JOIN accounts USING(owner) WHERE email=?').get(email)!;
          const p=JSON.parse(String(row.state)) as Player;
          Object.assign(p,{pos:landmarks.merchant,level:15,gold:500,gems:{rubi:2}});
          p.items.push({...legacy,id:'manto-auditado',origin:'Teste anterior'});
          p.equipped.Capa='manto-auditado';
          db.prepare('UPDATE characters SET state=?,revision=revision+1 WHERE owner=?').run(JSON.stringify(p),row.owner);
        }finally{db.close();}
        await page.addInitScript(session=>sessionStorage.setItem('tribo.session',session),token);
        await page.goto(url!);
        await page.locator('#world[aria-busy=false] canvas').waitFor();
        const tap=async(name:string)=>{
          const button=page.getByRole('button',{name,exact:true});
          await (mobile?button.tap():button.click());
        };
        const capture=async(name:string)=>{
          if(!captures) return;
          await mkdir(captures,{recursive:true});
          await page.screenshot({path:join(captures,(mobile?'android-':'pc-')+name+'.jpg'),type:'jpeg',quality:83});
        };
        if(mobile) await tap('Girar para vertical');
        await tap('Campeão');
        const group=page.getByRole('group',{name:'Espaços de artefatos'});
        assert.equal(await group.getByRole('button').count(),8);
        assert.equal(await page.getByRole('group',{name:'Espaços de equipamento'}).getByRole('button').count(),2);
        await group.getByRole('button',{name:/Colar · Colar do Acervo/}).scrollIntoViewIfNeeded();
        assert.ok(await group.getByRole('button',{name:/Colar · Colar do Acervo/}).isVisible());
        assert.equal(await page.locator('#modal [data-slot="Capa"]').count(),0);
        await capture('equipamentos');
        await tap('Fechar');
        await tap('Loja');
        const nav=page.getByRole('navigation',{name:'Categorias da loja'});
        assert.deepEqual(await nav.getByRole('button').allTextContents(),tabs);
        const stock=page.locator('.shop-section');
        assert.equal(await stock.getAttribute('data-shop-section'),'Armas');
        assert.ok(await stock.getByRole('button',{name:/Cajado da Brasa/}).count());
        assert.equal(await stock.getByRole('button',{name:/Colar do Acervo/}).count(),0);
        await tap('Artefatos');
        assert.ok(await stock.getByRole('button',{name:/Colar do Acervo/}).count());
        assert.equal(await stock.getByRole('button',{name:/Cajado da Brasa/}).count(),0);
        await capture('artefatos-loja');
        const item=stock.getByRole('button',{name:/Rubi da Força/}).first();
        await (mobile?item.tap():item.click());
        const buy=page.getByRole('button',{name:/^Comprar · /});
        await (mobile?buy.tap():buy.click());
        await stock.waitFor();
        assert.equal(await stock.getAttribute('data-shop-section'),'Artefatos');
        await tap('Poções');
        assert.equal(await stock.getAttribute('data-shop-section'),'Poções');
        assert.ok(await stock.locator('.inventory-item').count());
        assert.equal(await stock.getByRole('button',{name:/Rubi da Força/}).count(),0);
        await tap('Materiais');
        assert.ok(await stock.getByRole('button',{name:/Rubi ×2/}).isVisible());
        for(const tab of ['Skins','Kits','Moedas Rúnicas']){
          await tap(tab);
          assert.equal(await stock.locator('.inventory-item').count(),0);
        }
        await tap('Livros de habilidades');
        assert.equal(await stock.getAttribute('data-shop-section'),'Livros de habilidades');
        assert.ok(await stock.locator('.inventory-item').count());
        assert.ok(await page.getByRole('dialog').evaluate(dialog=>dialog.scrollWidth<=dialog.clientWidth+1));
        if(mobile){
          await tap('Fechar');
          await page.setViewportSize({width:844,height:390});
          await tap('Girar para horizontal');
          await tap('Loja');
          await tap('Artefatos');
          assert.deepEqual(await nav.getByRole('button').allTextContents(),tabs);
          assert.ok(await nav.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
          await capture('loja-horizontal');
        }
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});
