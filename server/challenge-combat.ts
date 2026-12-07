import {challengeBalance,challengeEffects,type Technique} from '../shared/challenges.js';
import {battleEncounter,spawns,type BattleEnemy} from '../shared/game.js';

const legacyMove:Technique={name:'Golpe devastador',kind:'physical',power:1.35};

export function challengeMove(unit:BattleEnemy,events:string[],opening:boolean){
  if(opening) return;
  if(unit.recovering){
    if(--unit.recovering===0) delete unit.recovering;
    events.push(battleEncounter(unit).name+' perdeu o equilíbrio e se recompõe.');
    return null;
  }
  const foe=battleEncounter(unit);
  const challenge=spawns[unit.spawn].challenge;
  if(!challenge&&foe.tier!=='boss') return;
  const category=challenge?.category??'boss';
  const skills=challenge?.skills??[legacyMove];
  const attacks=(unit.actions??0)+1;
  unit.actions=attacks;
  if(unit.pendingSkill!==undefined){
    const index=unit.pendingSkill;
    delete unit.pendingSkill;
    unit.skillReady=attacks+challengeBalance[category].interval+1;
    return skills[index]??challenge?.fury;
  }
  if(attacks<(unit.skillReady??3)) return;

  const rage=Boolean(unit.enraged&&challenge?.fury&&!unit.furyTechnique);
  const step=rage?skills.length:(unit.skillStep??0)%skills.length;
  const move=rage?challenge!.fury!:skills[step];
  if(rage) unit.furyTechnique=true;
  else unit.skillStep=(unit.skillStep??0)+1;
  if((move.kind==='heal'||move.kind==='drain')&&(unit.restorations??0)>=challengeEffects.restorations) return;
  if(move.kind==='heal'&&unit.hp>=foe.hp) return;
  if(move.charged){
    events.push(foe.name+' está preparando seu ataque especial!');
    unit.pendingSkill=step;
    // The warning occupies this response. The next enemy response executes the announced move.
    return null;
  }
  unit.skillReady=attacks+challengeBalance[category].interval+1;
  return move;
}

export function enrageBoss(unit:BattleEnemy,events:string[]){
  const foe=battleEncounter(unit);
  if(foe.tier!=='boss'||unit.enraged||unit.hp<=0||unit.hp>foe.hp*challengeEffects.furyThreshold) return;
  unit.enraged=true;
  events.push(foe.name+' está enfurecido!');
  return true;
}

export function restoreBoss(unit:BattleEnemy,ratio:number,max?:number){
  if((unit.restorations??0)>=challengeEffects.restorations) return 0;
  const total=battleEncounter(unit).hp;
  const restored=Math.max(0,Math.min(total-unit.hp,Math.round(total*ratio),max??Infinity));
  if(restored){
    unit.hp+=restored;
    unit.restorations=(unit.restorations??0)+1;
  }
  return restored;
}
