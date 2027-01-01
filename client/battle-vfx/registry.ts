import type {VfxPhase,VfxQuality,VfxRenderer} from './contracts.js';
import manifest from './manifest.json' with {type:'json'};
import {vfxBackend} from './runtime.js';

type LocalLoaders<T>=Readonly<Record<string,()=>Promise<T>>>;
type VfxSettings={development:boolean;search:string;quality:VfxQuality};

export const battleVfxManifest=manifest;

// Key loaders by the pinned Studio effect ID and version. Adapters must be bundled
// as local modules. The origin paths in the manifest are provenance only.
export function createVfxRegistry<T=VfxRenderer>(loaders:LocalLoaders<T>){
  const loaded=new Map<string,Promise<T|undefined>>();
  return {
    renderer(actionId:string,phase:VfxPhase,settings:VfxSettings){
      const entry=manifest.versions.find(effect=>effect.gameSkillId===actionId&&effect.phase===phase&&
        effect.approved&&(effect.status==='adapter-required'||effect.status==='integrated'));
      if(!entry||vfxBackend(settings.development,settings.search,settings.quality,true,entry.status==='integrated')==='legacy') return;
      const key=`${entry.effectId}@${entry.version}`;
      if(!Object.hasOwn(loaders,key)) return;
      let task=loaded.get(key);
      if(!task){
        task=Promise.resolve().then(()=>loaders[key]()).catch(()=>{
          loaded.delete(key);
          return undefined;
        });
        loaded.set(key,task);
      }
      return task;
    },
  };
}
