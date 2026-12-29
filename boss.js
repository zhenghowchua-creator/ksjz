import * as THREE from 'three';
import { BOSS, MOVES, ULT } from './config.js';
import { scene, loadModel, ISLAND_R } from './world.js';
import { bindRig } from './rig.js';
import { POSES, blend } from './poses.js';
import { snowflake, burst } from './fx.js';
import { sfx } from './audio.js';
const say=t=>document.getElementById('sub').textContent=t;

const root=new THREE.Group(), body=new THREE.Group(); root.add(body); scene.add(root);
const temp=new THREE.Mesh(new THREE.CapsuleGeometry(.4,1.1), new THREE.MeshStandardMaterial({color:0x56657a}));
temp.position.y=.95; body.add(temp);
let rig, clock=0, cur={...POSES.guard};
loadModel('akaza.glb', BOSS.height, m=>{ body.remove(temp); body.add(m); rig=bindRig(m,body,BOSS.height); });
const aura=snowflake(0x6fd8ff);
export const boss={ pos:root.position, root, body,
  eyePos(out,side){ rig?.eye(out,side); return !!rig; } };
export function resetBoss(){
  Object.assign(boss,{ hp:BOSS.hp, state:'chase', t:.8, move:null, i:0, flinch:0, dead:0, stun:0, slow:0, ulted:false, phase:1, phaseTime:0, compassCd:MOVES.compass.first, intro:4, turned:0 });
  boss.pos.set(0,0,-4); body.rotation.set(0,0,0); body.position.y=0; rig?.setArm(1);
}
export function damageBoss(n){
  if(boss.hp<=0 || boss.state==='transition') return false;
  boss.flinch=.1;
  boss.hp=Math.max(boss.phase===1?BOSS.hp*BOSS.phaseLock:0, boss.hp-n);
  if(boss.phase===1 && boss.hp<=BOSS.hp*BOSS.phaseLock){ // 锁血，转二阶段
    Object.assign(boss,{ phase:2, state:'transition', t:BOSS.refillTime, move:null, stun:0 });
    sfx('akazavoice1.mp3'); say('来战！你可别死了，寿司郎。');
  }
  return true;
}
export const setArm=k=>rig?.setArm(k);
export function poseBoss(target,k,stride=0){ // 过场与战斗共用
  blend(cur,target,k); rig?.apply(cur,stride);
  aura.position.set(boss.pos.x,.06,boss.pos.z);
}
function pickMove(d){
  const c=MOVES.compass;
  if(boss.compassCd<=0 && d<=c.maxDist){ boss.compassCd=c.cooldown[boss.phase-1]; return c; }
  const list=Object.values(MOVES).filter(m=>m!==c && d<=m.maxDist && d>=(m.minDist??0));
  return list[Math.floor(Math.random()*list.length)];
}
export function updateBoss(dt, player, hit){
  clock+=dt;
  if(boss.intro>0){ // 登场台词
    if(boss.intro===4){ sfx('akazavoice1.mp3'); say('来战！你可别死了，寿司郎。'); }
    if((boss.intro-=dt)<=0) say('');
  }
  const k=1-Math.exp(-dt*24);
  aura.visible=boss.hp>0; aura.rotation.y+=dt*.6;
  aura.scale.setScalar(boss.state==='compass'?4:1.7+Math.sin(clock*4)*.12);
  if(boss.hp<=0){
    boss.dead+=dt; const s=THREE.MathUtils.smoothstep(boss.dead,.6,2.2); // 先腿软，再瘫倒
    body.rotation.set(0,0,s*Math.PI/2); body.position.y=s*.2; poseBoss(POSES.limp,k*.25); return;
  }
  boss.flinch=Math.max(0,boss.flinch-dt); body.rotation.x=-boss.flinch*2;
  if(boss.state==='transition'){
    boss.t-=dt; boss.hp=Math.min(BOSS.hp,boss.hp+BOSS.hp*(1-BOSS.phaseLock)*dt/BOSS.refillTime);
    if(Math.random()<dt*5) burst(boss.pos,0x8fe4ff,.6,3);
    poseBoss(POSES.compass,k*.3);
    if(boss.t<=0){ say(''); Object.assign(boss,{ hp:BOSS.hp, state:'chase', t:.8, compassCd:MOVES.compass.first }); }
    return;
  }
  if(boss.phase===2) boss.phaseTime+=dt;
  boss.compassCd-=dt;
  if(boss.state==='compass') return; // 由 compass.js 接管
  if(boss.stun>0){ boss.stun-=dt; poseBoss(POSES.rest,k); return; }
  if(boss.slow>0){ boss.slow-=dt; dt*=ULT.slowRate; }
  const to=player.pos.clone().sub(boss.pos), d=to.length(); to.normalize();
  const fwd=new THREE.Vector3(Math.sin(root.rotation.y),0,Math.cos(root.rotation.y));
  const step=s=>{ boss.pos.addScaledVector(fwd,Math.min(s*dt,Math.max(0,d-1.3))); boss.pos.clampLength(0,ISLAND_R); };
  const face=()=>root.rotation.y=Math.atan2(to.x,to.z);
  boss.t-=dt;
  let pose=POSES.guard, stride=0; const m=boss.move;
  if(boss.state==='chase'){
    face(); if(d>2){ step(BOSS.speed); stride=Math.sin(clock*11)*.6; }
    const next=boss.t<=0 && player.hp>0 && pickMove(d);
    if(next===MOVES.compass) boss.state='compass';
    else if(next){ Object.assign(boss,{state:'windup',move:next,t:next.windup,i:0,turned:0}); burst(boss.pos,next.color,next.windup,next.range); }
  } else if(boss.state==='windup'){
    pose=POSES[m.windPose]; if(m.walk && d>1.6){ step(BOSS.speed); stride=Math.sin(clock*11)*.5; } if(m!==MOVES.heavy) face();
    if(boss.t<=0) Object.assign(boss,{state:'strike',t:m.gap});
  } else if(boss.state==='strike'){
    const [from,to2]=m.seq[boss.i], last=boss.i===m.seq.length-1, len=last&&m.seq.length>1?m.gap*2.8:m.gap;
    pose=POSES[boss.t>len*.45?from:to2]; if(m.rush){ // 匀速突进，只能缓慢转向
      const a=Math.atan2(to.x,to.z)-root.rotation.y, diff=Math.atan2(Math.sin(a),Math.cos(a));
      const turn=THREE.MathUtils.clamp(diff,-m.turn*dt,m.turn*dt); root.rotation.y+=turn;
      boss.turned+=Math.abs(THREE.MathUtils.radToDeg(turn)); // 本次施法累计转向角
      step(m.slowAt.find(([deg])=>boss.turned>deg)?.[1]??m.rush);
    } else { if(m.walk){ step(BOSS.speed); stride=Math.sin(clock*11)*.4; } else step(m.lunge); if(m!==MOVES.heavy) face(); }
    if(boss.t<=0){
      burst(boss.pos,m.color,.35,last?m.range*1.4:m.range*.7);
      const direct=d<m.range && fwd.dot(to)>.4;
      if(direct && player.y<1.2) hit(last&&m.finisher?m.finisher:m.damage);
      else if(m.pathLength && player.y<1.2){ // 拳路上的冲击波：一半伤害
        const dx=player.pos.x-boss.pos.x, dz=player.pos.z-boss.pos.z, along=dx*fwd.x+dz*fwd.z;
        if(along>0 && along<m.pathLength && Math.abs(dx*fwd.z-dz*fwd.x)<m.pathWidth) hit(m.damage/2);
      }
      if(m.pathLength) for(let r=2;r<=m.pathLength;r+=2) burst(boss.pos.clone().addScaledVector(fwd,r),m.color,.45,1.2);
      if(last) Object.assign(boss,{state:'recover',t:m.recover});
      else {
        boss.i++; boss.t=boss.i===m.seq.length-1?m.gap*2.8:m.gap;
      }
    }
  } else {
    pose=POSES[m.seq.at(-1)[1]];
    if(boss.t<=0) Object.assign(boss,{state:'chase',t:.4,move:null});
  }
  poseBoss(pose,k,stride);
}
