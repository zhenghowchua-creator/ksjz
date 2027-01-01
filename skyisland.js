// 空岛氛围：渐变夜空、岩石底座、漂浮碎岩、脚下云海。刻意留白
import * as THREE from 'three';
import { scene, ISLAND_R } from './world.js';
const rocks=[]; let time=0;
export function updateSky(dt){ time+=dt; rocks.forEach(([m,y],i)=>m.position.y=y+Math.sin(time*.4+i)*.8); }
function canvasTex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d')); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; }
const sky=canvasTex(8,512,g=>{ const s=g.createLinearGradient(0,0,0,512);
  [[0,'#070d1f'],[.38,'#1b3156'],[.5,'#6b7fa6'],[.6,'#2a3c60'],[1,'#0b1226']].forEach(([p,c])=>s.addColorStop(p,c)); g.fillStyle=s; g.fillRect(0,0,8,512); });
sky.mapping=THREE.EquirectangularReflectionMapping; scene.background=sky; // 作为天球，不随镜头移动
scene.fog.color.set(0x2c4066); scene.fog.density=.008;
const rock=new THREE.MeshStandardMaterial({color:0x5b5348,roughness:1,flatShading:true});
function rough(geo,amount){ const p=geo.attributes.position, v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); const n=1+amount*Math.sin(v.x*1.7+v.z*2.3)*Math.cos(v.y*1.9+v.x*.6); p.setXYZ(i,v.x*n,v.y,v.z*n); }
  geo.computeVertexNormals(); return geo;
}
const base=new THREE.Mesh(rough(new THREE.ConeGeometry(ISLAND_R-3,30,40,8,true).rotateX(Math.PI),.18),rock);
base.position.y=-19; scene.add(base);
const stone=rough(new THREE.IcosahedronGeometry(1,1),.35);
for(let i=0;i<12;i++){
  const m=new THREE.Mesh(stone,rock), a=i/12*6.283+Math.random()*.4, r=ISLAND_R+10+Math.random()*45, y=-14+Math.random()*20, s=1+Math.random()*3.5;
  m.position.set(Math.cos(a)*r,y,Math.sin(a)*r); m.scale.set(s,s*.7,s); scene.add(m);
  rocks.push([m,y]);
}
const puff=canvasTex(128,128,g=>{ const r=g.createRadialGradient(64,64,0,64,64,64); r.addColorStop(0,'#ffffffcc'); r.addColorStop(1,'#ffffff00'); g.fillStyle=r; g.fillRect(0,0,128,128); });
const mist=new THREE.SpriteMaterial({map:puff,color:0x8fa3c8,transparent:true,opacity:.28,depthWrite:false,fog:false});
for(let i=0;i<90;i++){
  const c=new THREE.Sprite(mist), a=Math.random()*6.283, r=10+Math.random()*150, s=30+Math.random()*45;
  c.position.set(Math.cos(a)*r,-34-Math.random()*8,Math.sin(a)*r); c.scale.set(s,s*.35,1); scene.add(c);
}
