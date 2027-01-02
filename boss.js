import * as THREE from 'three';
import { targetPos } from './player.js';
import { resetPoise, updateBroken, tryEvade, hurtBroken } from './poise.js';
import { POISE, BOSS, MOVES, ULT, SPEAKER } from './config.js';
import { scene, loadModel, ISLAND_R } from './world.js';
import { bindRig } from './rig.js';
import { POSES, blend, gait } from './poses.js';
import { snowflake, redFlake, lightColumn } from './fx.js';
import { waypoint } from './nav.js';
import { visible } from './collision.js';
import { crack, airShock, debris, gust, windWave } from './vfx.js';
import { sfx } from './audio.js';
const say=t=>document.getElementById('sub').textContent=t;

const root=new THREE.Group(), body=new THREE.Group(); root.add(body); scene.add(root);
const temp=new THREE.Mesh(new THREE.CapsuleGeometry(.4,1.1), new THREE.MeshStandardMaterial({color:0x56657a}));
temp.position.y=.95; body.add(temp);
let rig, clock=0, phase=0, cur={...POSES.guard};
loadModel('akaza.glb', BOSS.height, m=>{ body.remove(temp); body.add(m); rig=bindRig(m,body,BOSS.height); });
const aura=snowflake(0x6fd8ff), stanceAura=redFlake(), column=lightColumn();
let route=null, routeAge=0;
export const boss={ pos:root.position, root, body };
export const limbs=()=>rig?.limbs??[];
export function resetBoss(){
  Object.assign(boss,{ hp:BOSS.hp, state:'chase', t:.8, move:null, i:0, flinch:0, dead:0, weak:false, speakerReady:false, stun:0, slow:0, ulted:false, phase:1, phaseTime:0, compassCd:MOVES.compass.first, intro:4, turned:0 });
  resetPoise(boss);
  boss.pos.set(0,0,-4); body.rotation.set(0,0,0); body.position.y=0; rig?.setArm(1);
}
export function damageBoss(n,evade=0,from=null){ // 返回实际伤害，0 表示无效或被闪开
  if(boss.hp<=0 || boss.state==='transition') return 0;
  if(from && tryEvade(boss,from,evade)) return 0;
  if(boss.broken && from) n=hurtBroken(boss,from,n);
  sfx(Math.random()<.5?'blood1.mp3':'blood2.mp3');
  boss.flinch=.1;
  if(boss.phase===3 && !boss.weak) n=Math.round(n*SPEAKER.guard); // 80% 免伤
  const lock=boss.phase===1?BOSS.phaseLock:boss.phase===2?(boss.state==='compass'?.01:.001):0;
  boss.hp=Math.max(BOSS.hp*lock, boss.hp-n);
  if(boss.phase<3 && boss.hp<=BOSS.hp*(boss.phase===1?BOSS.phaseLock:.001)){ // 锁血，进下一阶段
    if(boss.phase===1){ sfx('akazavoice1.mp3'); say('来战！你可别死了，寿司郎。'); }
    Object.assign(boss,{ phase:boss.phase+1, state:'transition', broken:false, poise:POISE.max, t:BOSS.refillTime, refill:(BOSS.hp-boss.hp)/BOSS.refillTime, move:null, stun:0 });
  }
  if(boss.hp<=0) sfx('akazadead.aac');
  return n;
}
export const setArm=k=>rig?.setArm(k);
export function poseBoss(target,k){ // 过场与战斗共用
  blend(cur,target,k); rig?.apply(cur);
  aura.position.set(boss.pos.x,.06,boss.pos.z);
}
function pickMove(d){
  const c=MOVES.compass;
  if(boss.compassCd<=0 && d<=c.maxDist){ boss.compassCd=c.cooldown[Math.min(boss.phase,2)-1]; return c; }
  const list=Object.values(MOVES).filter(m=>m!==c && d<=m.maxDist && d>=(m.minDist??0));
  return list[Math.floor(Math.random()*list.length)];
}
export function punchImpact(m,damage,player,hit){ // 正面命中全额，拳路冲击波一半
  const fx=Math.sin(root.rotation.y), fz=Math.cos(root.rotation.y);
  const aim=targetPos(), dx=aim.x-boss.pos.x, dz=aim.z-boss.pos.z, d=Math.hypot(dx,dz)||1, along=dx*fx+dz*fz;
  if(player.y<1.2){
    if(d<m.range && along/d>.4) hit(damage);
    else if(m.pathLength && along>0 && along<m.pathLength && Math.abs(dx*fz-dz*fx)<m.pathWidth) hit(damage/2);
  }
  airShock(new THREE.Vector3(boss.pos.x+fx*.9,1.3,boss.pos.z+fz*.9),player.pos,m.color);
  if(m.pathLength) crack({x:boss.pos.x+fx*2,z:boss.pos.z+fz*2},3);
  if(m.pathLength) debris(new THREE.Vector3(boss.pos.x+fx*2,.1,boss.pos.z+fz*2));
  if(m.pathLength) windWave(boss.pos,fx,fz,m.pathLength,player.pos);
}
function startMove(m){
  Object.assign(boss,{ state:'windup', move:m, t:m.windup, i:0, turned:0 }); gust(boss.pos,m.color);
}
export function updateBoss(dt, player, hit){
  clock+=dt;
  if(boss.intro>0){ // 登场台词
    if(boss.intro===4){ sfx('akazavoice1.mp3'); say('来战！你可别死了，寿司郎。'); }
    if((boss.intro-=dt)<=0) say('');
  }
  const k=1-Math.exp(-dt*24);
  const form=boss.hp>0 && boss.state==='compass'; // 只有罗针形态才有雪花
  const dark=boss.stance>0 && boss.stance<=1; // 架势：先 1 秒红雪，再 2 秒蓝雪
  aura.visible=form && !dark; stanceAura.visible=form && dark;
  column.visible=form && !!boss.stance; column.position.set(boss.pos.x,.05,boss.pos.z); // 架势光柱跟随
  column.scale.set((boss.phase===1?3:4.2)*.92,3.4+Math.sin(clock*9)*.3,(boss.phase===1?3:4.2)*.92); column.material.color.set(dark?0xff0614:0x3fa9ff); column.material.opacity=dark?.6:.4;
  stanceAura.position.set(boss.pos.x,.07,boss.pos.z); stanceAura.rotation.y-=dt*.8; const size=boss.phase===1?3:4.2; stanceAura.scale.setScalar(size); aura.rotation.y+=dt*.6;
  aura.scale.setScalar(boss.phase===1?3:4.2); // 半径约 2.75，与光柱一致
  if(boss.hp<=0){
    boss.dead+=dt; const s=THREE.MathUtils.smoothstep(boss.dead,.6,2.2); // 先腿软，再瘫倒
    body.rotation.set(0,0,s*Math.PI/2); body.position.y=s*.2; poseBoss(POSES.limp,k*.25); return;
  }
  boss.flinch=Math.max(0,boss.flinch-dt); body.rotation.x=-boss.flinch*2;
  if(boss.state==='transition'){
    boss.t-=dt; boss.hp=Math.min(BOSS.hp,boss.hp+boss.refill*dt);
    if(Math.random()<dt*5) gust(boss.pos,0x8fe4ff);
    poseBoss(POSES.compass,k*.3);
    if(boss.t<=0){ say(''); Object.assign(boss,{ hp:BOSS.hp, state:'chase', t:.8, compassCd:MOVES.compass.first }); }
    return;
  }
  if(boss.phase===2) boss.phaseTime+=dt;
  boss.compassCd-=dt;
  if(boss.broken){ // 失衡：不进攻，只摇晃和闪避
    updateBroken(boss,dt); root.rotation.y=Math.atan2(player.pos.x-boss.pos.x,player.pos.z-boss.pos.z);
    poseBoss(boss.evade>0?POSES.guard:POSES.limp,k*.4); return;
  }
  if(boss.state==='compass'||boss.state==='scripted') return; // 由 compass.js 接管
  if(boss.stun>0){ boss.stun-=dt; poseBoss(POSES.rest,k); return; }
  if(boss.slow>0){ boss.slow-=dt; dt*=ULT.slowRate; }
  const to=player.pos.clone().sub(boss.pos), d=to.length(); to.normalize();
  const fwd=new THREE.Vector3(Math.sin(root.rotation.y),0,Math.cos(root.rotation.y));
  const step=s=>{ boss.pos.addScaledVector(fwd,Math.min(s*dt,Math.max(0,d-1.3))); boss.pos.clampLength(0,ISLAND_R); };
  const face=()=>root.rotation.y=Math.atan2(to.x,to.z);
  const blocked=(boss.state==='chase'||boss.state==='approach') && !visible(boss.pos,player.pos);
  if(blocked && (routeAge-=dt)<=0){ route=waypoint(boss.pos,player.pos); routeAge=.3; }
  const navigate=()=>{ // 被墙挡住时沿路径跑
    root.rotation.y=Math.atan2(route.x-boss.pos.x,route.z-boss.pos.z);
    const s=Math.min(BOSS.runSpeed*dt,Math.hypot(route.x-boss.pos.x,route.z-boss.pos.z));
    boss.pos.x+=Math.sin(root.rotation.y)*s; boss.pos.z+=Math.cos(root.rotation.y)*s;
    if(s<.05) routeAge=0;
    phase+=dt*13; return gait(phase,true);
  };
  boss.t-=dt;
  let pose=POSES.guard; const m=boss.move;
  const move=run=>{ step(run?BOSS.runSpeed:BOSS.speed); phase+=dt*(run?13:8); return gait(phase,run); };
  const stepAndKeepArms=base=>{ const {lL,sL,lR,sR,crouch}=move(false); return { ...base, lL,sL,lR,sR,crouch }; };
  if(blocked) pose=navigate();
  else if(boss.state==='chase'){
    face(); if(d>2.5) pose=move(d>12);
    const next=boss.t<=0 && player.hp>0 && pickMove(d);
    if(next===MOVES.compass) boss.state='compass';
    else if(next){
      if(next.castAt && d>next.castAt) Object.assign(boss,{ state:'approach', move:next });
      else startMove(next);
    }
  } else if(boss.state==='approach'){
    face(); pose=move(true); if(d<=m.castAt+.05) startMove(m);
  } else if(boss.state==='windup'){
    pose=POSES[m.windPose]; if(m.walk && d>1.6) pose=stepAndKeepArms(pose); if(m!==MOVES.heavy) face();
    if(boss.t<=0) Object.assign(boss,{state:'strike',t:m.gap});
  } else if(boss.state==='strike'){
    const [from,to2]=m.seq[boss.i], last=boss.i===m.seq.length-1, len=last&&m.seq.length>1?m.gap*2.8:m.gap;
    pose=POSES[boss.t>len*.45?from:to2]; if(m.rush){ // 匀速突进，只能缓慢转向
      const a=Math.atan2(to.x,to.z)-root.rotation.y, diff=Math.atan2(Math.sin(a),Math.cos(a));
      const turn=THREE.MathUtils.clamp(diff,-m.turn*dt,m.turn*dt); root.rotation.y+=turn;
      boss.turned+=Math.abs(THREE.MathUtils.radToDeg(turn)); // 本次施法累计转向角
      step(m.slowAt.find(([deg])=>boss.turned>deg)?.[1]??m.rush);
    } else { if(m.walk && d>1.6) pose=stepAndKeepArms(pose); else step(m.lunge); if(m!==MOVES.heavy) face(); }
    if(boss.t<=0){
      gust(boss.pos,m.color);
      punchImpact(m,last&&m.finisher?m.finisher:m.damage,player,hit);
      if(boss.state!=='strike') return; // 本击招架使其失衡：招式已打断
      if(last) Object.assign(boss,{state:'recover',t:m.recover});
      else {
        boss.i++; boss.t=boss.i===m.seq.length-1?m.gap*2.8:m.gap;
      }
    }
  } else {
    pose=POSES[m.seq.at(-1)[1]];
    if(boss.t<=0) Object.assign(boss,{state:'chase',t:.4,move:null});
  }
  poseBoss(pose,k);
}
