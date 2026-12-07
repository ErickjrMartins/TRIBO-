import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium,type Page} from 'playwright';

const base=process.env.TRIBO_TEST_URL;
const launch=()=>chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});

async function credentials(page:Page,email:string){
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill('Freixo-de-teste-17');
}
const playback=(page:Page,state:string)=>page.locator('.login-art[data-playback="'+state+'"]');

test('a abertura inicia sozinha, dura 12 s e entrega ao loop contínuo de 4 s',{skip:!base,timeout:33_000},async()=>{
  const browser=await launch();
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
    await page.goto(base!);
    const art=playback(page,'opening');
    await art.waitFor();
    const opening=art.locator('video').first();
    const idle=page.locator('video').last();
    const initial=await opening.evaluate((video:HTMLVideoElement)=>({
      width:video.videoWidth,height:video.videoHeight,duration:video.duration,muted:video.muted,
      inline:video.playsInline,controls:video.controls,loop:video.loop,
    }));
    assert.deepEqual(initial,{width:720,height:1280,duration:12,muted:true,inline:true,controls:false,loop:false});
    await page.waitForFunction(()=>document.querySelectorAll('video')[1]?.readyState>=2);
    await credentials(page,'loop@example.test');
    await page.getByRole('button',{name:'Entrar',exact:true}).waitFor();
    await playback(page,'loop').waitFor({timeout:18_000});
    assert.deepEqual(await idle.evaluate((video:HTMLVideoElement)=>[video.duration,video.loop,video.paused,video.hasAttribute('controls')]),[4,true,false,false]);
    await idle.evaluate((video:HTMLVideoElement)=>{video.currentTime=3.9;});
    await page.waitForFunction(()=>{const video=document.querySelectorAll('video')[1];return video&&!video.paused&&video.currentTime>0&&video.currentTime<1;});
    assert.equal(await page.locator('video').first().getAttribute('src'),null);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('o último quadro fica visível enquanto a rede atrasa o loop',{skip:!base,timeout:18_000},async()=>{
  const browser=await launch();
  try{
    const page=await browser.newPage();
    let serveLoop:()=>void=()=>{};
    const waiting=new Promise<void>(resolve=>{serveLoop=resolve;});
    await page.route('**/*Loop-*.mp4',async route=>{await waiting;await route.continue();});
    await page.goto(base!);
    const intro=playback(page,'opening').locator('video').first();
    await intro.waitFor();
    await intro.evaluate((video:HTMLVideoElement)=>{video.currentTime=11.85;});
    const transition=playback(page,'transition');
    await transition.waitFor();
    assert.equal(await transition.locator('img').last().isVisible(),true);
    assert.match(await transition.locator('img').last().getAttribute('src')??'',/Ultimo_Quadro/);
    assert.equal(await page.getByRole('button',{name:'Entrar',exact:true}).isEnabled(),true);
    serveLoop();
    await playback(page,'loop').waitFor();
  }finally{await browser.close();}
});

test('o login fica disponível no celular, tablet e PC com vídeo ausente, bloqueado ou movimento reduzido',{skip:!base,timeout:42_000},async()=>{
  const browser=await launch();
  try{
    for(const [viewport,behavior] of [
      [{width:390,height:844},'missing'],[{width:820,height:1180},'reduced'],[{width:1440,height:900},'blocked'],
    ] as const){
      const mobile=behavior!=='blocked';
      const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:behavior==='reduced'?'reduce':'no-preference'});
      try{
        if(behavior==='missing') await page.route('**/*Abertura-*.mp4',route=>route.abort());
        if(behavior==='blocked') await page.addInitScript(()=>{
          HTMLMediaElement.prototype.play=async()=>{throw new DOMException('Reprodução automática bloqueada','NotAllowedError');};
        });
        const errors:string[]=[];
        page.on('pageerror',error=>errors.push(error.message));
        await page.goto(base!);
        await playback(page,'static').waitFor();
        await page.locator('.login-art img').first().evaluate((image:HTMLImageElement)=>image.decode());
        await credentials(page,'mesa@example.test');
        assert.equal(await page.getByRole('button',{name:'Entrar',exact:true}).isVisible(),true);
        const art=await page.locator('.login-art img').first().evaluate((image:HTMLImageElement)=>({
          size:[image.naturalWidth,image.naturalHeight],fit:getComputedStyle(image).objectFit,
          overflow:document.documentElement.scrollWidth>innerWidth,
        }));
        assert.deepEqual(art,{size:[720,1280],fit:'contain',overflow:false});
        if(behavior==='missing'){
          await page.getByLabel('Senha').focus();
          await page.evaluate(()=>{
            Object.defineProperty(visualViewport,'height',{value:400,configurable:true});
            visualViewport!.dispatchEvent(new Event('resize'));
          });
          const viewportTarget=page.locator('.login-viewport');
          assert.equal(Math.round((await viewportTarget.boundingBox())!.height),400);
          await page.getByRole('button',{name:'Criar conta'}).scrollIntoViewIfNeeded();
          assert.ok((await page.getByRole('button',{name:'Criar conta'}).boundingBox())!.y<400);
        }
        assert.deepEqual(errors,[]);
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});

test('senha incorreta mantém a abertura e cadastro entra cedo; ajuda, pulos e retomada salvam de verdade',{skip:!base,timeout:55_000},async()=>{
  const browser=await launch();
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base!);
    await playback(page,'opening').waitFor();
    const media=await page.$$('video');
    const email='tutorial-'+Date.now()+'@example.test';
    await credentials(page,email);
    const failed=page.waitForResponse(response=>response.url().endsWith('/auth/login')&&response.status()===401);
    await page.getByRole('button',{name:'Entrar',exact:true}).tap();
    await failed;
    await page.locator('#notice').filter({hasText:'E-mail ou senha inválidos.'}).waitFor();
    assert.equal(await media[0].evaluate(video=>video.paused),false);
    await page.getByRole('button',{name:'Criar conta'}).tap();
    await page.getByRole('heading',{name:'Escolha seu personagem'}).waitFor();
    for(const video of media) assert.deepEqual(await video.evaluate(element=>[element.paused,element.hasAttribute('src')]),[true,false]);
    await page.getByRole('textbox',{name:'Nome do personagem'}).fill('Guia do Vale');
    await page.getByRole('button',{name:/^Maga Bola de Fogo/}).tap();
    await page.getByRole('button',{name:'Entrar no mapa'}).tap();
    const coach=page.getByRole('complementary',{name:'Tutorial do TRIBO'});
    await coach.getByText(/Bem-vindo ao TRIBO/).waitFor();
    await coach.getByRole('button',{name:'Pular tutorial'}).tap();
    await coach.waitFor({state:'hidden'});
    const menu=()=>page.getByRole('navigation',{name:'Navegação do jogo'}).getByRole('button',{name:'Menu'});
    const modal=page.getByRole('dialog');
    await menu().tap();
    await modal.getByRole('button',{name:'Tutorial e Ajuda'}).tap();
    assert.equal(await modal.locator('details').count(),13);
    await modal.getByText('Atributos',{exact:true}).tap();
    await modal.getByText(/Escudo reduz o dano/).waitFor();
    await modal.getByRole('button',{name:'Repetir tutorial'}).tap();
    await modal.getByRole('button',{name:'Confirmar e repetir'}).tap();
    await coach.getByText('Movimentação',{exact:true}).waitFor();
    const canvas=page.locator('#world[aria-busy=false] canvas');
    await canvas.waitFor();
    const bounds=(await canvas.boundingBox())!;
    await page.touchscreen.tap(bounds.x+bounds.width/2+2*32*1.05,bounds.y+bounds.height/2);
    await coach.getByText('Ancião Aldren',{exact:true}).waitFor();
    await page.reload();
    await coach.getByText('Ancião Aldren',{exact:true}).waitFor();
    await coach.getByRole('button',{name:'Pular etapa'}).tap();
    await coach.getByText('Primeira batalha',{exact:true}).waitFor();
    const state=await page.evaluate(async()=>{
      const token=sessionStorage.getItem('tribo.session');
      return (await (await fetch('/api/player',{headers:{authorization:'Bearer '+token}})).json()).save.state;
    });
    assert.deepEqual(state.tutorial.completed,['move']);
    assert.deepEqual(state.tutorial.skipped,['npc']);
    assert.equal(state.tutorial.step,2);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});
