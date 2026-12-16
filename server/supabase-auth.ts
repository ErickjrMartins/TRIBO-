import type {AuthError} from '@supabase/supabase-js';

export function readSupabasePublicKey(value:string|undefined){
  return value?.trim().replace(/^(['"])(.*)\1$/,'$2').trim();
}

export function supabaseAuthFailure(error:AuthError){
  if(error.code==='email_not_confirmed'){
    return {status:403,error:'Confirme seu e-mail antes de entrar.'};
  }
  if(error.code==='invalid_credentials'){
    return {status:401,error:'E-mail ou senha inválidos.'};
  }
  if(error.status===401){
    return {status:503,error:'O serviço de login está com erro de configuração.',issue:'chave_rejeitada'};
  }
  if(error.status===429){
    return {status:429,error:'Aguarde alguns minutos e tente novamente.'};
  }
  if(error.status===0||(error.status??0)>=500){
    return {status:503,error:'O serviço de login está temporariamente indisponível.',issue:'servico_indisponivel'};
  }
  return {status:400,error:'Não foi possível autenticar. Verifique o cadastro e a confirmação do e-mail.'};
}
