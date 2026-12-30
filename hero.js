// 第三人称的玩家角色：动作、手中刀、跟随镜头
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene, camera, loadModel } from './world.js';
import { player, bladeGroups } from './player.js';
import { autoSkin } from './autoskin.js';
import { bindRig } from './rig.js';
import { POSES, blend, gait } from './poses.js';
import { bladeFire } from './vfx.js';
import { nearWall } from './collision.js';
import { track } from './loading.js';

export const view={ third:false, dist:2.6, pinching:false };
const zoom=d=>view.dist=THREE.MathUtils.clamp(d,1.4,7), touches=new Map(); let span=0;
const look=document.getElementById('look'), gap=()=>{ const [a,b]=[...touches.values()]; return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY); };
addEventListener('wheel',e=>view.third&&zoom(view.dist+e.deltaY*.004));
look.addEventListener('pointerdown',e=>{ touches.set(e.pointerId,e); if(touches.size===2){ span=gap(); view.pinching=true; } });
look.addEventListener('pointermove',e=>{ // 双指缩放
  if(!touches.has(e.pointerId)) return; touches.set(e.pointerId,e);
  if(touches.size===2 && view.third){ const now=gap(); zoom(view.dist*span/Math.max(20,now)); span=now; }
});
for(const n of ['pointerup','pointercancel']) look.addEventListener(n,e=>{ touches.delete(e.pointerId); if(!touches.size) view.pinching=false; });
const root=new THREE.Group(), body=new THREE.Group(), sword=new THREE.Group(); root.add(body); scene.add(root,sword);
root.visible=sword.visible=false;
loadModel('blade.glb',1,m=>{ m.position.set(0,-3/880,-330/880); sword.add(m); }); bladeFire(sword);
let rig, hand, grip, heading=Math.PI, phase=0, cur={...POSES.heroIdle}; const prev=new THREE.Vector3();
const task=track(4), loader=new GLTFLoader();
loader.load('https://huggingface.co/datasets/autbli/ksjz/resolve/main/zhujue-reduced.glb', gltf=>{
  const {parser}=gltf; // three.js 不支持此模型的旧式材质，手动接回贴图
  gltf.scene.traverse(o=>{
    const i=o.isMesh&&parser.associations.get(o.material)?.materials;
    const tex=parser.json.materials?.[i]?.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseTexture;
    if(!tex) return;
    const mat=o.material; mat.metalness=0; mat.roughness=.8;
    parser.getDependency('texture',tex.index).then(t=>{ t.colorSpace=THREE.SRGBColorSpace; mat.map=t; mat.color.set(0xffffff); mat.needsUpdate=true; });
  });
  const skinned=autoSkin(gltf.scene); body.add(skinned); rig=bindRig(skinned,body,1.75);
  hand=skinned.getObjectByName('R_Hand_1_0'); grip=skinned.getObjectByName('R_Grip_0'); task.done();
}, e=>e.total&&task.progress(e.loaded/e.total), ()=>task.done());

export const activeBlade=()=>view.third?sword:bladeGroups[0];
export function updateHero(dt, armed, enemy){
  root.visible=view.third; sword.visible=view.third&&armed;
  const dx=player.pos.x-prev.x, dz=player.pos.z-prev.z, speed=Math.hypot(dx,dz)/Math.max(dt,.001); prev.copy(player.pos);
  if(!view.third) return;
  let pose=POSES.heroIdle;
  if(player.hp<=0) pose=POSES.rest;
  else if(player.plunge) pose=POSES.heroPlunge;
  else if(player.swing<1){ const n=Math.max(0,player.combo)%3; pose=POSES[(player.swing<.3?['heroWindA','heroWindB','heroWindC']:['heroCutA','heroCutB','heroCutC'])[n]]; }
  else if(player.dodge>0) pose=POSES.heroDash;
  else if(player.y>0) pose=POSES.heroJump;
  else if(speed>.5){ phase+=dt*(speed>4?12:8); const g=gait(phase,speed>4); pose={ ...POSES.heroIdle, lL:g.lL,sL:g.sL,lR:g.lR,sR:g.sR, aL:g.aL,fL:g.fL, lean:g.lean, crouch:g.crouch, twist:g.twist }; }
  blend(cur,pose,1-Math.exp(-dt*(player.swing<1?32:16))); rig?.apply(cur);
  root.position.set(player.pos.x,player.y,player.pos.z); // 朝向：攻击时面向敌人或镜头前方，移动时面向移动方向，静止时保持
  const attacking=player.swing<1||!armed&&player.hurt>0, ex=enemy.pos.x-player.pos.x, ez=enemy.pos.z-player.pos.z;
  const target=attacking?(enemy.hp>0&&Math.hypot(ex,ez)<6?Math.atan2(ex,ez):player.yaw+Math.PI):speed>.5?Math.atan2(dx,dz):heading;
  heading+=Math.atan2(Math.sin(target-heading),Math.cos(target-heading))*(1-Math.exp(-dt*14));
  root.rotation.y=heading;
  body.rotation.x=-player.fall*Math.PI/2;
  if(hand){
    hand.getWorldPosition(sword.position); sword.position.lerp(grip.getWorldPosition(new THREE.Vector3()),.8); // 剑柄放进掌心
    const dir=new THREE.Vector3(...cur.sw).normalize().applyQuaternion(root.quaternion);
    sword.lookAt(sword.position.clone().sub(dir));
  }
}
export function followCamera(cinematic){
  camera.userData.back=camera.userData.lift=0;
  const fov=view.third?60:72;
  if(!cinematic && camera.fov!==fov){ camera.fov=fov; camera.updateProjectionMatrix(); }
  if(!view.third) return;
  const dir=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation);
  const eye=new THREE.Vector3(player.pos.x,1.65+player.y,player.pos.z);
  let d=.5; while(d<view.dist && !nearWall(eye.x-dir.x*d,eye.z-dir.z*d,.3)) d+=.25; // 镜头不穿墙
  camera.position.copy(eye).addScaledVector(dir,-d); camera.position.y=Math.max(.4,camera.position.y+.35);
  Object.assign(camera.userData,{ back:d, lift:.35 });
}
export const hideHero=()=>{ root.visible=sword.visible=false; }; // 音响过场固定第一人称
export function renderView(render,hide){ // 第三人称时隐藏第一人称手中武器
  const shown=hide?camera.children.filter(c=>c.visible):[];
  shown.forEach(c=>c.visible=false); render(); shown.forEach(c=>c.visible=true);
}
