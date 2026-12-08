import {creatures as c} from '../shared/creatures.js';
import type {Spawn} from '../shared/game.js';

type Frame=readonly [width:number,height:number];
const species:Record<number,Frame>={
  [c.grayWolf]:[65,31],[c.blackEagle]:[55,37],[c.redEagle]:[58,37],[c.skullBoar]:[64,38],
  [c.threeEyedCrow]:[49,41],[c.skullBear]:[68,63],[c.monsterRat]:[38,22],[c.monsterSnake]:[53,43],
  [c.stoneMan]:[60,79],[c.cyclops]:[78,91],[c.cockroach]:[37,18],[c.blueGoblin]:[34,36],
  [c.redGoblin]:[32,34],[c.giantWorm]:[65,57],[c.monsterTree]:[74,89],[c.monsterInsect]:[54,30],
  [c.hippogriff]:[76,57],[c.oneEyedMonkey]:[39,38],[c.whiteMonkey]:[45,43],[c.giantSpider]:[55,27],
  [c.zombieDeer]:[67,64],[c.skeletonMage]:[38,47],[c.monsterElf]:[36,45],[c.whiteWolf]:[75,44],
};
const native:Record<Spawn['kind'],Frame>={
  slime:[29,21],goblin:[29,35],wolf:[68,38],guardian:[101,93],skeleton:[38,45],
};
const regional:Record<string,Frame>={
  guardiao_pantano:[60,71],crocodilo_musgo:[84,31],sapo_venenoso:[38,26],
  sanguessuga_gigante:[36,27],escorpiao_gigante:[62,39],vibora_deserto:[54,41],saqueador_esqueletico:[42,49],
  golem_arenito:[62,72],lobo_branco:[67,34],aranha_glacial:[53,27],elemental_gelo:[57,66],troll_neves:[72,90],
  gosma_magma:[37,29],morcego_fogo:[52,33],cao_obsidiana:[63,39],demonio_basalto:[61,76],
  espadachim_esqueleto:[43,45],espectro_sombrio:[44,49],mago_esqueleto:[43,47],
};
const bosses:Record<string,Frame>={
  'rei-floresta':[104,104],'javali-blindado':[86,55],'hidra-pantano':[126,104],
  'cogumelo-venenoso':[82,72],'farao-arenito':[83,90],'escaravelho-imperial':[86,58],
  'dragao-glacial':[147,116],'yeti-glacial':[86,91],'rei-mortos':[86,96],
  'cavaleiro-sem-cabeca':[81,83],'dragao-magma':[152,118],'minotauro-obsidiana':[84,95],
};

export function explorationFrame(spawn:Spawn):Frame{
  return (spawn.challenge&&bosses[spawn.challenge.id])||
    (spawn.regional&&regional[spawn.regional.id])||
    (spawn.creature&&species[spawn.creature])||native[spawn.kind];
}
