// 按模型真实墙面生成 2D 占位格，空地可以走进去
import * as THREE from 'three';
const CELL=.25, walls=new Set(), last=new WeakMap();
const key=(i,j)=>i*4096+j;
export function buildWalls(objects){
  walls.clear();
  const a=new THREE.Vector3(), b=a.clone(), c=a.clone(), p=a.clone();
  for(const root of objects){
    root.updateWorldMatrix(true,true);
    root.traverse(o=>{
      if(!o.isMesh) return;
      const pos=o.geometry.attributes.position, index=o.geometry.index, count=index?index.count:pos.count;
      const matrices=o.isInstancedMesh ? Array.from({length:o.count},(_,i)=>{ const m=new THREE.Matrix4(); o.getMatrixAt(i,m); return m.premultiply(o.matrixWorld); }) : [o.matrixWorld];
      for(const matrix of matrices) for(let t=0;t<count;t+=3){
        [a,b,c].forEach((v,k)=>v.fromBufferAttribute(pos,index?index.getX(t+k):t+k).applyMatrix4(matrix));
        if(Math.min(a.y,b.y,c.y)>1.8 || Math.max(a.y,b.y,c.y)<.5) continue; // 只看身体高度
        const n=Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/(CELL*.7))||1;
        for(let i=0;i<=n;i++) for(let j=0;j<=n-i;j++){
          p.copy(a).multiplyScalar(1-(i+j)/n).addScaledVector(b,i/n).addScaledVector(c,j/n);
          if(p.y>.5 && p.y<1.8) walls.add(key(Math.round(p.x/CELL),Math.round(p.z/CELL)));
        }
      }
    });
  }
}
const circles=[]; // 圆柱障碍（石柱）
export const addCircle=(x,z,r)=>circles.push({x,z,r});
export const nearWall=(x,z,r)=>wallHits(x,z,r)>0;
function wallHits(x,z,r){
  let hits=0;
  for(let i=Math.round((x-r)/CELL);i<=Math.round((x+r)/CELL);i++)
    for(let j=Math.round((z-r)/CELL);j<=Math.round((z+r)/CELL);j++)
      if(walls.has(key(i,j)) && Math.hypot(i*CELL-x,j*CELL-z)<r) hits++;
  for(const c of circles){ const deep=r+c.r-Math.hypot(x-c.x,z-c.z); if(deep>0) hits+=Math.ceil(deep*100); }
  return hits;
}
export function visible(a,b,r=.45){ // 两点之间没有墙
  const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.3);
  for(let i=1;i<n;i++) if(nearWall(a.x+(b.x-a.x)*i/n, a.z+(b.z-a.z)*i/n, r)) return false;
  return true;
}
export function collide(p,r){ // 贴墙滑动，分小步避免冲刺穿墙
  const from=last.get(p)??last.set(p,p.clone()).get(p);
  const dx=p.x-from.x, dz=p.z-from.z, dist=Math.hypot(dx,dz), steps=dist<3?Math.ceil(dist/.15)||1:1;
  let x=from.x, z=from.z;
  const free=(nx,nz)=>{ const n=wallHits(nx,nz,r); return !n || n<wallHits(x,z,r); }; // 已贴墙时只允许远离
  for(let s=0;s<steps;s++){
    if(free(x+dx/steps,z)) x+=dx/steps;
    if(free(x,z+dz/steps)) z+=dz/steps;
  }
  p.x=x; p.z=z; from.copy(p);
}
