const names=[
  'Lobo Cinzento','Águia Negra','Águia Vermelha','Javali-Caveira','Corvo de Três Olhos',
  'Urso-Caveira','Rato Monstro','Cobra Monstro','Homem de Pedra','Ciclope','Barata Gigante',
  'Goblin Azul','Goblin Vermelho','Verme Gigante','Árvore Monstro','Inseto Monstro','Hipogrifo',
  'Macaco de Um Olho','Macaco Branco','Aranha Gigante','Cervo Zumbi','Mago Esqueleto','Elfo Monstro',
  'Lobo Branco de Duas Cabeças',
] as const;
export function creatureName(id:number){return names[id-1];}
export const creatures={
  grayWolf:1,blackEagle:2,redEagle:3,skullBoar:4,threeEyedCrow:5,skullBear:6,
  monsterRat:7,monsterSnake:8,stoneMan:9,cyclops:10,cockroach:11,blueGoblin:12,
  redGoblin:13,giantWorm:14,monsterTree:15,monsterInsect:16,hippogriff:17,
  oneEyedMonkey:18,whiteMonkey:19,giantSpider:20,zombieDeer:21,skeletonMage:22,monsterElf:23,whiteWolf:24,
} as const;
export const creatureTexture=(id:number)=>id===creatures.whiteWolf?'wolf':'creature-'+String(id).padStart(2,'0');
