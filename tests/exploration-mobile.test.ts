import {explorePoint} from '../shared/exploration.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chromium,type Page} from 'playwright';
import {apply,newPlayer} from '../server/rules.js';

const base=process.env.TRIBO_TEST_URL;
test('a coleta tem progresso e cancelamento, e o elixir antigo carrega a arte nova na mochila', {skip:!base,timeout:50_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const mobile of [true,false]){
      const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1150,height:800},isMobile:mobile,hasTouch:mobile});
      try{
        const page=await context.newPage();
        page.setDefaultTimeout(9000);
        const errors:string[]=[];
        page.on('pageerror',error=>errors.push(error.message));
        await page.addInitScript(()=>sessionStorage.setItem('tribo.session','coleta-teste'));
        const p=newPlayer('Coleteira','arqueiro',true);
        p.xpElixirs=1;
        let revision=0;
        const reply=()=>({save:{revision,state:p},serverNow:Date.now()});
        await page.route('**/api/player',r=>r.fulfill({json:reply()}));
        await page.route('**/api/player/action',r=>{
          const result=apply(p,r.request().postDataJSON(),()=>.5,Date.now());
          revision++;
          return r.fulfill({json:{...reply(),result}});
        });
        await page.goto(base!);
        const canvas=page.locator('#world[aria-busy=false] canvas');
        await canvas.waitFor();
        const dialog=page.getByRole('dialog');
        const click=async(el:ReturnType<Page['locator']>)=>mobile?el.tap():el.click();
        const step=async(dx:number,dy:number)=>{
          const box=(await canvas.boundingBox())!;
          const x=box.x+box.width/2+dx*32*1.05,y=box.y+box.height/2+dy*32*1.05;
          if(mobile) await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
        };
        await click(page.getByRole('button',{name:'Inventário',exact:true}));
        await dialog.getByRole('button',{name:/Elixir de experiência/}).waitFor();
        await page.waitForFunction(()=>{
          const image=document.querySelector<HTMLImageElement>('dialog img[src*="pocao_experiencia"]');
          return image?.complete&&image.naturalWidth===264;
        });
        await click(dialog.getByRole('button',{name:'Fechar',exact:true}));
        const wood=explorePoint('vale-madeira-trilha')!.position;
        await click(page.getByRole('button',{name:'Afastar mapa'}));
        await step((wood.x-p.pos.x)/1.28,(wood.y-p.pos.y)/1.28);
        await dialog.getByRole('heading',{name:'Madeira caída'}).waitFor();
        assert.deepEqual(p.pos,wood);
        await click(dialog.getByRole('button',{name:'Coletar',exact:true}));
        await dialog.getByRole('progressbar',{name:'Progresso da coleta'}).waitFor();
        assert.equal(p.exploration?.stock?.madeira,undefined);
        const cancelled=page.waitForResponse(r=>r.url().endsWith('/api/player/action')&&r.request().postDataJSON().action==='gatherCancel');
        await click(dialog.getByRole('button',{name:'Cancelar coleta'}));
        assert.equal((await cancelled).status(),200);
        assert.equal(p.exploration?.pending,undefined);
        await step(0,0);
        await click(dialog.getByRole('button',{name:'Coletar',exact:true}));
        await dialog.getByText(/Esgotado/).waitFor();
        assert.equal(p.exploration?.stock?.madeira,2);
        await click(dialog.getByRole('button',{name:'Fechar',exact:true}));
        await click(page.getByRole('button',{name:'Inventário',exact:true}));
        const cell=dialog.getByRole('button',{name:/Madeira/});
        await cell.waitFor();
        assert.match(await cell.locator('img.item-icon').getAttribute('src')??'',/madeira/);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    }
  }finally{await browser.close();}
});
