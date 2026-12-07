import type {EnemyAttackStyle} from './adventure.js';
import type {Technique} from './challenges.js';
import type {regionalSkills} from './regional-monsters.js';

export function enemyTechniqueSound(move:Technique):EnemyAttackStyle{
  if(move.attackStyle) return move.attackStyle;
  switch(move.kind){
    case 'curse':
    case 'drain': return 'shadow';
    case 'chill':
    case 'magic':
    case 'poison': return move.kind;
    default: return 'physical';
  }
}

const byRegion:Record<keyof typeof regionalSkills,EnemyAttackStyle>={
  venom:'poison',bite:'bite',chill:'chill',fire:'fire',harden:'physical',spectral:'shadow',
};
export const regionalTechniqueSound=(skill:keyof typeof regionalSkills)=>byRegion[skill];
