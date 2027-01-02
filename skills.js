// 心流居合（极限闪避奖励）与大招“紫炎”
import * as THREE from 'three';
import { PLAYER, FLOW, SHIEN, POISE } from './config.js';
import { player } from './player.js';
import { boss } from './boss.js';
import { activeBlade, spawnGhost } from './hero.js';
import { slash, fracture, aura, sparks, crossFlash } from './vfx.js';
import { sfx, volume } from './audio.js';
export const skill={ flow:0, held:null, count:0, energy:0, combo:0 }; // held：按住普攻的秒数
const charge=new Audio('xuli.mp3'), queue=[];
let burn=0, burnTick=0, wait=0, deal=()=>{};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const reach=r=>boss.hp>0 && Math.hypot(boss.pos.x-player.pos.x,boss.pos.z-player.pos.z)<r;
const chest=p=>p.clone().setY(p.y+1);
export const heal=rate=>player.hp=Math.min(PLAYER.hp,player.hp+PLAYER.hp*rate);
export const charging=()=>skill.held!==null && skill.held>=FLOW.tap;
const tiers=()=>player.shien?[3,8]:[2,5]; // 点按道数、蓄满道数
export const timeScale=()=>charging()?FLOW.chargeScale:skill.flow>0?FLOW.scale:1; // 只放慢敌人和特效
function endFlow(){ player.charging=player.flowing=player.rooted=false; skill.flow=0; skill.held=null; skill.count=0; charge.pause(); }
export function resetSkills(hit){ deal=hit; endFlow(); queue.length=0; skill.energy=skill.combo=0; burn=0; player.iai=player.shien=0; }
export const cancelFlow=()=>{ if(skill.flow>0){ endFlow(); player.iai=0; } };
export function perfectDodge(){
  skill.flow=FLOW.time; sfx('xinliu.mp3'); spawnGhost(player.dodgeFrom??player.pos);
  sparks({x:player.pos.x,y:1.2,z:player.pos.z},0xffffff,40);
}
export const gain=n=>{ if(!player.shien) skill.energy=Math.min(SHIEN.max,skill.energy+n); };
export function startShien(){
  if(skill.energy<SHIEN.max || player.shien>0 || player.hp<=0 || player.bound) return;
  skill.energy=0; skill.combo=0; player.shien=SHIEN.time; sfx('bigparry.mp3');
}
export function pressFlow(){ // 返回 true 表示这次按键交给心流
  if(skill.flow<=0 || player.bound) return false;
  if(skill.held===null){ skill.held=0; skill.count=tiers()[0]; }
  return true;
}
export function releaseFlow(){
  if(skill.held===null) return;
  const n=skill.count, [base,max]=tiers(), grow=(n-base)/(max-base); endFlow(); player.iai=.3;
  for(let i=0;i<n;i++) queue.push({ i, grow });
  wait=0;
}
function cut({ i, grow }){ // 一道闪电形剑气
  const range=FLOW.range+grow*6, from=chest(player.pos), hit=reach(range);
  const to=hit ? chest(boss.pos) : from.clone().add(V(-Math.sin(player.yaw),0,-Math.cos(player.yaw)).multiplyScalar(6));
  to.x+=(Math.random()-.5)*(.3+grow); to.y+=(Math.random()-.4)*(.4+grow*.6);
  fracture(to,1.6+grow*1.6+(i%2)*.4,player.shien?0xc98cff:0xffffff,1); sfx('jianqi.mp3');
  if(hit){ sfx('jianqigothit.mp3'); sparks(to,0xffffff,16); deal(FLOW.damage,POISE.evade); heal(FLOW.heal+(player.shien?SHIEN.heal:0)); }
}
export function shienSwing(){ // 紫炎连段：第 3 击突进，第 4 击回旋斩并放出剑气
  if(!player.shien) return;
  const n=skill.combo++%4;
  burn=SHIEN.burnTime;
  if(n===2 && reach(7) && !reach(2)){ const d=boss.pos.clone().sub(player.pos).setY(0); player.pos.addScaledVector(d.normalize(),Math.min(2.5,boss.pos.distanceTo(player.pos)-1.6)); }
  if(n===3){
    player.spin=.34;
    const from=chest(player.pos), to=reach(SHIEN.wave)?chest(boss.pos):from.clone().add(V(-Math.sin(player.yaw),0,-Math.cos(player.yaw)).multiplyScalar(SHIEN.wave));
    slash(from,to,.9,0xb266ff); slash(from,to,-.9,0xb266ff);
    if(reach(SHIEN.wave)){ deal(Math.round(PLAYER.damage*SHIEN.waveRate),POISE.evade); heal(SHIEN.heal); }
  }
}
export function updateSkills(dt){ // 用真实时间
  if(queue.length && (wait-=dt)<=0){ wait=.12; cut(queue.shift()); }
  player.iai=Math.max(0,(player.iai??0)-dt);
  if(skill.flow>0){
    if(skill.held!==null){
      const before=skill.held; skill.held+=dt;
      if(charging()){
        if(before<FLOW.tap){ charge.currentTime=0; charge.volume=volume; charge.play().catch(()=>{}); }
        const [base,max]=tiers(), n=Math.min(max,base+Math.floor((skill.held-FLOW.tap)/(FLOW.step*3/(max-base))));
        if(n>skill.count){ skill.count=n; const p=activeBlade(); p.updateWorldMatrix(true,false); crossFlash(p.localToWorld(V(0,0,-.3))); }
        skill.flow=1; player.iai=.11; player.invuln=Math.max(player.invuln,.1); // 刀出鞘一点点，蓄力无敌
        if(skill.held>=FLOW.maxHold) releaseFlow();
      }
    } else if((skill.flow-=dt)<=0) endFlow();
  }
  player.charging=charging(); player.flowing=skill.flow>0;
  player.rooted=charging() && skill.held>FLOW.tap+1; // 蓄力超过 1 秒后扎住脚步
  player.shien=Math.max(0,(player.shien??0)-dt); player.spin=Math.max(0,(player.spin??0)-dt);
  if(player.shien){
    aura({x:player.pos.x+(Math.random()-.5)*.8,y:player.y+Math.random()*.6,z:player.pos.z+(Math.random()-.5)*.8});
    if(burn>0 && boss.hp>0){ burn-=dt; aura({x:boss.pos.x,y:.6+Math.random(),z:boss.pos.z});
      if((burnTick-=dt)<=0){ burnTick=.5; deal(SHIEN.burn); } }
  }
}
