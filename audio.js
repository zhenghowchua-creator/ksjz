import { ASSET } from './config.js';
const loop = f => Object.assign(new Audio(ASSET(f)), { loop:true });
export const bgm = loop('yiwozuo.mp3'), walk = loop('walk.aac');
export function sfx(f){ const a=new Audio(ASSET(f)); a.volume=volume; a.play().catch(()=>{}); }
export function setLoop(a,on){ if(on && a.paused) a.play().catch(()=>{}); else if(!on && !a.paused) a.pause(); }
export const countdown = loop('daojishi.mp3');
export let volume=1;
export function setVolume(v){ volume=v; bgm.volume=walk.volume=countdown.volume=v; }
