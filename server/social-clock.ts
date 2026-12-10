import {multiplayer} from '../shared/social.js';

const milliseconds=(key:string,fallback:number)=>{
  const value=process.env[key];
  if(value===undefined) return fallback;
  const count=Number(value);
  if(!Number.isSafeInteger(count)||count<1000||count>300_000) throw Error(key+' precisa estar entre 1000 e 300000 ms.');
  return count;
};
export const socialClock={
  turn:milliseconds('TRIBO_TURN_MS',multiplayer.turnMs),
  reconnect:milliseconds('TRIBO_RECONNECT_MS',multiplayer.reconnectMs),
};
