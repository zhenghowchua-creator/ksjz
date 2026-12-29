// 把特效挂到猗窝座四肢和玩家双刀上
import * as THREE from 'three';
import { boss, limbs } from './boss.js';
import { bladeGroups, player } from './player.js';
import { trail, crystals, updateVfx } from './vfx.js';

const boneTrails=[0,1,2,3].map(()=>({ draw:trail(0x3fa9ff), prev:new THREE.Vector3() }));
const bladeTrails=[trail(0xffd9a0),trail(0xffd9a0)];
const a=new THREE.Vector3(), b=new THREE.Vector3();
export function updateEffects(dt){
  limbs().forEach(([base,tip],i)=>{
    const t=boneTrails[i]; base.getWorldPosition(a); tip.getWorldPosition(b);
    const speed=b.distanceTo(t.prev)/Math.max(dt,.001); t.prev.copy(b);
    t.draw(a,b,boss.hp>0 && speed>4 && speed<60 ? Math.min(1,(speed-4)/8):0); // 只有快速挥动才出残影
  });
  bladeGroups.forEach((g,i)=>{
    g.updateWorldMatrix(true,false);
    g.localToWorld(a.set(0,0,-.35)); g.localToWorld(b.set(0,0,-.85));
    bladeTrails[i](a,b,g.visible && player.swing>.2 && player.swing<.75 ? .5:0);
  });
  if(boss.state==='compass') crystals(a.set(boss.pos.x+(Math.random()-.5)*5,.1,boss.pos.z+(Math.random()-.5)*5));
  updateVfx(dt);
}
