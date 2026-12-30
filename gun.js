import * as THREE from 'three';
import { GUN } from './config.js';
import { scene, camera, loadModel } from './world.js';
import { sfx } from './audio.js';

const view=new THREE.Group(); view.position.set(.28,-.26,-.6); view.visible=false; camera.add(view);
const temp=new THREE.Mesh(new THREE.BoxGeometry(.07,.12,.34), new THREE.MeshStandardMaterial({color:0x8a7a52,metalness:.8,roughness:.3}));
view.add(temp);
loadModel('deserteagle.glb', .38, m=>{ view.remove(temp); m.rotation.y=GUN.modelTurn; view.add(m); });
const bullets=[], geo=new THREE.SphereGeometry(.05), mat=new THREE.MeshBasicMaterial({color:0xffd27a});
export const gun={ ammo:GUN.mag, cd:0, reload:0, kick:0 };

export function showGun(on){ view.visible=on; }
export function resetGun(){
  Object.assign(gun,{ammo:GUN.mag,cd:0,reload:0,kick:0});
  bullets.splice(0).forEach(b=>scene.remove(b.m));
}
export function fire(){
  if(gun.cd>0 || gun.reload>0) return;
  gun.cd=GUN.cooldown; gun.kick=1; gun.ammo--; sfx('deserteagle.mp3');
  const m=new THREE.Mesh(geo,mat), dir=camera.getWorldDirection(new THREE.Vector3());
  m.position.copy(camera.position).addScaledVector(dir,.6+(camera.userData.back??0)); m.position.y-=camera.userData.lift??0; scene.add(m);
  bullets.push({m,dir,life:1});
  if(!gun.ammo){ gun.reload=GUN.reload; sfx('reload.mp3'); }
  return true;
}
export function updateGun(dt, boss, onHit){
  gun.cd=Math.max(0,gun.cd-dt); gun.kick=Math.max(0,gun.kick-dt*6);
  if(gun.reload>0 && (gun.reload-=dt)<=0) gun.ammo=GUN.mag;
  view.rotation.x=gun.kick*.35-(gun.reload>0?.8:0);
  for(let i=bullets.length-1;i>=0;i--){
    const b=bullets[i]; b.life-=dt; let hit=false;
    // 分小步检测，避免高速子弹穿过 Boss
    for(let s=0;s<4&&!hit;s++){
      b.m.position.addScaledVector(b.dir,GUN.bulletSpeed*dt/4);
      const p=b.m.position;
      hit=boss.hp>0 && p.y>0 && p.y<2 && Math.hypot(p.x-boss.pos.x,p.z-boss.pos.z)<.6;
    }
    if(hit) onHit(GUN.damage);
    if(hit||b.life<=0){ scene.remove(b.m); bullets.splice(i,1); }
  }
}
