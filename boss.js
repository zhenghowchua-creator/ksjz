import * as THREE from 'three';
import { BOSS, MOVES } from './config.js';
import { scene, loadModel, ISLAND_R } from './world.js';

const root=new THREE.Group(), body=new THREE.Group(); root.add(body); scene.add(root);
const temp=new THREE.Mesh(new THREE.CapsuleGeometry(.4,1.1), new THREE.MeshStandardMaterial({color:0x56657a}));
temp.position.y=.95; temp.castShadow=true; body.add(temp);
let mixer;
loadModel('akaza.glb', BOSS.height, (m,clips)=>{
  body.remove(temp); body.add(m);
  if(clips.length){ mixer=new THREE.AnimationMixer(m); mixer.clipAction(clips[0]).play(); }
});
// 冲击波环：蓄力预警与出拳特效共用
const rings=[];
export function ring(color, life, size){
  const m=new THREE.Mesh(new THREE.RingGeometry(.85,1,64).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  m.position.copy(root.position).y=.05; scene.add(m); rings.push({m,life,size,t:0});
}
export const boss={ pos:root.position };
export function resetBoss(){
  Object.assign(boss,{ hp:BOSS.hp, state:'chase', t:.8, move:null, left:0, flinch:0, dead:0 });
  boss.pos.set(0,0,-4); body.scale.setScalar(1);
}
export function damageBoss(n){ if(boss.hp<=0) return; boss.hp=Math.max(0,boss.hp-n); boss.flinch=.12; }

function pickMove(d){
  const list=Object.values(MOVES).filter(m=>d<=m.maxDist);
  return list[Math.floor(Math.random()*list.length)];
}
export function updateBoss(dt, player, hit){
  mixer?.update(dt);
  for(let i=rings.length-1;i>=0;i--){
    const r=rings[i]; r.t+=dt; const k=r.t/r.life;
    r.m.scale.setScalar(.3+r.size*k); r.m.material.opacity=1-k;
    if(k>=1){ scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); rings.splice(i,1); }
  }
  if(boss.hp<=0){ boss.dead+=dt; body.scale.setScalar(Math.max(0,1-boss.dead/1.5)); return; }
  const to=player.pos.clone().sub(boss.pos), d=to.length(); to.normalize();
  const fwd=new THREE.Vector3(Math.sin(root.rotation.y),0,Math.cos(root.rotation.y));
  const step=s=>{ boss.pos.addScaledVector(fwd,Math.min(s*dt,Math.max(0,d-1.3))); boss.pos.clampLength(0,ISLAND_R); };
  const face=()=>root.rotation.y=Math.atan2(to.x,to.z);
  boss.t-=dt; boss.flinch=Math.max(0,boss.flinch-dt);
  let lean=0;
  if(boss.state==='chase'){
    face(); if(d>2) step(BOSS.speed);
    const m=boss.t<=0 && player.hp>0 && pickMove(d);
    if(m){ Object.assign(boss,{state:'windup',move:m,t:m.windup}); ring(m.color,m.windup,m.range); }
  } else if(boss.state==='windup'){
    lean=.3; if(boss.move!==MOVES.heavy) face();   // 重拳在起手时锁定方向
    if(boss.t<=0) Object.assign(boss,{state:'strike',left:boss.move.hits,t:boss.move.gap});
  } else if(boss.state==='strike'){
    const m=boss.move; lean=.45; step(m.lunge);
    if(boss.t<=0){
      ring(m.color,.35,m.range);
      if(d<m.range && fwd.dot(to)>.4 && player.y<1.2) hit(m.damage);
      if(--boss.left>0) boss.t=m.gap; else Object.assign(boss,{state:'recover',t:m.recover});
    }
  } else if(boss.t<=0) Object.assign(boss,{state:'chase',t:.4});
  body.rotation.set(lean-boss.flinch*3, 0, boss.state==='strike'?(boss.left%2?.15:-.15):0);
}
