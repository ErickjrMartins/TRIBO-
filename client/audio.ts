const assets=import.meta.glob<string>('./audio/*/*.{ogg,mp3}',{eager:true,query:'?url&no-inline',import:'default'});
export const sounds=[
  'animal_garras','animal_mordida','animal_rosnado','arco_disparo','bau_aberto','besta_disparo','critico','dano',
  'derrota','dragao_rugido','dragao_sopro','escudo_bloqueio','escudo_magico','escudo_magico_bloqueio',
  'espada_corte','espada_golpe_campeao','espada_impacto','espada_saque',
  'esqueleto_ossos','esquiva','ferrao_venenoso','flail_corrente','flail_impacto','flecha_impacto','flecha_voo','furia',
  'furia_arqueiro_voo','furia_arqueiro_impacto','furia_guerreiro','furia_mago',
  'interface_clique','magia_arcana','magia_cura','magia_eletrica','magia_eletrica_impacto','magia_fogo','magia_fogo_impacto',
  'magia_gelo','magia_gelo_impacto','magia_sombria','magia_veneno',
  'missao_concluida','morning_star_impacto','morning_star_movimento','pedra_impacto','pocao','vitoria',
] as const;
export type Sound=typeof sounds[number];
type Music='exploracao'|'batalha';
type Scene=Music|'silent';
export type AudioSettings={general:number;music:number;effects:number;muteAll:boolean;muteMusic:boolean;muteEffects:boolean};
const defaults:AudioSettings={general:.7,music:.35,effects:.65,muteAll:false,muteMusic:false,muteEffects:false};
const settingKey='tribo.audio';
const essential:readonly Sound[]=['interface_clique','dano','esquiva','critico','pocao','vitoria','derrota','missao_concluida','bau_aberto'];
const fadeSeconds=.22;
const maxSounds=6;

function readSettings():AudioSettings{
  try{
    const value=JSON.parse(localStorage.getItem(settingKey)??'{}')??{};
    return {...defaults,...Object.fromEntries(Object.entries(defaults).flatMap(([key,fallback])=>{
      const entry=value[key];
      const valid=typeof fallback==='boolean'?typeof entry==='boolean':typeof entry==='number'&&Number.isFinite(entry)&&entry>=0&&entry<=1;
      return valid?[[key,entry]]:[];
    }))};
  }catch{return {...defaults};}
}

type Track={name:Music;source:AudioBufferSourceNode;gain:GainNode;started:number;offset:number};
class AudioManager {
  private context?:AudioContext;
  private master?:GainNode;
  private musicBus?:GainNode;
  private effectsBus?:GainNode;
  private pending=new Map<string,Promise<AudioBuffer|null>>();
  private active=new Set<AudioBufferSourceNode>();
  private desired:Scene='silent';
  private track?:Track;
  private offsets:Record<Music,number>={exploracao:0,batalha:0};
  private transition=0;
  private trackingRevision=0;
  private hasFocus=true;
  private connected=true;
  private audioFormat='ogg';
  settings=readSettings();

  set<K extends keyof AudioSettings>(key:K,value:AudioSettings[K]){
    this.settings={...this.settings,[key]:value};
    try{localStorage.setItem(settingKey,JSON.stringify(this.settings));}catch{/* Storage can be disabled. */}
    this.updateVolumes();
  }

  unlock(){
    if(this.context?.state==='running'||!this.hasFocus) return;
    if(!this.context){
      try{
        this.context=new AudioContext();
        this.master=this.context.createGain();
        this.musicBus=this.context.createGain();
        this.effectsBus=this.context.createGain();
        this.musicBus.connect(this.master);
        this.effectsBus.connect(this.master);
        this.master.connect(this.context.destination);
        this.audioFormat=new Audio().canPlayType('audio/ogg; codecs="vorbis"')?'ogg':'mp3';
        this.updateVolumes();
        this.prepare(essential);
      }catch{return;}
    }
    if(this.context.state!=='running'&&this.hasFocus) void this.context.resume().then(()=>this.reconcile()).catch(()=>{});
    else this.reconcile();
  }

  private updateVolumes(){
    if(!this.master||!this.musicBus||!this.effectsBus) return;
    const settings=this.settings;
    this.master.gain.value=settings.muteAll?0:settings.general;
    this.musicBus.gain.value=settings.muteMusic?0:settings.music;
    this.effectsBus.gain.value=settings.muteEffects?0:settings.effects;
  }

  private load(channel:'musicas'|'sfx',name:string){
    const key=channel+'/'+name;
    let buffer=this.pending.get(key);
    const url=assets['./audio/'+key+'.'+this.audioFormat];
    if(!this.context||!url) return Promise.resolve(null);
    if(!buffer){
      const context=this.context;
      buffer=fetch(url).then(response=>{
        if(!response.ok) throw new Error('Audio indisponível');
        return response.arrayBuffer();
      }).then(value=>context.decodeAudioData(value)).catch(()=>null);
      this.pending.set(key,buffer);
    }
    return buffer;
  }

  prepare(effects:readonly Sound[]){
    if(this.context) for(const effect of effects) void this.load('sfx',effect);
  }

  play(sound:Sound,volume=1){
    const context=this.context;
    if(!context||this.settings.muteAll||this.settings.muteEffects||!this.hasFocus||!this.connected) return;
    const requested=performance.now();
    const revision=this.trackingRevision;
    void this.load('sfx',sound).then(buffer=>{
      if(!buffer||context.state!=='running'||!this.hasFocus||revision!==this.trackingRevision||
        this.active.size>=maxSounds||performance.now()-requested>400||this.settings.muteAll||this.settings.muteEffects) return;
      try{
        const source=context.createBufferSource();
        const gain=context.createGain();
        source.buffer=buffer;
        gain.gain.value=volume;
        source.connect(gain).connect(this.effectsBus!);
        source.onended=()=>{
          this.active.delete(source);
          source.disconnect();
          gain.disconnect();
        };
        source.start();
        this.active.add(source);
      }catch{/* A device can disconnect while a buffer is being decoded. */}
    });
  }

  scene(next:Scene){
    if(this.desired===next) return;
    this.desired=next;
    if(next==='batalha') this.offsets.batalha=0;
    this.reconcile();
  }

  connectivity(connected:boolean){
    if(this.connected===connected) return;
    this.connected=connected;
    if(!connected) this.cancelEffects();
    this.reconcile();
  }

  visibility(visible:boolean){
    if(this.hasFocus===visible) return;
    this.hasFocus=visible;
    if(!visible) this.cancelEffects();
    if(visible&&this.context?.state==='suspended') void this.context.resume().then(()=>this.reconcile()).catch(()=>{});
    else this.reconcile();
  }

  private cancelEffects(){
    this.trackingRevision++;
    for(const source of this.active) source.stop();
    this.active.clear();
  }

  private stopTrack(track:Track){
    this.offsets[track.name]=(track.offset+this.context!.currentTime-track.started)%track.source.buffer!.duration;
    track.source.stop();
    track.source.disconnect();
    track.gain.disconnect();
    this.track=undefined;
  }

  private reconcile(){
    const context=this.context;
    if(!context||context.state!=='running') return;
    const desired=this.hasFocus&&this.connected?this.desired:'silent';
    if(this.track?.name===desired){
      if(this.transition){
        clearTimeout(this.transition);
        this.transition=0;
        this.track.gain.gain.cancelScheduledValues(context.currentTime);
        this.track.gain.gain.setTargetAtTime(1,context.currentTime,.05);
      }
      return;
    }
    if(this.transition) clearTimeout(this.transition);
    this.transition=0;
    if(this.track){
      const track=this.track;
      if(!this.hasFocus||!this.connected) this.stopTrack(track);
      else{
        const volume=track.gain.gain;
        volume.cancelScheduledValues(context.currentTime);
        volume.setTargetAtTime(0,context.currentTime,fadeSeconds/4);
        this.transition=window.setTimeout(()=>{
          this.transition=0;
          if(this.track===track) this.stopTrack(track);
          this.reconcile();
        },fadeSeconds*1000);
        return;
      }
    }
    if(desired==='silent') return;
    void this.load('musicas',desired).then(buffer=>{
      if(!buffer||!this.hasFocus||!this.connected||this.desired!==desired||this.track||context.state!=='running') return;
      try{
        const source=context.createBufferSource();
        const gain=context.createGain();
        source.buffer=buffer;
        source.loop=true;
        source.connect(gain).connect(this.musicBus!);
        const started=context.currentTime;
        const offset=this.offsets[desired]%buffer.duration;
        gain.gain.setValueAtTime(0,started);
        gain.gain.linearRampToValueAtTime(1,started+fadeSeconds);
        source.start(0,offset);
        this.track={source,gain,started,offset,name:desired};
      }catch{/* The score is optional if the audio device is unavailable. */}
    });
  }
}
export const gameAudio=new AudioManager();
