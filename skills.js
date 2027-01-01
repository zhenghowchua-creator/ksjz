// 居合（极限闪避奖励）与大招“紫炎”
import * as THREE from 'three';
import { PLAYER, IAI, SHIEN } from './config.js';
import { player } from './player.js';
import { boss } from './boss.js';
import { slash, aura, sparks } from './vfx.js';
import { sfx } from './audio.js';
export const skill={ iaiReady:false, energy:0, combo:0 };
let burn=0, burnTick=0, deal=()=>{};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const reach=r=>boss.hp>0 && Math.hypot(boss.pos.x-player.pos.x,boss.pos.z-player.pos.z)<r;
export function resetSkills(hit){ deal=hit; Object.assign(skill,{ iaiReady:false, energy:0, combo:0 }); burn=0; player.iai=player.shien=0; }
export const perfectDodge=()=>{ skill.iaiReady=true; sparks({x:player.pos.x,y:1.2,z:player.pos.z},0xffffff,40); };
export const gain=n=>{ if(!player.shien) skill.energy=Math.min(SHIEN.max,skill.energy+n); };
export function startShien(){
  if(skill.energy<SHIEN.max || player.shien>0 || player.hp<=0 || player.bound) return;
  skill.energy=0; skill.combo=0; player.shien=SHIEN.time; sfx('bigparry.mp3');
}
export function startIai(){ // 返回 true 表示本次普攻已变为居合
  if(!skill.iaiReady || player.bound || player.y>0) return false;
  skill.iaiReady=false; Object.assign(player,{ iai:IAI.time, invuln:IAI.time, bound:true, noDodge:true, dodge:0 }); sfx('swordswing.mp3');
  const from=player.pos.clone().setY(1), hit=reach(IAI.range);
  const to=hit ? boss.pos.clone().setY(1) : from.clone().add(V(-Math.sin(player.yaw),0,-Math.cos(player.yaw)).multiplyScalar(IAI.range));
  if(hit) player.yaw=Math.atan2(from.x-to.x,from.z-to.z);
  slash(from,to,.35); slash(from,to,-.3);
  if(hit){ deal(IAI.damage); boss.chill=IAI.slowTime; player.hp=Math.min(PLAYER.hp,player.hp+PLAYER.hp*IAI.heal); }
  return true;
}
export function shienSwing(){ // 紫炎连段：第 3 击突进，第 4 击回旋斩并放出剑气
  if(!player.shien) return;
  const n=skill.combo++%4;
  burn=SHIEN.burnTime;
  if(n===2 && reach(7) && !reach(2)){ const d=boss.pos.clone().sub(player.pos).setY(0); player.pos.addScaledVector(d.normalize(),Math.min(2.5,boss.pos.distanceTo(player.pos)-1.6)); }
  if(n===3){
    player.spin=.34;
    const from=player.pos.clone().setY(1), to=boss.hp>0&&reach(SHIEN.wave)?boss.pos.clone().setY(1):from.clone().add(V(-Math.sin(player.yaw),0,-Math.cos(player.yaw)).multiplyScalar(SHIEN.wave));
    slash(from,to,.9,0xb266ff); slash(from,to,-.9,0xb266ff);
    if(reach(SHIEN.wave)) deal(Math.round(PLAYER.damage*SHIEN.waveRate));
  }
}
export function updateSkills(dt){
  if(player.iai>0 && (player.iai-=dt)<=0){ player.iai=0; player.bound=player.noDodge=false; }
  player.shien=Math.max(0,(player.shien??0)-dt); player.spin=Math.max(0,(player.spin??0)-dt);
  if(player.shien){
    aura({x:player.pos.x+(Math.random()-.5)*.8,y:player.y+Math.random()*.6,z:player.pos.z+(Math.random()-.5)*.8});
    if(burn>0 && boss.hp>0){ burn-=dt; aura({x:boss.pos.x,y:.6+Math.random(),z:boss.pos.z});
      if((burnTick-=dt)<=0){ burnTick=.5; deal(SHIEN.burn); } }
  }
}
