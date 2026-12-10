import type {Player} from './game.js';

export const eldrathIntro='Seis tribos protegiam Eldrath, cada uma com sua relíquia. Na Ruptura, as relíquias enfraqueceram e seus guardiões desapareceram ou foram corrompidos. A sua investigação começa no Vale do Freixo.';

export const storyChapters=[
  {title:'O despertar do campeão',guide:'aldren',milestones:['arte-ferreiro'],
    story:'Lia investiga os ataques perto do acampamento. Aprenda a lutar, conheça a mochila e visite a hospedaria e a forja. O Rei da Floresta é a primeira pista sobre o destino dos guardiões.',
    ending:'Dorian reconheceu o símbolo da tribo do Vale nos relatos de Lia. Perto do Pântano, uma patrulha viu a mesma marca junto a um canal envenenado.',
    next:'Conclua a sequência principal do Vale até A arte do ferreiro.'},
  {title:'A corrupção do pântano',guide:'mirella',milestones:['criaturas-pantano','ameaca-hidra'],
    story:'A água envenenada segue os rastros da Hidra. Thoren e Mirella investigam se as criaturas estão levando o veneno da gruta para os canais.',
    ending:'Mirella encontrou resíduo de obsidiana no veneno. Uma caravana viu pedras iguais perto da tumba na Floresta do Esquecimento.',
    next:'Entregue Criaturas do pântano ou A ameaça da Hidra.'},
  {title:'Os segredos da areia',guide:'naima',milestones:['mapa-antigo','segredos-farao'],
    story:'Uma rota de caravana termina numa tumba selada. O pergaminho perdido revela que o Faraó de Arenito guardava a relíquia da tribo da areia.',
    ending:'Naima decifrou o selo. As seis relíquias estavam ligadas à mesma forja, e os guardiões das montanhas mantinham o registro das cerimônias.',
    next:'Entregue Mapa antigo ou Segredos do Faraó.'},
  {title:'O silêncio das montanhas',guide:'bjorn',milestones:['sobrevivendo-frio','terror-montanhas'],
    story:'Os guardiões deixaram as torres sem aviso. Perto delas, o Dragão Glacial protege cristais marcados com o símbolo de outra tribo.',
    ending:'Bjorn recuperou o diário dos guardiões. Na véspera da Ruptura, as seis relíquias haviam sido reunidas. Uma testemunha foi sepultada no Cemitério das Almas.',
    next:'Entregue Sobrevivendo ao frio ou O terror das montanhas.'},
  {title:'As almas esquecidas',guide:'selene',milestones:['amuleto-perdido','reino-mortos'],
    story:'Selene ouve a voz dos antigos guardiões nas lembranças dos mortos. O pingente de uma família aponta para o reinado corrompido sob a cripta.',
    ending:'Selene ouviu a última lembrança da testemunha. Um dos selos cedeu na Fortaleza de Magma, quando a forja tentou alimentar as seis relíquias juntas.',
    next:'Entregue O amuleto perdido ou O reino dos mortos.'},
  {title:'As chamas da Ruptura',guide:'darius',milestones:['senhor-magma'],
    story:'A obsidiana guarda marcas das seis relíquias. Enfrente o Dragão de Magma e descubra por que a Ruptura deixou o mesmo rastro em terras tão distantes.',
    ending:'Darius encontrou o selo partido sob o reduto do dragão. A energia da forja escapou pelos vínculos entre as relíquias e alcançou todas as tribos. Ainda falta descobrir quem abriu a forja naquela noite.',
    next:'Entregue O senhor do magma.'},
] as const;

export function storyProgress(p:Pick<Player,'missions'>){
  let unlocked=true;
  return storyChapters.map(chapter=>{
    const unlockedNow=unlocked;
    const complete=chapter.milestones.some(id=>p.missions?.records[id]?.claimedAt!==undefined);
    unlocked=unlocked&&complete;
    return {...chapter,state:unlockedNow?(complete?'complete':'current'):'locked'} as const;
  });
}
