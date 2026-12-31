// 第三人称镜头：角色居中、避墙、自动锁定
import * as THREE from 'three';
import { camera, pillars } from './world.js';
import { player } from './player.js';
import { nearWall } from './collision.js';
let held=0; // 按住摇杆时冻结的移动基准对应的摇杆角度
export const view={ third:false, dist:3, pinching:false, free:0, heading:Math.PI }; // free：手动转视角后暂停自动锁定的秒数
const zoom=d=>view.dist=THREE.MathUtils.clamp(d,.6,7), touches=new Map(); let span=0;
const look=document.getElementById('look'), gap=()=>{ const [a,b]=[...touches.values()]; return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY); };
addEventListener('wheel',e=>view.third&&zoom(view.dist+e.deltaY*.004));
look.addEventListener('pointerdown',e=>{ touches.set(e.pointerId,e); if(touches.size===2){ span=gap(); view.pinching=true; } });
look.addEventListener('pointermove',e=>{
  const last=touches.get(e.pointerId); if(!last) return; touches.set(e.pointerId,e);
  if(touches.size===1 && Math.hypot(e.clientX-last.clientX,e.clientY-last.clientY)>2) view.free=3;
  if(touches.size===2 && view.third){ const now=gap(); zoom(view.dist*span/Math.max(20,now)); span=now; }
});
for(const n of ['pointerup','pointercancel']) look.addEventListener(n,e=>{ touches.delete(e.pointerId); if(!touches.size) view.pinching=false; });

const pivot=new THREE.Vector3(), eye=new THREE.Vector3(); let dist=3;
const blocked=(x,z)=>nearWall(x,z,.25)||pillars.some(p=>Math.hypot(p.position.x-x,p.position.z-z)<.65);
const smooth=(rate,dt)=>1-Math.exp(-rate*dt);
export function updateCamera(dt,cinematic){
  const fov=view.third?58:72;
  if(!cinematic && camera.fov!==fov){ camera.fov=fov; camera.updateProjectionMatrix(); }
  view.free=Math.max(0,view.free-dt);
  // 停手 3 秒后缓缓回到角色背后
  if(view.third && !view.free && !cinematic){
    const want=view.heading+Math.PI;
    player.yaw+=Math.atan2(Math.sin(want-player.yaw),Math.cos(want-player.yaw))*smooth(1.6,dt);
  }
  // 回正期间摇杆方向不变就沿用原移动基准，避免角色被镜头带着绕圈
  if(!view.third || view.free || !player.moving || Math.abs(Math.atan2(Math.sin(player.stick-held),Math.cos(player.stick-held)))>.35){ player.moveYaw=player.yaw; held=player.stick; }
  if(!view.third) return;
  player.pitch=THREE.MathUtils.clamp(player.pitch,-1,.15); // 镜头不低到仰视裙下
  const close=THREE.MathUtils.clamp((view.dist-.6)/2.4,0,1); // 拉近时对准脸部
  pivot.set(player.pos.x,1.55-.25*close+player.y,player.pos.z);
  const rot=new THREE.Euler(player.pitch-.12,player.yaw,0,'YXZ');
  const dir=new THREE.Vector3(0,0,-1).applyEuler(rot);
  let free=.5;
  while(free<view.dist && !blocked(pivot.x-dir.x*(free+.2),pivot.z-dir.z*(free+.2))) free+=.2;
  dist+=(Math.min(free,view.dist)-dist)*smooth(free<dist?20:4,dt); // 快速收近，缓慢复原
  eye.copy(pivot).addScaledVector(dir,-dist);
  eye.y=Math.max(.9,eye.y+.25*close);
  const shake=()=>(Math.random()-.5)*player.shake*.25;
  camera.position.set(eye.x+shake(),eye.y+shake(),eye.z); camera.rotation.copy(rot);
}
export function renderView(render,hide){ // 第三人称时隐藏第一人称手中武器
  const shown=hide?camera.children.filter(c=>c.visible):[];
  shown.forEach(c=>c.visible=false); render(); shown.forEach(c=>c.visible=true);
}
