// 驱动 akaza.glb 原有骨骼（不新建骨架）
import * as THREE from 'three';
const Q=()=>new THREE.Quaternion(), V=()=>new THREE.Vector3();
export function bindRig(model,root,height,rename=n=>n){
  const find=n=>{ let r; model.traverse(o=>{ if(!r && o.isBone && new RegExp(`^${rename(n)}_\\d+$`).test(o.name)) r=o; }); if(!r) console.warn('缺少骨骼',n); return r; };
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

  const hands={L:[],R:[]}; // [骨头, 张开, 握拳]
  for(const s of ['L','R']){ // 握拳：第 1 节是掌骨保持不动，只弯指节；拇指横扣在外侧
    const f=Object.fromEntries([...'ABCDE'].map(k=>[k,[1,2,3].map(i=>find(`${s}_Finger${k}_${i}`))]));
    if(Object.values(f).flat().some(x=>!x)) continue;
    const across=at(f.E[1]).sub(at(f.B[1])).normalize(), fw=at(f.B[1]).sub(at(f.B[0])).normalize();
    const palm=V().crossVectors(across,fw).normalize();
    if(at(f.A[2]).sub(at(f.B[0])).dot(palm)<0) palm.negate(); // 掌心朝拇指一侧
    hands[s]=Object.values(f).flat().map(o=>[o,o.quaternion.clone()]);
    for(const k of 'BCDE'){
      const axis=V().crossVectors(at(f[k][2]).sub(at(f[k][1])).normalize(),palm).normalize();
      turn(f[k][1],Q().setFromAxisAngle(axis,1.45)); turn(f[k][2],Q().setFromAxisAngle(axis,1.75));
    }
    const d=(x,y,z)=>V().addScaledVector(fw,x).addScaledVector(palm,y).addScaledVector(across,z).normalize();
    aim(f.A[0],f.A[1],d(.75,.25,-.35)); aim(f.A[1],f.A[2],d(.7,.3,.5));
    turn(f.A[2],Q().setFromAxisAngle(V().crossVectors(d(.7,.3,.5),d(.3,.1,.9)).normalize(),.7));
  }
  for(const list of Object.values(hands)) list.forEach(h=>h.push(h[0].quaternion.clone()));
  return {
    limbs:[[b.foreL,b.handL],[b.foreR,b.handR],[b.calfL,b.footL],[b.calfR,b.footR]],
    apply(p){
      for(const s of ['L','R']) hands[s].forEach(([o,open,fist])=>o.quaternion.copy(p['o'+s]>.5?open:fist)); // 手刀时张开
      rest.forEach(([o,q])=>o.quaternion.copy(q)); b.hips.position.copy(hipsHome); root.updateWorldMatrix(true,true);
      const drop=at(b.hips); drop.y-=p.crouch*height; b.hips.position.copy(b.hips.parent.worldToLocal(root.localToWorld(drop))); b.hips.updateWorldMatrix(false,true);
      turn(b.hips,Q().setFromEuler(new THREE.Euler(0,p.hip||0,p.sway||0))); // 胯部先动
      b.spine.forEach(s=>turn(s,Q().setFromEuler(new THREE.Euler(0,0,-(p.sway||0)/2))));
      b.spine.forEach(s=>turn(s,Q().setFromEuler(new THREE.Euler(p.lean/3,p.twist/3,0,'YXZ'))));
      turn(b.neck,Q().setFromEuler(new THREE.Euler(-p.lean*.6+(p.nod||0),-p.twist*.8,0)));
      const body=Q().setFromEuler(new THREE.Euler(p.lean*.4,p.twist,0,'YXZ'));
      for(const [s,A,F,L,S] of [['L','aL','fL','lL','sL'],['R','aR','fR','lR','sR']]){
        aim(b['upper'+s],b['fore'+s],V().fromArray(p[A]).applyQuaternion(body));
        aim(b['fore'+s],b['hand'+s],V().fromArray(p[F]).applyQuaternion(body));
        aim(b['thigh'+s],b['calf'+s],V().fromArray(p[L]));
        aim(b['calf'+s],b['foot'+s],V().fromArray(p[S]));
      }
    },
    setArm(k){ b.foreR.scale.copy(foreScale).multiplyScalar(Math.max(.02,k)); }, // 断臂与再生
  };
}
