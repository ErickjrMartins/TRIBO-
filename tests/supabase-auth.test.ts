import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createClient} from '@supabase/supabase-js';
import {readSupabasePublicKey,supabaseAuthFailure} from '../server/supabase-auth.js';

test('o SDK envia a chave pública limpa e a rejeição da chave recebe diagnóstico próprio',async()=>{
  const key=readSupabasePublicKey('  "sb_publishable_teste"\n');
  assert.equal(key,'sb_publishable_teste');
  const supabase=createClient('https://tribo.test',key,{
    auth:{persistSession:false,autoRefreshToken:false},
    global:{fetch:async(input,init)=>{
      assert.equal(new URL(String(input)).pathname,'/auth/v1/token');
      assert.equal(new Headers(init?.headers).get('apikey'),key);
      return Response.json({message:'Invalid API key'},{status:401,headers:{sb_error_code:'UNAUTHORIZED_INVALID_API_KEY'}});
    }},
  });
  const {error}=await supabase.auth.signInWithPassword({email:'conta@example.test',password:'senha-de-teste'});
  assert.ok(error);
  assert.deepEqual(supabaseAuthFailure(error),{
    status:503,error:'O serviço de login está com erro de configuração.',issue:'chave_rejeitada',
  });
});

test('senha incorreta e e-mail pendente mantêm mensagens distintas da configuração',async()=>{
  const replies=['invalid_credentials','email_not_confirmed'];
  const supabase=createClient('https://tribo.test','sb_publishable_teste',{
    auth:{persistSession:false,autoRefreshToken:false},
    global:{fetch:async()=>Response.json({error_code:replies.shift()},{status:400})},
  });
  const login={email:'conta@example.test',password:'senha-de-teste'};
  const invalid=await supabase.auth.signInWithPassword(login);
  assert.ok(invalid.error);
  assert.deepEqual(supabaseAuthFailure(invalid.error),{status:401,error:'E-mail ou senha inválidos.'});
  const pending=await supabase.auth.signInWithPassword(login);
  assert.ok(pending.error);
  assert.deepEqual(supabaseAuthFailure(pending.error),{status:403,error:'Confirme seu e-mail antes de entrar.'});
});
