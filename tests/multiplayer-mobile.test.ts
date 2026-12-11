import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium,type Page} from 'playwright';
import {home} from '../shared/game.js';

const url=process.env.TRIBO_SOCIAL_URL;
test('sessões de navegador independentes mostram presença, amizade, chat e duelo em dois formatos',{skip:!url,timeout:110_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const registration=async(page:Page,name:string,role:string,step=false)=>{
      const login=await page.request.post(url+'/api/auth/register',{data:{email:crypto.randomUUID()+'@localhost.test',password:'Senha-mobile-tribo20'}});
      assert.ok(login.ok());
      const {token}=await login.json();
      const headers={Authorization:'Bearer '+token};
      assert.ok((await page.request.post(url+'/api/player',{headers,data:{name,class:role,female:false}})).ok());
      if(step){
        const moved=await page.request.post(url+'/api/player/action',{headers,data:{action:'move',revision:0,x:home.x+1,y:home.y}});
        assert.ok(moved.ok(),await moved.text());
        await new Promise(resolve=>setTimeout(resolve,240));
      }
      await page.addInitScript(session=>sessionStorage.setItem('tribo.session',session),token);
      await page.goto(url!);
      await page.getByRole('button',{name:'Pular tutorial',exact:true}).tap();
      await page.locator('#world[aria-busy=false] canvas').waitFor();
      return headers;
    };
    const a=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const b=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const suffix=crypto.randomUUID().slice(0,5);
    const names=['Luma '+suffix,'Raul '+suffix];
    const headersA=await registration(a,names[0],'mago');
    const headersB=await registration(b,names[1],'guerreiro',true);
    const errors:string[]=[];
    for(const page of [a,b]) page.on('pageerror',error=>errors.push(error.message));
    const near=()=>a.request.get(url+'/api/player/nearby',{headers:headersA}).then(response=>response.json());
    for(let attempt=0;attempt<12;attempt++){
      if((await near()).players.some((person:{name:string})=>person.name===names[1])) break;
      await new Promise(resolve=>setTimeout(resolve,350));
    }
    assert.ok((await near()).players.some((person:{name:string})=>person.name===names[1]));
    await a.waitForTimeout(1700);
    const board=(await a.locator('#world').boundingBox())!;
    const zoom=Math.max(1.05,board.height*.115/(82*.51));
    await a.touchscreen.tap(board.x+board.width/2+32*zoom,board.y+board.height/2-8);
    const dialog=(page:Page)=>page.getByRole('dialog');
    await dialog(a).getByRole('heading',{name:'Perfil do jogador'}).waitFor();
    await dialog(a).getByRole('button',{name:'Adicionar amigo'}).tap();
    await dialog(a).getByRole('heading',{name:'Amigos'}).waitFor();
    await b.waitForTimeout(1700);
    const menu=async(page:Page)=>page.getByRole('button',{name:'Multiplayer',exact:true}).tap();
    await menu(b);
    await dialog(b).getByRole('button',{name:'Amigos',exact:true}).tap();
    await dialog(b).getByRole('button',{name:new RegExp(names[0]+'.*Pedido recebido')}).tap();
    await dialog(b).getByRole('button',{name:'Aceitar amizade'}).tap();
    await dialog(b).getByRole('button',{name:new RegExp(names[0]+'.*Online')}).tap();
    await dialog(b).getByRole('button',{name:'Enviar mensagem'}).tap();
    const message='<b>Vamos jogar?</b>';
    await dialog(b).getByRole('textbox',{name:'Mensagem'}).fill(message);
    await dialog(b).getByRole('button',{name:'Enviar mensagem'}).tap();
    await dialog(b).getByText(message,{exact:true}).waitFor();
    assert.equal(await dialog(b).locator('.social-message b').count(),0);
    const remoteMessages=(await (await a.request.get(url+'/api/player/multiplayer?kind=chat&channel=private&target='+
      (await (await b.request.get(url+'/api/player/multiplayer',{headers:headersB})).json()).social.self,{headers:headersA})).json()).social.messages;
    assert.equal(remoteMessages.at(-1).text,message);
    await dialog(b).getByRole('button',{name:'Voltar ao multiplayer'}).tap();
    await dialog(b).getByRole('button',{name:'Amigos'}).tap();
    await dialog(b).getByRole('button',{name:new RegExp(names[0]+'.*Online')}).tap();
    await dialog(b).getByRole('button',{name:'Desafiar para duelo'}).tap();
    await dialog(b).getByRole('heading',{name:'Amigos'}).waitFor();
    await dialog(a).getByRole('button',{name:'Fechar',exact:true}).tap();
    await a.waitForTimeout(1700);
    await menu(a);
    await dialog(a).getByText('Desafio de duelo',{exact:true}).waitFor();
    await dialog(a).getByRole('button',{name:'Aceitar',exact:true}).tap();
    const attack=(page:Page)=>page.getByRole('main',{name:'Batalha'}).getByRole('button',{name:'Atacar',exact:true});
    await attack(a).waitFor();
    await attack(b).waitFor();
    if(process.env.TRIBO_FINAL_CAPTURES){
      await b.screenshot({path:`${process.env.TRIBO_FINAL_CAPTURES}/duelo-multiplayer.jpg`,type:'jpeg',quality:85});
    }
    const first=await attack(a).isEnabled()?a:b;
    const second=first===a?b:a;
    assert.equal(await attack(second).isEnabled(),false);
    await attack(first).tap();
    await second.waitForFunction(()=>[...document.querySelectorAll<HTMLButtonElement>('#battle button')].some(button=>button.textContent?.includes('Atacar')&&!button.disabled));
    assert.equal(await attack(first).isEnabled(),false);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});
