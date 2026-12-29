// 加载教堂模型并在屏幕上给出诊断（点一下关闭）
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { scene, churchPlaceholder } from './world.js';
import { buildWalls } from './collision.js';
import { CHURCH_MODEL } from './config.js';

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(
  new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/'));
const lines=[];
export const church={ book:CHURCH_MODEL.book };
function report(){
  const el=Object.assign(document.createElement('pre'),{id:'report',textContent:'教堂模型诊断\n'+lines.join('\n')});
  el.onclick=()=>el.remove(); document.body.append(el);
}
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
  lines.push(church.book?`书本坐标 x=${church.book.x.toFixed(1)} z=${church.book.z.toFixed(1)}`:'未识别到书本，需要手动填坐标');
  scene.add(group); scene.remove(...churchPlaceholder); buildWalls([group]);
  lines.push(`原始尺寸 ${size.toArray().map(v=>v.toFixed(1)).join(' × ')}，缩放 ${k.toFixed(3)}，网格 ${meshes} 个`);
}
async function load(){
  for(const url of CHURCH_MODEL.urls){
    const name=url.startsWith('http')?'网络地址':'仓库文件';
    try{
      const res=await fetch(url);
      if(!res.ok) throw new Error('HTTP '+res.status);
      const data=await res.arrayBuffer();
      lines.push(`${name}：HTTP ${res.status}，${(data.byteLength/1048576).toFixed(1)} MB`);
      place(await loader.parseAsync(data,'').then(g=>g.scene));
      lines.push('加载成功'); break;
    }catch(e){
      lines.push(`${name}失败：${e.message}${e instanceof TypeError&&url.startsWith('http')?'（多半是跨域拦截，读不到状态码）':''}`);
    }
  }
  report();
}
load();
