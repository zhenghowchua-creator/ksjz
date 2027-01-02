// 第三人称主角（Tifa）：加载、握拳、按状态播放动画
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { goldRing } from './fx.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene, loadModel } from './world.js';
import { player, bladeGroups } from './player.js';
import { bindRig } from './rig.js';
import { blend } from './poses.js';
import { IDLE, heroPose } from './clips.js';
import { view } from './camera.js';
import { bladeFire } from './vfx.js';
import { HERO } from './characters.js';
import { attachKatana, GUARD_Z } from './katana.js';
import { track } from './loading.js';

const root=new THREE.Group(), body=new THREE.Group(), sword=new THREE.Group(); root.add(body); scene.add(root,sword);
root.visible=sword.visible=false;
const sheath=new THREE.Group(); body.add(sheath); attachKatana(sword,sheath); // 刀鞘挂在左腰
sheath.position.set(.17,.96,.06); sheath.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1),new THREE.Vector3(.12,-.5,-1).normalize());
bladeFire(sword);
const byName=(model,n)=>{ let r; model.traverse(o=>{ if(!r && o.isBone && new RegExp(`^${n}_\\d+$`).test(o.name)) r=o; }); return r; };
function makeFist(model,s,amount=1){
  const at=o=>o.getWorldPosition(new THREE.Vector3()), f=n=>['a','b','c'].map(k=>byName(model,`${s}_${n}_${k}`)).filter(Boolean);
  const index=f('Index')[0], pinky=f('Pinky')[0], middle=f('Middle')[0], hand=byName(model,`${s}_Hand_a`);
  if(!index||!pinky||!middle||!hand) return;
  model.updateWorldMatrix(true,true);
  const palm=new THREE.Vector3().crossVectors(at(pinky).sub(at(index)),at(middle).sub(at(hand))).normalize();
  if(palm.x*at(hand).x>0) palm.negate(); // A 字站姿时掌心朝向身体
  for(const name of ['Index','Middle','Ring','Pinky','Thumb']){
    const seg=f(name); if(seg.length<2) continue;
    const axis=new THREE.Vector3().crossVectors(at(seg[1]).sub(at(seg[0])).normalize(),palm).normalize();
    seg.forEach((bone,i)=>{
      const turn=new THREE.Quaternion().setFromAxisAngle(axis,amount*(name==='Thumb'?.4:[1.15,1.45,1.1][i]));
      const world=turn.multiply(bone.getWorldQuaternion(new THREE.Quaternion()));
      bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world)); bone.updateWorldMatrix(false,true);
    });
  }
}
let rig, fingers, spd=0, heading=Math.PI, phase=0, time=0, land=0, flinch=0, lastHp=0, wasAir=false, cur={...IDLE};
const torso={ lean:0, twist:0, vl:0, vt:0 }; // 腰背弹簧：滞后并略微过冲，避免僵硬
const prev=new THREE.Vector3(), task=track(4), loader=new GLTFLoader();
loader.load(HERO.url, gltf=>{
  const {parser}=gltf; // 旧式材质手动接回贴图
  gltf.scene.traverse(o=>{
    if(!o.isMesh) return; o.castShadow=true; o.frustumCulled=false;
    const i=parser.associations.get(o.material)?.materials;
    const tex=parser.json.materials?.[i]?.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseTexture;
    if(!tex) return;
    const mat=o.material; mat.metalness=0; mat.roughness=.75;
    parser.getDependency('texture',tex.index).then(t=>{ t.colorSpace=THREE.SRGBColorSpace; mat.map=t; mat.color.set(0xffffff); mat.needsUpdate=true; });
  });
  body.add(gltf.scene); rig=bindRig(gltf.scene,body,HERO.height,n=>HERO.bones[n]??n);
  makeFist(gltf.scene,'L',.22); makeFist(gltf.scene,'R'); // 左手放松，右手握刀
  const find=n=>byName(gltf.scene,n);
  fingers={ palm:['R_Middle_a','R_Middle_c','R_Middle_b','R_Thumb_b'].map(find).filter(Boolean) };
  task.done();
}, e=>e.total&&task.progress(e.loaded/e.total), ()=>task.done());

const moveHeading=()=>{ // 由摇杆算朝向，不受贴墙滑动的抖动影响
  const x=Math.sin(player.stick), z=Math.cos(player.stick), s=Math.sin(player.yaw), c=Math.cos(player.yaw);
  return Math.atan2(x*c+z*s, z*c-x*s);
};
const at=o=>o.getWorldPosition(new THREE.Vector3());
function holdSword(){ // 手腕保持原样，只把刀柄放进拳心
  root.updateWorldMatrix(true,true);
  const want=new THREE.Vector3(...cur.sw).normalize().applyQuaternion(root.quaternion);
  sword.position.set(0,0,0); fingers.palm.forEach(b=>sword.position.add(at(b))); sword.position.divideScalar(fingers.palm.length);
  sword.lookAt(sword.position.clone().sub(want)); // 刀身角度以动画为准，手去握刀
}
const ghosts=[], white=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false});
export function spawnGhost(pos){ // 极限闪避留下的半透明残影
  const g=clone(root); const mat=white.clone(); g.traverse(o=>{ if(o.isMesh){ o.material=mat; o.castShadow=false; } });
  for(let i=0;i<3;i++) setTimeout(()=>goldRing(pos,2.2+i*.8,0xffffff),i*160); // 墨滴般的三层波纹
  g.visible=true; g.position.set(pos.x,0,pos.z); if(!view.third) g.rotation.y=player.yaw+Math.PI;
  scene.add(g); ghosts.push({ g, mat, life:1.5 });
}
export const activeBlade=()=>view.third?sword:bladeGroups[0];
export const hideHero=()=>{ root.visible=sword.visible=false; };
export function updateHero(dt, armed, enemy){
  root.visible=view.third; sword.visible=view.third&&armed;
  for(let i=ghosts.length-1;i>=0;i--) if((ghosts[i].mat.opacity=.35*(ghosts[i].life-=dt)/1.5)<=0){ scene.remove(ghosts[i].g); ghosts.splice(i,1); }
  const raw=Math.min(12,Math.hypot(player.pos.x-prev.x,player.pos.z-prev.z)/Math.max(dt,.001)); prev.copy(player.pos);
  spd+=(raw-spd)*(1-Math.exp(-dt*12)); const speed=spd; // 平滑速度，避免走跑来回跳
  const air=player.y>0;
  if(wasAir&&!air) land=1; wasAir=air;
  if(player.hp<lastHp) flinch=.22; lastHp=player.hp;
  land=Math.max(0,land-dt*4); flinch-=dt; time+=dt;
  if(!view.third) return;
  phase+=dt*Math.min(13,speed*2.1); // 步频随速度，减少滑步
  const pose=heroPose({ dead:player.hp<=0, plunge:player.plunge, guard:player.guarding, parry:player.parry, iai:player.iai, swing:player.swing, combo:Math.max(0,player.combo),
    hurt:flinch, dash:player.dodge>0, air, vy:player.vy, land, speed, phase, time });
  blend(cur,pose,1-Math.exp(-dt*(player.parry>0?45:player.swing<1?38:14)));
  const h=Math.min(dt,.033);
  for(const [n,v] of [['lean','vl'],['twist','vt']]){ torso[v]+=((cur[n]-torso[n])*170-torso[v]*18)*h; torso[n]+=torso[v]*h; }
  const moving=Math.min(1,speed/3), action=player.swing<1;
  rig?.apply({ ...cur, lean:action?torso.lean:cur.lean, twist:action?torso.twist*1.15:cur.twist*.35,
    hip:action?-torso.twist*.3:Math.sin(phase)*.04*moving, sway:Math.sin(time*1.3)*.02*(1-moving) });
  // 朝向：攻击面向敌人或镜头前方，移动面向移动方向，静止保持
  const ex=enemy.pos.x-player.pos.x, ez=enemy.pos.z-player.pos.z;
  const target=player.swing<1 ? (enemy.hp>0&&Math.hypot(ex,ez)<6?Math.atan2(ex,ez):heading) : player.guarding&&enemy.hp>0&&Math.hypot(ex,ez)<6?Math.atan2(ex,ez):player.moving?moveHeading():heading;
  const diff=Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
  heading+=THREE.MathUtils.clamp(diff*(1-Math.exp(-dt*12)),-dt*11,dt*11); root.position.set(player.pos.x,player.y,player.pos.z); root.rotation.set(0,heading+(player.spin>0?player.spin/.34*Math.PI*2:0),0); view.heading=heading;
  body.rotation.set(-player.fall*player.fall*Math.PI/2,0,0);
  if(fingers) holdSword();
  sheath.position.y=.96-cur.crouch*HERO.height; // 刀鞘随胯部下蹲
  if(player.iai>0){ // 蓄力与居合：刀在鞘里，只拔出一小截
    root.updateWorldMatrix(true,true);
    sheath.getWorldQuaternion(sword.quaternion); sheath.getWorldPosition(sword.position);
    sword.position.addScaledVector(new THREE.Vector3(0,0,1).applyQuaternion(sword.quaternion),GUARD_Z+.07);
  }
}
