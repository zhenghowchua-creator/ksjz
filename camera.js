// 原神式第三人称镜头：缓动跟随、越肩、避墙、锁定
import * as THREE from 'three';
import { camera, pillars } from './world.js';
import { player } from './player.js';
import { nearWall } from './collision.js';
export const view={ third:false, dist:3, pinching:false, locked:false };
const zoom=d=>view.dist=THREE.MathUtils.clamp(d,1.6,7), touches=new Map(); let span=0;
const look=document.getElementById('look'), gap=()=>{ const [a,b]=[...touches.values()]; return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY); };
addEventListener('wheel',e=>view.third&&zoom(view.dist+e.deltaY*.004));
look.addEventListener('pointerdown',e=>{ touches.set(e.pointerId,e); if(touches.size===2){ span=gap(); view.pinching=true; } });
look.addEventListener('pointermove',e=>{
  if(!touches.has(e.pointerId)) return; touches.set(e.pointerId,e);
  if(touches.size===2 && view.third){ const now=gap(); zoom(view.dist*span/Math.max(20,now)); span=now; }
});
for(const n of ['pointerup','pointercancel']) look.addEventListener(n,e=>{ touches.delete(e.pointerId); if(!touches.size) view.pinching=false; });

const pivot=new THREE.Vector3(), goal=new THREE.Vector3(), eye=new THREE.Vector3(); let dist=3;
const blocked=(x,z)=>nearWall(x,z,.25)||pillars.some(p=>Math.hypot(p.position.x-x,p.position.z-z)<.65);
const smooth=(rate,dt)=>1-Math.exp(-rate*dt);
export function updateCamera(dt,cinematic,enemy){
  camera.userData.back=camera.userData.lift=0;
  const fov=view.third?58:72;
  if(!cinematic && camera.fov!==fov){ camera.fov=fov; camera.updateProjectionMatrix(); }
  if(!view.third){ pivot.set(player.pos.x,1.3,player.pos.z); return; }
  if(view.locked && enemy.hp>0 && !cinematic){ // 转向敌人，让两人同框
    const want=Math.atan2(player.pos.x-enemy.pos.x,player.pos.z-enemy.pos.z);
    player.yaw+=Math.atan2(Math.sin(want-player.yaw),Math.cos(want-player.yaw))*smooth(6,dt);
    player.pitch+=(-.2-player.pitch)*smooth(4,dt);
  }
  player.pitch=THREE.MathUtils.clamp(player.pitch,-1,.45);
  goal.set(player.pos.x,1.3+player.y*.7,player.pos.z);
  if(pivot.distanceTo(goal)>5) pivot.copy(goal); else pivot.lerp(goal,smooth(12,dt));
  const rot=new THREE.Euler(player.pitch-.12,player.yaw,0,'YXZ');
  const dir=new THREE.Vector3(0,0,-1).applyEuler(rot), side=new THREE.Vector3(1,0,0).applyEuler(rot);
  let free=.4;
  while(free<view.dist && !blocked(pivot.x-dir.x*(free+.2)+side.x*.35,pivot.z-dir.z*(free+.2)+side.z*.35)) free+=.2;
  dist+=(Math.min(free,view.dist)-dist)*smooth(free<dist?20:4,dt); // 快速收近，缓慢复原
  eye.copy(pivot).addScaledVector(dir,-dist).addScaledVector(side,.35*Math.min(1,dist/2));
  eye.y=Math.max(.35,eye.y+.25);
  const shake=()=>(Math.random()-.5)*player.shake*.25;
  camera.position.set(eye.x+shake(),eye.y+shake(),eye.z); camera.rotation.copy(rot);
  Object.assign(camera.userData,{ back:dist, lift:.25 });
}
export function renderView(render,hide){ // 第三人称时隐藏第一人称手中武器
  const shown=hide?camera.children.filter(c=>c.visible):[];
  shown.forEach(c=>c.visible=false); render(); shown.forEach(c=>c.visible=true);
}
