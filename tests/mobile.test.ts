import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chromium} from 'playwright';

const base=process.env.TRIBO_TEST_URL;
test('toque, combate, vitória e recuperação do mesmo personagem', {skip:!base,timeout:45_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const viewport of [{width:390,height:844},{width:320,height:640}]){
      const context=await browser.newContext({viewport,isMobile:true,hasTouch:true});
      try{
        const page=await context.newPage();
        const errors:string[]=[];
        page.on('pageerror',error=>errors.push(error.message));
        const email=crypto.randomUUID()+'@example.com';
        async function auth(label:string){
          await page.getByLabel('E-mail').fill(email);
          await page.getByLabel('Senha').fill('teste-tribo-2026');
          await page.getByRole('button',{name:label,exact:true}).tap();
        }
        await page.goto(base!);
        await auth('Criar conta');
        await page.getByRole('heading',{name:'Escolha seu personagem'}).waitFor();
        assert.equal(await page.locator('.choice').count(),6);
        await page.getByLabel('Nome do personagem').fill('Iara');
        await page.getByRole('button',{name:/Maga Bola de Fogo/}).tap();
        await page.getByRole('button',{name:'Entrar no mapa'}).tap();
        const canvas=page.locator('#world canvas');
        await canvas.waitFor();
        const box=await canvas.boundingBox();
        assert.ok(box);
        assert.ok(box.width<=viewport.width);
        const tap=(x:number,y:number)=>page.touchscreen.tap(box.x+box.width*x/352,box.y+box.height*y/416);
        const moved=page.waitForResponse(r=>r.url().endsWith('/api/player/action')&&r.request().postDataJSON().action==='move');
        await tap(176,304);
        assert.equal((await moved).status(),200);
        await page.waitForFunction(()=>document.querySelector(".summary")?.textContent?.includes("Iara"));
        await tap(176,272);
        await page.getByRole('button',{name:'Enfrentar'}).tap();
        await page.getByRole('button',{name:'Habilidades'}).tap();
        await page.getByRole('button',{name:/Bola de Fogo/}).tap();
        await page.getByRole('heading',{name:'Vitória'}).waitFor();
        assert.match(await page.locator('dialog').innerText(),/25 XP.*10 ouro/);
        await page.getByRole('button',{name:'Fechar'}).tap();
        await page.getByRole('button',{name:'Inventário'}).tap();
        await page.getByText('Cajado de aprendiz').waitFor();
        await page.getByRole('button',{name:'Fechar'}).tap();
        await page.getByRole('button',{name:'Sair'}).tap();
        await auth('Entrar');
        await page.getByText('Iara · Nv. 1').waitFor();
        assert.match(await page.locator('.summary').innerText(),/10 ouro/);
        assert.match(await page.locator('.xp').innerText(),/25\/100/);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    }
  }finally{await browser.close();}
});
