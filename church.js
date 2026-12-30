import { track } from './loading.js';
// 加载教堂模型
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { scene, churchPlaceholder } from './world.js';
import { buildWalls } from './collision.js';
import { CHURCH_MODEL } from './config.js';

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(
  new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/'));
export const church={ book:CHURCH_MODEL.book };
function place(model){
  model.rotation.y=CHURCH_MODEL.turn; model.updateMatrixWorld(true);
  let box=new THREE.Box3().setFromObject(model); const size=box.getSize(new THREE.Vector3());
  const k=Math.min(CHURCH_MODEL.width/size.x, CHURCH_MODEL.maxHeight/size.y);
  const group=new THREE.Group(); group.add(model); group.scale.setScalar(k);
  const c=box.getCenter(new THREE.Vector3());
  group.position.set(-c.x*k, -box.min.y*k, CHURCH_MODEL.front-box.max.z*k);
  let meshes=0;
  model.traverse(o=>{
    if(!o.isMesh) return; meshes++; o.castShadow=o.receiveShadow=true;
    for(const m of [o.material].flat()){ m.side=THREE.DoubleSide; if(m.metalness>.3) m.metalness=.3; } // 没有环境贴图时高金属度会发黑
  });
  group.updateMatrixWorld(true);
  group.traverse(o=>{ // 尝试按名称找到那本书
    if(church.book || !/book|tome|bible|grimoire|书/i.test(o.name+(o.material?.name??''))) return;
    const p=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); church.book={x:p.x,z:p.z};
  });
  scene.add(group); scene.remove(...churchPlaceholder); buildWalls([group]);
}
async function download(url,task){ // 边下载边报进度
  const res=await fetch(url);
  if(!res.ok) throw new Error('HTTP '+res.status);
  const total=+res.headers.get('content-length'), reader=res.body.getReader(), chunks=[];
  for(let got=0;;){
    const {done,value}=await reader.read(); if(done) break;
    chunks.push(value); got+=value.length; if(total) task.progress(got/total);
  }
  return new Blob(chunks).arrayBuffer();
}
async function load(){
  const task=track(5);
  for(const url of CHURCH_MODEL.urls){
    try{ place((await loader.parseAsync(await download(url,task),'')).scene); break; }
    catch(e){ console.warn('教堂模型加载失败',e); }
  }
  task.done();
}
load();
