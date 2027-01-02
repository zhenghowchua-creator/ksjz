import { track } from './loading.js';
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
const BASE='https://huggingface.co/datasets/autbli/ksjz/resolve/main/';
function remoteFlake(file,fallback){ // 加载前与失败时用手绘雪花
  const tex=flakeTexture(fallback), img=new Image(), task=track();
  img.onerror=task.done; img.crossOrigin='anonymous';
  img.onload=()=>{
    const c=document.createElement('canvas'); c.width=c.height=1024; const g=c.getContext('2d'); g.drawImage(img,0,0,1024,1024);
    const data=g.getImageData(0,0,1024,1024), d=data.data;
    if(d[3]>250){ // 没有透明通道：按底色（黑或白）抠图
      const light=d[0]+d[1]+d[2]>600;
      for(let i=0;i<d.length;i+=4) d[i+3]=light?255-Math.min(d[i],d[i+1],d[i+2]):Math.max(d[i],d[i+1],d[i+2]);
      g.putImageData(data,0,0);
    }
    tex.dispose(); tex.image=c; tex.colorSpace=THREE.SRGBColorSpace; tex.needsUpdate=true; task.done();
  };
  img.src=BASE+file; return tex;
}
const tex=remoteFlake('bluesnow.png',[['#6fd8ff',0]]), redTex=remoteFlake('redsnow.png',[['#0a0000',12],['#ff1a1a',0]]), geo=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);
export function redFlake(){ // 架势专用红黑罗针
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:redTex,transparent:true,depthWrite:false}));
  m.visible=false; scene.add(m); return m;
}
export function snowflake(color){
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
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
export function lightColumn(){ // 整体向上的光柱
  const c=document.createElement('canvas'); c.width=4; c.height=128; const g=c.getContext('2d');
  const fade=g.createLinearGradient(0,128,0,0); fade.addColorStop(0,'#ffff'); fade.addColorStop(1,'#fff0');
  g.fillStyle=fade; g.fillRect(0,0,4,128);
  const mat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,40,1,true).translate(0,.5,0),mat);
  m.visible=false; scene.add(m); return m;
}
const ringGeo=new THREE.RingGeometry(.975,1,96).rotateX(-Math.PI/2);
export function goldRing(pos,size,color=0xffd98a){
  const m=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.position.set(pos.x,.08,pos.z); scene.add(m); list.push({m,life:.45,size,t:0});
}
