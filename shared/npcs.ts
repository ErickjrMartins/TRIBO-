import {enlarged} from './map-scale.js';
import {mapRegions,spot,type MapRegionId} from './regions.js';
import type {DungeonId} from './dungeons.js';
import type {Point} from './game.js';

type Trade='all'|'supplies'|'books';
type NpcSpec={name:string;job:string;region:MapRegionId|'vale';position:Point;intro:string;advice:string;
  trade?:Trade;dungeon?:DungeonId;skills?:true;chapter?:number};

const nearPatrol=(id:MapRegionId,x:number,y:number)=>{
  const point=spot(mapRegions.find(region=>region.id===id)!,'quest');
  return {x:point.x+x,y:point.y+y};
};

export const storyNpcs={
  aldren:{name:'Ancião Aldren',job:'Guardião da memória do Vale',region:'vale',position:enlarged({x:1,y:8}),
    intro:'Bem-vindo, jovem campeão. Nossas terras já não são tão tranquilas quanto antes. Precisamos de sua ajuda.',
    advice:'Lia conhece as trilhas do Vale. Comece pelas criaturas comuns, depois procure Dorian para cuidar da sua arma.',chapter:0},
  elara:{name:'Alquimista Elara',job:'Ervas e consumíveis',region:'vale',position:enlarged({x:4,y:13}),
    intro:'Até o mais poderoso dos campeões precisa de poções para sobreviver.',
    advice:'Poções vermelhas restauram vida. As azuis restauram mana. Se sofrer envenenamento, procure um antídoto.',trade:'supplies'},
  thoren:{name:'Caçador Thoren',job:'Patrulha do Pântano',region:'pantano',position:nearPatrol('pantano',-3,0),
    intro:'A água mudou de cor. Até os sapos atacam quem passa perto dos juncos.',
    advice:'Leve antídotos para as caçadas. Derrotar criaturas do pântano nos ajuda a descobrir de onde vem o veneno.'},
  mirella:{name:'Guia Mirella',job:'Travessias e exploração',region:'pantano',position:nearPatrol('pantano',3,0),
    intro:'Use as pontes para cruzar os canais. A Gruta Venenosa fica perto das ruínas ao sul.',
    advice:'Os rastros da Hidra chegam até a gruta. Lá dentro, examine alavancas e guarde chaves para os baús.',chapter:1,dungeon:'gruta_venenosa'},
  rashan:{name:'Mercador Rashan',job:'Comércio e entregas',region:'deserto',position:nearPatrol('deserto',-3,0),
    intro:'As caravanas seguiam mapas antigos. Uma delas perdeu um pergaminho perto deste posto.',
    advice:'Traga o pergaminho quando encontrá-lo. Também compro e vendo suprimentos para quem vai às ruínas.',trade:'all'},
  naima:{name:'Arqueóloga Naima',job:'Ruínas e relíquias',region:'deserto',position:nearPatrol('deserto',3,0),
    intro:'As pedras da tumba ainda guardam o selo da tribo da areia.',
    advice:'O pergaminho de Rashan pode desvendar as marcas da entrada. Na tumba, procure a chave antes do baú especial.',
    chapter:2,dungeon:'tumba_farao'},
  bjorn:{name:'Guarda Bjorn',job:'Proteção das Montanhas',region:'gelo',position:nearPatrol('gelo',-3,0),
    intro:'O gelo fechou os antigos postos dos guardiões. Ainda precisamos proteger a estrada.',
    advice:'As criaturas glaciais atacam em bandos. Prepare poções antes de seguir os rastros do Dragão Glacial.',chapter:3},
  freya:{name:'Maga Freya',job:'Livros de poder e habilidades',region:'gelo',position:nearPatrol('gelo',3,0),
    intro:'Um livro de poder ensina técnicas que podem salvar a sua vida, seja qual for a sua classe.',
    advice:'Na mochila, leia um livro compatível e selecione a técnica na árvore. Você pode levar até quatro habilidades ativas.',
    trade:'books',skills:true},
  morvan:{name:'Vigia Morvan',job:'Rondas e acesso à Cripta',region:'cemiterio',position:nearPatrol('cemiterio',-3,0),
    intro:'As sentinelas caíram, mas ainda ouvimos passos entre os túmulos.',
    advice:'Os mortos-vivos cercam a cripta. Siga as lamparinas e entre preparado para enfrentar o Rei dos Mortos.',dungeon:'cripta_condenados'},
  selene:{name:'Sacerdotisa Selene',job:'Memória dos mortos',region:'cemiterio',position:nearPatrol('cemiterio',3,0),
    intro:'Essas almas guardavam suas famílias. A sombra da Ruptura prendeu suas lembranças aos túmulos.',
    advice:'Procure o pingente perdido. Ele pode nos dizer a quem pertenciam as primeiras lembranças roubadas.',chapter:4},
  darius:{name:'Sentinela Darius',job:'Defesa das Terras da Cinza',region:'cinza',position:nearPatrol('cinza',-3,0),
    intro:'As rotas de obsidiana estão cheias de criaturas. O Dragão de Magma vigia as ruínas maiores.',
    advice:'O Minotauro é rápido apesar da armadura. Treine contra os inimigos menores antes de enfrentar os guardiões.',chapter:5},
  lyra:{name:'Exploradora Lyra',job:'Fortaleza de Magma e tesouros',region:'cinza',position:nearPatrol('cinza',3,0),
    intro:'Encontrei uma passagem para a Fortaleza de Magma. As paredes de obsidiana ainda estão quentes.',
    advice:'Observe as alavancas e os portões. Leve uma chave dourada se quiser abrir o baú especial da Fortaleza.',
    dungeon:'fortaleza_magma'},
} as const satisfies Record<string,NpcSpec>;

export type NpcId=keyof typeof storyNpcs;
export const npcIds=Object.keys(storyNpcs) as NpcId[];
export const npcDefinition=(id:NpcId):NpcSpec=>storyNpcs[id];
export const isNpcId=(id:unknown):id is NpcId=>typeof id==='string'&&Object.hasOwn(storyNpcs,id);
export type TradeStock='gear'|'supplies'|'books'|'materials';
