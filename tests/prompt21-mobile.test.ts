import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,type Page} from 'playwright';
import {encounter,home,spawns,stats,type Class,type Player} from '../shared/game.js';
import {mapRegions} from '../shared/regions.js';

const url=process.env.TRIBO_PROMPT21_URL;
const database=process.env.TRIBO_PROMPT21_DB;
const captures=process.env.TRIBO_PROMPT21_CAPTURES;
const roles:Class[]=['guerreiro','arqueiro','mago'];
const worldCanvas='#world[aria-busy=false] canvas';
const firstBattle=spawns.findIndex(spawn=>spawn.regional?.id==='crocodilo_musgo');

async function capture(page:Page,name:string){
  if(!captures) return;
  await mkdir(captures,{recursive:true});
  await page.screenshot({path:join(captures,name+'.jpg'),type:'jpeg',quality:84});
}

test('login vertical e jogo horizontal em cinco telas, zoom regional e baú de conquista',{skip:!url||!database,timeout:150_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const email='jornada-'+crypto.randomUUID()+'@example.test';
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(url!);
    assert.equal(await page.locator('html').getAttribute('data-layout'),'portrait');
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Senha').fill('Senha-testes-tribo21');
    await page.getByRole('button',{name:'Criar conta'}).tap();
    await page.getByLabel('Nome do personagem').fill('Mirela');
    await page.getByRole('button',{name:/^Arqueira /}).tap();
    await page.getByRole('button',{name:'Entrar no mapa'}).tap();
    await page.getByRole('button',{name:'Pular tutorial',exact:true}).tap();
    await page.locator(worldCanvas).waitFor();
    assert.equal(await page.locator('html').getAttribute('data-layout'),'landscape');
    for(const [width,height] of [[640,360],[844,390],[800,360],[1024,768],[1280,720],[1920,1080]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=>document.querySelector('#world canvas')!.getBoundingClientRect().width>0);
      const menu=page.getByRole('button',{name:'Menu',exact:true});
      const bounds=(await menu.boundingBox())!;
      assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height);
    }
    await page.setViewportSize({width:1280,height:720});
    await page.getByRole('button',{name:'Centralizar no personagem'}).tap();
    await page.waitForTimeout(350);
    await capture(page,'exploracao-horizontal');
    await page.getByRole('button',{name:'Aproximar mapa'}).tap();
    await page.getByRole('button',{name:'Aproximar mapa'}).tap();
    await page.waitForTimeout(250);
    await capture(page,'zoom-proximo');
    await page.getByRole('button',{name:'Ver região inteira'}).tap();
    await page.waitForTimeout(250);
    await capture(page,'zoom-regiao');
    const dialog=page.getByRole('dialog');
    const menu=async()=>page.getByRole('button',{name:'Menu',exact:true}).tap();
    await menu();
    await dialog.getByRole('button',{name:'Mapa-múndi',exact:true}).tap();
    await dialog.getByRole('button',{name:'Ver todas as regiões',exact:true}).tap();
    await page.waitForTimeout(250);
    await capture(page,'mapa-mundi');
    for(const region of mapRegions){
      await menu();
      await dialog.getByRole('button',{name:'Mapa-múndi',exact:true}).tap();
      await dialog.getByRole('button',{name:'Ver '+region.name+' no mapa',exact:true}).tap();
      await dialog.waitFor({state:'hidden'});
    }
    await page.getByRole('button',{name:'Centralizar no personagem'}).tap();
    await menu();
    await dialog.getByRole('button',{name:'Jornada do campeão',exact:true}).tap();
    await dialog.getByRole('button',{name:'Eventos',exact:true}).tap();
    await dialog.getByRole('button',{name:'Semanais',exact:true}).tap();
    await dialog.getByRole('heading',{name:'Grande caçada'}).waitFor();
    await dialog.getByRole('button',{name:'Fechar',exact:true}).tap();
    const db=new DatabaseSync(database!);
    try{
      const row=db.prepare('SELECT characters.owner, characters.state FROM characters JOIN accounts USING(owner) WHERE accounts.email=?').get(email)!;
      const player=JSON.parse(String(row.state)) as Player;
      player.level=10;
      db.prepare('UPDATE characters SET state=?,revision=revision+1 WHERE owner=?').run(JSON.stringify(player),row.owner);
    }finally{db.close();}
    await page.reload();
    await page.locator(worldCanvas).waitFor();
    await menu();
    await dialog.getByRole('button',{name:'Jornada do campeão',exact:true}).tap();
    await dialog.getByRole('button',{name:'Abrir baú de Aventureiro',exact:true}).tap();
    await dialog.getByText('Baú resgatado',{exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Equipar Viajante do Freixo'}).tap();
    await dialog.getByText('Título equipado · Viajante do Freixo',{exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Fechar',exact:true}).tap();
    await menu();
    await dialog.getByRole('button',{name:'Sair',exact:true}).tap();
    await page.getByRole('form',{name:'Entre no Vale'}).waitFor();
    assert.equal(await page.locator('html').getAttribute('data-layout'),'portrait');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('seis campeões respiram e executam fúria transparente com feedback de combate',{skip:!url||!database,timeout:150_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  const db=new DatabaseSync(database!);
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const auth=await page.request.post(url+'/api/auth/register',{
      data:{email:crypto.randomUUID()+'@example.test',password:'Senha-furia-tribo21'}});
    assert.ok(auth.ok());
    const {token}=await auth.json();
    const headers={Authorization:'Bearer '+token};
    assert.ok((await page.request.post(url+'/api/player',{headers,data:{name:'Kira',class:'guerreiro',female:false}})).ok());
    assert.ok((await page.request.post(url+'/api/player/action',{headers,data:{revision:0,action:'tutorialSkip'}})).ok());
    const {social:{self}}=await (await page.request.get(url+'/api/player/multiplayer',{headers})).json();
    await page.addInitScript(session=>sessionStorage.setItem('tribo.session',session),token);
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    const set=(edit:(player:Player)=>void)=>{
      const row=db.prepare('SELECT state FROM characters WHERE owner=?').get(self)!;
      const player=JSON.parse(String(row.state)) as Player;
      edit(player);
      db.prepare('UPDATE characters SET state=?,revision=revision+1 WHERE owner=?').run(JSON.stringify(player),self);
    };
    for(const role of roles) for(const female of [false,true]){
      set(player=>{player.class=role;player.female=female;player.level=8;player.pos=home;
        player.battle=null;[player.hp,player.mp]=stats(player);player.fury=100;});
      const stem=role==='mago'?(female?'maga-feminina':'mago-masculino'):role+(female?'-f':'');
      const run=page.waitForResponse(response=>response.url().includes('/assets/')&&
        response.url().includes('/'+stem+'-idle-')&&response.url().endsWith('.png'));
      await page.goto(new URL('?battle-vfx=legacy',url).href);
      await page.locator(worldCanvas).waitFor();
      const loaded=await run;
      assert.ok(loaded.ok()||loaded.status()===304,loaded.status()+' '+loaded.url());
      const direction=await page.locator('#world').getAttribute('data-pose');
      assert.equal(direction,'idle_down');
      set(player=>{player.battle={spawn:firstBattle,hp:encounter(firstBattle).hp,poison:0};});
      await page.reload();
      const arena=page.getByRole('main',{name:'Batalha'});
      await arena.getByRole('button',{name:/Fúria 100%/}).tap();
      await arena.locator('.fury-sequence[data-fury="'+role+'"]').waitFor();
      await arena.locator('.damage-number').first().waitFor();
      if(role==='mago'&&female) await capture(page,'batalha-horizontal');
      await arena.locator('.fury-sequence').waitFor({state:'detached'});
    }
    assert.deepEqual(errors,[]);
  }finally{db.close();await browser.close();}
});
