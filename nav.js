// Boss 绕墙寻路：1 米网格广度搜索
import { nearWall } from './collision.js';
import { ISLAND_R } from './world.js';
export function visible(a,b){
  const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.3);
  for(let i=1;i<n;i++) if(nearWall(a.x+(b.x-a.x)*i/n, a.z+(b.z-a.z)*i/n, .45)) return false;
  return true;
}
export function waypoint(from,to){ // 返回下一个该走向的点
  const id=(x,z)=>x+','+z, start=[Math.round(from.x),Math.round(from.z)];
  const prev=new Map([[id(...start),null]]), queue=[start];
  let best=start, bestD=Infinity;
  for(let h=0;h<queue.length && bestD>1;h++){
    const [x,z]=queue[h], d=Math.hypot(x-to.x,z-to.z);
    if(d<bestD){ bestD=d; best=queue[h]; }
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx, nz=z+dz, k=id(nx,nz);
      if(prev.has(k) || Math.hypot(nx,nz)>ISLAND_R || nearWall(nx,nz,.6)) continue;
      prev.set(k,queue[h]); queue.push([nx,nz]);
    }
  }
  for(let c=best;c;c=prev.get(id(...c))){ const p={x:c[0],z:c[1]}; if(visible(from,p)) return p; } // 路径上最远的可见点
  return to;
}
