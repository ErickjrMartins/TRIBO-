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
        page.setDefaultTimeout(8000);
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
        const tap=async(x:number,y:number)=>{
          const current=await canvas.boundingBox();
          assert.ok(current);
          await page.touchscreen.tap(current.x+current.width*x/352,current.y+current.height*y/416);
        };
        const moved=page.waitForResponse(r=>r.url().endsWith('/api/player/action')&&r.request().postDataJSON().action==='move');
        await tap(176,304);
        assert.equal((await moved).status(),200);
        await page.waitForFunction(()=>document.querySelector(".summary")?.textContent?.includes("Iara"));
        await tap(176,272);
        await page.getByRole('button',{name:'Enfrentar'}).tap();
        const arena=page.getByRole('main',{name:'Batalha'});
        const size=await arena.boundingBox();
        assert.deepEqual(size,{x:0,y:0,...viewport});
        const actions=await arena.getByRole('navigation').boundingBox();
        assert.ok(actions && actions.y+actions.height>=viewport.height-16);
        const art=await arena.locator('.hero .fighter-art').boundingBox();
        const hp=await arena.getByRole('progressbar',{name:'HP',exact:true}).boundingBox();
        const mp=await arena.getByRole('progressbar',{name:'MP',exact:true}).boundingBox();
        assert.ok(art&&hp&&mp&&art.y+art.height<hp.y&&hp.y<mp.y);
        assert.equal(await arena.getAttribute('data-terrain'),'forest');
        assert.equal(await arena.getByRole('progressbar',{name:'HP do inimigo'}).count(),1);
        assert.equal(await arena.getByRole('progressbar',{name:'Vida do chefão'}).count(),0);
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
        await canvas.waitFor();
        const movedNorth=page.waitForResponse(r=>r.url().endsWith('/api/player/action')&&r.request().postDataJSON().action==='move');
        await tap(176,80);
        assert.equal((await movedNorth).status(),200);
        await tap(176,48);
        await page.getByRole('button',{name:'Enfrentar'}).tap();
        await arena.getByRole('heading',{name:'Guardião do Freixo'}).waitFor();
        const bossHp=await arena.getByRole('progressbar',{name:'Vida do chefão'}).boundingBox();
        const bossArt=await arena.locator('.foe .fighter-art').boundingBox();
        assert.ok(bossHp&&bossArt&&bossHp.y+bossHp.height<bossArt.y);
        assert.equal(await arena.getByRole('progressbar',{name:'HP do inimigo'}).count(),0);
        assert.equal(await arena.getAttribute('data-terrain'),'ruins');
        const mana=arena.getByRole('progressbar',{name:'MP',exact:true});
        assert.equal(await mana.getAttribute('value'),'108');
        await arena.getByRole('button',{name:'Habilidades'}).tap();
        await page.getByRole('button',{name:/Bola de Fogo/}).tap();
        await page.waitForFunction(()=>document.querySelector('#battle .mp progress')?.getAttribute('value')==='96');
        assert.equal(await mana.getAttribute('value'),'96');
        const landscape={width:viewport.height,height:viewport.width};
        await page.setViewportSize(landscape);
        assert.deepEqual(await arena.boundingBox(),{x:0,y:0,...landscape});
        const landscapeActions=await arena.getByRole('navigation').boundingBox();
        assert.ok(landscapeActions&&landscapeActions.y+landscapeActions.height>=landscape.height-16);
        const attack=await arena.getByRole('button',{name:'Atacar'}).boundingBox();
        const flee=await arena.getByRole('button',{name:'Fugir'}).boundingBox();
        assert.ok(attack&&flee&&attack.y===flee.y);
        assert.equal(await mana.getAttribute('value'),'96');
        await page.getByRole('button',{name:'Fugir'}).tap();
        await page.getByRole('heading',{name:'Retirada'}).waitFor();
        await page.getByRole('button',{name:'Fechar'}).tap();
        const map=await page.locator('#world').boundingBox();
        const hud=await page.locator('#screen').boundingBox();
        assert.ok(map&&hud&&map.x+map.width<hud.x);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    }
  }finally{await browser.close();}
});
