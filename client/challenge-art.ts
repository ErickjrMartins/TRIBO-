import {challenges} from '../shared/challenges.js';

const assets=import.meta.glob<string>('./challenge-art/*/*.{png,webp}',{eager:true,query:'?url',import:'default'});
export const challengeTexture=(id:string)=>'challenge/'+id;
export const challengeImage=(image:string,extension:'png'|'webp'='png')=>assets['./challenge-art/'+image+'.'+extension];
export function preloadChallenges(loader:Phaser.Loader.LoaderPlugin){
  for(const challenge of challenges) loader.image(challengeTexture(challenge.id),challengeImage(challenge.image));
}
