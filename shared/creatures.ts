import {regions} from './regions.js';

const names=[
  'Lobo Cinzento','Águia Negra','Águia Vermelha','Javali-Caveira','Corvo de Três Olhos',
  'Urso-Caveira','Rato Monstro','Cobra Monstro','Homem de Pedra','Ciclope','Barata Gigante',
  'Goblin Azul','Goblin Vermelho','Verme Gigante','Árvore Monstro','Inseto Monstro','Hipogrifo',
  'Macaco de Um Olho','Macaco Branco','Aranha Gigante','Cervo Zumbi','Mago Esqueleto','Elfo Monstro',
] as const;
export function creatureName(id:number){return names[id-1];}
export const creatureTexture=(id:number)=>'creature-'+String(id).padStart(2,'0');

const available=[
  [1,2,4,7,11],
  [12,15,18,20,23],
  [8,9,14,16],
  [6,17,19,12],
  [3,10,13,16],
  [5,21,22,23],
];
const valley=[
  [{x:-4,y:8}],
  [{x:4,y:17},{x:5,y:17}],
  [{x:-1,y:18},{x:0,y:18},{x:1,y:18}],
  [{x:4,y:20},{x:5,y:20},{x:6,y:20},{x:7,y:20}],
];
const positions=[
  [{x:12,y:12}],
  [{x:24,y:11},{x:25,y:11}],
  [{x:29,y:23},{x:30,y:23},{x:31,y:23}],
  [{x:37,y:40},{x:38,y:40},{x:39,y:40},{x:40,y:40}],
];
export const creatureSpawns=available.flatMap((species,zone)=>{
  const region=regions[zone-1];
  return (region?positions:valley).flatMap((cells,group)=>cells.map((point,index)=>{
    const creature=species[(group*(group+1)/2+index)%species.length];
    return {
      x:point.x+(region?.x??0),y:point.y,kind:'wolf' as const,region:region?.id,
      creature,pack:zone+'-'+group,level:(region?.level??1)+group*2,
      groupSize:cells.length,
    };
  }));
});
