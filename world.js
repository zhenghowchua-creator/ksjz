import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ASSET } from './config.js';

import { addCircle } from './collision.js';
import { track } from './loading.js';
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
export const ISLAND_R = 26;
export const island=mesh(new THREE.CylinderGeometry(ISLAND_R+.4,ISLAND_R-3,4,96), 0xffffff, 0,-2,0, floor);
// 庭院石柱
export const pillars=[];
for(let i=0;i<11;i++){ // 石柱随机立在岛缘
  const a=(i+Math.random()*.7)/11*Math.PI*2, r=ISLAND_R-1.6-Math.random()*1.5;
  if(Math.sin(a)<-.85) continue; // 给雕像留位置
  pillars.push(mesh(new THREE.CylinderGeometry(.45,.55,4,12), 0xffffff, Math.cos(a)*r,2,Math.sin(a)*r, wall));
}
// 断裂的岛缘：只向外参差，保证可走范围始终在地面上
const jag=Array.from({length:96},(_,i)=>1+Math.random()*.08+(i%7===0?Math.random()*.12:0));
const rim=island.geometry.attributes.position;
for(let i=0;i<rim.count;i++){
  const x=rim.getX(i), z=rim.getZ(i); if(Math.hypot(x,z)<1) continue;
  const k=jag[(Math.round(Math.atan2(x,z)/(Math.PI*2)*96)+96)%96]; rim.setX(i,x*k); rim.setZ(i,z*k);
}
island.geometry.computeVertexNormals();
// 地面按世界坐标平铺（16 米一张），岛缘变形不会拉伸贴图；侧面单独用岩石材质
const pos=island.geometry.attributes.position, uv=island.geometry.attributes.uv;
for(let i=0;i<pos.count;i++) uv.setXY(i,pos.getX(i)/8,pos.getZ(i)/8);
const cliff=new THREE.MeshStandardMaterial({color:0x5b5348,roughness:1});
floor.repeat.set(4,4);
island.material=[cliff,island.material,cliff];
const crackMat=new THREE.MeshBasicMaterial({color:0x0a0806});
for(let i=0;i<16;i++){ // 从边缘向内的裂缝
  let a=Math.random()*Math.PI*2, r=ISLAND_R+.6;
  for(let s=0;s<5;s++){
    const a2=a+(Math.random()-.5)*.09, r2=r-.5-Math.random()*.6;
    const x=Math.cos(a)*r, z=Math.sin(a)*r, dx=Math.cos(a2)*r2-x, dz=Math.sin(a2)*r2-z;
    const line=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx,dz),.02,.16-s*.028),crackMat);
    line.position.set(x+dx/2,.01,z+dz/2); line.rotation.y=-Math.atan2(dz,dx); scene.add(line); a=a2; r=r2;
  }
}
// 粉尘
const dustPos=new Float32Array(900); for(let i=0;i<900;i++) dustPos[i]=(Math.random()-.5)*(i%3===1?8:50)+(i%3===1?4:0);
const dust=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(dustPos,3)),
  new THREE.PointsMaterial({ color:0xc9c4dd, size:.03, transparent:true, opacity:.25 }));
scene.add(dust);
export function updateWorld(dt){ dust.rotation.y+=dt*.02; }

export function loadModel(file, size, onLoad, onError){
  const task=track(file==='akaza.glb'?4:1);
  new GLTFLoader().load(file.startsWith('http')?file:ASSET(file), ({scene:model, animations})=>{
    const box=new THREE.Box3().setFromObject(model), dim=box.getSize(new THREE.Vector3());
    model.scale.setScalar(size/Math.max(dim.x,dim.y,dim.z));
    box.setFromObject(model); const c=box.getCenter(new THREE.Vector3());
    model.position.set(-c.x,-box.min.y,-c.z);
    model.traverse(o=>{ if(o.isMesh) o.castShadow=o.receiveShadow=true; });
    onLoad(model, animations); task.done();
  }, e=>e.total&&task.progress(e.loaded/e.total), ()=>{ task.done(); console.warn('模型加载失败：'+file); onError?.(); });
}
pillars.forEach(p=>addCircle(p.position.x,p.position.z,.8));
