// 泛光、拖尾、火花、碎石
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { scene, camera, renderer } from './world.js';

const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.55,.4,.88));
composer.addPass(new OutputPass());
addEventListener('resize',()=>composer.setSize(innerWidth,innerHeight));
let bloom=true;
export const toggleBloom=()=>bloom=!bloom;
export const render=()=>bloom?composer.render():renderer.render(scene,camera);

function canvasTex(draw){
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); g.translate(128,128); draw(g);
  return new THREE.CanvasTexture(c);
}
const soft=canvasTex(g=>{ const r=g.createRadialGradient(0,0,0,0,0,128); r.addColorStop(0,'#fff'); r.addColorStop(.35,'#fff9'); r.addColorStop(1,'#fff0'); g.fillStyle=r; g.fillRect(-128,-128,256,256); });
const swirl=canvasTex(g=>{ g.strokeStyle='#fff'; g.lineCap='round'; // 断开的层叠气弧，不是整圆
  for(let i=0;i<14;i++){ const a=Math.random()*6.28; g.lineWidth=1+Math.random()*4; g.beginPath(); g.arc(0,0,45+Math.random()*75,a,a+.5+Math.random()); g.stroke(); } });
const cracks=canvasTex(g=>{ g.strokeStyle='#fff';
  for(let i=0;i<13;i++){ let a=i*.483, x=0, y=0;
    for(let k=1;k<7;k++){ g.lineWidth=(7-k)*.8; g.beginPath(); g.moveTo(x,y); a+=(Math.random()-.5)*.9; x+=Math.cos(a)*20; y+=Math.sin(a)*20; g.lineTo(x,y); g.stroke(); } } });
const glowMat=(map,color)=>({ map, color, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide });
export function fistCore(){ const s=new THREE.Sprite(new THREE.SpriteMaterial(glowMat(soft,0x1f5f80))); s.visible=false; scene.add(s); return s; }
function particles(size,blending,opacity=1){
  const N=600, pos=new Float32Array(N*3).fill(-99), col=new Float32Array(N*3), list=[];
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({size,vertexColors:true,blending,depthWrite:false,transparent:true,opacity,map:soft}));
  pts.frustumCulled=false; scene.add(pts); let next=0;
  return {
    spawn(at,color,count,speed,up,gravity){
      const c=new THREE.Color(color);
      for(let n=0;n<count;n++){
        const i=next++%N, a=Math.random()*6.28, s=speed*Math.random();
        pos.set([at.x,at.y,at.z],i*3); col.set([c.r,c.g,c.b],i*3);
        list[i]={v:[Math.cos(a)*s,up*Math.random(),Math.sin(a)*s],life:.3+Math.random()*.6,g:gravity};
      }
    },
    update(dt){
      list.forEach((q,i)=>{
        if(!q) return;
        q.v[1]-=q.g*dt; for(let k=0;k<3;k++) pos[i*3+k]+=q.v[k]*dt;
        if((q.life-=dt)<=0){ pos[i*3+1]=-99; list[i]=null; }
      });
      geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true;
    },
  };
}
const glow=particles(.05,THREE.AdditiveBlending), rubble=particles(.08,THREE.NormalBlending), mist=particles(.8,THREE.NormalBlending,.28);
export const sparks=(at,color=0xbdefff,n=30)=>glow.spawn(at,color,n,5,4,9);
export const crystals=at=>glow.spawn(at,0x8fe4ff,2,1.5,3,-.5);
export const debris=at=>{ rubble.spawn(at,0x8a7a66,40,6,6,14); rubble.spawn(at,0xb9a58a,30,3,1.5,1); };

export function trail(color){
  const N=10, pos=new Float32Array(N*6), col=new Float32Array(N*6), idx=[];
  for(let i=0;i<N-1;i++){ const a=i*2; idx.push(a,a+1,a+2,a+1,a+3,a+2); }
  const geo=new THREE.BufferGeometry().setIndex(idx);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  m.frustumCulled=false; scene.add(m);
  const c=new THREE.Color(color), power=new Array(N).fill(0);
  return (base,tip,p)=>{
    if(Math.hypot(tip.x-pos[3],tip.y-pos[4],tip.z-pos[5])>1){ // 位置突变时清空拖尾，避免拉出大色块
      for(let i=0;i<N;i++) pos.set([base.x,base.y,base.z,tip.x,tip.y,tip.z],i*6); power.fill(0); }
    pos.copyWithin(6,0,(N-1)*6); power.pop(); power.unshift(p);
    pos.set([base.x,base.y,base.z,tip.x,tip.y,tip.z]);
    power.forEach((v,i)=>{ const k=v*(1-i/N)*1.6; col.set([c.r*k*.3,c.g*k*.3,c.b*k*.3,c.r*k,c.g*k,c.b*k],i*6); });
    geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true;
  };
}
const shocks=[], plane=new THREE.PlaneGeometry(2,2), flat=plane.clone().rotateX(-Math.PI/2);
function shock(geo,map,color,at,life,from,to){
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial(glowMat(map,color)));
  m.position.copy(at); scene.add(m); shocks.push({m,life,from,to,t:0}); return m;
}
export function flash(at,size=1){ shock(plane,soft,0x3a6a80,at,.1,size*.3,size*.7).lookAt(camera.position); }
export function airShock(at,toward,color){ // 闪光 + 两层错开的气弧
  flash(at,.9);
  for(const [k,life] of [[1,.22],[1.5,.32]]){ const m=shock(plane,swirl,color,at,life,.15,k*.8); m.lookAt(toward.x,at.y,toward.z); m.rotateZ(Math.random()*6); }
}
export function crack(at,size){ shock(flat,cracks,0x4fc3ff,new THREE.Vector3(at.x,.06,at.z),.7,size*.7,size); }
export const smoke=at=>mist.spawn(at,0xdfe6ee,5,2.6,1,-.2);
export const flame=at=>{ glow.spawn(at,0xff2a0a,2,.3,1,-1.5); glow.spawn(at,0xff7a1a,1,.2,.8,-1); };
export function updateVfx(dt){
  glow.update(dt); rubble.update(dt); mist.update(dt);
  for(let i=shocks.length-1;i>=0;i--){
    const s=shocks[i]; s.t+=dt/s.life; s.m.scale.setScalar(s.from+(s.to-s.from)*Math.min(1,s.t)); s.m.material.opacity=1-s.t*s.t;
    if(s.t>=1){ scene.remove(s.m); s.m.material.dispose(); shocks.splice(i,1); }
  }
}
export function gust(at,color){ glow.spawn({x:at.x,y:.15,z:at.z},color,14,3,1,1); }
export function windWave(from,fx,fz,length,target){ // 拳风：一串向前扩散的气环
  for(let r=1.2;r<=length;r+=1.3){
    const p=new THREE.Vector3(from.x+fx*r,1.25,from.z+fz*r);
    airShock(p,target,0xdff6ff); glow.spawn(p,0xbdefff,8,2.5,1.5,0);
  }
}
const flameTex=canvasTex(g=>{ // 火舌
  const fill=g.createLinearGradient(0,128,0,-128); fill.addColorStop(0,'#fff'); fill.addColorStop(.5,'#fffa'); fill.addColorStop(1,'#fff0');
  g.fillStyle=fill; g.beginPath(); g.moveTo(-128,128);
  for(let x=-128;x<128;x+=32) g.quadraticCurveTo(x+4,0,x+20,-50-Math.random()*75), g.quadraticCurveTo(x+22,20,x+32,50);
  g.lineTo(128,128); g.fill();
});
const wall=new THREE.CylinderGeometry(1,1,.3,48,1,true).translate(0,.15,0);
export function flameWave(at,radius,violet){ // 三层火浪由中心向外扩散
  const p=new THREE.Vector3(at.x,.05,at.z);
  (violet?[[0x8a1fff,.55,1],[0xc06aff,.7,.82],[0x4b00a0,.85,1.1]]:[[0xff2a08,.55,1],[0xff6a10,.7,.82],[0xb01000,.85,1.1]]).forEach(([color,life,k])=>shock(wall,flameTex,color,p,life,.2,radius*k));
  for(let i=0;i<70;i++){
    const a=i/70*6.283, r=radius*(.3+Math.random()*.7);
    glow.spawn({x:at.x+Math.cos(a)*r,y:.15,z:at.z+Math.sin(a)*r},violet?0x9b30ff:i%2?0xff3a0a:0xff8a20,3,1,2.5,-1);
  }
}
const fires=[], EDGE=[[18,8],[0,7.8],[-15,8.1],[-30,9],[-43,9.7]]; // 太刀刀身中线 [z,y]
export function bladeFire(group){ // 沿刀身弧线贴火焰
  for(let i=0;i<11;i++){
    const t=i/10*(EDGE.length-1), n=Math.min(EDGE.length-2,Math.floor(t)), k=t-n;
    const z=EDGE[n][0]+(EDGE[n+1][0]-EDGE[n][0])*k, y=EDGE[n][1]+(EDGE[n+1][1]-EDGE[n][1])*k;
    const s=new THREE.Sprite(new THREE.SpriteMaterial({...glowMat(soft,i%2?0xff2a05:0xff6a12),opacity:.55}));
    s.position.set(0,(y-8.6)/90,(z-33.5)/90); s.userData.y=s.position.y; group.add(s); fires.push(s);
  }
}
export const flickerBlades=(on,tint)=>fires.forEach(s=>{ s.visible=on; s.userData.c??=s.material.color.getHex(); s.material.color.set(tint??s.userData.c); s.scale.set(.07+Math.random()*.04,.11+Math.random()*.09,1); s.position.y=s.userData.y+Math.random()*.012; });
export const aura=at=>glow.spawn(at,0x9b30ff,2,.4,2,-1);
export function slash(from,to,bend,color=0xffffff,width=.07,hold=0){ // 矩形混合闪电形剑气，hold 秒后淡出
  const d=to.clone().sub(from), side=new THREE.Vector3(-d.z,0,d.x).normalize(), N=9;
  const g=new THREE.Group(), mat=new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  let a=from.clone();
  for(let i=1;i<=N;i++){
    const k=i/N, b=from.clone().addScaledVector(d,k).addScaledVector(side,bend*Math.sin(k*Math.PI)+(i<N?(i%2?1:-1)*Math.random()*.3:0));
    b.y+=i<N?(Math.random()-.5)*.5:0;
    const m=new THREE.Mesh(new THREE.BoxGeometry(.02,width*Math.sin((k-.5/N)*Math.PI)+.02,a.distanceTo(b)),mat);
    m.position.copy(a).lerp(b,.5); m.lookAt(b); g.add(m); a=b;
  }
  scene.add(g); const start=performance.now();
  const fade=()=>{ mat.opacity=Math.min(1,1-((performance.now()-start)/1000-hold)/.35);
    if(mat.opacity>0) requestAnimationFrame(fade); else { scene.remove(g); g.children.forEach(m=>m.geometry.dispose()); mat.dispose(); } };
  fade();
}
export function crossFlash(at){ // 细十字白光
  for(const [w,h] of [[.55,.008],[.008,.55]]){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({color:0xffffff,blending:THREE.AdditiveBlending,depthTest:false,transparent:true}));
    s.position.copy(at); s.scale.set(w,h,1); scene.add(s); setTimeout(()=>{ scene.remove(s); s.material.dispose(); },220);
  }
}
export function fracture(center,size,color,hold){ // 直接劈在目标身上的硬质折线剑气，带大角度分叉
  const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion), up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
  const g=new THREE.Group(), mat=new THREE.MeshBasicMaterial({color,transparent:true,depthTest:false});
  const at=(x,y)=>center.clone().addScaledVector(right,x).addScaledVector(up,y);
  const seg=(a,b,w)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,w,a.distanceTo(b)),mat); m.position.copy(a).lerp(b,.5); m.lookAt(b); g.add(m); };
  const angle=Math.random()*6.28, c=Math.cos(angle), s=Math.sin(angle), rnd=()=>Math.random()-.5;
  let prev=null;
  for(let i=0;i<=6;i++){
    const u=(i/6-.5)*size*1.8, v=i%6?(i%2?1:-1)*(.15+Math.random()*.3)*size*.6:0, x=u*c-v*s, y=u*s+v*c, p=at(x,y);
    if(prev) seg(prev,p,.022);
    if(i>0&&i<6&&i%2){ const a=angle+(rnd()>0?1:-1)*(.9+Math.random()*.7), l=size*(.35+Math.random()*.4);
      const q=at(x+Math.cos(a)*l*.5+rnd()*.3,y+Math.sin(a)*l*.5+rnd()*.3); seg(p,q,.013); seg(q,at(x+Math.cos(a)*l,y+Math.sin(a)*l),.007); }
    prev=p;
  }
  scene.add(g); const start=performance.now();
  const fade=()=>{ mat.opacity=Math.min(1,1-((performance.now()-start)/1000-hold)/.25);
    if(mat.opacity>0) requestAnimationFrame(fade); else { scene.remove(g); g.children.forEach(m=>m.geometry.dispose()); mat.dispose(); } };
  fade();
}
