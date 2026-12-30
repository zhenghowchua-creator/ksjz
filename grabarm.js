// 过场里的抓握手臂：加载时把手指弯一下，并摆成“指尖朝 -z、掌心朝下”
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene } from './world.js';
import { track } from './loading.js';
export const arm=new THREE.Group(); arm.visible=false; scene.add(arm);
const V=(...a)=>new THREE.Vector3(...a);
const W=V(.05,.42,-3.03), u=V(-.05,.61,.38).normalize();
const palm=V(0,-.47,.88); palm.addScaledVector(u,-palm.dot(u)).normalize();
const axis=V().crossVectors(u,palm), pivot=W.clone().addScaledVector(u,.2);
const z=u.clone().negate(), y=palm.clone().negate();
const toLocal=new THREE.Matrix4().makeBasis(V().crossVectors(y,z),y,z).transpose();
const task=track();
new GLTFLoader().load('arm.glb', ({scene:model})=>{
  model.updateMatrixWorld(true);
  const p=V();
  model.traverse(o=>{
    if(!o.isMesh) return;
    const src=o.geometry.attributes.position, f=new Float32Array(src.count*3);
    for(let i=0;i<src.count;i++){
      p.fromBufferAttribute(src,i).applyMatrix4(o.matrixWorld);
      const s=p.clone().sub(W).dot(u)-.2;
      if(s>0) p.sub(pivot).applyAxisAngle(axis,Math.min(1,s/.35)*1.7).add(pivot); // 弯指
      p.sub(W).applyMatrix4(toLocal).multiplyScalar(.4); f.set([p.x,p.y,p.z],i*3);
    }
    const g=o.geometry.clone(); g.setAttribute('position',new THREE.BufferAttribute(f,3)); g.deleteAttribute('tangent'); g.computeVertexNormals();
    arm.add(new THREE.Mesh(g,o.material));
  });
  task.done();
}, undefined, task.done);
