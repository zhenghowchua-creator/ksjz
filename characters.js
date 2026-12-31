// 角色登记表：新增角色时在这里加一项（模型、身高、骨骼名对照、握刀点）
const sides=(map)=>Object.fromEntries(['L','R'].flatMap(s=>Object.entries(map).map(([a,b])=>[`${s}_${a}_1`,`${s}_${b}_a`])));
export const HEROES={
  tifa:{
    url:'https://huggingface.co/datasets/autbli/ksjz/resolve/main/tifa.glb', height:1.55, weaponBones:['R_Weapon_a','R_Hand_a'],
    bones:{ C_Hips_1:'C_Hip_a', C_Neck_1:'C_Neck_a', C_Head_End:'C_Head_a', C_Spine_1:'C_Spine_a', C_Spine_2:'C_Spine_b', C_Spine_3:'C_Spine_c',
      ...sides({ UpperArm:'UpperArm', Forearm:'Forearm', Hand:'Hand', Thigh:'UpperLeg', Calf:'Foreleg', Foot:'Foot' }) },
  },
};
export const HERO=HEROES.tifa;
