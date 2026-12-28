// 姿势数据：四肢为角色空间方向（+x 是他的左侧，+z 是前方）
import * as THREE from 'three';
const P=(aL,fL,aR,fR,lL,sL,lR,sR,lean,crouch,twist)=>({aL,fL,aR,fR,lL,sL,lR,sR,lean,crouch,twist});
const stance=[[.25,-1,.45],[0,-1,-.2],[-.35,-1,-.35],[0,-1,-.45]];
export const POSES={
  guard: P([.5,-.7,.3],[-.3,.5,1],[-.6,-.6,0],[.3,.6,1],...stance,.25,.08,.2),
  punchL:P([0,0,1],[0,0,1],[-.6,-.5,-.6],[.1,.3,1],...stance,.4,.08,-.7),
  punchR:P([.6,-.5,-.6],[-.1,.3,1],[0,0,1],[0,0,1],...stance,.4,.08,.7),
  charge:P([.2,0,1],[0,0,1],[-.6,0,-1],[-.2,.2,.6],...stance,.35,.18,-1),
  heavy: P([.6,-.4,-.8],[.4,-.4,-.4],[0,0,1],[0,0,1],[.2,-.7,1],[0,-1,0],[-.2,-.7,-1],[0,-.4,-1],.55,.16,.8),
  kick:  P([1,.1,-.3],[.6,.4,0],[-1,.2,-.3],[-.5,.5,0],[.1,-1,0],[0,-1,-.2],[-.5,.1,1],[-.3,0,1],-.3,0,0),
  rest:  P([.25,-1,0],[.1,-1,.2],[-.25,-1,0],[-.1,-1,.2],[.1,-1,0],[0,-1,0],[-.1,-1,0],[0,-1,0],0,0,0),
};
const LIMBS=[['armL','foreL','aL','fL',[1,0,0]],['armR','foreR','aR','fR',[-1,0,0]],['legL','shinL','lL','sL',[0,-1,0]],['legR','shinR','lR','sR',[0,-1,0]]];
const q=new THREE.Quaternion(), q2=new THREE.Quaternion(), v=new THREE.Vector3(), rest=new THREE.Vector3();
export function applyPose({bones,H},p,k,stride=0){
  for(const [upper,lower,a,b,r] of LIMBS){
    rest.set(...r); q.setFromUnitVectors(rest,v.set(...p[a]).normalize());
    if(upper.startsWith('leg')) q.premultiply(q2.setFromAxisAngle(v.set(1,0,0),upper==='legL'?stride:-stride));
    bones[upper].quaternion.slerp(q,k);
    q2.setFromUnitVectors(rest,v.set(...p[b]).normalize());
    bones[lower].quaternion.slerp(q.invert().multiply(q2),k);
  }
  const {hips,chest}=bones;
  hips.position.y+=((.48-p.crouch)*H-hips.position.y)*k;
  chest.rotation.x+=(p.lean-chest.rotation.x)*k; chest.rotation.y+=(p.twist-chest.rotation.y)*k;
}
