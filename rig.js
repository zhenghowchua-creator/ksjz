// 驱动 akaza.glb 原有骨骼（不新建骨架）
import * as THREE from 'three';
const Q=()=>new THREE.Quaternion(), V=()=>new THREE.Vector3();
export function bindRig(model,root,height){
  const find=n=>{ let r; model.traverse(o=>{ if(!r && o.isBone && new RegExp(`^${n}_\\d+$`).test(o.name)) r=o; }); if(!r) console.warn('缺少骨骼',n); return r; };
  const b={ hips:find('C_Hips_1'), neck:find('C_Neck_1'), head:find('C_Head_End'), spine:[1,2,3].map(i=>find('C_Spine_'+i)) };
  for(const s of ['L','R']) for(const [k,n] of [['upper','UpperArm'],['fore','Forearm'],['hand','Hand'],['thigh','Thigh'],['calf','Calf'],['foot','Foot']]) b[k+s]=find(`${s}_${n}_1`);
  if(Object.values(b).flat().some(x=>!x)) return null;
  model.traverse(o=>{ if(o.isMesh) o.frustumCulled=false; });
  const at=o=>root.worldToLocal(o.getWorldPosition(V()));
  root.updateWorldMatrix(true,true);
  if(at(b.upperL).x<0){ model.rotation.y+=Math.PI; model.position.x*=-1; model.position.z*=-1; root.updateWorldMatrix(true,true); }
  model.scale.multiplyScalar(height*.95/(at(b.head).y-at(b.footL).y)); root.updateWorldMatrix(true,true);
  const hp=at(b.hips); model.position.x-=hp.x; model.position.z-=hp.z; model.position.y-=at(b.footL).y-height*.06;
  root.updateWorldMatrix(true,true);
  const all=[b.hips,b.neck,...b.spine,b.upperL,b.upperR,b.foreL,b.foreR,b.thighL,b.thighR,b.calfL,b.calfR];
  const rest=all.map(o=>[o,o.quaternion.clone()]), hipsHome=b.hips.position.clone(), foreScale=b.foreL.scale.clone();

  function turn(bone,delta){ // 在角色空间里旋转一根骨头
    const m=root.getWorldQuaternion(Q()), w=m.clone().multiply(delta).multiply(m.invert()).multiply(bone.getWorldQuaternion(Q()));
    bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(w)); bone.updateWorldMatrix(false,true);
  }
  const aim=(bone,child,dir)=>turn(bone,Q().setFromUnitVectors(at(child).sub(at(bone)).normalize(),dir.normalize()));

  for(const s of ['L','R']){ // 握拳：手指只需弯一次
    const knuckle=['B','E'].map(f=>find(`${s}_Finger${f}_1`));
    if(knuckle.some(x=>!x)) continue;
    const axis=at(knuckle[1]).sub(at(knuckle[0])).normalize();
    for(const f of 'ABCDE'){
      const seg=[1,2,3].map(i=>find(`${s}_Finger${f}_${i}`)); if(seg.some(x=>!x)) continue;
      const dir=at(seg[1]).sub(at(seg[0])).normalize();
      const sign=V().crossVectors(axis,dir).y<0?1:-1; // 朝掌心方向
      seg.forEach(bone=>turn(bone,Q().setFromAxisAngle(axis,sign*(f==='A'?.45:1.35))));
    }
  }
  return {
    apply(p,stride=0){
      rest.forEach(([o,q])=>o.quaternion.copy(q)); b.hips.position.copy(hipsHome); root.updateWorldMatrix(true,true);
      const drop=at(b.hips); drop.y-=p.crouch*height; b.hips.position.copy(b.hips.parent.worldToLocal(root.localToWorld(drop))); b.hips.updateWorldMatrix(false,true);
      b.spine.forEach(s=>turn(s,Q().setFromEuler(new THREE.Euler(p.lean/3,p.twist/3,0,'YXZ'))));
      turn(b.neck,Q().setFromEuler(new THREE.Euler(-p.lean*.6,-p.twist*.8,0)));
      const body=Q().setFromEuler(new THREE.Euler(p.lean*.4,p.twist,0,'YXZ'));
      for(const [s,A,F,L,S,sign] of [['L','aL','fL','lL','sL',1],['R','aR','fR','lR','sR',-1]]){
        aim(b['upper'+s],b['fore'+s],V().fromArray(p[A]).applyQuaternion(body));
        aim(b['fore'+s],b['hand'+s],V().fromArray(p[F]).applyQuaternion(body));
        const swing=Q().setFromAxisAngle(V().set(1,0,0),stride*sign);
        aim(b['thigh'+s],b['calf'+s],V().fromArray(p[L]).applyQuaternion(swing));
        aim(b['calf'+s],b['foot'+s],V().fromArray(p[S]).applyQuaternion(swing));
      }
    },
    setArm(k){ b.foreR.scale.copy(foreScale).multiplyScalar(Math.max(.02,k)); }, // 断臂与再生
  };
}
