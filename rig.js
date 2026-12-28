// 给无骨骼的 T 字模型自动绑定简易骨架
import * as THREE from 'three';
import { RIG } from './config.js';
const BONES=[['hips',null,0,.48],['chest','hips',0,.62],['armL','chest',1,.78],['foreL','armL',2,.78],['armR','chest',-1,.78],['foreR','armR',-2,.78],
  ['legL','hips',.07,.47],['shinL','legL',.07,.26],['legR','hips',-.07,.47],['shinR','legR',-.07,.26]];
const idx=n=>BONES.findIndex(b=>b[0]===n), ramp=(v,a,b)=>THREE.MathUtils.smoothstep(v,a,b);
const joint=x=>Math.abs(x)>=1?Math.sign(x)*(Math.abs(x)===1?RIG.shoulder:RIG.elbow):x;

function weight(x,y){ // 返回 [骨骼A, 骨骼B, B 的权重]
  const s=x>0?'L':'R', ax=Math.abs(x);
  if(y>RIG.armY[0] && y<RIG.armY[1] && ax>RIG.shoulder-.02)
    return ax>RIG.elbow-.03 ? ['arm'+s,'fore'+s,ramp(ax,RIG.elbow-.02,RIG.elbow+.02)] : ['chest','arm'+s,ramp(ax,RIG.shoulder-.02,RIG.shoulder+.03)];
  if(y<.29) return ['leg'+s,'shin'+s,ramp(-y,-.29,-.23)];
  if(y<.5) return ['hips','leg'+s,ramp(-y,-.5,-.43)];
  return ['hips','chest',ramp(y,.52,.62)];
}
export function autoRig(model,H){
  model.updateMatrixWorld(true);
  const parts=[], box=new THREE.Box3();
  model.traverse(o=>{
    if(!o.isMesh) return;
    const g=o.geometry.clone();
    for(const n of ['position','normal']){
      const a=o.geometry.attributes[n]; if(!a) continue;
      const f=new Float32Array(a.count*3);
      for(let i=0;i<a.count;i++) f.set([a.getX(i),a.getY(i),a.getZ(i)],i*3);
      g.setAttribute(n,new THREE.BufferAttribute(f,3));
    }
    g.deleteAttribute('tangent'); g.applyMatrix4(o.matrixWorld); g.computeBoundingBox();
    box.union(g.boundingBox); parts.push([g,o.material]);
  });
  const c=box.getCenter(new THREE.Vector3()), k=H/(box.max.y-box.min.y);
  const group=new THREE.Group(), bones={}, list=[];
  for(const [name,parent,x,y] of BONES){
    const b=new THREE.Bone(); b.userData.home=new THREE.Vector3(joint(x)*H,y*H,0);
    b.position.copy(b.userData.home); if(parent) b.position.sub(bones[parent].userData.home);
    (parent?bones[parent]:group).add(b); bones[name]=b; list.push(b);
  }
  group.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(list);
  for(const [g,mat] of parts){
    g.translate(-c.x,-box.min.y,-c.z); g.scale(k,k,k);
    const p=g.attributes.position, si=new Uint16Array(p.count*4), sw=new Float32Array(p.count*4);
    for(let i=0;i<p.count;i++){
      const [a,b,t]=weight(p.getX(i)/H,p.getY(i)/H);
      si.set([idx(a),idx(b)],i*4); sw.set([1-t,t],i*4);
    }
    g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4)); g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
    const m=new THREE.SkinnedMesh(g,mat); m.castShadow=m.receiveShadow=true; m.frustumCulled=false;
    group.add(m); m.bind(skeleton,m.matrixWorld);
  }
  return { group, bones, H };
}
