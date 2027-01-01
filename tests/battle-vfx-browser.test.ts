import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium,devices} from 'playwright';

const base=process.env.TRIBO_VFX_DEV_URL;
test('o escopo de VFX mede os sprites da cena e limpa Canvas e animações',
  {skip:!base,timeout:35_000},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    try{
      for(const device of [devices['Desktop Chrome'],devices['Pixel 7']]){
        const page=await browser.newPage(device);
        try{
          await page.route('**/vfx-scope-test',route=>route.fulfill({contentType:'text/html',body:
            '<meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'}));
          await page.addInitScript('globalThis.__name = value => value');
          await page.goto(new URL('/vfx-scope-test',base).href);
          const result=await page.evaluate(async()=>{
            const load=(url:string)=>import(/* @vite-ignore */ url);
            const runtime:typeof import('../client/battle-vfx/runtime.js')=await load('/client/battle-vfx/runtime.ts');
            const geometry:typeof import('../client/battle-vfx/geometry.js')=await load('/client/battle-vfx/geometry.ts');
            await load('/client/style.css');
            const stage=document.querySelector('main')!;
            stage.style.cssText='position:relative;width:80vw;height:240px';
            const addFighter=async(left:number,bottom:number,size:number,enemy?:number)=>{
              const fighter=document.createElement('div');
              fighter.className=enemy===undefined?'hero':'foe';
              if(enemy!==undefined) fighter.dataset.enemy=String(enemy);
              const body=document.createElement('div');
              const art=new Image();
              const svg='<svg xmlns="http://www.w3.org/2000/svg" width="50" height="100"/>';
              art.src='data:image/svg+xml,'+encodeURIComponent(svg);
              art.className='fighter-art';
              art.style.cssText='width:100%;height:100%';
              body.className='fighter-body';
              body.style.cssText=`position:absolute;left:${left}%;bottom:${bottom}px;width:${size}px;height:${size}px`;
              body.append(art);
              fighter.append(body);
              stage.append(fighter);
              await art.decode();
              return body;
            };
            const hero=await addFighter(12,10,64);
            await addFighter(55,77,44,3);
            await addFighter(68,4,83,7);
            const pose={weaponGrip:{x:.84,y:.63}};
            const rig=(target:Parameters<typeof geometry.battleRig>[1])=>geometry.battleRig(stage,target,hero,'right',
              target==='caster'?pose:undefined);
            const first=rig('enemy:3')!,second=rig('enemy:7')!;
            const footprint=geometry.targetFootprint([first.box,second.box])!;
            const caster=rig('caster')!;
            const validAnchors=rig('enemy:99')===undefined&&first.box.height<second.box.height&&
              footprint.height>0&&footprint.width>first.box.width&&
              caster.anchors.feet?.y===caster.box.y+caster.box.height&&
              (caster.anchors.weaponGrip?.x??0)>caster.box.x+caster.box.width/2;
            const scope=runtime.battleVfxScope(stage,'standard');
            const aura=runtime.battleVfxScope(stage,'standard');
            const auraContext=aura.surface('skinAura');
            const surface=scope.surface('impact');
            const widthBefore=surface.canvas.width;
            const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
            const releaseLog:(number|string)[]=[];
            stage.style.width='65vw';
            await frame();
            await frame();
            const resized=widthBefore>surface.canvas.width&&auraContext.canvas.width===surface.canvas.width;
            const surfacesSeparated=auraContext.canvas.parentElement?.classList.contains('battle-vfx-underlay')&&
              surface.canvas.parentElement?.classList.contains('battle-vfx-overlay');
            let animation:Animation|undefined;
            let abandonedFrame=false;
            const input={role:'mago' as const,female:true,actionId:'mago:bola_fogo',phase:'cast' as const,
              quality:'standard' as const,rig,impacts:[{feedbackIndex:0,target:'enemy:3' as const,kind:'hit' as const}],
              release:()=>releaseLog.push('release'),impact:(index:number)=>releaseLog.push(index)};
            const completed=await runtime.runBattleVfx(scope,input,async context=>{
              context.release();
              context.surface('impact').fillRect(0,0,10,10);
              animation=hero.animate([{opacity:1},{opacity:.5}],{duration:5000});
              context.track(animation);
              context.frame(()=>{abandonedFrame=true;});
              context.impact(0);
              context.impact(0);
            });
            await frame();
            const auraSurvived=auraContext.canvas.isConnected;
            const degraded=await runtime.runBattleVfx(runtime.battleVfxScope(stage,'standard'),input,
              async()=>{throw new Error('Falha de desenho simulada');});
            const transient=runtime.battleVfxScope(stage,'standard');
            const cancelled=runtime.runBattleVfx(transient,input,()=>new Promise<void>(()=>{}));
            await Promise.resolve();
            stage.remove();
            return {completed,degraded,cancelled:await cancelled,auraSurvived,surfacesSeparated,resized,abandonedFrame,
              validAnchors,
              animationState:animation?.playState,releaseLog,
              connectedLayers:stage.querySelectorAll('.battle-vfx-layers').length,
            };
          });
          assert.deepEqual(result,{completed:'completed',degraded:'degraded',cancelled:'cancelled',
            auraSurvived:true,surfacesSeparated:true,resized:true,abandonedFrame:false,validAnchors:true,
            animationState:'idle',releaseLog:['release',0,'release',0],connectedLayers:0});
        }finally{await page.close();}
      }
    }finally{await browser.close();}
  });
