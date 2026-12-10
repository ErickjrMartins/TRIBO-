import type {TurnFeedback} from '../shared/adventure.js';
import type {Sound} from './audio.js';

const assets=import.meta.glob<string>('./effects-art/*/*.png',{eager:true,query:'?url&no-inline',import:'default'});
const files=Object.fromEntries(Object.entries(assets).map(([path,url])=>[path.split('/').at(-1)!.slice(0,-4),url]));
export type Effect='bloqueio_escudo'|'corte_espada'|'critico'|'cura'|'flecha'|'impacto_pesado'|'bola_fogo'|'esfera_arcana'|
  'magia_sombria'|'nuvem_veneno'|'projetil_gelo'|'raio'|'brilho_lendario'|'brilho_raro'|'furia'|'portal'|'recuperacao_mana'|'subida_nivel';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let preference=localStorage.getItem('tribo.visualEffects')==='reduced';
export const reducedEffects=()=>preference||motion.matches;
function syncReduced(){document.body.dataset.reducedEffects=String(reducedEffects());}
motion.addEventListener('change',syncReduced);
syncReduced();
export const effectPreference=()=>preference;
export function setEffectsReduced(value:boolean){
  preference=value;
  localStorage.setItem('tribo.visualEffects',value?'reduced':'normal');
  syncReduced();
}
export const effectURL=(effect:Effect)=>files[effect];
export function effectImage(effect:Effect,className='visual-effect'){
  const img=new Image();
  img.alt='';
  img.setAttribute('aria-hidden','true');
  img.className=className;
  img.dataset.effect=effect;
  img.src=effectURL(effect);
  return img;
}

const impactBySound:Partial<Record<Sound,Effect>>={
  espada_impacto:'corte_espada',morning_star_impacto:'impacto_pesado',flail_impacto:'impacto_pesado',pedra_impacto:'impacto_pesado',
  flecha_impacto:'critico',animal_mordida:'impacto_pesado',animal_garras:'corte_espada',ferrao_venenoso:'nuvem_veneno',
  magia_fogo_impacto:'bola_fogo',magia_gelo_impacto:'projetil_gelo',magia_eletrica_impacto:'raio',
  magia_sombria:'magia_sombria',magia_veneno:'nuvem_veneno',magia_arcana:'esfera_arcana',
};
export const projectileFor=(sound:Sound):Effect=>impactBySound[sound]??'esfera_arcana';
export function feedbackEffect(event:TurnFeedback,sound:Sound):Effect|undefined{
  if(event.kind==='miss') return;
  if(event.kind==='heal') return event.resource==='mp'?'recuperacao_mana':'cura';
  if(event.blocked) return 'bloqueio_escudo';
  if(event.effect==='burn') return 'bola_fogo';
  if(event.effect==='poison') return 'nuvem_veneno';
  return event.critical?'critico':impactBySound[sound]??'impacto_pesado';
}

let preloaded=false;
export function preloadEffects(){
  if(preloaded) return;
  preloaded=true;
  for(const effect of ['portal','flecha','corte_espada','impacto_pesado','bloqueio_escudo','esfera_arcana'] as const){
    new Image().src=effectURL(effect);
  }
}

export function burst(target:Element,effect:Effect){
  if(reducedEffects()||!target.isConnected) return;
  const root=target.closest('#game')??target;
  if(root.querySelectorAll('.visual-effect').length>=8) return;
  const image=effectImage(effect);
  target.append(image);
  const animation=image.animate([
    {scale:.6,opacity:0},
    {scale:.96,opacity:.88,offset:.30},
    {scale:1.22,opacity:0},
  ],{duration:390,easing:'ease-out',fill:'both'});
  void animation.finished.catch(()=>{}).finally(()=>image.remove());
}
