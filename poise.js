// 允中（平衡值）与失衡。只操作传入的 boss，任何 Boss 都能复用
import * as THREE from 'three';
import { POISE } from './config.js';
export function resetPoise(boss){ Object.assign(boss,{ poise:POISE.max, broken:false, downTime:0, dodges:0, evade:0, evadeDir:new THREE.Vector3() }); }
export function drain(boss,n){
  if(boss.broken || boss.hp<=0 || boss.state==='transition' || boss.state==='scripted') return;
  boss.poise=Math.max(0,boss.poise-n);
  if(!boss.poise) Object.assign(boss,{ broken:true, downTime:POISE.maxTime, dodges:0, state:'chase', move:null, stun:0, speakerReady:true });
}
export function recover(boss){ Object.assign(boss,{ broken:false, poise:POISE.max, evade:0, t:.8 }); }
export function tryEvade(boss,from,chance){ // 失衡时尝试侧闪/后闪，成功则本次攻击落空
  if(!boss.broken || boss.evade>0 || Math.random()>=chance) return false;
  const away=boss.pos.clone().sub(from).setY(0).normalize(), side=Math.random()<.5?1:-1;
  boss.evadeDir.copy(Math.random()<.6 ? new THREE.Vector3(-away.z*side,0,away.x*side) : away);
  boss.evade=.25; boss.dodges++; return true;
}
export function hurtBroken(boss,from,n){ // 失衡时伤害翻倍并被击退一点
  boss.pos.add(boss.pos.clone().sub(from).setY(0).normalize().multiplyScalar(.18));
  return n*POISE.damage;
}
export function updateBroken(boss,dt){
  if(boss.evade>0){ boss.evade-=dt; boss.pos.addScaledVector(boss.evadeDir,11*dt); }
  boss.downTime-=dt;
  if(boss.evade<=0 && (boss.dodges>=POISE.dodges || boss.downTime<=0)) recover(boss);
}
