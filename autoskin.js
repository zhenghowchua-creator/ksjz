// 给手臂下垂的无骨骼模型绑骨架；骨头沿用 akaza 的命名，可直接交给 bindRig
import * as THREE from 'three';
const DEF=[['C_Hips_1',null,0,.48],['C_Spine_1','C_Hips_1',0,.55],['C_Spine_2','C_Spine_1',0,.63],['C_Spine_3','C_Spine_2',0,.72],
  ['C_Neck_1','C_Spine_3',0,.84],['C_Head_End','C_Neck_1',0,1]];
for(const [s,k] of [['L',1],['R',-1]]) DEF.push([s+'_UpperArm_1','C_Spine_3',.095*k,.80],[s+'_Forearm_1',s+'_UpperArm_1',.128*k,.64],[s+'_Hand_1',s+'_Forearm_1',.152*k,.50],
  [s+'_Thigh_1','C_Hips_1',.045*k,.47],[s+'_Calf_1',s+'_Thigh_1',.045*k,.27],[s+'_Foot_1',s+'_Calf_1',.045*k,.05]);
for(const [s,k] of [['L',1],['R',-1]]) DEF.push([s+'_Grip',s+'_Hand_1',.158*k,.465]); // 指节，用来握剑
const id=n=>DEF.findIndex(d=>d[0]===n), ramp=(v,a,b)=>THREE.MathUtils.smoothstep(v,a,b);
function weight(x,y){
  const s=x>0?'L':'R', ax=Math.abs(x), edge=.085+(.8-y)*.12;
  if(y>.41 && y<.84 && ax>edge){
    if(y>.68) return ['C_Spine_3',s+'_UpperArm_1',ramp(ax,edge,edge+.025)];
    if(y<.475) return [s+'_Hand_1',s+'_Grip',ramp(-y,-.475,-.455)];
    if(y>.52) return [s+'_Forearm_1',s+'_UpperArm_1',ramp(y,.61,.67)];
    return [s+'_Forearm_1',s+'_Hand_1',ramp(-y,-.52,-.48)];
  }
  if(y<.29) return [s+'_Thigh_1',s+'_Calf_1',ramp(-y,-.29,-.24)];
  if(y<.5) return ['C_Hips_1',s+'_Thigh_1',ramp(-y,-.5,-.34)*ramp(ax,0,.035)]; // 长衣下摆渐变，避免撕裂
  if(y<.6) return ['C_Hips_1','C_Spine_1',ramp(y,.5,.6)];
  if(y<.72) return ['C_Spine_1','C_Spine_3',ramp(y,.6,.72)];
  return ['C_Spine_3','C_Neck_1',ramp(y,.83,.87)];
}
export function autoSkin(model){
  model.rotation.y=-Math.PI/2; model.updateMatrixWorld(true); // 原模型朝 +x
  const box=new THREE.Box3().setFromObject(model), H=box.max.y-box.min.y;
  const group=new THREE.Group(), bones={}, list=[], at={};
  for(const [n,p,x,y] of DEF){
    const b=new THREE.Bone(); b.name=n+'_0'; at[n]=new THREE.Vector3(x,y,0); b.position.copy(at[n]);
    if(p) b.position.sub(at[p]); (p?bones[p]:group).add(b); bones[n]=b; list.push(b);
  }
  group.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(list), meshes=[];
  model.traverse(o=>o.isMesh&&meshes.push(o));
  // 以脚部中点为中心，个别游离顶点不会带偏
  let cx=0, cz=0, n=0; const v=new THREE.Vector3();
  for(const o of meshes){ const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i+=7){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); if(v.y<box.min.y+H*.08 && Math.abs(v.x)<H*.2){ cx+=v.x; cz+=v.z; n++; } } }
  cx/=n||1; cz/=n||1;
  for(const o of meshes){
    const g=o.geometry.clone();
    for(const a of ['position','normal']){ const src=o.geometry.attributes[a]; if(!src) continue;
      const f=new Float32Array(src.count*3); for(let i=0;i<src.count;i++) f.set([src.getX(i),src.getY(i),src.getZ(i)],i*3);
      g.setAttribute(a,new THREE.BufferAttribute(f,3)); }
    g.deleteAttribute('tangent'); g.applyMatrix4(o.matrixWorld); g.translate(-cx,-box.min.y,-cz); g.scale(1/H,1/H,1/H);
    const p=g.attributes.position, si=new Uint16Array(p.count*4), sw=new Float32Array(p.count*4);
    for(let i=0;i<p.count;i++){ const [a,b,t]=weight(p.getX(i),p.getY(i)); si.set([id(a),id(b)],i*4); sw.set([1-t,t],i*4); }
    if(g.index){ // 去掉拖到地面远处的杂面（画面里的金色三角）
      const src=g.index, keep=[], far=i=>Math.abs(p.getX(i))>.27||Math.abs(p.getZ(i))>.27;
      for(let t=0;t<src.count;t+=3){ const tri=[src.getX(t),src.getX(t+1),src.getX(t+2)]; if(!tri.some(far)) keep.push(...tri); }
      g.setIndex(keep);
    }
    g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4)); g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
    const m=new THREE.SkinnedMesh(g,o.material); m.castShadow=true; m.frustumCulled=false; group.add(m); m.bind(skeleton,m.matrixWorld);
  }
  bones.L_Grip.rotation.z=-1.7; bones.R_Grip.rotation.z=1.7;
  return group;
}
