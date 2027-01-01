import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import {chromium,devices} from 'playwright';
import {encounterParty,spawns,stats,type Player} from '../shared/game.js';
import {skillsFor} from '../shared/skills.js';

const url=process.env.TRIBO_MAGE_AREA_URL;
const database=process.env.TRIBO_MAGE_AREA_DB;
test('área do Mago e da Maga destaca apenas alvos vivos e resolve a mesma ação por toque e mouse',
  {skip:!url||!database,timeout:90_000},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    try{
      for(const {profile,female} of [
        {profile:'Desktop Chrome',female:false},{profile:'Pixel 7',female:true},
        {profile:'Pixel 7 landscape',female:true},
      ]){
        const page=await browser.newPage(devices[profile]);
        try{
          const post=async(route:string,data:object,token?:string)=>{
            const response=await page.request.post(url+'/api/'+route,{data,headers:token?{Authorization:'Bearer '+token}:undefined});
            assert.ok(response.ok(),await response.text());
            return response.json();
          };
          const email=crypto.randomUUID()+'@tribo.test';
          const {token}=await post('auth/register',{email,password:'preview-area-test'});
          const {save}=await post('player',{name:'Lumi',class:'mago',female},token);
          const state:Player=save.state;
          state.level=50;
          [state.hp,state.mp]=stats(state);
          const ability=skillsFor.mago.find(skill=>skill.id==='mago:chuva_meteoros')!;
          const bookId='book:mago:chuva_meteoros';
          state.books={[bookId]:2};
          const db=new DatabaseSync(database!);
          const write=()=>db.prepare('UPDATE characters SET state=?, revision=revision+1 WHERE owner=(SELECT owner FROM accounts WHERE email=?)')
            .run(JSON.stringify(state),email);
          try{
            write();
            const learned=await post('player/action',{action:'learnSkill',id:bookId,revision:1},token);
            const reload=await page.request.get(url+'/api/player',{headers:{Authorization:'Bearer '+token}});
            const {save:loaded}=await reload.json();
            assert.deepEqual(loaded.state.learnedSkills,[ability.id]);
            assert.equal(loaded.state.books[bookId],1);
            assert.equal(loaded.revision,learned.save.revision);
            const active=await post('player/action',{action:'setActiveSkill',id:ability.id,active:true,revision:loaded.revision},token);
            Object.assign(state,active.save.state);
            const spawn=spawns.findIndex(entry=>!entry.region&&entry.groupSize===4);
            const [lead,...companions]=encounterParty(spawn).map((spawn,index)=>({spawn,hp:index===1?0:950,poison:0}));
            state.battle={...lead,companions};
            write();

            await page.addInitScript(value=>sessionStorage.setItem('tribo.session',value),token);
            await page.goto(url!+'/?battle-vfx=legacy');
            const arena=page.getByRole('main',{name:'Batalha'});
            const open=arena.getByRole('button',{name:'Habilidades',exact:true});
            const select=page.getByRole('button',{name:/^Chuva de Meteoros/});
            const cast=arena.getByRole('button',{name:'Conjurar',exact:true});
            if(female) await open.tap();
            else await open.click();
            assert.match(await select.innerText(),/Área · Fogo · Nv. 25/);
            if(female) await select.tap();
            else await select.click();
            await arena.getByText('Alvos: 3 · Apresentação clássica').waitFor();
            assert.equal(await arena.locator('.foe.area-eligible:not(.defeated)').count(),3);
            assert.equal(await arena.locator('.foe.area-eligible.defeated').count(),0);
            if(!female){
              await arena.getByRole('button',{name:'Cancelar',exact:true}).click();
              assert.equal(await arena.locator('.area-eligible').count(),0);
              const saved=await page.request.get(url+'/api/player',{headers:{Authorization:'Bearer '+token}});
              assert.equal((await saved.json()).save.state.mp,state.mp);
              await open.click();
              await select.click();
            }
            const response=page.waitForResponse(response=>response.url().endsWith('/api/player/action')&&
              response.request().postDataJSON().skill===ability.index);
            if(female) await cast.tap();
            else await cast.click();
            const turn=await response;
            assert(turn.ok());
            const {save:after,result}=await turn.json();
            assert.equal(after.state.mp,state.mp-ability.cost);
            const impacts=result.areaCast.impactIndices.map((index:number)=>result.feedback[index].enemy);
            assert.deepEqual(impacts,[lead.spawn,companions[1].spawn,companions[2].spawn]);
            const retiring=arena.locator('.foe:not(.defeated) .damage-number.outgoing');
            await retiring.first().waitFor();
            assert.equal(await retiring.count(),3);
            await cast.waitFor({state:'hidden'});
            assert.equal(await arena.locator('.area-eligible').count(),0);
          }finally{db.close();}
        }finally{await page.close();}
      }
    }finally{await browser.close();}
  });
