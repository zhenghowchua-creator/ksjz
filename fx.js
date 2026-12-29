// 冰蓝雪花特效
import * as THREE from 'three';
import { scene } from './world.js';
const c=document.createElement('canvas'); c.width=c.height=512;
const g=c.getContext('2d'); g.translate(256,256); g.strokeStyle='#fff'; g.shadowColor='#8fe4ff'; g.shadowBlur=14; g.lineCap='round';
const line=(a,b,x,y,w)=>{ g.lineWidth=w; g.beginPath(); g.moveTo(a,b); g.lineTo(x,y); g.stroke(); };
for(let i=0;i<6;i++){
  line(0,0,0,-235,10);
  for(const [y,n] of [[-80,45],[-140,60],[-195,35]]) for(const s of [-1,1]) line(0,y,s*n*.75,y-n*.65,6);
  g.rotate(Math.PI/3);
}
const tex=new THREE.CanvasTexture(c), geo=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);
export function snowflake(color){
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  scene.add(m); return m;
}
const list=[];
export function burst(pos,color,life,size){
  const m=snowflake(color); m.position.set(pos.x,.08,pos.z); list.push({m,life,size,t:0});
}
export function updateFx(dt){
  for(let i=list.length-1;i>=0;i--){
    const f=list[i]; f.t+=dt; const k=f.t/f.life;
    f.m.scale.setScalar(.4+f.size*k); f.m.rotation.y+=dt; f.m.material.opacity=1-k*k;
    if(k>=1){ scene.remove(f.m); f.m.material.dispose(); list.splice(i,1); }
  }
}
const ringGeo=new THREE.RingGeometry(.8,1,48).rotateX(-Math.PI/2);
export function ringBurst(pos,color,life,size){
  const m=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.position.set(pos.x,.08,pos.z); scene.add(m); list.push({m,life,size,t:0});
}
export function marker(pos,r){ // 范围预警
  const m=new THREE.Mesh(new THREE.CircleGeometry(r,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xff3b30,transparent:true,opacity:.28,depthWrite:false}));
  m.position.set(pos.x,.07,pos.z); scene.add(m); return m;
}
