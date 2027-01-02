// 太刀与刀鞘：原模型全长约 91，刀尖朝 -z
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { track } from './loading.js';
const S=1/90, GRIP=[-.2,8.6,33.5], MOUTH=[-.25,.34,30.5];
export const GUARD_Z=.11; // 护手到握柄中心的距离
const task=track();
const parts=new Promise(done=>new GLTFLoader().load('katana.glb', g=>{
  g.scene.updateMatrixWorld(true);
  const sword=[], saya=[];
  g.scene.traverse(o=>{
    if(!o.isMesh) return;
    const geo=o.geometry.clone().applyMatrix4(o.matrixWorld); geo.computeBoundingBox();
    (geo.boundingBox.max.y<5?saya:sword).push([geo,o.material]); // 刀鞘在模型里单独放在下方
  });
  done({ sword, saya }); task.done();
}, undefined, task.done));
function fill(group,list,[x,y,z]){
  for(const [geo,mat] of list){ const m=new THREE.Mesh(geo,mat); m.scale.setScalar(S); m.position.set(-x*S,-y*S,-z*S); m.castShadow=true; group.add(m); }
}
export function attachKatana(sword,sheath){ // sword 原点在握柄中心，sheath 原点在鞘口
  parts.then(p=>{ fill(sword,p.sword,GRIP); fill(sheath,p.saya,MOUTH); });
}
