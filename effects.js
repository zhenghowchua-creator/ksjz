// 把特效挂到猗窝座四肢和玩家双刀上
import * as THREE from 'three';
import { boss, limbs } from './boss.js';
import { bladeGroups, player } from './player.js';
import { activeBlade } from './hero.js';
import { trail, bladeFire, flickerBlades, crystals, updateVfx, fistCore, sparks, smoke, aura } from './vfx.js';

const boneTrails=[0,1,2,3].map(()=>({ draw:trail(0x3fa9ff), prev:new THREE.Vector3() }));
const plainTrail=trail(0x9fb4c8), purpleTrail=trail(0x9b30ff);
bladeGroups.forEach(bladeFire);
const cores=[fistCore(),fistCore()];
const a=new THREE.Vector3(), b=new THREE.Vector3();
export function updateEffects(dt){
  limbs().forEach(([base,tip],i)=>{
    const t=boneTrails[i]; base.getWorldPosition(a); tip.getWorldPosition(b);
    const speed=b.distanceTo(t.prev)/Math.max(dt,.001); t.prev.copy(b);
    const power=boss.hp>0 && speed>4 && speed<60 ? Math.min(1,(speed-4)/8):0; // 只有快速挥动才出残影
    t.draw(a,b,power);
    if(i<2){ // 拳劲核心与能量碎屑
      const core=cores[i]; core.visible=boss.hp>0 && (power>0 || boss.state==='windup');
      core.position.copy(b); core.scale.setScalar(.2+power*.2+Math.random()*.04);
      if(power>.5) sparks(b,0x6fd8ff,2);
    }
  });
  const g=activeBlade(); // 只有紫炎期间刀才起火
  g.updateWorldMatrix(true,false);
  g.localToWorld(a.set(0,0,-.35)); g.localToWorld(b.set(0,.02,-.85));
  const swinging=g.visible && player.swing>.25 && player.swing<.65;
  const violet=player.shien>0;
  plainTrail(a,b,swinging&&!violet?.25:0); purpleTrail(a,b,swinging&&violet?.9:0);
  if(violet && g.visible && (swinging || player.plunge)) aura(a.lerp(b,Math.random()));
  if(boss.stance) smoke(a.set(boss.pos.x,.4,boss.pos.z));
  if(boss.state==='compass') crystals(a.set(boss.pos.x+(Math.random()-.5)*5,.1,boss.pos.z+(Math.random()-.5)*5));
  flickerBlades(player.shien>0, 0x8a1fff); updateVfx(dt);
}
