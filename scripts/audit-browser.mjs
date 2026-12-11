import {chromium} from 'playwright';

const url=process.env.TRIBO_TEST_URL;
if(!url) throw Error('Defina TRIBO_TEST_URL para um servidor de teste.');

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
  for(const [name,width,height,mobile] of [['PC',1280,720,false],['Mobile emulado',800,360,true]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});
    const auth=await page.request.post(url+'/api/auth/register',{data:{
      email:crypto.randomUUID()+'@localhost.test',password:'Medicao-local-tribo-22',
    }});
    if(!auth.ok()) throw Error('Cadastro de medição indisponível.');
    const {token}=await auth.json();
    const headers={Authorization:'Bearer '+token};
    const created=await page.request.post(url+'/api/player',{headers,data:{name:'Runa',class:'arqueiro',female:true}});
    if(!created.ok()) throw Error('Campeão de teste indisponível.');
    await page.request.post(url+'/api/player/action',{headers,data:{revision:0,action:'tutorialSkip'}});
    await page.addInitScript(session=>sessionStorage.setItem('tribo.session',session),token);
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const sample=async()=>page.evaluate(async()=>{
      const times=[];
      await new Promise(resolve=>{
        let start;
        let last;
        function count(timestamp){
          start??=timestamp;
          if(last!==undefined) times.push(timestamp-last);
          last=timestamp;
          if(timestamp-start>=3500) resolve();
          else requestAnimationFrame(count);
        }
        requestAnimationFrame(count);
      });
      const average=times.reduce((a,b)=>a+b,0)/times.length;
      times.sort((a,b)=>a-b);
      return {fps:Number((1000/average).toFixed(1)),p95Ms:Number(times[Math.floor(times.length*.95)].toFixed(1))};
    });
    let start=Date.now();
    await page.goto(url);
    await page.locator('#world[aria-busy=false] canvas').waitFor();
    const readyMs=Date.now()-start;
    const plaza=await sample();
    const memory=async()=>{
      await cdp.send('HeapProfiler.collectGarbage');
      const {metrics}=await cdp.send('Performance.getMetrics');
      return Number((metrics.find(metric=>metric.name==='JSHeapUsedSize').value/1024/1024).toFixed(1));
    };
    const baselineMB=await memory();
    const dialog=page.getByRole('dialog');
    start=Date.now();
    const repeats=Number(process.env.TRIBO_BENCH_CYCLES??6);
    for(let i=0;i<repeats;i++){
      await page.getByRole('button',{name:'Menu',exact:true}).click();
      await dialog.getByRole('button',{name:'Mapa-múndi',exact:true}).click();
      await dialog.getByRole('button',{name:'Ver todas as regiões',exact:true}).click();
      await page.getByRole('button',{name:'Centralizar no personagem'}).click();
      await page.getByRole('button',{name:'Inventário',exact:true}).click();
      await dialog.getByRole('button',{name:'Fechar',exact:true}).click();
    }
    await page.getByRole('button',{name:'Ver região inteira'}).click();
    const region=await sample();
    await page.getByRole('button',{name:'Centralizar no personagem'}).click();
    const endMB=await memory();
    console.log(JSON.stringify({name,width,height,readyMs,plaza,region,repeats,loopMs:Date.now()-start,baselineMB,endMB}));
    await page.close();
  }
}finally{await browser.close();}
