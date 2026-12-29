// 冰蓝雪花特效
import * as THREE from 'three';
import { scene } from './world.js';
function flakeTexture(strokes){
  const c=document.createElement('canvas'); c.width=c.height=512;
  const g=c.getContext('2d'); g.translate(256,256); g.lineCap='round';
  const line=(a,b,x,y,w)=>{ g.lineWidth=w; g.beginPath(); g.moveTo(a,b); g.lineTo(x,y); g.stroke(); };
  for(const [color,extra] of strokes){
    g.strokeStyle=g.shadowColor=color; g.shadowBlur=12;
    for(let i=0;i<6;i++){
      line(0,0,0,-235,10+extra);
      for(const [y,n] of [[-80,45],[-140,60],[-195,35]]) for(const s of [-1,1]) line(0,y,s*n*.75,y-n*.65,6+extra);
      g.rotate(Math.PI/3);
    }
  }
  return new THREE.CanvasTexture(c);
}
const tex=flakeTexture([['#fff',0]]), geo=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);
export function redFlake(){ // 架势专用红黑罗针
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:flakeTexture([['#0a0000',12],['#ff1a1a',0]]),transparent:true,depthWrite:false}));
  m.visible=false; scene.add(m); return m;
}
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
export function marker(pos,r){ // 范围预警
  const m=new THREE.Mesh(new THREE.CircleGeometry(r,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xff3b30,transparent:true,opacity:.28,depthWrite:false}));
  m.position.set(pos.x,.07,pos.z); scene.add(m); return m;
}
export function lightCurtain(){ // 沿雪花六条臂向上的光幕
  const c=document.createElement('canvas'); c.width=4; c.height=128; const g=c.getContext('2d');
  const fade=g.createLinearGradient(0,128,0,0); fade.addColorStop(0,'#ffff'); fade.addColorStop(1,'#fff0');
  g.fillStyle=fade; g.fillRect(0,0,4,128);
  const mat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const plane=new THREE.PlaneGeometry(.92,.3).translate(.46,.15,0), group=new THREE.Group();
  for(let i=0;i<6;i++){ const m=new THREE.Mesh(plane,mat); m.rotation.y=i*Math.PI/3+Math.PI/2; group.add(m); }
  group.visible=false; scene.add(group); group.material=mat; return group;
}
