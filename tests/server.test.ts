import assert from 'node:assert/strict';
import {spawn,type ChildProcess} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';

test('API protege ações concorrentes e restaura o progresso após reiniciar',{timeout:20_000},async()=>{
  const dir=await mkdtemp(join(tmpdir(),'tribo-integration-'));
  const reservation=createServer();
  reservation.listen(0,'127.0.0.1');
  await once(reservation,'listening');
  const port=(reservation.address() as {port:number}).port;
  await new Promise<void>(resolve=>reservation.close(()=>resolve()));
  let server:ChildProcess|undefined;
  const start=async()=>{
    server=spawn(process.execPath,['--import','tsx','server/index.ts'],{env:{
      ...process.env,PORT:String(port),TRIBO_HOST:'127.0.0.1',TRIBO_DB:join(dir,'character.sqlite'),SUPABASE_URL:'',SUPABASE_PUBLIC_KEY:'',DATABASE_URL:'',
    },stdio:['ignore','pipe','inherit']});
    await Promise.race([
      once(server.stdout!,'data'),
      once(server,'exit').then(()=>{throw new Error('O servidor de teste encerrou antes de iniciar.');}),
    ]);
  };
  const stop=async()=>{
    if(server && server.exitCode===null && server.signalCode===null){
      const stopped=once(server,'exit');
      server.kill();
      await stopped;
    }
  };
  let token='';
  async function call(path:string,method='GET',body?:object){
    const response=await fetch('http://127.0.0.1:'+port+'/api'+path,{
      method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,
    });
    return {status:response.status,data:await response.json()};
  }
  try{
    await start();
    assert.equal((await call('/player')).status,401);
    const credentials={email:'iara@example.test',password:'segredo-de-teste'};
    const registration=await call('/auth/register','POST',credentials);
    assert.equal(registration.status,200);
    token=registration.data.token;
    const player=await call('/player','POST',{name:'Iara',class:'mago',female:true});
    assert.equal(player.status,200);
    const act=(body:object)=>call('/player/action','POST',body);
    assert.equal((await act({action:'move',x:5,y:9,revision:0})).status,200);
    assert.equal((await act({action:'fight',spawn:0,revision:1})).status,200);
    const win={action:'skill',skill:0,revision:2};
    const combined=await Promise.all([act(win),act(win)]);
    assert.deepEqual(combined.map(r=>r.status).sort(),[200,409]);
    await stop();
    await start();
    const login=await call('/auth/login','POST',credentials);
    assert.equal(login.status,200);
    token=login.data.token;
    const save=(await call('/player')).data.save;
    assert.equal(save.revision,3);
    assert.equal(save.state.name,'Iara');
    assert.equal(save.state.gold,10);
    assert.equal(save.state.xp,25);
    assert.equal(save.state.battle,null);
  }finally{
    await stop();
    await rm(dir,{recursive:true,force:true});
  }
});
