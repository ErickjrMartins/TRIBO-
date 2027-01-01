import {equivalentArtifact,equivalentDefinition} from '../shared/equipment-cutover.js';
import {spawnPosition} from '../shared/spawn-locations.js';
import {localInn} from '../shared/services.js';
import {movement} from '../shared/movement.js';
import {expansionRegions} from '../shared/expansion-regions.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chromium} from 'playwright';
import {apply,newPlayer} from '../server/rules.js';
import {creditItem} from '../server/inventory.js';
import {returnPoints,supplies,supplyId,supplyKeys} from '../shared/consumables.js';
import {shopGear} from '../shared/shop.js';
import {landmarks} from '../shared/adventure.js';
import {weaponCatalog} from '../shared/weapons.js';
import {armorCatalog} from '../shared/armors.js';
import {books} from '../shared/books.js';
import {accessoryCatalog} from '../shared/accessories.js';
import {gemKeys} from '../shared/gems.js';
import {encounterParty,home,spawns,stats} from "../shared/game.js";
import {mapEntrance,mapRegions,regionAt,regions,spot} from "../shared/regions.js";

const base=process.env.TRIBO_TEST_URL;
test('toque, combate, vitória e recuperação do mesmo personagem', {skip:!base,timeout:115_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const viewport of [{width:390,height:844},{width:320,height:640}]){
      const context=await browser.newContext({viewport,isMobile:true,hasTouch:true});
      try{
        const page=await context.newPage();
        page.setDefaultTimeout(8000);
        const errors:string[]=[];
        page.on('pageerror',error=>errors.push(error.stack??error.message));
        const email=crypto.randomUUID()+'@example.com';
        async function auth(label:string){
          await page.getByLabel('E-mail').fill(email);
          await page.getByLabel('Senha').fill('teste-tribo-2026');
          await page.getByRole('button',{name:label,exact:true}).tap();
        }
        await page.goto(new URL('?battle-vfx=legacy',base).href);
        await auth('Criar conta');
        await page.getByRole('heading',{name:'Escolha seu personagem'}).waitFor();
        assert.equal(await page.locator('.choice').count(),6);
        await page.getByLabel('Nome do personagem').fill('Iara');
        const male=page.getByRole('button',{name:/^Mago Bola de Fogo/});
        const female=page.getByRole('button',{name:/^Maga Bola de Fogo/});
        assert.match(await male.locator('img').getAttribute('src')??'',/mago-masculino/);
        assert.match(await female.locator('img').getAttribute('src')??'',/maga-feminina/);
        const useMale=viewport.width===390;
        await (useMale?male:female).tap();
        await page.getByRole('button',{name:'Entrar no mapa'}).tap();
        await page.getByRole('button',{name:'Pular tutorial',exact:true}).tap();
        await page.getByRole('complementary',{name:'Tutorial do TRIBO'}).waitFor({state:'hidden'});
        const canvas=page.locator('#world[aria-busy=false] canvas');
        await canvas.waitFor();
        assert.deepEqual(await canvas.boundingBox(),{x:0,y:0,...viewport});
        assert.equal(await page.getByRole('progressbar',{name:/^(HP|MP)$/}).count(),0);
        const minimap=page.getByRole('img',{name:/^Minimapa/});
        await minimap.waitFor();
        await page.waitForFunction(({x,y})=>document.querySelector('.exploration-minimap')?.getAttribute('data-position')===x+','+y,home);
        const tapRelative=async(dx:number,dy:number)=>{
          const current=await canvas.boundingBox();
          assert.ok(current);
          await page.touchscreen.tap(current.x+current.width/2+dx*32*1.05,current.y+current.height/2+dy*32*1.05);
        };
        const walk=async(dx:number,dy:number)=>{
          const moved=page.waitForResponse(r=>r.url().endsWith('/api/player/action')&&r.request().postDataJSON().action==='move');
          await tapRelative(dx,dy);
          assert.equal((await moved).status(),200);
          await page.locator('#world[data-walking=true]').waitFor();
          await page.locator('#world[data-walking=false]').waitFor();
        };
        await page.getByRole('button',{name:'Afastar mapa'}).tap();
        await page.waitForFunction(()=>{
          const surface=document.querySelector<HTMLCanvasElement>('#world canvas');
          const color=surface?.getContext('2d')?.getImageData(10,130,1,1).data;
          return color&&color[1]>43;
        });
        await page.getByRole('button',{name:'Aproximar mapa'}).tap();
        await page.getByRole('button',{name:'Centralizar no personagem'}).tap();
        const dialog=page.locator('dialog');
        await page.getByRole('button',{name:'Menu',exact:true}).tap();
        await page.getByRole('button',{name:'Árvore de habilidades'}).tap();
        await dialog.getByText('Pontos disponíveis: 1', {exact:true}).waitFor();
        await dialog.getByRole('button',{name:'Aprimorar · 1 ponto'}).tap();
        await dialog.getByText('Pontos disponíveis: 0', {exact:true}).waitFor();
        await dialog.getByText('Bônus de dano: +10%', {exact:true}).waitFor();
        await dialog.getByRole('button',{name:'Fechar'}).tap();
        await tapRelative(landmarks.ranger.x-home.x,landmarks.ranger.y-home.y);
        await dialog.getByRole('button',{name:'Aceitar missão'}).tap();
        await dialog.getByRole('progressbar',{name:'Slimes'}).waitFor();
        await dialog.getByRole('button',{name:'Fechar'}).tap();
        await walk(3,-2);
        assert.notEqual(await minimap.getAttribute('data-position'),home.x+','+home.y);
        await tapRelative(3,-2);
        await page.getByRole('button',{name:'Enfrentar'}).tap();
        const arena=page.getByRole('main',{name:'Batalha'});
        const size=await arena.boundingBox();
        assert.deepEqual(size,{x:0,y:0,...viewport});
        const actions=await arena.getByRole('navigation').boundingBox();
        assert.ok(actions && actions.y+actions.height>=viewport.height-16);
        await page.waitForFunction(()=>{
          const sprites=[...document.querySelectorAll<HTMLImageElement>('#battle img.fighter-art')];
          return sprites.length===2&&sprites.every(img=>img.complete&&img.naturalWidth>0);
        });
        const heroSprite=arena.locator('.hero img');
        const source=useMale?/mago-masculino-espera-/ : /maga-feminina-espera-/;
        const animatedUrl=await heroSprite.evaluate((sprite:HTMLImageElement)=>sprite.currentSrc);
        assert.match(animatedUrl,source);
        assert.doesNotMatch(animatedUrl,/-quadro-/);
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForFunction(()=>document.querySelector<HTMLImageElement>('.hero img')?.currentSrc.includes('-quadro-'));
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.waitForFunction(url=>document.querySelector<HTMLImageElement>('.hero img')?.currentSrc===url,animatedUrl);
        const firstFrame=await heroSprite.screenshot();
        await page.waitForFunction(()=>new Promise(resolve=>setTimeout(resolve,220)));
        const nextFrame=await heroSprite.screenshot();
        assert.notDeepEqual(nextFrame,firstFrame);
        assert.match(await arena.locator('.foe img').getAttribute('src')??'',/slime/);
        const art=await arena.locator('.hero .fighter-art').boundingBox();
        const foeGround=await arena.locator('.foe .fighter-body').boundingBox();
        const heroGround=await arena.locator('.hero .fighter-body').boundingBox();
        assert.ok(foeGround&&heroGround&&Math.abs(foeGround.y+foeGround.height-heroGround.y-heroGround.height)<1);
        assert.ok(foeGround.x-(heroGround.x+heroGround.width)>viewport.width*.1);
        assert.ok(art&&art.height>viewport.height*.14&&art.height<viewport.height*.17);
        const hp=await arena.getByRole('progressbar',{name:'HP',exact:true}).boundingBox();
        const mp=await arena.getByRole('progressbar',{name:'MP',exact:true}).boundingBox();
        assert.ok(art&&hp&&mp&&art.y+art.height<hp.y&&hp.y<mp.y);
        assert.equal(await arena.getAttribute('data-terrain'),'forest');
        assert.equal(await arena.getByRole('progressbar',{name:'HP do inimigo'}).count(),1);
        assert.equal(await arena.getByRole('progressbar',{name:'Vida do chefão'}).count(),0);
        await page.getByRole('button',{name:'Habilidades'}).tap();
        const spellReply=()=>page.waitForResponse(response=>response.url().endsWith('/api/player/action')&&response.request().postDataJSON().action==='skill');
        const firstCast=spellReply();
        await dialog.getByRole('button',{name:/Bola de Fogo/}).tap();
        const projectile=arena.locator('.spell-projectile[data-spell=fogo]');
        await projectile.waitFor();
        assert.match(await projectile.getAttribute('src')??'',/bola-de-fogo/);
        let turn=(await (await firstCast).json()).result;
        if(turn.feedback.some((event:{target:string;kind:string})=>event.target==='foe'&&event.kind==='hit')){
          const hitCenter=await page.waitForFunction(()=>{
            const rect=document.querySelector('.spell-impact[data-spell=fogo]')?.getBoundingClientRect();
            return rect&&rect.width>0&&rect.x+rect.width/2;
          });
          const center=await hitCenter.jsonValue();
          assert.ok(typeof center==='number'&&foeGround&&center>foeGround.x&&center<foeGround.x+foeGround.width);
        }else{
          await arena.locator('.damage-number.miss.outgoing').waitFor();
          assert.equal(await arena.locator('.spell-impact').count(),0);
        }
        let casts=1;
        for(let retry=0;retry<3&&!turn.reward;retry++){
          await arena.locator('.battle-log').filter({hasText:'Bola de Fogo errou Slime.'}).waitFor();
          const pending=spellReply();
          await arena.getByRole('button',{name:/Bola de Fogo/}).tap();
          turn=(await (await pending).json()).result;
          casts++;
        }
        await page.getByRole('heading',{name:'Vitória'}).waitFor();
        await dialog.getByText('+25',{exact:true}).waitFor();
        await dialog.getByText('+12',{exact:true}).waitFor();
        await dialog.getByText('Gel de slime',{exact:true}).waitFor();
        await dialog.getByText('A infestação de slimes · 1/5',{exact:true}).waitFor();
        await dialog.getByRole('button',{name:'Continuar aventura'}).tap();
        await page.getByRole('button',{name:'Loja',exact:true}).tap();
        const worn=dialog.getByRole('button',{name:/Cajado de aprendiz.*Equipado/});
        await worn.tap();
        assert.equal(await dialog.getByRole('button',{name:/Confirmar venda/}).count(),0);
        await dialog.getByRole('button',{name:'Fechar'}).tap();
        await page.getByRole('button',{name:'Menu',exact:true}).tap();
        await dialog.getByRole('button',{name:'Inventário'}).tap();
        await dialog.getByRole('heading',{name:'Mochila'}).waitFor();
        await dialog.getByRole('button',{name:'Ver equipados'}).tap();
        await dialog.getByRole('button',{name:'Arma principal · Cajado de aprendiz'}).waitFor();
        await page.getByRole('button',{name:'Fechar'}).tap();
        await page.getByRole('button',{name:'Menu',exact:true}).tap();
        await page.getByRole('button',{name:'Sair'}).tap();
        await auth('Entrar');
        await page.getByText('Iara · Nv. 1').waitFor();
        assert.match(await page.locator('.summary').innerText(),/12 ouro/);
        assert.match(await page.locator('.xp').innerText(),/25\/100/);
        await page.getByRole('button',{name:'Menu',exact:true}).tap();
        await page.getByRole('button',{name:'Árvore de habilidades'}).tap();
        await dialog.getByText('Bônus de dano: +10%', {exact:true}).waitFor();
        await dialog.getByRole('button',{name:'Fechar'}).tap();
        await canvas.waitFor();
        const approach=await page.evaluate(async(point)=>{
          const token=sessionStorage.getItem('tribo.session');
          const headers={authorization:'Bearer '+token,'content-type':'application/json'};
          const current=await (await fetch('/api/player',{headers})).json();
          const reply=await fetch('/api/player/action',{method:'POST',headers,
            body:JSON.stringify({action:'move',...point,revision:current.save.revision})});
          return reply.json();
        },{x:spawns[6].x,y:spawns[6].y+4});
        assert.ok(approach.result.path.length);
        await page.waitForTimeout(approach.result.path.length*movement.tileMs+40);
        await page.reload();
        await canvas.waitFor();
        await tapRelative(0,-4);
        await page.getByRole('button',{name:'Enfrentar'}).tap();
        await arena.getByRole('heading',{name:'Guardião do Freixo'}).waitFor();
        const guardian=arena.locator('.foe img');
        await page.waitForFunction(()=>document.querySelector<HTMLImageElement>('.foe img')?.currentSrc.includes('guardiao-espera'));
        assert.match(await guardian.getAttribute('src')??'',/guardiao-esquerda/);
        const bossFrame=await guardian.screenshot();
        await page.waitForFunction(()=>new Promise(resolve=>setTimeout(resolve,230)));
        assert.notDeepEqual(await guardian.screenshot(),bossFrame);
        const bossHp=await arena.getByRole('progressbar',{name:'Vida do chefão'}).boundingBox();
        const bossArt=await arena.locator('.foe .fighter-art').boundingBox();
        assert.ok(bossHp&&bossArt&&bossHp.y+bossHp.height<bossArt.y);
        assert.equal(await arena.getByRole('progressbar',{name:'HP do inimigo'}).count(),0);
        assert.equal(await arena.getAttribute('data-terrain'),'ruins');
        const mana=arena.getByRole('progressbar',{name:'MP',exact:true});
        assert.equal(await mana.getAttribute('value'),String(120-12*casts));
        await arena.getByRole('button',{name:'Ira dos Deuses · Fúria 25%'}).waitFor();
        const bossCast=spellReply();
        await arena.getByRole('button',{name:'Bola de Fogo 12 MP'}).tap();
        const bossTurn=await (await bossCast).json();
        const afterCast=String(120-12*(casts+1));
        await page.waitForFunction(value=>document.querySelector('#battle .mp progress')?.getAttribute('value')===value,afterCast);
        assert.equal(await mana.getAttribute('value'),afterCast);
        const charge=bossTurn.save.state.fury;
        assert.ok(charge===25||charge===50);
        const fury=arena.getByRole('button',{name:'Ira dos Deuses · Fúria '+charge+'%'});
        assert.ok(await fury.isDisabled());
        assert.equal(await fury.evaluate(el=>(el as HTMLElement).style.getPropertyValue('--fury')),charge+'%');
        const landscape={width:viewport.height,height:viewport.width};
        await page.setViewportSize(landscape);
        await page.waitForFunction(()=>document.documentElement.dataset.layout==='landscape');
        assert.deepEqual(await arena.boundingBox(),{x:0,y:0,...landscape});
        const landscapeActions=await arena.getByRole('navigation').boundingBox();
        assert.ok(landscapeActions&&landscapeActions.y+landscapeActions.height>=landscape.height-16);
        const attack=await arena.getByRole('button',{name:'Atacar'}).boundingBox();
        const flee=await arena.getByRole('button',{name:'Fugir'}).boundingBox();
        assert.ok(attack&&flee&&attack.y===flee.y);
        assert.equal(await mana.getAttribute('value'),afterCast);
        await arena.getByRole('button',{name:'Girar para vertical'}).tap();
        assert.equal(await page.locator('html').getAttribute('data-layout'),'portrait');
        const portraitFlee=await arena.getByRole('button',{name:'Fugir'}).boundingBox();
        const portraitAttack=await arena.getByRole('button',{name:'Atacar'}).boundingBox();
        assert.ok(portraitFlee&&portraitAttack&&portraitFlee.y>portraitAttack.y);
        await arena.getByRole('button',{name:'Girar para horizontal'}).tap();
        assert.equal(await page.locator('html').getAttribute('data-layout'),'landscape');
        await page.getByRole('button',{name:'Fugir'}).tap();
        await page.getByRole('heading',{name:'Retirada'}).waitFor();
        await page.getByRole('button',{name:'Fechar'}).tap();
        assert.deepEqual(await page.locator('#world').boundingBox(),{x:0,y:0,...landscape});
        assert.equal(await page.getByRole('progressbar',{name:/^(HP|MP)$/}).count(),0);
        await page.getByRole('button',{name:'Centralizar no personagem'}).tap();
        await tapRelative(2,-1);
        await page.getByRole('button',{name:'Enfrentar'}).tap();
        await arena.getByText('Barata Gigante · Nv. 8').waitFor();
        assert.match(await arena.locator('.foe img').getAttribute('src')??'',/11-/);
        await page.getByRole('button',{name:'Fugir'}).tap();
        await page.getByRole('heading',{name:'Retirada'}).waitFor();
        await page.getByRole('button',{name:'Fechar'}).tap();

        const snapshot=await canvas.evaluate(el=>(el as HTMLCanvasElement).toDataURL());
        const cdp=await context.newCDPSession(page);
        const x=landscape.width/2,y=landscape.height/2;
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-25,y,id:1},{x:x+25,y,id:2}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-50,y,id:1},{x:x+50,y,id:2}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await page.waitForFunction(before=>document.querySelector<HTMLCanvasElement>('#world canvas')?.toDataURL()!==before,snapshot);
        assert.equal(await page.locator('#world').getAttribute('data-walking'),'false');
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    }
  }finally{await browser.close();}
});

test('jogo horizontal no desktop e área útil sem rolagem lateral no telefone',{skip:!base,timeout:35_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const desktop=await browser.newPage({viewport:{width:1440,height:900}});
    await desktop.addInitScript(()=>sessionStorage.setItem('tribo.session','moldura-do-jogo'));
    await desktop.route('**/api/player',route=>route.fulfill({json:{save:null}}));
    await desktop.goto(base!);
    await desktop.getByRole('heading',{name:'Escolha seu personagem'}).waitFor();
    const frame=desktop.locator('#game');
    const wide=await frame.boundingBox();
    assert.ok(wide&&wide.width>wide.height&&wide.width>900&&wide.x>0&&wide.y>0);
    await desktop.getByRole('button',{name:'Girar para vertical'}).click();
    const tall=await frame.boundingBox();
    assert.ok(tall&&tall.width<=430&&tall.height>tall.width);
    await desktop.close();

    const context=await browser.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
    const page=await context.newPage();
    await page.goto(base!);
    await page.getByLabel('E-mail').fill(crypto.randomUUID()+'@example.com');
    await page.getByLabel('Senha').fill('teste-tribo-2026');
    await page.getByRole('button',{name:'Criar conta'}).tap();
    await page.getByLabel('Nome do personagem').fill('Lina');
    await page.getByRole('button',{name:/Arqueira/}).tap();
    await page.getByRole('button',{name:'Entrar no mapa'}).tap();
    await page.locator('#world[aria-busy=false]').waitFor();
    for(const [width,height] of [[360,640],[360,800],[390,844],[412,915],[1080,1920],[844,390]]){
      await page.setViewportSize({width,height});
      assert.deepEqual(await page.locator('#world').boundingBox(),{x:0,y:0,width,height});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      const shortcuts=await page.getByRole('navigation',{name:'Navegação do jogo'}).boundingBox();
      assert.ok(shortcuts&&shortcuts.x>=0&&shortcuts.x+shortcuts.width<=width&&shortcuts.y+shortcuts.height<=height);
    }
    await context.close();
  }finally{await browser.close();}
});

test('quatro inimigos cabem no celular e os danos aparecem em quem recebeu o golpe',{skip:!base,timeout:45_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true});
    const spawn=spawns.findIndex(entry=>!entry.region&&entry.groupSize===4);
    const auth=await page.request.post(base+'/api/auth/register',{data:{email:crypto.randomUUID()+'@example.com',password:'teste-tribo-2026'}});
    assert.ok(auth.ok(),await auth.text());
    const {token}=await auth.json();
    const headers={Authorization:'Bearer '+token};
    const character=await page.request.post(base+'/api/player',{headers,data:{name:'Iara',class:'mago',female:true}});
    assert.ok(character.ok(),await character.text());
    const {x,y}=spawns[spawn];
    const move=await page.request.post(base+'/api/player/action',{headers,data:{action:'move',x,y,approach:spawn,revision:0}});
    assert.ok(move.ok(),await move.text());
    const {result}=await move.json();
    const early=await page.request.post(base+'/api/player/action',{headers,data:{action:'fight',spawn,revision:1}});
    assert.equal(early.status(),400);
    await new Promise(resolve=>setTimeout(resolve,result.path.length*movement.tileMs+35));
    const fight=await page.request.post(base+'/api/player/action',{headers,data:{action:'fight',spawn,revision:1}});
    assert.ok(fight.ok(),await fight.text());
    await page.addInitScript(value=>sessionStorage.setItem('tribo.session',value),token);
    await page.goto(base!);
    const arena=page.getByRole('main',{name:'Batalha'});
    const enemies=arena.locator('.foe-stack .foe');
    const checkFormation=async()=>{
      assert.equal(await enemies.count(),4);
      const rows=await enemies.evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().toJSON()));
      for(const [index,row] of rows.entries()) for(const other of rows.slice(index+1)){
        assert.ok(row.right<=other.left||other.right<=row.left||row.bottom<=other.top||other.bottom<=row.top);
      }
      const feet=await enemies.locator('.fighter-body').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().bottom));
      assert.ok(feet[2]>feet[0]&&feet[3]>feet[1]);
      const actions=await arena.getByRole('navigation').boundingBox();
      assert.ok(actions&&rows[3].bottom<=actions.y);
      await page.waitForFunction(()=>[...document.querySelectorAll<HTMLImageElement>('.foe-stack .fighter-art')]
        .every(img=>img.complete&&img.naturalWidth>0));
    };
    await enemies.last().waitFor();
    const orb=arena.getByRole('button',{name:'Ira dos Deuses · Fúria 0%'});
    assert.ok(await orb.isDisabled());
    await checkFormation();
    await page.setViewportSize({width:640,height:320});
    await page.locator('html[data-layout=landscape]').waitFor({state:'attached'});
    await checkFormation();
    await page.setViewportSize({width:320,height:640});
    await page.locator('html[data-layout=portrait]').waitFor({state:'attached'});
    const target=enemies.last();
    const id=Number(await target.getAttribute('data-enemy'));
    await target.getByRole('button').tap();
    assert.equal(await target.getByRole('button').getAttribute('aria-pressed'),'true');
    const attack=page.waitForResponse(response=>response.url().endsWith('/api/player/action'));
    await arena.getByRole('button',{name:'Atacar',exact:false}).tap();
    const reply=await attack;
    assert.equal(reply.request().postDataJSON().target,id);
    assert.equal(reply.status(),200);
    await target.locator('.damage-number.outgoing').waitFor();
    await arena.locator('.hero .damage-number.incoming').first().waitFor();
  }finally{
    await browser.close();
  }
});

test('ângulo da câmera mantém o toque preciso e o mapa permite cruzar de bioma a pé',{skip:!base,timeout:30_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const auth=await page.request.post(base+'/api/auth/register',{data:{email:crypto.randomUUID()+'@example.com',password:'teste-tribo-2026'}});
    assert.ok(auth.ok(),await auth.text());
    const {token}=await auth.json();
    const headers={Authorization:'Bearer '+token};
    const character=await page.request.post(base+'/api/player',{headers,data:{name:'Iara',class:'arqueiro',female:true}});
    assert.ok(character.ok(),await character.text());
    await page.addInitScript(value=>sessionStorage.setItem('tribo.session',value),token);
    await page.goto(base!);
    const board=page.locator('#world[aria-busy=false]');
    await board.locator('canvas').waitFor();
    const angle=page.getByRole('button',{name:'Mudar ângulo do mapa'});
    await angle.tap();
    await page.getByText('Vista inclinada à esquerda',{exact:true}).waitFor();
    const steps=()=>page.waitForResponse(response=>response.url().endsWith('/api/player/action')&&response.request().postDataJSON().action==='move');
    const delta=32*1.05;
    const tilted=steps();
    await page.touchscreen.tap(195+delta*Math.cos(-.38),422+delta*Math.sin(-.38)*.64);
    const first=await tilted;
    assert.equal(first.status(),200);
    assert.deepEqual((await first.json()).result.path.at(-1),{x:home.x+1,y:home.y});
    await board.locator('xpath=self::*[@data-walking="false"]').waitFor();
    await angle.tap();
    await page.getByText('Vista inclinada à direita',{exact:true}).waitFor();
    await angle.tap();
    await page.getByText('Vista de cima',{exact:true}).waitFor();
    const touch=await page.context().newCDPSession(page);
    const pair=(y:number)=>[{x:100,y,id:1},{x:280,y,id:2}];
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pair(370)});
    for(const y of [377,386,398,412,430]) await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pair(y)});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await board.locator('canvas').evaluate(element=>{
      if(!(element as HTMLElement).style.transform.includes('matrix3d')) throw new Error('Inclinação por toque não aplicada');
    });
    for(let index=0;index<3;index++) await angle.tap();
    await page.getByRole('button',{name:'Menu',exact:true}).tap();
    const dialog=page.locator('dialog');
    await dialog.getByRole('button',{name:'Mapa-múndi',exact:true}).tap();
    assert.equal(await dialog.locator('.region-mini-map').count(),7);
    await dialog.getByText('Nível recomendado 10',{exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Ver Floresta Esmeralda no mapa'}).tap();
    const crossing=steps();
    await page.touchscreen.tap(195,422+32*.72*2);
    const entered=await crossing;
    assert.ok(entered.ok(),await entered.text());
    const {save,result}=await entered.json();
    assert.equal(save.state.level,1);
    assert.equal(regionAt(result.path.at(-1)),regions[0]);
    assert.equal(regionAt(result.path[0]),undefined);
    assert.ok(result.path.some((point:{x:number;y:number})=>regionAt(point)===regions[0]));
    const spawn=spawns.findIndex(entry=>entry.region===regions[0].id&&entry.index===3);
    const monster=spawns[spawn];
    const move=await page.request.post(base+'/api/player/action',{headers,data:{revision:save.revision,action:'move',x:monster.x,y:monster.y}});
    assert.ok(move.ok(),await move.text());
    const {result:route}=await move.json();
    await new Promise(resolve=>setTimeout(resolve,route.path.length*movement.tileMs+35));
    const battle=await page.request.post(base+'/api/player/action',{headers,data:{revision:save.revision+1,action:'fight',spawn}});
    assert.ok(battle.ok(),await battle.text());
    await page.reload();
    const arena=page.getByRole('main',{name:'Batalha'});
    await arena.getByText('Macaco de Um Olho · Nv. 16').waitFor();
    assert.match(await arena.locator('.foe img').getAttribute('src')??'',/18-/);
  }finally{
    await browser.close();
  }
});

test('mochila filtra, ordena, agrupa e abre fichas com toque e mouse',{skip:!base,timeout:30_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const auth=await page.request.post(base+'/api/auth/register',{data:{email:crypto.randomUUID()+'@example.com',password:'teste-tribo-2026'}});
    assert.ok(auth.ok(),await auth.text());
    const {token}=await auth.json();
    const headers={Authorization:'Bearer '+token};
    const created=await page.request.post(base+'/api/player',{headers,data:{name:'Iara',class:'mago',female:true}});
    assert.ok(created.ok(),await created.text());
    const {save}=await created.json();
    const p=save.state;
    const starter=p.items[0];
    const fixtures=[
      {id:'arma',name:'Adaga Âmbar',slot:'Arma principal',rarity:'Comum',level:5,acquiredAt:20},
      {id:'roupa',name:'Talismã da Bruma',slot:'Talismã',rarity:'Épico',level:3,acquiredAt:40},
      {id:'anel',name:'Anel do Bosque',slot:'Anel',rarity:'Raro',level:10,acquiredAt:30},
      {id:'bastao',name:'Bastão Lunar',slot:'Arma principal',rarity:'Lendário',level:2,acquiredAt:10},
    ];
    p.items.push(...fixtures.map(item=>({...starter,...item,definition:item.id,price:50})));
    p.level=10;
    p.gold=1000;
    p.potions=7;
    p.manaPotions=3;
    p.materials={slime:9};
    p.backpack.favorites=['equipment:anel'];
    p.backpack.recovery=[{kind:'stack',id:'material:slime',quantity:2}];
    await page.route('**/api/player',route=>route.fulfill({json:{save}}));
    await page.addInitScript(value=>sessionStorage.setItem('tribo.session',value),token);
    await page.goto(base!);
    await page.locator('#world[aria-busy=false] canvas').waitFor();
    const open=page.getByRole('button',{name:'Inventário',exact:true});
    const dialog=page.locator('dialog');
    await open.tap();
    await dialog.getByRole('heading',{name:'Mochila'}).waitFor();
    await dialog.getByText('7/40 ocupados').waitFor();
    await dialog.getByText('33 disponíveis').waitFor();
    assert.equal(await dialog.locator('.bag-card').count(),7);
    assert.equal(await dialog.locator('.bag-empty').count(),33);
    const filters=dialog.getByRole('group',{name:'Filtrar mochila'});
    assert.equal(await filters.locator('img').count(),7);
    await page.waitForFunction(()=>[...document.querySelectorAll<HTMLImageElement>('.bag-filters img')]
      .every(image=>image.complete&&image.naturalWidth>0));
    for(const [category,count] of [['Armas',2],['Artefatos',2],['Poções e consumíveis',2],
      ['Livros de habilidades',0],['Materiais',1],['Favoritos',1],['Todos',7]] as const){
      await filters.getByRole('button',{name:category,exact:true}).tap();
      assert.equal(await dialog.locator('.bag-card').count(),count,category);
    }
    const order=dialog.getByRole('combobox',{name:'Ordenar mochila'});
    for(const [key,name] of [['name','Adaga Âmbar'],['rarity','Bastão Lunar'],['level','Anel do Bosque'],['recent','Talismã da Bruma']]){
      await order.selectOption(key);
      assert.equal(await dialog.locator('.bag-card').first().getAttribute('aria-label'),name);
    }
    await filters.getByRole('button',{name:'Favoritos',exact:true}).tap();
    const favorite=dialog.getByRole('button',{name:'Anel do Bosque'});
    assert.equal(await favorite.locator('.bag-star').textContent(),'★');
    await favorite.tap();
    await dialog.getByText('Favorito · Protegido contra venda').waitFor();
    assert.equal(await dialog.getByRole('button',{name:/Confirmar venda/}).count(),0);
    await dialog.getByRole('button',{name:'Voltar',exact:true}).tap();
    await filters.getByRole('button',{name:'Poções e consumíveis',exact:true}).tap();
    await dialog.getByRole('button',{name:'Poção de vida pequena ×7'}).tap();
    await dialog.getByText('Comum · Quantidade 7').waitFor();
    await dialog.getByRole('button',{name:'Voltar à mochila'}).tap();
    await dialog.getByRole('button',{name:/Caixa de recuperação/}).tap();
    await dialog.getByRole('button',{name:/Recolher Gel de slime/}).waitFor();
    await dialog.getByRole('button',{name:'Voltar à mochila'}).tap();
    await dialog.getByRole('button',{name:/Ampliar para 60/}).tap();
    assert.ok(await dialog.getByRole('button',{name:'Confirmar expansão'}).isEnabled());
    await dialog.getByRole('button',{name:'Fechar',exact:true}).tap();
    await dialog.waitFor({state:'hidden'});
    await page.setViewportSize({width:844,height:390});
    await open.click();
    await dialog.getByRole('heading',{name:'Mochila'}).waitFor();
    assert.ok(await dialog.evaluate(element=>element.scrollWidth<=element.clientWidth));
    const item=await dialog.locator('.bag-card').first().boundingBox();
    const area=await dialog.boundingBox();
    assert.ok(item&&area&&item.y+item.height<=area.y+area.height);
    await dialog.getByRole('button',{name:'Fechar',exact:true}).click();
    await dialog.waitFor({state:'hidden'});
  }finally{
    await browser.close();
  }
});

test('Campeão usa os seis retratos e troca peças pela mochila filtrada',{skip:!base,timeout:55_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const auth=await page.request.post(base+'/api/auth/register',{data:{email:crypto.randomUUID()+'@example.com',password:'teste-tribo-2026'}});
    assert.ok(auth.ok(),await auth.text());
    const {token}=await auth.json();
    let state=newPlayer('Iara','mago',true);
    let revision=0;
    await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
    await page.route('**/api/player/action',route=>{
      const result=apply(state,route.request().postDataJSON());
      return route.fulfill({json:{save:{revision:++revision,state},result}});
    });
    await page.addInitScript(value=>sessionStorage.setItem('tribo.session',value),token);
    const dialog=page.locator('dialog');
    const variants=[
      ['guerreiro',false,/guerreiro-/],['guerreiro',true,/guerreiro-f-/],
      ['arqueiro',false,/arqueiro-/],['arqueiro',true,/arqueiro-f-/],
      ['mago',false,/mago-masculino-/],['mago',true,/maga-feminina-/],
    ] as const;
    for(const [role,female,image] of variants){
      state=newPlayer('Iara',role,female);
      state.level=8;
      state.xp=230;
      await page.goto(base!);
      await page.locator('#world[aria-busy=false] canvas').waitFor();
      await page.getByRole('button',{name:'Menu',exact:true}).tap();
      await dialog.getByRole('button',{name:'Campeão',exact:true}).tap();
      const portrait=dialog.locator('.paper-doll-art');
      assert.match(await portrait.getAttribute('src')??'',image);
      await page.waitForFunction(()=>Boolean(document.querySelector<HTMLImageElement>('.paper-doll-art')?.naturalWidth));
      assert.equal(await dialog.locator('.equipment-slot').count(),10);
      assert.equal(await dialog.locator('.slot-placeholder').count(),role==='guerreiro'?8:9);
      assert.ok(await dialog.getByRole('progressbar',{name:'XP'}).isVisible());
    }

    const stock=shopGear.find(entry=>entry.gear.definition===equivalentDefinition('bracers-scout'))!.gear;
    state.items.push(
      {...stock,id:'runa-teste',origin:'Teste'},
      {...stock,id:'runa-avancada',name:'Runa avançada',level:30,origin:'Teste'},
    );
    await page.reload();
    await page.locator('#world[aria-busy=false] canvas').waitFor();
    await page.getByRole('button',{name:'Campeão',exact:true}).tap();
    await dialog.getByRole('button',{name:'Runa · Vazio',exact:true}).tap();
    await dialog.getByRole('heading',{name:'Mochila · Runa'}).waitFor();
    assert.equal(await dialog.locator('.bag-card').count(),2);
    await dialog.getByRole('button',{name:stock.name,exact:true}).tap();
    const table=dialog.locator('.equipment-comparison');
    assert.equal(await table.getByRole('row',{name:/Defesa física/}).locator('.gain').textContent(),'+3');
    assert.equal(await table.getByRole('row',{name:/Mana máxima/}).count(),0);
    await dialog.getByRole('button',{name:'Equipar',exact:true}).tap();
    await dialog.getByRole('heading',{name:'Campeão',exact:true}).waitFor();
    assert.equal(await dialog.locator('[data-stat="4"]').textContent(),'16');
    const worn=dialog.getByRole('button',{name:'Runa · '+stock.name,exact:true});
    assert.equal(await worn.locator('img.item-icon').count(),1);
    await worn.tap();
    await dialog.getByRole('button',{name:'Trocar equipamento',exact:true}).tap();
    await dialog.getByRole('button',{name:'Runa avançada',exact:true}).tap();
    assert.ok(await dialog.getByRole('button',{name:'Equipar',exact:true}).isDisabled());
    await dialog.getByRole('button',{name:'Voltar',exact:true}).tap();
    await dialog.getByRole('button',{name:'Voltar ao Campeão'}).tap();
    await worn.tap();
    await dialog.getByRole('button',{name:'Desequipar',exact:true}).tap();
    await dialog.getByRole('button',{name:'Runa · Vazio',exact:true}).waitFor();
    assert.equal(await dialog.locator('[data-stat="4"]').textContent(),'13');

    for(const viewport of [{width:844,height:390},{width:640,height:320}]){
      await page.setViewportSize(viewport);
      await page.locator('html[data-layout=landscape]').waitFor({state:'attached'});
      assert.ok(await dialog.evaluate(element=>{
        const area=element.getBoundingClientRect();
        return element.scrollWidth<=element.clientWidth&&
          [...element.querySelectorAll('.equipment-slot,.paper-doll-art')].every(slot=>{
            const rect=slot.getBoundingClientRect();
            return rect.top>=area.top&&rect.bottom<=area.bottom;
          });
      }),viewport.width+'×'+viewport.height);
    }
  }finally{
    await browser.close();
  }
});

test('os 45 ícones carregam e aparecem na mochila, no Campeão, na loja e na vitória', {skip:!base,timeout:60_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const profiles=[
      {role:'guerreiro',viewport:{width:844,height:390},hasTouch:false},
      {role:'mago',viewport:{width:390,height:844},hasTouch:true},
      {role:'arqueiro',viewport:{width:844,height:390},hasTouch:true},
    ] as const;
    for(const {role,viewport,hasTouch} of profiles){
      const context=await browser.newContext({viewport,isMobile:hasTouch,hasTouch});
      try{
        const page=await context.newPage();
        page.setDefaultTimeout(8000);
        const errors:string[]=[];
        page.on('pageerror',error=>errors.push(error.message));
        const auth=await page.request.post(base+'/api/auth/register',{data:{email:crypto.randomUUID()+'@example.com',password:'teste-tribo-2026'}});
        assert.ok(auth.ok(),await auth.text());
        const {token}=await auth.json();
        let revision=0;
        const state=newPlayer('Nara',role,true);
        state.pos={...landmarks.merchant};
        state.gold=200;
        state.items.push(...weaponCatalog.filter(({gear})=>gear.class===role).map(({gear})=>({...gear,id:gear.definition,origin:'Teste'})));
        await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
        await page.route('**/api/player/action',route=>{
          const result=apply(state,route.request().postDataJSON(),()=>.1);
          return route.fulfill({json:{save:{revision:++revision,state},result}});
        });
        await page.addInitScript(value=>sessionStorage.setItem('tribo.session',value),token);
        const dialog=page.locator('dialog');
        await page.goto(base!);
        await page.locator('#world[aria-busy=false] canvas').waitFor();
        const press=async(name:string|RegExp,withinDialog=false)=>{
          const button=(withinDialog?dialog:page).getByRole('button',{name,exact:typeof name==='string'});
          if(hasTouch) await button.tap();
          else await button.click();
        };
        await press('Menu');
        await press('Inventário',true);
        await dialog.getByRole('heading',{name:'Mochila',exact:true}).waitFor();
        const icons=await dialog.locator('.bag-card img.weapon-icon').evaluateAll(async elements=>{
          const images=elements as HTMLImageElement[];
          await Promise.all(images.map(image=>image.decode()));
          return images.map(image=>({url:image.src,width:image.naturalWidth,height:image.naturalHeight}));
        });
        assert.equal(new Set(icons.map(icon=>icon.url)).size,15);
        assert.ok(icons.every(({width,height})=>width===264&&height===264));
        if(role==='mago'){
          await press('Grimório do aprendiz');
          await dialog.locator('img.weapon-icon.bag-preview').waitFor();
          assert.equal(await dialog.getByRole('row',{name:/Mana máxima/}).locator('.gain').textContent(),'+6');
          await press('Equipar');
          await press('Fechar');
          await press('Campeão');
          assert.match(await dialog.getByRole('button',{name:'Mão secundária · Grimório do aprendiz'}).locator('img.weapon-icon').getAttribute('src')??'',/grimorio_aprendiz/);
          await press('Fechar');
          await press('Loja');
          await press(/Cajado do relâmpago.*Libera no Nv. 20/i,true);
          assert.ok(await dialog.getByRole('button',{name:/^Comprar ·/}).isDisabled());
          await dialog.getByText('Disponível para compra no nível 20.').waitFor();
          assert.match(await dialog.locator('img.weapon-icon').getAttribute('src')??'',/cajado_relampago/);
          await press('Voltar à loja');
          await dialog.locator('.inventory-item').filter({hasText:'Cajado de madeira'}).first().tap();
          await dialog.getByRole('heading',{name:'Cajado de madeira'}).waitFor();
          await dialog.getByRole('button',{name:/^Comprar ·/}).tap();
          const cost=shopGear.find(product=>product.gear.name==='Cajado de madeira')!.cost;
          await dialog.getByText(new RegExp((200-cost)+' ouro')).waitFor();
        }
        if(role==='arqueiro'){
          const spawn=spawns.findIndex(entry=>entry.region==='sombras'&&entry.index===5);
          state.level=49;
          state.battle={spawn,hp:1,poison:0};
          await page.reload();
          const arena=page.getByRole('main',{name:'Batalha'});
          await arena.getByRole('button',{name:'Atacar',exact:true}).waitFor();
          assert.equal(await arena.locator('img.weapon-icon').count(),0);
          await arena.getByRole('button',{name:'Atacar',exact:true}).tap();
          await dialog.getByRole('heading',{name:'Vitória'}).waitFor();
          const tile=dialog.locator('.reward-tile').filter({hasText:'Arco encantado · Requer nível 50'});
          assert.match(await tile.locator('img.weapon-icon').getAttribute('src')??'',/arco_encantado/);
          assert.ok(await tile.locator('img.weapon-icon').evaluate((image:HTMLImageElement)=>image.decode().then(()=>image.naturalWidth===264)));
        }
        assert.deepEqual(errors,[]);
      }finally{
        await context.close();
      }
    }
  }finally{
    await browser.close();
  }
});

test('os equivalentes de vestuário carregam no PC e no celular e mostram conjunto, comparação e recompensa', {skip:!base,timeout:60_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const profiles=[
      {role:'guerreiro',viewport:{width:910,height:650},hasTouch:false},
      {role:'mago',viewport:{width:390,height:844},hasTouch:true},
      {role:'arqueiro',viewport:{width:844,height:390},hasTouch:true},
    ] as const;
    for(const {role,viewport,hasTouch} of profiles){
      const context=await browser.newContext({viewport,isMobile:hasTouch,hasTouch});
      try{
        const page=await context.newPage();
        page.setDefaultTimeout(8000);
        const auth=await page.request.post(base+'/api/auth/register',{data:{email:crypto.randomUUID()+'@example.com',password:'teste-tribo-2026'}});
        assert.ok(auth.ok(),await auth.text());
        const {token}=await auth.json();
        let revision=0;
        const state=newPlayer('Lira',role,role!=='guerreiro');
        state.level=role==='mago'?5:1;
        state.pos={...landmarks.merchant};
        state.gold=300;
        const catalog=armorCatalog.filter(({gear})=>gear.class===role);
        state.items.push(...catalog.map(({gear})=>equivalentArtifact({...gear,id:gear.definition,origin:'Teste'})));
        await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
        await page.route('**/api/player/action',route=>{
          const data=route.request().postDataJSON();
          const result=apply(state,data,()=>.07);
          return route.fulfill({json:{save:{revision:++revision,state},result}});
        });
        await page.addInitScript(value=>sessionStorage.setItem('tribo.session',value),token);
        await page.goto(base!);
        await page.locator('#world[aria-busy=false] canvas').waitFor();
        const dialog=page.locator('dialog');
        const press=async(name:string|RegExp,withinDialog=false)=>{
          const button=(withinDialog?dialog:page).getByRole('button',{name,exact:typeof name==='string'});
          if(hasTouch) await button.tap();
          else await button.click();
        };
        await press('Menu');
        await press('Inventário',true);
        await press('Artefatos',true);
        const icons=await dialog.locator('.bag-card img.artifact-icon').evaluateAll(async elements=>{
          const images=elements as HTMLImageElement[];
          await Promise.all(images.map(image=>image.decode()));
          return images.map(image=>[image.src,image.naturalWidth,image.naturalHeight] as const);
        });
        assert.equal(new Set(icons.map(([src])=>src)).size,7);
        assert.ok(icons.every(([,width,height])=>width===264&&height===264));
        if(role==='mago'){
          await press('Tesseracto do Acervo · Túnica do aprendiz',true);
          await dialog.getByText('Conjunto Aprendiz · 0 peças equipadas').waitFor();
          assert.equal(await dialog.getByRole('row',{name:/Mana máxima/}).locator('.gain').textContent(),'+6');
          await press('Equipar',true);
          await press('Fechar',true);
          await press('Campeão');
          const robe=dialog.getByRole('button',{name:'Tesseracto · Tesseracto do Acervo · Túnica do aprendiz'});
          assert.equal(await robe.locator('img.artifact-icon').count(),1);
          await robe.tap();
          await dialog.getByText('Conjunto Aprendiz · 1 peça equipada').waitFor();
          await press('Fechar',true);
          await press('Loja');
          await press('Artefatos',true);
          await press(/Botas da floresta.*54 ouro/,true);
          await dialog.locator('img.artifact-icon.bag-preview').waitFor();
          await dialog.getByText('Conjunto Floresta · 0 peças equipadas').waitFor();
          await press('Comprar · 54 ouro',true);
          await dialog.getByText('246 ouro · 3 poções de vida').waitFor();
        }
        if(role==='arqueiro'){
          const spawn=spawns.findIndex(entry=>entry.region==='cinza'&&entry.index===5);
          state.level=39;
          state.battle={spawn,hp:1,poison:0};
          await page.reload();
          const arena=page.getByRole('main',{name:'Batalha'});
          await arena.getByRole('button',{name:'Atacar',exact:true}).waitFor();
          assert.equal(await arena.locator('.hero img.fighter-art').count(),1);
          assert.equal(await arena.locator('img.artifact-icon').count(),0);
          await arena.getByRole('button',{name:'Atacar',exact:true}).tap();
          await dialog.getByRole('heading',{name:'Vitória'}).waitFor();
          const tiles=dialog.locator('.reward-tile').filter({hasText:'Capuz real · Requer nível 40'});
          assert.ok(await tiles.locator('img.artifact-icon').evaluate((img:HTMLImageElement)=>img.decode().then(()=>img.naturalWidth===264)));
        }
      }finally{
        await context.close();
      }
    }
  }finally{
    await browser.close();
  }
});

test('artefatos equivalentes, materiais e insígnias são exibidos com filtros, venda e recompensas', {skip:!base,timeout:60_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const hasTouch of [true,false]){
      const viewport=hasTouch?{width:390,height:844}:{width:844,height:390};
      const context=await browser.newContext({viewport,isMobile:hasTouch,hasTouch});
      try{
        const page=await context.newPage();
        page.setDefaultTimeout(8000);
        const auth=await page.request.post(base+'/api/auth/register',{data:{email:crypto.randomUUID()+'@example.com',password:'teste-tribo-2026'}});
        assert.ok(auth.ok(),await auth.text());
        const {token}=await auth.json();
        const state=newPlayer('Nilo','mago',true);
        state.level=10;
        state.gold=900;
        state.pos={...landmarks.merchant};
        state.materials={goblin:3};
        state.gems=Object.fromEntries(gemKeys.map(key=>[key,2]));
        state.items.push(...accessoryCatalog.map(({gear})=>equivalentArtifact({...gear,id:gear.definition,origin:'Teste'})));
        let revision=0;
        await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
        await page.route('**/api/player/action',route=>{
          const result=apply(state,route.request().postDataJSON(),()=>.07);
          return route.fulfill({json:{save:{revision:++revision,state},result}});
        });
        await page.addInitScript(value=>{
          sessionStorage.setItem('tribo.session',value.token);
          sessionStorage.setItem('tribo.layout',value.layout);
        },{token,layout:hasTouch?'portrait':'landscape'});
        await page.goto(base!);
        await page.locator('#world[aria-busy=false] canvas').waitFor();
        const dialog=page.locator('dialog');
        const press=async(name:string|RegExp,inside=false)=>{
          const target=(inside?dialog:page).getByRole('button',{name,exact:typeof name==='string'});
          if(hasTouch) await target.tap();
          else await target.click();
        };
        await press('Menu');
        await press('Inventário',true);
        for(const [selector,count] of [
          ['.bag-card img.artifact-icon',2],['.bag-card img.gem-icon',10],['.bag-card .rarity-icon',5],
        ] as const){
          const icons=await dialog.locator(selector).evaluateAll(async items=>{
            const images=items as HTMLImageElement[];
            await Promise.all(images.map(img=>img.decode()));
            return images.map(img=>[img.src,img.naturalWidth,img.naturalHeight] as const);
          });
          assert.equal(new Set(icons.map(([src])=>src)).size,count);
          assert.ok(icons.every(([,width,height])=>width===264&&height===264));
        }
        if(hasTouch){
          await press('Artefatos',true);
          await press('Anel do Acervo · Anel de ferro',true);
          assert.equal(await dialog.getByRole('row',{name:/Defesa física/}).locator('.gain').textContent(),'+3');
          assert.equal(await dialog.locator('.equipment-comparison th .rarity-icon').count(),1);
          await press('Equipar',true);
          await press('Anel do Acervo · Anel de bronze',true);
          await press('Equipar',true);
          await press('Ver equipados',true);
          for(const [label,rarity] of [['Anel · Anel do Acervo · Anel de bronze','Incomum']]){
            const slot=dialog.getByRole('button',{name:label,exact:true});
            assert.equal(await slot.getAttribute('data-rarity'),rarity);
            assert.equal(await slot.locator('img.artifact-icon').count(),1);
            assert.equal(await slot.locator('.rarity-icon').count(),1);
          }
          await press('Colar · Vazio',true);
          await press('Colar do Acervo · Colar de osso',true);
          await press('Equipar',true);
          await dialog.getByRole('button',{name:'Colar · Colar do Acervo · Colar de osso',exact:true}).waitFor();
          await press('Fechar',true);
          await press('Loja');
          await press('Materiais',true);
          await press(/^Rubi ×2.*ouro por unidade/,true);
          await dialog.getByText('Atributo ou uso futuro · Força física').waitFor();
          await press('Favoritar',true);
          await dialog.getByText('Favorito · Protegido contra venda').waitFor();
          assert.equal(await dialog.getByRole('button',{name:/^Vender (1|pilha)/}).count(),0);
          await press('Remover dos favoritos',true);
          await press('Vender 1 · 14 ouro',true);
          await dialog.getByText('Incomum · Quantidade 1',{exact:true}).waitFor();
          await press('Vender 1 · 14 ouro',true);
          await dialog.getByText('928 ouro · 3 poções de vida').waitFor();
          const cost=shopGear.find(product=>product.gear.definition===equivalentDefinition('acessorios05-aneis-ferro'))!.cost;
          await press('Artefatos',true);
          await press(new RegExp('^Anel do Acervo · Anel de ferro Comum · Nv\. 1 '+cost+' ouro'),true);
          await dialog.locator('img.artifact-icon.bag-preview').waitFor();
          await press('Comprar · '+cost+' ouro',true);
          await dialog.getByText((928-cost)+' ouro · 3 poções de vida').waitFor();
        }else{
          const spawn=spawns.findIndex(entry=>entry.region==='cinza'&&entry.index===5);
          state.level=39;
          state.items.splice(-6);
          state.battle={spawn,hp:1,poison:0};
          await page.reload();
          const arena=page.getByRole('main',{name:'Batalha'});
          await arena.getByRole('button',{name:'Atacar',exact:true}).waitFor();
          assert.match(await arena.locator('.hero img.fighter-art').getAttribute('src')??'',/maga-feminina-espera/);
          assert.equal(await arena.locator('.accessory-icon,.gem-icon,.rarity-icon').count(),0);
          await arena.getByRole('button',{name:'Atacar',exact:true}).click();
          await dialog.getByRole('heading',{name:'Vitória'}).waitFor();
          const ring=dialog.locator('.reward-tile').filter({hasText:'Anel solar · Requer nível 40'});
          assert.equal(await ring.getAttribute('data-rarity'),'Épico');
          assert.equal(await ring.locator('img.artifact-icon').count(),1);
          const crystal=dialog.locator('.reward-tile').filter({hasText:'Cristal dourado'});
          assert.equal(await crystal.locator('img.gem-icon').count(),1);
        }
      }finally{
        await context.close();
      }
    }
  }finally{
    await browser.close();
  }
});

test('os três especiais caem do céu sobre os inimigos vivos, com impactos e queimadura visíveis', {skip:!base,timeout:45_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const profiles=[
      {role:'guerreiro',name:'Espada da Justiça',viewport:{width:320,height:640},hasTouch:true},
      {role:'arqueiro',name:'Chuva Mortal',viewport:{width:844,height:390},hasTouch:false},
      {role:'mago',name:'Ira dos Deuses',viewport:{width:640,height:320},hasTouch:true},
    ] as const;
    for(const {role,name,viewport,hasTouch} of profiles){
      const context=await browser.newContext({viewport,isMobile:hasTouch,hasTouch,reducedMotion:'no-preference'});
      try{
        const page=await context.newPage();
        page.setDefaultTimeout(8000);
        const auth=await page.request.post(base+'/api/auth/register',{data:{email:crypto.randomUUID()+'@example.com',password:'teste-tribo-2026'}});
        assert.ok(auth.ok(),await auth.text());
        const {token}=await auth.json();
        let revision=0;
        const state=newPlayer('Filipa',role,true);
        state.level=12;
        state.hp=stats(state)[0];
        const spawn=spawns.findIndex(entry=>!entry.region&&entry.groupSize===4);
        const [leader,...companions]=encounterParty(spawn).map((member,index)=>({spawn:member,hp:index===1?0:1500,poison:0}));
        state.battle={...leader,companions};
        state.fury=100;
        await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
        await page.route('**/api/player/action',route=>{
          const result=apply(state,route.request().postDataJSON(),()=>.1);
          return route.fulfill({json:{save:{revision:++revision,state},result}});
        });
        await page.addInitScript(value=>sessionStorage.setItem('tribo.session',value),token);
        await page.goto(new URL('?battle-vfx=legacy',base).href);
        const arena=page.getByRole('main',{name:'Batalha'});
        const orb=arena.getByRole('button',{name:name+' · Fúria 100%'});
        await orb.waitFor();
        assert.ok(await orb.isEnabled());
        assert.ok(await arena.locator('img.fury-icon').evaluate((img:HTMLImageElement)=>img.decode().then(()=>img.naturalWidth>0)));
        const effects=await arena.locator('.battle-stage').evaluateHandle((stage,special)=>{
          const top=stage.getBoundingClientRect().top;
          const feet=[...stage.querySelectorAll('.foe:not(.defeated) .fighter-body')].map(body=>body.getBoundingClientRect().bottom-top);
          const trace={landings:[] as number[],feet,outgoing:0,lifeDuring:[] as number[],defeatedHits:0,incoming:0,
            premature:0,finishedAt:0,counterAt:0};
          const animate=Element.prototype.animate;
          Element.prototype.animate=function(keyframes,options){
            const motion=animate.call(this,keyframes,options);
            if(!trace.counterAt&&this.matches('.foe .fighter-body')&&Array.isArray(keyframes)&&
              keyframes.some(frame=>frame.translate==='-17px 0')){
              trace.counterAt=performance.now()+(motion.effect?.getTiming().delay??0);
            }
            return motion;
          };
          const observer=new MutationObserver(records=>{
            for(const record of records){
              if([...record.removedNodes].some(node=>node instanceof HTMLCanvasElement&&node.matches('.fury-sequence')))
                trace.finishedAt=performance.now();
              if(record.type==='attributes'&&stage.querySelector('.fury-sequence')){
                const bar=record.target as HTMLProgressElement;
                if(bar.matches('.foe .hp progress')) trace.lifeDuring.push(Number(bar.dataset.current));
              }
              for(const node of record.addedNodes){
                if(!(node instanceof HTMLElement)) continue;
                if(node.matches('.damage-number.incoming')){
                  trace.incoming++;
                  if(stage.querySelector('.fury-sequence')) trace.premature++;
                }
                if(node.matches('.fury-sequence[data-fury="'+special+'"]')&&node.getBoundingClientRect().width)
                  trace.landings.push(parseFloat(node.style.top));
                if(node.matches('.damage-number.outgoing')){
                  trace.outgoing++;
                  if(node.closest('.foe.defeated')) trace.defeatedHits++;
                }
              }
            }
          });
          observer.observe(stage,{childList:true,subtree:true,attributes:true,attributeFilter:['data-current']});
          return trace;
        },role);
        const cues=role==='arqueiro'?['furia_arqueiro_voo','furia_arqueiro_impacto']:['furia_'+role];
        const audio=cues.map(cue=>page.waitForResponse(response=>response.url().includes('/assets/'+cue+'-')));
        if(hasTouch) await orb.tap();
        else await orb.click();
        await arena.getByRole('button',{name:name+' · Fúria 0%'}).waitFor();
        for(const response of await Promise.all(audio)) assert.ok(response.ok());
        const {landings,feet,outgoing,lifeDuring,defeatedHits,incoming,premature,finishedAt,counterAt}=await effects.jsonValue();
        await effects.dispose();
        assert.equal(landings.length,1);
        assert.ok(Math.abs(landings[0]-Math.max(...feet))<1);
        assert.equal(outgoing,3);
        assert.ok(new Set(lifeDuring.filter(value=>value<1500)).size>=4);
        assert.ok(incoming>0);
        assert.equal(premature,0);
        assert.ok(counterAt-finishedAt>=2000&&counterAt-finishedAt<3100,
          role+' contra-ataque após '+(counterAt-finishedAt)+' ms');
        assert.equal(defeatedHits,0);
        if(role==='mago'){
          assert.equal(await arena.locator('.burn-status[aria-label="Em chamas · 3 turnos"]').count(),3);
          await arena.getByRole('button',{name:'Defender',exact:true}).tap();
          await arena.locator('.burn-status[aria-label="Em chamas · 2 turnos"]').first().waitFor();
          assert.equal(await arena.locator('.burn-status').count(),3);
        }
      }finally{
        await context.close();
      }
    }
  }finally{
    await browser.close();
  }
});

test('os 15 livros carregam e o aprendizado confirmado libera uma técnica selecionável em combate', {skip:!base,timeout:50_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const hasTouch of [true,false]){
      const viewport=hasTouch?{width:390,height:844}:{width:844,height:390};
      const context=await browser.newContext({viewport,isMobile:hasTouch,hasTouch});
      try{
        const page=await context.newPage();
        page.setDefaultTimeout(8000);
        const auth=await page.request.post(base+'/api/auth/register',{data:{email:crypto.randomUUID()+'@example.com',password:'teste-tribo-2026'}});
        assert.ok(auth.ok(),await auth.text());
        const {token}=await auth.json();
        const state=newPlayer('Iara','mago',true);
        state.level=15;
        [state.hp,state.mp]=stats(state);
        state.pos={...landmarks.merchant};
        state.books=Object.fromEntries(books.map(book=>[book.id,2]));
        let revision=0;
        await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
        await page.route('**/api/player/action',route=>{
          const result=apply(state,route.request().postDataJSON(),()=>.1);
          return route.fulfill({json:{save:{revision:++revision,state},result}});
        });
        await page.addInitScript(value=>{
          sessionStorage.setItem('tribo.session',value.token);
          sessionStorage.setItem('tribo.layout',value.mode);
        },{token,mode:hasTouch?'portrait':'landscape'});
        await page.goto(base!);
        await page.locator('#world[aria-busy=false] canvas').waitFor();
        const dialog=page.locator('dialog');
        const press=async(name:string,inside=false)=>{
          const button=(inside?dialog:page).getByRole('button',{name,exact:true});
          if(hasTouch) await button.tap();
          else await button.click();
        };
        await press('Menu');
        await press('Inventário',true);
        await press('Livros de habilidades',true);
        const images=await dialog.locator('.bag-card img.book-icon').evaluateAll(async elements=>{
          const icons=elements as HTMLImageElement[];
          await Promise.all(icons.map(img=>img.decode()));
          return icons.map(img=>img.src);
        });
        assert.equal(new Set(images).size,15);
        await press('Livro do Golpe Giratório ×2',true);
        assert.ok(await dialog.getByRole('button',{name:'Aprender habilidade'}).isDisabled());
        await dialog.getByText('Livro incompatível com a classe.').waitFor();
        await press('Voltar à mochila',true);
        await press('Livro do Raio Elétrico ×2',true);
        await press('Aprender habilidade',true);
        await press('Cancelar',true);
        assert.equal(state.books['book:mago:raio_eletrico'],2);
        await press('Menu');
        await press('Inventário',true);
        await press('Livro do Raio Elétrico ×2',true);
        await press('Aprender habilidade',true);
        await press('Confirmar aprendizado',true);
        const lightning=dialog.locator('.skill-node').filter({hasText:'Raio Elétrico'});
        await lightning.getByText('Aprendida',{exact:true}).waitFor();
        assert.match(await lightning.locator('img.skill-icon').getAttribute('src')??'',/raio_eletrico/);
        assert.equal(state.books['book:mago:raio_eletrico'],1);
        assert.equal(state.activeSkills,undefined);
        await lightning.getByRole('button',{name:'Selecionar habilidade',exact:true}).click();
        await lightning.getByRole('button',{name:'Remover da seleção',exact:true}).waitFor();
        state.battle={spawn:6,hp:1000,poison:0};
        await page.reload();
        const arena=page.getByRole('main',{name:'Batalha'});
        await arena.getByRole('button',{name:'Ira dos Deuses · Fúria 0%'}).waitFor();
        assert.match(await arena.locator('.hero img.fighter-art').getAttribute('src')??'',/maga-feminina-espera/);
        await press('Habilidades');
        const cast=dialog.getByRole('button',{name:'Raio Elétrico · 30 MP',exact:true});
        assert.equal(await cast.locator('img.skill-icon').count(),1);
        const mana=state.mp;
        await cast.click();
        await arena.locator('.battle-log').filter({hasText:'Raio Elétrico atingiu'}).waitFor();
        assert.equal(state.mp,mana-30);
      }finally{
        await context.close();
      }
    }
  }finally{
    await browser.close();
  }
});

test('os 12 consumíveis carregam com toque e mouse e funcionam na loja, na mochila e no combate',
  {skip:!base,timeout:50_000},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    try{
      for(const hasTouch of [true,false]){
        const viewport=hasTouch?{width:390,height:844}:{width:844,height:390};
        const context=await browser.newContext({viewport,isMobile:hasTouch,hasTouch});
        try{
          const page=await context.newPage();
          page.setDefaultTimeout(8000);
          const auth=await page.request.post(base+'/api/auth/register',{data:{
            email:crypto.randomUUID()+'@example.com',password:'teste-tribo-2026',
          }});
          assert.ok(auth.ok(),await auth.text());
          const {token}=await auth.json();
          const state=newPlayer('Iara','mago',true);
          state.level=30;
          state.gold=600;
          [state.hp,state.mp]=stats(state);
          state.pos={...landmarks.merchant};
          for(const key of supplyKeys.filter(key=>supplies[key].image))
            creditItem(state,{kind:'stack',id:supplyId(key),quantity:2},1000);
          let revision=0;
          await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
          await page.route('**/api/player/action',route=>{
            const result=apply(state,route.request().postDataJSON(),()=>.07);
            return route.fulfill({json:{save:{revision:++revision,state},result}});
          });
          await page.addInitScript(value=>{
            sessionStorage.setItem('tribo.session',value.token);
            sessionStorage.setItem('tribo.layout',value.layout);
          },{token,layout:hasTouch?'portrait':'landscape'});
          const dialog=page.locator('dialog');
          const press=async(name:string|RegExp,inside=false)=>{
            const control=(inside?dialog:page).getByRole('button',{name,exact:typeof name==='string'});
            if(hasTouch) await control.tap();
            else await control.click();
          };
          await page.goto(base!);
          await page.locator('#world[aria-busy=false] canvas').waitFor();
          await press('Menu');
          await press('Inventário',true);
          await press('Poções e consumíveis',true);
          const images=await dialog.locator('.bag-card img.consumable-icon').evaluateAll(async elements=>{
            const icons=elements as HTMLImageElement[];
            await Promise.all(icons.map(img=>img.decode()));
            return icons.map(img=>img.src);
          });
          assert.equal(new Set(images).size,12);
          if(hasTouch){
            await press('Fechar',true);
            await press('Loja');
            await press('Poções',true);
            await press(/^Poção de vida média.*35 ouro/,true);
            await dialog.locator('img.consumable-icon.bag-preview').waitFor();
            await dialog.getByRole('spinbutton',{name:'Quantidade'}).fill('3');
            await dialog.getByText(/Total · 105 ouro/).waitFor();
            await press('Confirmar compra',true);
            await dialog.getByText('495 ouro · 5 poções de vida').waitFor();
            assert.equal(state.consumables?.healthMedium,5);
            await press(/^Poção de vida média ×5/,true);
            await press('Vender 1 · 14 ouro',true);
            await dialog.getByText('Incomum · Quantidade 4').waitFor();
            assert.equal(state.gold,509);
            await press('Fechar',true);
            await press('Menu');
            await press('Inventário',true);
            await press('Pergaminho de retorno ×2',true);
            await press('Utilizar',true);
            await press('Cancelar',true);
            assert.equal(state.consumables?.return,2);
            await press('Menu');
            await press('Inventário',true);
            await press('Pergaminho de retorno ×2',true);
            await press('Utilizar',true);
            await press('Confirmar retorno',true);
            await dialog.waitFor({state:'hidden'});
            assert.deepEqual(state.pos,returnPoints.freixo.position);
            assert.equal(state.consumables?.return,1);
          }else{
            state.battle={spawn:6,hp:1000,poison:0,heroPoison:{turns:3,damage:2}};
            await page.reload();
            const arena=page.getByRole('main',{name:'Batalha'});
            await arena.getByRole('button',{name:'Atacar',exact:true}).waitFor();
            assert.match(await arena.locator('.hero img.fighter-art').getAttribute('src')??'',/maga-feminina-espera/);
            await press('Itens');
            const blocked=dialog.getByRole('button',{name:/^Pergaminho de retorno .*Termine a batalha/});
            assert.ok(await blocked.isDisabled());
            const antidote=dialog.getByRole('button',{name:/^Antídoto ×2.*Remove veneno/});
            assert.equal(await antidote.locator('img.consumable-icon').count(),1);
            await antidote.click();
            await arena.locator('.battle-log').filter({hasText:'Veneno removido com Antídoto.'}).waitFor();
            assert.equal(state.battle?.heroPoison,undefined);
            assert.equal(state.consumables?.antidote,1);
            state.battle={spawn:0,hp:1,poison:0};
            await page.reload();
            await press('Atacar');
            await dialog.getByRole('heading',{name:'Vitória'}).waitFor();
            const loot=dialog.locator('.reward-tile').filter({hasText:supplies.mana.name});
            assert.equal(await loot.locator('img.consumable-icon').count(),1);
          }
        }finally{
          await context.close();
        }
      }
    }finally{
      await browser.close();
    }
});

test('hospedarias abrem ao chegar, Dorian melhora e encaixa pedras e o escudo fica abaixo da mana',
  {skip:!base,timeout:60_000},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    try{
      for(const hasTouch of [true,false]){
        const viewport=hasTouch?{width:390,height:844}:{width:844,height:390};
        const context=await browser.newContext({viewport,isMobile:hasTouch,hasTouch,reducedMotion:'reduce'});
        try{
          const page=await context.newPage();
          page.setDefaultTimeout(7000);
          const token='hospedarias-teste';
          const state=newPlayer('Iara','mago',true);
          const inn=hasTouch?localInn:spot(regions[0],'inn');
          state.pos={x:inn.x,y:inn.y+3};
          state.level=25;
          state.hp=7;
          state.mp=12;
          state.fury=50;
          state.gold=500;
          state.materials={goblin:4};
          state.gems={safira:2,rubi:1};
          const weapon=state.items[0];
          weapon.bonus=30;
          let revision=0;
          const inputs:string[]=[];
          await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
          await page.route('**/api/player/action',route=>{
            const input=route.request().postDataJSON();
            inputs.push(input.action);
            const result=apply(state,input,()=>.5);
            return route.fulfill({json:{save:{revision:++revision,state},result}});
          });
          await page.addInitScript(value=>{
            sessionStorage.setItem('tribo.session',value.token);
            sessionStorage.setItem('tribo.layout',value.layout);
          },{token,layout:hasTouch?'portrait':'landscape'});
          const canvas=page.locator('#world[aria-busy=false] canvas');
          const dialog=page.locator('dialog');
          const press=async(name:string|RegExp,inside=false)=>{
            const control=(inside?dialog:page).getByRole('button',{name,exact:typeof name==='string'});
            if(hasTouch) await control.tap();
            else await control.click();
          };
          const clickMap=async(x:number,y:number)=>{
            const rect=await canvas.boundingBox();
            assert.ok(rect);
            const px=rect.x+rect.width/2+x*32*1.05;
            const py=rect.y+rect.height/2+y*32*1.05;
            if(hasTouch) await page.touchscreen.tap(px,py);
            else await page.mouse.click(px,py);
          };
          await page.goto(base!);
          await canvas.waitFor();
          await press('Centralizar no personagem');
          await clickMap(0,hasTouch?-3.6:-3.5);
          await page.locator('#world[data-walking=true]').waitFor();
          assert.ok(!(await dialog.isVisible()));
          await dialog.getByRole('heading',{name:/Hospedaria · /}).waitFor();
          assert.equal(await page.locator('#world').getAttribute('data-walking'),'false');
          assert.deepEqual(state.pos,inn);
          assert.deepEqual([state.hp,state.mp],[7,12]);
          await press('Descansar',true);
          await dialog.getByText('Vida e mana restauradas.').waitFor();
          assert.deepEqual([state.hp,state.mp],stats(state).slice(0,2));
          assert.equal(await dialog.getByRole('progressbar',{name:'HP'}).getAttribute('value'),String(state.hp));
          assert.equal(await dialog.getByRole('progressbar',{name:'MP'}).getAttribute('value'),String(state.mp));
          await press('Fechar',true);
          assert.equal(state.fury,50);
          assert.deepEqual(inputs,['move','rest']);
          if(hasTouch){
            await press('Centralizar no personagem');
            await clickMap(landmarks.forge.x-inn.x,landmarks.forge.y-inn.y);
            await page.locator('#world[data-walking=true]').waitFor();
            assert.ok(!(await dialog.isVisible()));
            await dialog.getByRole('heading',{name:'Dorian, o Ferreiro'}).waitFor();
            assert.deepEqual(state.pos,{x:landmarks.forge.x,y:landmarks.forge.y});
            await press('Aprimorar equipamentos',true);
            await press(/^Cajado de aprendiz.*Equipado/,true);
            await dialog.getByText('+30 MAG → +33 MAG').waitFor();
            await press('Aprimorar',true);
            await dialog.getByRole('heading',{name:'Cajado de aprendiz +1'}).waitFor();
            assert.equal(weapon.upgrade,1);
            await press('Voltar aos equipamentos',true);
            await press('Voltar ao ferreiro',true);
            await press('Inserir pedras preciosas',true);
            await press(/^Cajado de aprendiz \+1/,true);
            await press(/^Safira ×2/,true);
            await dialog.getByText('+33 MAG → +38 MAG').waitFor();
            await press('Inserir pedra',true);
            await dialog.getByText(/Safira inserida/).waitFor();
            await press(/^Rubi ×1/,true);
            assert.equal(weapon.socket,'safira');
            await press('Confirmar substituição',true);
            await dialog.getByText(/Rubi inserida/).waitFor();
            assert.equal(state.gems.safira,2);
            await press('Voltar aos equipamentos',true);
            await press('Voltar ao ferreiro',true);
            await press('Comprar e vender equipamentos',true);
            await dialog.getByRole('heading',{name:'Comprar',exact:true}).waitFor();
            assert.equal(await dialog.locator('img.consumable-icon').count(),0);
          }
          state.activeSkills=state.learnedSkills=['mago:escudo_magico'];
          state.battle={spawn:6,hp:1000,poison:0};
          await page.reload();
          const arena=page.getByRole('main',{name:'Batalha'});
          await arena.getByRole('button',{name:'Ira dos Deuses · Fúria 50%'}).waitFor();
          const values=await arena.locator('.hero progress').evaluateAll(bars=>bars.map(bar=>bar.getAttribute('aria-label')));
          assert.deepEqual(values,['HP','MP','Escudo']);
          const mana=await arena.getByRole('progressbar',{name:'MP'}).boundingBox();
          const shield=arena.getByRole('progressbar',{name:'Escudo'});
          const bar=await shield.boundingBox();
          assert.ok(mana&&bar&&bar.y>=mana.y+mana.height);
          assert.equal(await shield.getAttribute('aria-valuetext'),'0 de 2 turnos de proteção');
          await press('Habilidades');
          await press('Escudo Mágico · 30 MP',true);
          await page.waitForFunction(()=>document.querySelector('.hero .shield progress')?.getAttribute('value')==='1');
          await press('Defender');
          await page.waitForFunction(()=>document.querySelector('.hero .shield progress')?.getAttribute('value')==='0');
          assert.equal(state.fury,50);
        }finally{
          await context.close();
        }
      }
    }finally{
      await browser.close();
    }
});

test('arqueiros e guerreiros usam poses próprias, mantêm os pés no chão e voltam à guarda',
  {skip:!base,timeout:55_000},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    try{
      for(const role of ['arqueiro','guerreiro'] as const){
        for(const female of [true,false]){
          const viewport=female?{width:390,height:844}:{width:844,height:390};
          const context=await browser.newContext({viewport,hasTouch:female,isMobile:female,reducedMotion:'no-preference'});
          try{
            const page=await context.newPage();
            page.setDefaultTimeout(7000);
            const token='animacoes-teste';
            const state=newPlayer('Iara',role,female);
            state.level=12;
            [state.hp,state.mp]=stats(state);
            state.battle={spawn:6,hp:1600,poison:0};
            let revision=0;
            await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
            await page.route('**/api/player/action',route=>{
              const result=apply(state,route.request().postDataJSON(),()=>.5);
              return route.fulfill({json:{save:{revision:++revision,state},result}});
            });
            await page.addInitScript(value=>sessionStorage.setItem('tribo.session',value),token);
            await page.goto(base!);
            const arena=page.getByRole('main',{name:'Batalha'});
            const sprite=arena.locator('.hero .fighter-art');
            await sprite.evaluate((image:HTMLImageElement)=>image.decode());
            const key=role+(female?'-f':'');
            const basePose=female?'guarda':role==='arqueiro'?'(guarda|mira)':'(guarda|preparo)';
            const still=new RegExp('/'+key+'-'+basePose+'-');
            const expected=new RegExp('/'+key+(female?'-guarda-animada-':'-espera-'));
            const poster=female?still:new RegExp('/'+key+'-espera-quadro-');
            assert.match(await sprite.evaluate((image:HTMLImageElement)=>image.currentSrc),expected);
            if(!female){
              const waiting=await sprite.screenshot();
              await page.waitForTimeout(240);
              assert.notDeepEqual(await sprite.screenshot(),waiting);
            }
            const stage=arena.locator('.battle-stage');
            const effects=await stage.evaluateHandle(container=>{
              const report={poses:[] as string[],arrow:0,slash:0,baseline:0,attackBottom:0};
              const hero=container.querySelector('.hero .fighter-body')!;
              report.baseline=hero.querySelector('.fighter-art')!.getBoundingClientRect().bottom;
              const observer=new MutationObserver(records=>{
                for(const record of records){
                  if(record.type==='attributes'&&record.target instanceof HTMLImageElement&&record.target.matches('.physical-action-art')){
                    report.poses.push(record.target.src);
                  }
                  for(const node of record.addedNodes){
                    if(!(node instanceof HTMLElement)) continue;
                    if(node instanceof HTMLImageElement&&node.matches('.physical-action-art')){
                      report.poses.push(node.src);
                      report.attackBottom=node.getBoundingClientRect().bottom;
                    }
                    if(node.matches('.physical-arrow')) report.arrow++;
                    if(node.matches('.weapon-swing')) report.slash++;
                  }
                }
              });
              observer.observe(container,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
              return report;
            });
            const attack=arena.getByRole('button',{name:'Atacar',exact:true});
            await (female?attack.tap():attack.click());
            await arena.locator('.battle-log').filter({hasText:'Ataque atingiu Guardião do Freixo'}).waitFor();
            const seen=await effects.jsonValue();
            await effects.dispose();
            const prep=!female&&role==='guerreiro'?still:new RegExp('/'+key+'-preparo-');
            const aim=!female&&role==='arqueiro'?still:new RegExp('/'+key+'-mira-');
            assert.ok(seen.poses.some(url=>prep.test(url)));
            assert.ok(seen.poses.some(url=>aim.test(url)));
            assert.ok(seen.poses.some(url=>url.includes(key+'-golpe-')));
            assert.ok(Math.abs(seen.baseline-seen.attackBottom)<1);
            assert.equal(seen.arrow,role==='arqueiro'?1:0);
            assert.equal(seen.slash,role==='guerreiro'?1:0);
            assert.equal(await arena.locator('.physical-action-art').count(),0);
            assert.match(await sprite.evaluate((image:HTMLImageElement)=>image.currentSrc),expected);

            await page.emulateMedia({reducedMotion:'reduce'});
            await page.waitForFunction(pattern=>{
              const url=document.querySelector<HTMLImageElement>('.hero .fighter-art')?.currentSrc??'';
              return new RegExp(pattern).test(url)&&!url.includes('guarda-animada');
            },poster.source);
            const hp=state.battle!.hp;
            await attack.click();
            await page.waitForFunction(value=>Number(document.querySelector('#battle .boss-health progress')?.getAttribute('value'))<value,hp);
            assert.equal(await arena.locator('.physical-action-art,.physical-arrow,.weapon-swing').count(),0);
          }finally{
            await context.close();
          }
        }
      }
    }finally{
      await browser.close();
    }
  });

test('o mapa desenha a forja compartilhada em todos os povoados e mantém o atendimento',
  {skip:!base,timeout:60_000},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    try{
      const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
      try{
        const page=await context.newPage();
        page.setDefaultTimeout(7500);
        const token='mapa-ferreiro-teste';
        const state=newPlayer('Iara','mago',true);
        let revision=0;
        const requests=new Set<string>();
        page.on('response',response=>{
          if(response.ok()) requests.add(new URL(response.url()).pathname);
        });
        await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
        await page.route('**/api/player/action',route=>{
          const result=apply(state,route.request().postDataJSON(),()=>.5);
          return route.fulfill({json:{save:{revision:++revision,state},result}});
        });
        await page.addInitScript({content:`
          sessionStorage.setItem('tribo.session',${JSON.stringify(token)});
          window.drawnMapAssets = new Set();
          const responsePaths = new WeakMap();
          const objectPaths = new Map();
          const originalResponse = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, 'response');
          Object.defineProperty(XMLHttpRequest.prototype, 'response', {
            ...originalResponse,
            get() {
              const data = originalResponse.get.call(this);
              if (data instanceof Blob && this.responseURL) responsePaths.set(data, this.responseURL);
              return data;
            },
          });
          const createURL = URL.createObjectURL;
          URL.createObjectURL = function (value) {
            const url = createURL.call(URL, value);
            const path = responsePaths.get(value);
            if (path) objectPaths.set(url, path);
            return url;
          };
          const originalDraw = CanvasRenderingContext2D.prototype.drawImage;
          CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
            if (this.canvas.parentElement?.id === 'world' && source instanceof HTMLImageElement) {
              const url = source.currentSrc || source.src;
              window.drawnMapAssets.add(objectPaths.get(url) || url);
            }
            return originalDraw.call(this, source, ...args);
          };
        `});
        for(const region of [undefined,...mapRegions]){
          const target=region?spot(region,'forge'):landmarks.forge;
          state.pos={x:target.x-3,y:target.y+1};
          if(!region) state.pos={x:target.x,y:target.y+2};
          await page.goto(base!);
          const canvas=page.locator('#world[aria-busy=false] canvas');
          await canvas.waitFor();
          await page.waitForFunction(()=>[...((window as Window & {drawnMapAssets?:Set<string>}).drawnMapAssets??[])]
            .some(path=>path.includes('/ferreiro-')));
          await page.waitForFunction(()=>[...((window as Window & {drawnMapAssets?:Set<string>}).drawnMapAssets??[])]
            .some(path=>path.includes('/npc_ferreiro-')));
          if(!region){
            assert.ok(![...requests].some(path=>/\/arvore_musgo-|\/arvore_morta-|\/rocha_musgo-/.test(path)));
          }
          const button=page.getByRole('button',{name:'Centralizar no personagem'});
          await button.tap();
          const bounds=await canvas.boundingBox();
          assert.ok(bounds);
          await page.touchscreen.tap(bounds.x+bounds.width/2+(target.x-state.pos.x)*32*1.05,
            bounds.y+bounds.height/2+(target.y-state.pos.y)*32*1.05);
          const dialog=page.locator('dialog');
          await dialog.getByRole('heading',{name:region?'Ferreiro · '+region.name:landmarks.forge.name}).waitFor();
          await dialog.getByRole('button',{name:'Aprimorar equipamentos'}).waitFor();
          await dialog.getByRole('button',{name:'Inserir pedras preciosas'}).waitFor();
          await dialog.getByRole('button',{name:'Comprar e vender equipamentos'}).waitFor();
          assert.equal(await page.locator('#world').getAttribute('data-walking'),'false');
          assert.deepEqual(state.pos,{x:target.x,y:target.y});
        }
        const expected=['arco_ruinas','arvore_musgo','arvore_retorcida','cogumelos','juncos','ponte_madeira','rocha_musgo',
          'arvore_morta','cerca_ferro','cruz_pedra','entrada_cripta','estatua_ruinas','lampiao_cemiterio','lapide','pilha_cranios'];
        assert.ok(expected.every(name=>[...requests].some(path=>path.includes('/'+name+'-'))));
        assert.ok(![...requests].some(path=>/\/forge-[^/]+\.png$/.test(path)));
      }finally{
        await context.close();
      }
    }finally{
      await browser.close();
    }
  });

test('o mapa-múndi conduz a pé às regiões novas e suas hospedarias funcionam em paisagem',
  {skip:!base,timeout:60_000},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    try{
      const page=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce'});
      page.setDefaultTimeout(9500);
      const token='mapa-hospedaria-teste';
      const state=newPlayer('Nilo','mago',false);
      state.fury=50;
      let revision=0;
      await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
      await page.route('**/api/player/action',route=>{
        const result=apply(state,route.request().postDataJSON(),()=>.5);
        return route.fulfill({json:{save:{revision:++revision,state},result}});
      });
      await page.addInitScript(value=>{
        sessionStorage.setItem('tribo.session',value);
        sessionStorage.setItem('tribo.layout','landscape');
      },token);
      const board=page.locator('#world');
      const dialog=page.locator('dialog');
      for(const region of expansionRegions){
        const entrance=mapEntrance(region);
        state.pos={x:entrance.x,y:entrance.y-4};
        await page.goto(base!);
        await board.locator('canvas').waitFor();
        await page.getByRole('button',{name:'Menu',exact:true}).click();
        await dialog.getByRole('button',{name:'Mapa-múndi'}).click();
        const card=dialog.locator('.map-overview-card').filter({hasText:region.name});
        await card.getByText('Nível recomendado '+region.levelRange).waitFor();
        await card.getByRole('button',{name:'Caminhar até '+region.name}).click();
        await board.locator('xpath=self::*[@data-walking="true"]').waitFor();
        await board.locator('xpath=self::*[@data-walking="false"]').waitFor();
        assert.deepEqual(state.pos,entrance);
        await page.getByText(region.name+' · Nível recomendado '+region.levelRange+'.',{exact:true}).waitFor();
        assert.equal(state.fury,50);

        const inn=spot(region,'inn');
        state.pos={x:inn.x-3,y:inn.y+1};
        state.hp=8;
        state.mp=9;
        await page.reload();
        const canvas=page.locator('#world[aria-busy=false] canvas');
        await canvas.waitFor();
        await page.getByRole('button',{name:'Centralizar no personagem'}).click();
        const bounds=await canvas.boundingBox();
        assert.ok(bounds);
        await page.mouse.click(bounds.x+bounds.width/2+3*32*1.05,bounds.y+bounds.height/2-32*1.05);
        await dialog.getByRole('heading',{name:'Hospedaria · '+region.name}).waitFor();
        await dialog.getByRole('button',{name:'Descansar'}).click();
        await dialog.getByText('Vida e mana restauradas.').waitFor();
        assert.deepEqual([state.hp,state.mp],stats(state).slice(0,2));
        assert.equal(state.fury,50);
      }
    }finally{
      await browser.close();
    }
  });

test('monstros regionais mostram categoria e arte no mapa e a espera dos magos continua depois da magia',
  {skip:!base,timeout:40_000},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    try{
      for(const female of [true,false]){
        const viewport=female?{width:390,height:844}:{width:844,height:390};
        const context=await browser.newContext({viewport,isMobile:female,hasTouch:female,reducedMotion:'no-preference'});
        try{
          const page=await context.newPage();
          page.setDefaultTimeout(8000);
          const id=spawns.findIndex(entry=>entry.regional?.id==='sanguessuga_gigante');
          const {x,y}=spawns[id];
          const state=newPlayer('Lume','mago',female);
          state.level=12;
          state.pos={x:x-1,y};
          state.fury=50;
          [state.hp,state.mp]=stats(state);
          let revision=0;
          const errors:string[]=[];
          page.on('pageerror',error=>errors.push(error.message));
          page.on('console',message=>{
            if(message.type()==='error') errors.push(message.text());
          });
          await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
          await page.route('**/api/player/action',route=>{
            const result=apply(state,route.request().postDataJSON(),()=>.5);
            return route.fulfill({json:{save:{revision:++revision,state},result}});
          });
          await page.addInitScript(()=>sessionStorage.setItem('tribo.session','p11-mapa-teste'));
          await page.goto(base!);
          const canvas=page.locator('#world[aria-busy=false] canvas');
          await canvas.waitFor();
          const bounds=await canvas.boundingBox();
          assert.ok(bounds);
          const tapX=bounds.x+bounds.width/2+32*1.05;
          const tapY=bounds.y+bounds.height/2;
          if(female) await page.touchscreen.tap(tapX,tapY);
          else await page.mouse.click(tapX,tapY);
          const dialog=page.locator('dialog');
          await dialog.getByRole('heading',{name:/Sanguessuga Gigante/}).waitFor();
          await dialog.locator('.enemy-category').filter({hasText:/(Comum|Raro|Elite) · (Muito fácil|Fácil|Normal|Desafiador|Difícil|Perigoso|Muito perigoso)$/}).waitFor();
          const portrait=await dialog.locator('img.encounter-art').evaluate(async(image:HTMLImageElement)=>{
            await image.decode();
            return image.currentSrc;
          });
          assert.match(portrait,/sanguessuga_gigante-.*\.png/);
          await dialog.getByRole('button',{name:'Enfrentar'}).click();
          const arena=page.getByRole('main',{name:'Batalha'});
          await arena.locator('.foe img').evaluate(async(image:HTMLImageElement)=>image.decode());
          assert.equal(await arena.locator('.foe img').evaluate((image:HTMLImageElement)=>image.currentSrc),portrait);
          const hero=arena.locator('.hero .fighter-art');
          const source=await hero.evaluate(async(image:HTMLImageElement)=>{
            await image.decode();
            return image.currentSrc;
          });
          assert.match(source,female?/maga-feminina-espera-/:/mago-masculino-espera-/);
          const position=await hero.boundingBox();
          const frame=await hero.screenshot();
          await page.waitForTimeout(260);
          assert.notDeepEqual(await hero.screenshot(),frame);
          await arena.getByRole('button',{name:/Bola de Fogo/}).click();
          await arena.locator('.battle-log').filter({hasText:'Bola de Fogo atingiu Sanguessuga Gigante'}).waitFor();
          assert.equal(state.fury,75);
          assert.equal(await hero.evaluate((image:HTMLImageElement)=>image.currentSrc),source);
          assert.deepEqual(await hero.boundingBox(),position);
          await arena.getByRole('button',{name:'Fugir',exact:true}).click();
          await dialog.getByRole('heading',{name:'Retirada'}).waitFor();
          assert.equal(state.fury,75);
          assert.deepEqual(errors,[]);
        }finally{
          await context.close();
        }
      }
    }finally{
      await browser.close();
    }
  });

test('chefão pede confirmação, sinaliza a fúria e conserva a arena nos dois formatos',{skip:!base,timeout:35_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(8_000);
    const id=spawns.findIndex(entry=>entry.challenge?.id==='rei-floresta');
    const boss=spawns[id];
    const player=newPlayer('Lume','guerreiro',false);
    player.pos={x:boss.x-1,y:boss.y};
    player.fury=50;
    let revision=0;
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
    await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state:player}}}));
    await page.route('**/api/player/action',route=>{
      const action=route.request().postDataJSON();
      const result=apply(player,action,()=>.5);
      return route.fulfill({json:{save:{revision:++revision,state:player},result}});
    });
    await page.addInitScript(()=>sessionStorage.setItem('tribo.session','p12-confirmacao'));
    await page.goto(base!);
    const canvas=page.locator('#world[aria-busy=false] canvas');
    const openBoss=async()=>{
      await canvas.waitFor();
      const bounds=await canvas.boundingBox();
      assert.ok(bounds);
      await page.touchscreen.tap(bounds.x+bounds.width/2+32*1.05,bounds.y+bounds.height/2);
    };
    const modal=page.locator('dialog');
    await openBoss();
    await modal.getByRole('heading',{name:'Rei da Floresta · Nv. 8'}).waitFor();
    await modal.getByText(/Atenção! Este inimigo é mais poderoso/).waitFor();
    const portrait=modal.locator('.encounter-art');
    await portrait.evaluate((image:HTMLImageElement)=>image.decode());
    assert.match(await portrait.getAttribute('src')??'',/rei_floresta-/);
    await modal.getByRole('button',{name:'Voltar'}).tap();
    assert.equal(player.battle,null);
    assert.equal(revision,0);

    player.level=15;
    [player.hp,player.mp]=stats(player);
    await page.reload();
    await openBoss();
    await modal.getByRole('button',{name:'Enfrentar'}).tap();
    const arena=page.getByRole('main',{name:'Batalha'});
    await arena.getByRole('heading',{name:'Rei da Floresta'}).waitFor();
    const bossBar=arena.getByRole('progressbar',{name:'Vida do chefão'});
    const max=Number(await bossBar.getAttribute('max'));
    player.battle!.hp=Math.floor(max*.3);
    await arena.getByRole('button',{name:'Defender',exact:true}).tap();
    await arena.getByText('Chefão · Nv. 8 · Enfurecido',{exact:true}).waitFor();
    await arena.getByRole('button',{name:'Espada da Justiça · Fúria 50%'}).waitFor();
    await arena.locator('.foe img').evaluate((image:HTMLImageElement)=>image.decode());
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>document.documentElement.dataset.layout==='landscape');
    const bar=await bossBar.boundingBox();
    const foe=await arena.locator('.foe .fighter-art').boundingBox();
    const actions=await arena.getByRole('navigation').boundingBox();
    assert.ok(bar&&foe&&actions&&bar.y+bar.height<foe.y&&foe.y+foe.height<actions.y);
    await arena.getByRole('button',{name:'Fugir',exact:true}).click();
    await modal.getByRole('heading',{name:'Retirada'}).waitFor();
    assert.equal(player.battle,null);
    assert.equal(player.fury,50);
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
  }
});

test('a loja mantém saldo e fechar visíveis após rolar, e mochila e menu fecham pelo topo',{skip:!base,timeout:30_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const state=newPlayer('Lia','mago',true);
    state.pos={x:landmarks.merchant.x,y:landmarks.merchant.y+1};
    state.gold=744;
    await page.route('**/api/player',route=>route.fulfill({json:{save:{revision:0,state}}}));
    await page.addInitScript(()=>sessionStorage.setItem('tribo.session','p13-loja'));
    await page.goto(base!);
    await page.locator('#world[aria-busy=false] canvas').waitFor();
    const modal=page.locator('dialog');
    const header=modal.locator('.dialog-header');
    const inspect=async()=>{
      await header.getByText('744 ouro · 3 poções de vida').waitFor();
      const before=await header.boundingBox();
      const body=modal.locator('.dialog-body');
      await body.evaluate(el=>{el.scrollTop=el.scrollHeight;});
      const after=await header.boundingBox();
      const panel=await modal.boundingBox();
      const scroll=await body.evaluate(el=>el.scrollTop);
      assert.ok(before&&after&&panel&&scroll>250);
      assert.ok(Math.abs(before.y-after.y)<2&&after.y>=panel.y);
      await header.getByRole('button',{name:'Fechar',exact:true}).click();
      await modal.waitFor({state:'hidden'});
    };
    await page.getByRole('button',{name:'Loja',exact:true}).tap();
    await inspect();
    await page.setViewportSize({width:844,height:390});
    await page.getByRole('button',{name:'Loja',exact:true}).click();
    await inspect();
    await page.getByRole('navigation').getByRole('button',{name:'Inventário',exact:true}).click();
    await header.getByRole('button',{name:'Fechar',exact:true}).click();
    await page.getByRole('navigation').getByRole('button',{name:'Menu',exact:true}).click();
    await header.getByRole('button',{name:'Fechar',exact:true}).click();
    await modal.waitFor({state:'hidden'});
  }finally{
    await browser.close();
  }
});

test('uma entrada leva a pé à confirmação e a sala usa mapa, baú, combate e passagem manual',{skip:!base,timeout:55_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(9_000);
    const state=newPlayer('Lume','mago',true);
    state.pos={x:landmarks.dungeon.x,y:landmarks.dungeon.y+4};
    state.level=6;
    state.fury=50;
    [state.hp,state.mp]=stats(state);
    let revision=0;
    const actions:string[]=[];
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
    await page.route('**/api/player',route=>route.fulfill({json:{save:{revision,state}}}));
    await page.route('**/api/player/action',route=>{
      const action=route.request().postDataJSON();
      actions.push(action.action);
      const result=apply(state,action,()=>.5);
      return route.fulfill({json:{save:{revision:++revision,state},result}});
    });
    await page.addInitScript(()=>sessionStorage.setItem('tribo.session','p13-masmorra'));
    await page.goto(base!);
    const canvas=page.locator('#world[aria-busy=false] canvas');
    const modal=page.locator('dialog');
    const tileTap=async(x:number,y:number,inside=true)=>{
      await canvas.waitFor();
      const bounds=await canvas.boundingBox();
      assert.ok(bounds);
      const zoom=inside?Math.min(1.28,Math.max(.65,(bounds.height-92)/320)):1.05;
      await page.touchscreen.tap(bounds.x+bounds.width/2+x*32*zoom,bounds.y+bounds.height/2+y*32*zoom);
    };
    await tileTap(0,-4,false);
    await modal.getByRole('heading',{name:'Caverna dos Ancestrais'}).waitFor();
    assert.deepEqual(actions,['move']);
    assert.deepEqual(state.pos,{x:landmarks.dungeon.x,y:landmarks.dungeon.y});
    await modal.getByRole('button',{name:'Voltar',exact:true}).tap();
    assert.equal(Boolean(state.dungeon),false);
    await tileTap(0,0,false);
    await modal.getByRole('button',{name:'Entrar',exact:true}).tap();
    await modal.getByRole('button',{name:'Começar a explorar'}).tap();
    await page.locator('.expedition-hud').getByText(/Sala 1\/3/).waitFor();
    await tileTap(-2,.5);
    await modal.getByRole('button',{name:'Abrir',exact:true}).tap();
    await modal.getByRole('heading',{name:'Baú comum aberto'}).waitFor();
    await modal.getByRole('button',{name:'Fechar',exact:true}).tap();
    await tileTap(0,-.5);
    await modal.getByRole('button',{name:'Enfrentar',exact:true}).tap();
    const arena=page.getByRole('main',{name:'Batalha'});
    await arena.getByText('Caverna dos Ancestrais · Sala 1/3').waitFor();
    await arena.locator('.hero .fighter-art').evaluate((image:HTMLImageElement)=>image.decode());
    let casts=0;
    while(state.battle&&casts<4){
      const reply=page.waitForResponse(response=>response.url().endsWith('/api/player/action')&&response.request().postDataJSON().action==='skill');
      await arena.getByRole('button',{name:/Bola de Fogo/}).tap();
      await reply;
      casts++;
      if(state.battle){
        await arena.locator(`progress[aria-label="HP do inimigo"][value="${state.battle.hp}"]`).waitFor();
      }
    }
    await modal.getByRole('heading',{name:'Vitória'}).waitFor();
    await modal.getByRole('button',{name:'Continuar aventura'}).tap();
    await tileTap(0,-3.5);
    await modal.getByRole('button',{name:'Abrir portão'}).tap();
    await tileTap(0,-3.5);
    await modal.getByRole('button',{name:'Avançar'}).tap();
    await page.locator('.expedition-hud').getByText(/Sala 2\/3/).waitFor();
    assert.ok(casts>1);
    assert.equal(state.fury,100);
    const attempt=state.dungeon?.run?.attempt;
    await page.reload();
    await page.locator('.expedition-hud').getByText(/Sala 2\/3/).waitFor();
    assert.equal(state.dungeon?.run?.attempt,attempt);
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>document.documentElement.dataset.layout==='landscape');
    await page.locator('.expedition-hud').getByRole('button',{name:'Sair',exact:true}).click();
    await modal.getByRole('button',{name:'Continuar explorando'}).click();
    assert.equal(state.dungeon?.run?.attempt,attempt);
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
  }
});

test('diário, indicador de Lia e objetivos funcionam com toque e mouse nos dois formatos',{skip:!base,timeout:45_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const mobile of [true,false]){
      const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1200,height:800},isMobile:mobile,hasTouch:mobile});
      try{
        await context.addInitScript(()=>sessionStorage.setItem('tribo.session','mock-missoes'));
        const page=await context.newPage();
        page.setDefaultTimeout(8000);
        const errors:string[]=[];
        page.on('pageerror',error=>errors.push(error.message));
        page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
        const state=newPlayer('Iara','mago',true);
        state.pos={...home};
        const now=Date.parse('2026-12-06T18:00:00Z');
        let revision=0;
        const actions:string[]=[];
        const reply=()=>({save:{revision,state},serverNow:now});
        await page.route('**/api/player',request=>request.fulfill({json:reply()}));
        await page.route('**/api/player/action',request=>{
          const input=request.request().postDataJSON();
          actions.push(input.action);
          try{
            const result=apply(state,input,()=>.5,now);
            revision++;
            return request.fulfill({json:{...reply(),result}});
          }catch(error){
            return request.fulfill({status:400,json:{error:(error as Error).message}});
          }
        });
        await page.goto(base!);
        const canvas=page.locator('#world[aria-busy=false] canvas');
        await canvas.waitFor();
        const click=async(element:ReturnType<typeof page.locator>)=>mobile?element.tap():element.click();
        const dialog=page.getByRole('dialog');
        const heading=(name:string)=>dialog.getByRole('heading',{name,exact:true});
        const entry=(name:string)=>dialog.getByRole('button',{name:new RegExp('^'+name)});
        await click(page.getByRole('button',{name:'Missões',exact:true}));
        await heading('Diário de missões').waitFor();
        await click(entry('Diárias'));
        assert.equal(await dialog.locator('.quest-card').count(),3);
        await dialog.getByText(/00h UTC/).waitFor();
        await click(entry('Concluídas'));
        await dialog.getByText('Nenhuma missão nesta categoria.').waitFor();
        await click(entry('Principais'));
        assert.equal(await dialog.locator('.quest-card').count(),1);
        await click(entry('Primeiros passos'));
        await heading('Primeiros passos').waitFor();
        await dialog.locator('.reward-grid').getByText('XP',{exact:true}).waitFor();
        await dialog.locator('.reward-grid').getByText('Ouro',{exact:true}).waitFor();
        assert.equal(await dialog.getByRole('button',{name:'Aceitar missão',exact:true}).count(),0);
        await click(dialog.getByRole('button',{name:'Fechar',exact:true}));
        const box=await canvas.boundingBox();
        assert.ok(box);
        const x=box.x+box.width/2+(landmarks.ranger.x-state.pos.x)*32*1.05,
          y=box.y+box.height/2+(landmarks.ranger.y-state.pos.y)*32*1.05;
        if(mobile) await page.touchscreen.tap(x,y);
        else await page.mouse.click(x,y);
        await heading('Lia, a Patrulheira').waitFor();
        assert.equal(actions[0],'move');
        await click(entry('Primeiros passos'));
        await click(dialog.getByRole('button',{name:'Voltar',exact:true}));
        await heading('Lia, a Patrulheira').waitFor();
        await click(entry('Primeiros passos'));
        await click(dialog.getByRole('button',{name:'Aceitar missão',exact:true}));
        await dialog.getByText('Principal · Aceita').waitFor();
        await click(dialog.getByRole('button',{name:'Acompanhar',exact:true}));
        await dialog.getByRole('button',{name:'Parar de acompanhar',exact:true}).waitFor();
        await click(dialog.getByRole('button',{name:'Fechar',exact:true}));
        const tracker=page.getByRole('complementary',{name:'Acompanhamento de missões'});
        await tracker.getByText(/Vença batalhas.*0\/3/).waitFor();
        await click(tracker.getByRole('button',{name:'Minimizar objetivos'}));
        await tracker.getByRole('button',{name:'Mostrar objetivos'}).waitFor();
        assert.equal(await tracker.locator('.quest-tracker-entry').count(),0);
        await click(tracker.getByRole('button',{name:'Mostrar objetivos'}));
        await tracker.getByText(/Vença batalhas.*0\/3/).waitFor();
        if(mobile) await page.setViewportSize({width:844,height:390});
        else await click(page.getByRole('button',{name:'Girar para horizontal'}));
        await click(page.getByRole('button',{name:'Missões',exact:true}));
        await heading('Diário de missões').waitFor();
        await click(entry('Secundárias'));
        await click(entry('Ervas medicinais'));
        await click(dialog.getByRole('button',{name:'Aceitar missão',exact:true}));
        await dialog.getByText('Secundária · Aceita').waitFor();
        await click(dialog.getByRole('button',{name:'Abandonar missão',exact:true}));
        await click(dialog.getByRole('button',{name:'Voltar',exact:true}));
        await heading('Ervas medicinais').waitFor();
        await click(dialog.getByRole('button',{name:'Abandonar missão',exact:true}));
        await click(dialog.getByRole('button',{name:'Confirmar abandono',exact:true}));
        await heading('Diário de missões').waitFor();
        assert.equal(state.missions?.records['ervas-medicinais'],undefined);
        await page.waitForFunction(()=>[...document.querySelectorAll<HTMLImageElement>('.quest-icon')]
          .every(img=>img.complete&&img.naturalWidth>0));
        const layout=await dialog.boundingBox();
        assert.ok(layout&&layout.x>=0&&layout.y>=0);
        assert.ok(layout.x+layout.width<=page.viewportSize()!.width&&layout.y+layout.height<=page.viewportSize()!.height);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    }
  }finally{await browser.close();}
});
