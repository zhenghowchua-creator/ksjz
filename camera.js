// 第三人称镜头：角色居中、避墙、自动锁定
import * as THREE from 'three';
import { camera } from './world.js';
import { player } from './player.js';
import { nearWall } from './collision.js';
import { CAMERA } from './config.js';
export const view={ third:false, dist:3, pinching:false }; // free：手动转视角后暂停自动锁定的秒数
const zoom=d=>view.dist=THREE.MathUtils.clamp(d,.6,7), touches=new Map(); let span=0;
const look=document.getElementById('look'), gap=()=>{ const [a,b]=[...touches.values()]; return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY); };
addEventListener('wheel',e=>view.third&&zoom(view.dist+e.deltaY*.004));
look.addEventListener('pointerdown',e=>{ touches.set(e.pointerId,e); if(touches.size===2){ span=gap(); view.pinching=true; } });
look.addEventListener('pointermove',e=>{
  const last=touches.get(e.pointerId); if(!last) return; touches.set(e.pointerId,e);
  if(touches.size===2 && view.third){ const now=gap(); zoom(view.dist*span/Math.max(20,now)); span=now; }
});
for(const n of ['pointerup','pointercancel']) look.addEventListener(n,e=>{ touches.delete(e.pointerId); if(!touches.size) view.pinching=false; });

const pivot=new THREE.Vector3(), eye=new THREE.Vector3(); let dist=3;
const blocked=(x,z)=>nearWall(x,z,.25);
const smooth=(rate,dt)=>1-Math.exp(-rate*dt);
export function updateCamera(dt,cinematic){
  const fov=view.third?58:72;
  if(!cinematic && camera.fov!==fov){ camera.fov=fov; camera.updateProjectionMatrix(); }
    if(!view.third) return;
  player.pitch=THREE.MathUtils.clamp(player.pitch,CAMERA.pitchDown,CAMERA.pitchUp);
  const close=THREE.MathUtils.clamp((view.dist-.6)/2.4,0,1); // 拉近时对准脸部
  pivot.set(player.pos.x,1.55-.25*close+player.y,player.pos.z);
  // 最低机位：拉远时到膝盖，贴近角色时停在腰部。用曲线渐进到底，手感不会突然顿住
  const {clamp,lerp}=THREE.MathUtils, tilt=player.pitch-.12;
  const minY=lerp(CAMERA.nearHeight,CAMERA.kneeHeight,clamp((dist-1)/1.5,0,1));
  const limit=Math.max(.02,Math.asin(clamp((pivot.y-player.y-minY)/Math.max(dist,.5),0,.9)));
  const dir=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(tilt>0?limit*Math.tanh(tilt/limit):tilt,player.yaw,0,'YXZ'));
  const rot=new THREE.Euler(tilt,player.yaw,0,'YXZ'), want=view.dist;
  let free=.5;
  while(free<want && !blocked(pivot.x-dir.x*(free+.2),pivot.z-dir.z*(free+.2))) free+=.2;
  dist+=(Math.min(free,want)-dist)*smooth(free<dist?20:4,dt); // 快速收近，缓慢复原
  eye.copy(pivot).addScaledVector(dir,-dist);
  eye.y=Math.max(minY+player.y,eye.y+.25*close*clamp((.1-tilt)/.22,0,1));
  const shake=()=>(Math.random()-.5)*player.shake*.25;
  camera.position.set(eye.x+shake(),eye.y+shake(),eye.z); camera.rotation.copy(rot);
}
export function renderView(render,hide){ // 第三人称时隐藏第一人称手中武器
  const shown=hide?camera.children.filter(c=>c.visible):[];
  shown.forEach(c=>c.visible=false); render(); shown.forEach(c=>c.visible=true);
}
