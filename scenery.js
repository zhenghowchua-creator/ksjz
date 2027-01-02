// 外部场景模型：石柱替换、石地板烘焙成贴图
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { addCircle } from './collision.js';
import { scene, renderer, island, pillars, loadModel, ISLAND_R } from './world.js';
import { track } from './loading.js';
const BASE='https://huggingface.co/datasets/autbli/ksjz/resolve/main/';
function load(file,use){
  const task=track(2);
  new GLTFLoader().load(BASE+file, g=>{ use(g.scene); task.done(); },
    e=>e.total&&task.progress(e.loaded/e.total), ()=>{ console.warn('加载失败',file); task.done(); });
}
load('ancient_pillars.glb',model=>{
  model.updateMatrixWorld(true);
  const kinds=[];
  model.traverse(o=>{
    if(!o.isMesh) return;
    const geo=o.geometry.clone().applyMatrix4(o.matrixWorld); geo.computeBoundingBox();
    const b=geo.boundingBox, c=b.getCenter(new THREE.Vector3());
    geo.translate(-c.x,-b.min.y,-c.z); kinds.push([geo,o.material]);
  });
  pillars.forEach((old,i)=>{
    const [geo,mat]=kinds[i%kinds.length], m=new THREE.Mesh(geo,mat);
    m.position.set(old.position.x,0,old.position.z); m.scale.setScalar(.8); m.rotation.y=i*1.7;
    m.castShadow=m.receiveShadow=true; scene.add(m); scene.remove(old);
  });
});
// 石地板模型有 20 万面，铺满全岛手机带不动：俯拍一次做成可平铺贴图
load('stoneground.glb',model=>{
  const stage=new THREE.Scene(), sun=new THREE.DirectionalLight(0xfff0dd,2);
  sun.position.set(-3,6,2); stage.add(model, sun, new THREE.AmbientLight(0xffffff,1.2));
  const c=new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3()), half=8;
  const cam=new THREE.OrthographicCamera(-half,half,half,-half,.1,50);
  cam.position.set(c.x,10,c.z); cam.up.set(0,0,-1); cam.lookAt(c.x,0,c.z);
  const rt=new THREE.WebGLRenderTarget(1024,1024,{ generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter });
  const tex=rt.texture; tex.colorSpace=THREE.SRGBColorSpace; tex.wrapS=tex.wrapT=THREE.MirroredRepeatWrapping;
  tex.repeat.set(1,1); tex.anisotropy=8;
  renderer.setRenderTarget(rt); renderer.render(stage,cam); renderer.setRenderTarget(null);
  const top=island.material[1]; top.map=tex; top.needsUpdate=true;
});
// 岛缘的雕像，正面朝向场地中心
const statue=new THREE.Group(); statue.position.set(0,0,-(ISLAND_R-2.6)); scene.add(statue);
loadModel('frank.glb',5,m=>statue.add(m));
addCircle(statue.position.x,statue.position.z,2.2);
