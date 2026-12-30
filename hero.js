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

export const view={ third:false };
const root=new THREE.Group(), body=new THREE.Group(), sword=new THREE.Group(); root.add(body); scene.add(root,sword);
root.visible=sword.visible=false;
loadModel('blade.glb',1,m=>{ m.position.set(0,-3/880,-330/880); sword.add(m); }); bladeFire(sword);
let rig, hand, phase=0, cur={...POSES.heroIdle}; const prev=new THREE.Vector3();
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
  hand=skinned.getObjectByName('R_Hand_1_0'); task.done();
}, e=>e.total&&task.progress(e.loaded/e.total), ()=>task.done());

export const activeBlade=()=>view.third?sword:bladeGroups[0];
export function updateHero(dt, armed){
  root.visible=view.third; sword.visible=view.third&&armed;
  const speed=Math.hypot(player.pos.x-prev.x,player.pos.z-prev.z)/Math.max(dt,.001); prev.copy(player.pos);
  if(!view.third) return;
  let pose=POSES.heroIdle;
  if(player.hp<=0) pose=POSES.rest;
  else if(player.plunge) pose=POSES.heroPlunge;
  else if(player.swing<1){ const n=Math.max(0,player.combo)%3; pose=POSES[(player.swing<.3?['heroWindA','heroWindB','heroWindC']:['heroCutA','heroCutB','heroCutC'])[n]]; }
  else if(player.dodge>0) pose=POSES.heroDash;
  else if(player.y>0) pose=POSES.heroJump;
  else if(speed>.5){ phase+=dt*(speed>4?12:8); const g=gait(phase,speed>4); pose={ ...POSES.heroIdle, lL:g.lL,sL:g.sL,lR:g.lR,sR:g.sR, aL:g.aL,fL:g.fL, lean:g.lean, crouch:g.crouch, twist:g.twist }; }
  blend(cur,pose,1-Math.exp(-dt*(player.swing<1?32:16))); rig?.apply(cur);
  root.position.set(player.pos.x,player.y,player.pos.z); root.rotation.y=player.yaw+Math.PI;
  body.rotation.x=-player.fall*Math.PI/2;
  if(hand){
    hand.getWorldPosition(sword.position);
    const dir=new THREE.Vector3(...cur.sw).normalize().applyQuaternion(root.quaternion);
    sword.lookAt(sword.position.clone().sub(dir));
  }
}
export function followCamera(){
  camera.userData.back=camera.userData.lift=0;
  if(!view.third) return;
  const dir=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation);
  const eye=new THREE.Vector3(player.pos.x,1.65+player.y,player.pos.z);
  let d=.5; while(d<4 && !nearWall(eye.x-dir.x*d,eye.z-dir.z*d,.3)) d+=.25; // 镜头不穿墙
  camera.position.copy(eye).addScaledVector(dir,-d); camera.position.y=Math.max(.4,camera.position.y+.35);
  Object.assign(camera.userData,{ back:d, lift:.35 });
}
export const hideHero=()=>{ root.visible=sword.visible=false; }; // 音响过场固定第一人称
export function renderView(render,hide){ // 第三人称时隐藏第一人称手中武器
  const shown=hide?camera.children.filter(c=>c.visible):[];
  shown.forEach(c=>c.visible=false); render(); shown.forEach(c=>c.visible=true);
}
