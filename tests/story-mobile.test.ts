import {spawnPosition} from '../shared/spawn-locations.js';
import {npcDefinition} from '../shared/npcs.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chromium,type Page} from 'playwright';
import {apply,newPlayer} from '../server/rules.js';
import {stats,type Player} from '../shared/game.js';
import {outdoorTile} from '../shared/map-scale.js';
import {mapPoint} from './map-pointer.js';

const base=process.env.TRIBO_TEST_URL;
const now=Date.parse('2026-12-07T15:00:00Z');
type Signal={name:string;type:'start'|'stop';id:number;loop:boolean;offset:number;when:number};
type TraceWindow=Window & {triboAudio:Signal[]};

async function wire(page:Page,player:Player,onAction?:(action:string)=>void){
  await page.addInitScript(()=>sessionStorage.setItem('tribo.session','mock-historia'));
  let revision=0;
  const reply=()=>({save:{revision,state:player},serverNow:now});
  await page.route('**/api/player',route=>route.fulfill({json:reply()}));
  await page.route('**/api/player/action',route=>{
    const input=route.request().postDataJSON();
    const result=apply(player,input,()=>.5,now);
    onAction?.(input.action);
    revision++;
    return route.fulfill({json:{...reply(),result}});
  });
}
async function audioTrace(page:Page,forceMp3:boolean){
  await page.addInitScript(({mp3})=>{
    if(mp3){
      const canPlay=HTMLMediaElement.prototype.canPlayType;
      HTMLMediaElement.prototype.canPlayType=function(type:string){return type.includes('ogg')?'':canPlay.call(this,type);};
    }
    const logs:Signal[]=[];
    (window as unknown as TraceWindow).triboAudio=logs;
    const arrays=new WeakMap<ArrayBuffer,string>();
    const decoded=new WeakMap<AudioBuffer,string>();
    const active=new WeakMap<AudioBufferSourceNode,Signal>();
    const arrayBuffer=Response.prototype.arrayBuffer;
    Response.prototype.arrayBuffer=async function(){
      const result=await arrayBuffer.call(this);
      const match=this.url.match(/\/assets\/([^/]+?)-[\w-]+\.(ogg|mp3)$/);
      if(match) arrays.set(result,match[1]+'.'+match[2]);
      return result;
    };
    const decode=BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData=function(bytes: ArrayBuffer){
      const tag=arrays.get(bytes);
      return decode.call(this,bytes).then(buffer=>{
        if(tag) decoded.set(buffer,tag);
        return buffer;
      });
    };
    let id=0;
    const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start=function(when?:number,offset?:number,duration?:number){
      start.call(this,when,offset,duration);
      const name=this.buffer&&decoded.get(this.buffer);
      if(!name) return;
      const signal:Signal={name,type:'start',loop:this.loop,id:++id,offset:offset??0,when:performance.now()};
      active.set(this,signal);
      logs.push(signal);
    };
    AudioBufferSourceNode.prototype.stop=function(when?:number){
      stop.call(this,when);
      const previous=active.get(this);
      if(previous) logs.push({...previous,type:'stop',when:performance.now()});
    };
  },{mp3:forceMp3});
}
const trace=(page:Page)=>page.evaluate(()=>(window as unknown as TraceWindow).triboAudio);
const heard=(page:Page,name:string,type:Signal['type']='start')=>page.waitForFunction(
  ({name,type})=>(window as unknown as TraceWindow).triboAudio.some(event=>event.name.startsWith(name+'.')&&event.type===type),
  {name,type},
);

test('o mapa conduz até Aldren com toque, guarda a introdução e oferece as missões do Vale',{skip:!base,timeout:35_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const page=await context.newPage();
    page.setDefaultTimeout(9000);
    const actions:string[]=[];
    const player=newPlayer('Lia Teste','guerreiro',true);
    await wire(page,player,action=>actions.push(action));
    await page.goto(base!);
    const canvas=page.locator('#world[aria-busy=false] canvas');
    await canvas.waitFor();
    const box=(await canvas.boundingBox())!;
    const aldren=npcDefinition('aldren').position;
    await page.touchscreen.tap(box.x+box.width/2+(aldren.x-player.pos.x)*32*1.05,box.y+box.height/2+(aldren.y-player.pos.y)*32*1.05);
    const modal=page.getByRole('dialog');
    await modal.getByRole('heading',{name:'Ancião Aldren'}).waitFor();
    assert.deepEqual(actions,['move','npcTalk']);
    assert.deepEqual(player.npcsMet,['aldren']);
    await modal.getByText(/Bem-vindo, jovem campeão/).waitFor();
    await page.waitForFunction(()=>document.querySelector<HTMLImageElement>('img.npc-portrait')?.naturalWidth===264);
    await modal.getByRole('button',{name:'Pular introdução'}).tap();
    await modal.getByText(/Lia conhece as trilhas/).waitFor();
    await modal.getByRole('button',{name:'História de Eldrath'}).tap();
    assert.equal(await modal.getByRole('button',{name:/A corrupção do pântano/}).isDisabled(),true);
    await modal.getByRole('button',{name:'Voltar',exact:true}).tap();
    await modal.getByRole('button',{name:'Ver missões'}).tap();
    await modal.getByRole('button',{name:/^Primeiros passos/}).tap();
    await modal.getByRole('button',{name:'Aceitar missão',exact:true}).tap();
    await modal.getByText('Principal · Aceita').waitFor();
    assert.ok(player.missions?.records['primeiros-passos']);
    await page.reload();
    await canvas.waitFor();
    const again=(await canvas.boundingBox())!;
    await page.touchscreen.tap(again.x+again.width/2,again.y+again.height/2);
    await modal.getByRole('heading',{name:'Ancião Aldren'}).waitFor();
    assert.equal(await modal.getByRole('button',{name:'Pular introdução'}).count(),0);
    assert.equal(actions.filter(action=>action==='npcTalk').length,1);
  }finally{await browser.close();}
});

test('música e efeitos usam Web Audio com transição, volume persistente e falha isolada',{skip:!base,timeout:55_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const mobile of [false,true]){
      const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1200,height:800},
        isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
      try{
        const page=await context.newPage();
        page.setDefaultTimeout(9000);
        const errors:string[]=[];
        page.on('pageerror',error=>errors.push(error.message));
        await audioTrace(page,mobile);
        const p=newPlayer('Trilha','mago',true);
        const slime=spawnPosition(p,0);
        p.pos={x:slime.x,y:slime.y+1};
        p.level=16;
        [p.hp,p.mp]=stats(p);
        await wire(page,p,action=>{
          if(action==='fight') p.battle!.hp=1;
        });
        await page.route('**/assets/interface_clique-*',route=>route.abort());
        await page.goto(base!);
        const canvas=page.locator('#world[aria-busy=false] canvas');
        await canvas.waitFor();
        assert.deepEqual(await trace(page),[]);
        const click=async(el:ReturnType<Page['locator']>)=>mobile?el.tap():el.click();
        const dialog=page.getByRole('dialog');
        const menu=()=>click(page.getByRole('button',{name:'Menu',exact:true}));
        await menu();
        await heard(page,'exploracao');
        await click(dialog.getByRole('button',{name:'Configurações de áudio'}));
        const range=dialog.getByRole('slider',{name:'Volume da música'});
        assert.equal(await range.inputValue(),'35');
        await range.fill('20');
        const mute=dialog.getByRole('checkbox',{name:'Silenciar efeitos'});
        await click(mute);
        assert.equal(await mute.isChecked(),true);
        await click(mute);
        await click(dialog.getByRole('button',{name:'Fechar',exact:true}));

        async function start(dx:number,dy:number){
          const [x,y]=await mapPoint(page,dx*outdoorTile,dy*outdoorTile);
          if(mobile) await page.touchscreen.tap(x,y); else await page.mouse.click(x,y);
          await click(dialog.getByRole('button',{name:'Enfrentar',exact:true}));
          await page.getByRole('main',{name:'Batalha'}).waitFor();
        }
        await start(0,-1);
        await heard(page,'batalha');
        assert.equal((await trace(page)).filter(event=>event.type==='start'&&event.name.startsWith('magia_fogo.')).length,0);
        const arena=page.getByRole('main',{name:'Batalha'});
        await click(arena.getByRole('button',{name:'Bola de Fogo 12 MP'}));
        await dialog.getByRole('heading',{name:'Vitória'}).waitFor();
        await heard(page,'magia_fogo');
        await heard(page,'magia_fogo_impacto');
        await heard(page,'vitoria');
        await page.waitForFunction(()=>(window as unknown as TraceWindow).triboAudio.filter(event=>
          event.type==='start'&&event.name.startsWith('exploracao.')).length===2);
        const all=await trace(page);
        const spell=all.filter(event=>event.type==='start'&&event.name.startsWith('magia_fogo.'));
        const impact=all.filter(event=>event.type==='start'&&event.name.startsWith('magia_fogo_impacto.'));
        assert.equal(spell.length,1);
        assert.equal(impact.length,1);
        assert.ok(impact[0].when-spell[0].when>245);
        assert.ok(impact[0].when-spell[0].when<550);
        const music=all.filter(event=>event.loop);
        assert.deepEqual(music.map(event=>[event.name.split('.')[0],event.type]),
          [['exploracao','start'],['exploracao','stop'],['batalha','start'],['batalha','stop'],['exploracao','start']]);
        assert.ok(music[4].offset>0);
        assert.ok(music.every(event=>event.name.endsWith(mobile?'.mp3':'.ogg')));
        await click(dialog.getByRole('button',{name:'Continuar aventura'}));
        await page.reload();
        await canvas.waitFor();
        await menu();
        await click(dialog.getByRole('button',{name:'Configurações de áudio'}));
        assert.equal(await dialog.getByRole('slider',{name:'Volume da música'}).inputValue(),'20');
        if(!mobile){
          p.level=1;
          p.hp=1;
          p.battle={spawn:0,hp:100,poison:0};
          await page.reload();
          await arena.getByRole('button',{name:'Defender',exact:true}).click();
          await dialog.getByRole('heading',{name:'Derrota',exact:true}).waitFor();
          await heard(page,'derrota');
          await heard(page,'exploracao');
          await page.evaluate(()=>window.dispatchEvent(new Event('offline')));
          await heard(page,'exploracao','stop');
          await page.evaluate(()=>window.dispatchEvent(new Event('online')));
          await page.waitForFunction(()=>(window as unknown as TraceWindow).triboAudio.filter(event=>
            event.type==='start'&&event.name.startsWith('exploracao.')).length===2);
          p.battle={spawn:0,hp:100,poison:0};
          await page.reload();
          await arena.getByRole('button',{name:'Fugir',exact:true}).click();
          await dialog.getByRole('heading',{name:'Retirada',exact:true}).waitFor();
          await heard(page,'exploracao');
          assert.ok(!(await trace(page)).some(event=>event.name.startsWith('derrota.')||event.name.startsWith('vitoria.')));
        }
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    }
  }finally{await browser.close();}
});

test('a guerreira saca a espada uma vez e toca os clipes do golpe e da poção',{skip:!base,timeout:40_000},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:1200,height:800}});
    page.setDefaultTimeout(9000);
    await audioTrace(page,false);
    const champion=newPlayer('Lia','guerreiro',true);
    const slime=spawnPosition(champion,0);
    champion.pos={x:slime.x,y:slime.y+1};
    champion.hp=Math.max(1,champion.hp-10);
    await wire(page,champion,operation=>{if(operation==='fight') champion.battle!.hp=100;});
    await page.goto(base!);
    await page.locator('#world[aria-busy=false] canvas').waitFor();
    await page.mouse.click(...await mapPoint(page,0,-outdoorTile));
    await page.getByRole('dialog').getByRole('button',{name:'Enfrentar',exact:true}).click();
    const arena=page.getByRole('main',{name:'Batalha'});
    const stage=await arena.locator('.battle-stage').elementHandle();
    await heard(page,'espada_saque');
    await arena.getByRole('button',{name:'Atacar',exact:true}).click();
    await heard(page,'espada_golpe_campeao');
    await stage!.waitForElementState('hidden');
    await arena.getByRole('button',{name:'Itens',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:/Poção de vida/i}).first().click();
    await heard(page,'pocao');
    const starts=(await trace(page)).filter(event=>event.type==='start'&&event.name.startsWith('espada_saque.'));
    assert.equal(starts.length,1);
  }finally{await browser.close();}
});
