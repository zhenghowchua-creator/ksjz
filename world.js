import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ASSET } from './config.js';

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x172a45);
scene.fog = new THREE.FogExp2(0x172a45, .012);
export const camera = new THREE.PerspectiveCamera(72, innerWidth/innerHeight, .05, 400);
export const renderer = new THREE.WebGLRenderer({ antialias:true });
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.prepend(renderer.domElement);
addEventListener('resize', ()=>{ camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight); });

const sun = new THREE.DirectionalLight(0xffd6a0, 2.6);
sun.position.set(-25,30,18); sun.castShadow = true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias = -.0004;
Object.assign(sun.shadow.camera, { left:-35, right:35, top:35, bottom:-35 });
scene.add(sun, new THREE.HemisphereLight(0x8fb8ff, 0x2a2018, 1.1), camera);

function stoneTexture(base){
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d');
  g.fillStyle='#222'; g.fillRect(0,0,256,256);
  for(let y=0;y<8;y++) for(let x=-1;x<4;x++){
    const l=base+Math.random()*16; g.fillStyle=`hsl(35,8%,${l}%)`; g.fillRect(x*64+(y%2)*32+1,y*32+1,62,30);
  }
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace; return t;
}
function mesh(geo, color, x,y,z, map){
  const m=new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, map, roughness:.85 }));
  m.position.set(x,y,z); m.castShadow=m.receiveShadow=true; scene.add(m); return m;
}
const floor=stoneTexture(38); floor.repeat.set(12,12);
const wall=stoneTexture(48); wall.repeat.set(3,3);
export const ISLAND_R = 28;
mesh(new THREE.CylinderGeometry(ISLAND_R+2,ISLAND_R-3,4,64), 0xffffff, 0,-2,0, floor);
mesh(new THREE.PlaneGeometry(600,600).rotateX(-Math.PI/2), 0x0d3550, 0,-2.5,0).material.roughness=.25;
// 大教堂
const firstChurchPart=scene.children.length;
export const CHURCH = new THREE.Box3(new THREE.Vector3(-9,0,-27), new THREE.Vector3(9,20,-15));
mesh(new THREE.BoxGeometry(12,11,11), 0xffffff, 0,5.5,-21, wall);
mesh(new THREE.ConeGeometry(9,6,4).rotateY(Math.PI/4), 0x26344d, 0,14,-21);
for(const x of [-7.5,7.5]){
  mesh(new THREE.BoxGeometry(3,15,3), 0xffffff, x,7.5,-16.5, wall);
  mesh(new THREE.ConeGeometry(2.4,6,8), 0x26344d, x,18,-16.5);
}
mesh(new THREE.BoxGeometry(3.4,5,.3), 0x3b2314, 0,2.5,-15.4);
mesh(new THREE.TorusGeometry(1.5,.18,8,40), 0xd9b45b, 0,8,-15.4);
const placeholder=scene.children.slice(firstChurchPart);
const CHURCH_URLS=['church1.glb','https://github.com/zhenghowchua-creator/ksjz/releases/download/v1.0/church1.glb'];
function loadChurch([url,...rest]){
  if(!url) return;
  loadModel(url,18,model=>{
    const box=new THREE.Box3().setFromObject(model), size=box.getSize(new THREE.Vector3());
    const church=new THREE.Group(); church.add(model); church.position.z=-15.4-size.z/2; scene.add(church);
    scene.remove(...placeholder); CHURCH.setFromObject(church);
  }, ()=>loadChurch(rest));
}
// 庭院石柱
for(let i=0;i<14;i++){
  const a=i/14*Math.PI*2; if(Math.sin(a)<-.7) continue;
  mesh(new THREE.CylinderGeometry(.45,.55,4,12), 0xffffff, Math.cos(a)*18,2,Math.sin(a)*18, wall);
}
// 粉尘
const dustPos=new Float32Array(900); for(let i=0;i<900;i++) dustPos[i]=(Math.random()-.5)*(i%3===1?8:50)+(i%3===1?4:0);
const dust=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(dustPos,3)),
  new THREE.PointsMaterial({ color:0xffe9c4, size:.04, transparent:true, opacity:.6 }));
scene.add(dust);
export function updateWorld(dt){ dust.rotation.y+=dt*.02; }

export function loadModel(file, size, onLoad, onError){
  new GLTFLoader().load(file.startsWith('http')?file:ASSET(file), ({scene:model, animations})=>{
    const box=new THREE.Box3().setFromObject(model), dim=box.getSize(new THREE.Vector3());
    model.scale.setScalar(size/Math.max(dim.x,dim.y,dim.z));
    box.setFromObject(model); const c=box.getCenter(new THREE.Vector3());
    model.position.set(-c.x,-box.min.y,-c.z);
    model.traverse(o=>{ if(o.isMesh) o.castShadow=o.receiveShadow=true; });
    onLoad(model, animations);
  }, undefined, ()=>{ console.warn('模型加载失败：'+file); onError?.(); });
}
loadChurch(CHURCH_URLS);
