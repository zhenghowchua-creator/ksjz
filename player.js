import * as THREE from 'three';
import { collide } from './collision.js';
import { PLAYER, PLUNGE, GUARD, PERFECT_DODGE, SHIEN } from './config.js';
import { camera, loadModel, ISLAND_R } from './world.js';
import { sfx, walk, setLoop } from './audio.js';

// 持刀姿势 [x,y,z,rx,ry,rz]
const IDLE=[.3,-.3,-.5,.55,.25,-.15], PLUNGE_POSE=[.1,-.12,-.6,-1.4,0,0];
const SWINGS=[
  [[.42,-.05,-.45,1.2,-.6,-.5], [-.2,-.42,-.6,-.5,1.1,.9]],   // 袈裟斩：右上到左下
  [[-.1,-.22,-.45,.1,1.4,1.5],  [.4,-.22,-.6,0,-1.1,1.5]],    // 横斩：左到右
  [[.4,-.48,-.45,-.6,-.7,.8],   [-.1,-.02,-.6,1,.8,-.6]],     // 逆袈裟：右下上撩
  [[.3,-.25,-.25,.05,.1,1.5],   [.08,-.16,-.9,0,.05,1.5]],    // 突刺
  [[.15,0,-.35,1.7,.05,0],      [.08,-.38,-.65,-.55,.1,0]],   // 上段直劈
];
export const player = { pos:new THREE.Vector3(0,0,14), yaw:0, pitch:0 };
// 模型里刀尖朝 -z，握柄中心在 (0,3,330)，全长 880
const BLADE_SCALE=1/880;
const blade=new THREE.Group(); camera.add(blade);
const temp=new THREE.Mesh(new THREE.BoxGeometry(.015,.035,.8), new THREE.MeshStandardMaterial({color:0xcfd8e6,metalness:.8,roughness:.25}));
temp.position.z=-.45; blade.add(temp);
loadModel('blade.glb', 1, m=>{ m.position.set(0,-3*BLADE_SCALE,-330*BLADE_SCALE); blade.remove(temp); blade.add(m); });
export const bladeGroups=[blade];
export function resetPlayer(){
  Object.assign(player,{ hp:PLAYER.hp, vy:0, y:0, cd:0, swing:1, hand:0, dodge:0, hurt:0, shake:0, airSlash:0, dodgeCd:0, combo:-1, doubled:false, plunge:false, boost:0, dodgeAge:9, iai:0, shien:0, spin:0, slow:1, noDodge:false, bound:false, invuln:0, stamina:PLAYER.stamina, rest:0, fall:0 });
  player.pos.set(0,0,14); player.yaw=player.pitch=0;
}
export function attack(onHit){
  if(player.y>0 && player.doubled && !player.plunge && Math.abs(player.vy)<PLUNGE.apex && player.stamina>=PLUNGE.staminaCost){
    player.stamina-=PLUNGE.staminaCost; player.rest=PLAYER.staminaDelay;
    player.plunge=true; player.vy=-PLUNGE.speed; sfx('swordswing.mp3'); return;
  }
  if(player.cd>0 || player.plunge) return;
  if(player.y>0) player.airSlash=PLUNGE.window;
  player.cd=player.shien?SHIEN.cooldown:PLAYER.cooldown; player.swing=0; player.combo=(player.combo+1)%SWINGS.length; sfx('swordswing.mp3'); onHit();
}
export function jump(){
  if(player.bound || player.slow<1) return;
  if(player.y===0) player.vy=PLAYER.jump;
  else if(player.airSlash>0 && !player.doubled){ Object.assign(player,{doubled:true,vy:PLAYER.jump,airSlash:0}); }
}
export function showBlades(on){ blade.visible=on; }
// 刚冲刺时仍按起步位置判定：本来会打中的攻击算“极限闪避”
export const targetPos=()=>player.dodgeAge<=PERFECT_DODGE?player.dodgeFrom:player.pos;
export function dodge(heading){ // 返回是否成功冲刺
  if(player.noDodge || player.dodgeCd>0 || player.stamina<PLAYER.dodgeCost) return false;
  player.dodgeDir=heading; player.dodgeFrom=player.pos.clone(); player.dodgeAge=0; player.perfect=false;
  Object.assign(player,{ stamina:player.stamina-PLAYER.dodgeCost, dodge:PLAYER.dodgeTime, invuln:PLAYER.dodgeInvuln,
    dodgeCd:PLAYER.dodgeTime+PLAYER.dodgeCooldown, rest:PLAYER.dodgeTime+PLAYER.staminaDelay, cd:0 });
  return true;
}
export function hurtPlayer(n){
  if(player.invuln>0 || player.hp<=0) return false;
  player.hp=Math.max(0,player.hp-n); player.hurt=PLAYER.regenDelay; player.shake=.3; return true;
}
export function updatePlayer(dt, input){
  const s=Math.sin(player.yaw), c=Math.cos(player.yaw);
  const dead=player.hp<=0;
  if(dead){ player.dodge=0; player.fall=Math.min(1,player.fall+dt*1.1); }
  let x=dead?0:input.x, z=dead?0:input.y;
  player.moving=Math.hypot(x,z)>.1; player.stick=Math.atan2(x,z);
  if(player.dodge>0 && !x && !z) z=-1;
  const speed=player.dodge>0?PLAYER.dodgeSpeed:PLAYER.speed*(player.guarding?GUARD.move:1);
  const rate=player.bound?0:player.slow*(player.boost>0?2:1);
  player.dodgeAge+=dt;
  if(player.dodge>0 && player.dodgeDir!=null){ // 第三人称：朝角色面向起步，摇杆可中途转向
    if(player.moving){ const d=Math.atan2(x*c+z*s,z*c-x*s)-player.dodgeDir; player.dodgeDir+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*12); }
    player.pos.x+=Math.sin(player.dodgeDir)*speed*rate*dt; player.pos.z+=Math.cos(player.dodgeDir)*speed*rate*dt;
  } else { player.pos.x+=(x*c+z*s)*speed*rate*dt; player.pos.z+=(z*c-x*s)*speed*rate*dt; }
  player.pos.clampLength(0,ISLAND_R);
  const p=player.pos;
  collide(p,.35);
  player.vy-=20*dt; player.y=Math.max(0,player.y+player.vy*dt); let landed=false;
  if(!player.y){ player.vy=0; player.doubled=false; if(player.plunge){ player.plunge=false; player.shake=.35; landed=true; } }
  for(const k of ['cd','dodge','hurt','shake','airSlash','dodgeCd','invuln','rest','boost']) player[k]=Math.max(0,player[k]-dt);
  if(!player.hurt && player.hp>0) player.hp=Math.min(PLAYER.hp,player.hp+PLAYER.hp*PLAYER.regenPct*dt);
  if(!player.rest) player.stamina=Math.min(PLAYER.stamina,player.stamina+PLAYER.staminaRegen*dt);

  const moving=Math.hypot(x,z)>.1 && !player.y;
  walk.playbackRate=Math.hypot(x,z)>.85?1.5:1; setLoop(walk,moving);

  const jitter=()=>(Math.random()-.5)*player.shake*.4;
  const f=player.fall*player.fall; // 倒地
  camera.position.set(p.x+jitter(), (1.65+player.y)*(1-f)+.25*f+jitter(), p.z);
  camera.rotation.set(player.pitch, player.yaw, f*1.25, 'YXZ');

  player.swing=Math.min(1,player.swing+dt/(player.shien?.26:.34));
  const t=player.swing, [from,to]=SWINGS[Math.max(0,player.combo)];
  let o=IDLE;
  player.parry=Math.max(0,(player.parry??0)-dt);
  if(player.iai>0) o=[.12,-.42,-.5,-.15,1.45,1.5].map((v,i)=>i===0?v+Math.sin(player.iai/.45*Math.PI*2)*.14:v); // 抽刀一寸再收回
  else if(player.plunge) o=PLUNGE_POSE;
  else if(player.parry>0) o=[-.02,-.08,-.6,.9,.9,-.5];   // 弹开
  else if(player.guarding) o=[.18,-.2,-.5,.25,1.25,.15]; // 横刀
  else if(t<1){ // 蓄势 → 劈出 → 收刀
    const [a,b,k]=t<.25?[IDLE,from,t/.25]:t<.62?[from,to,((t-.25)/.37)**.6]:[to,IDLE,(t-.62)/.38];
    o=a.map((v,i)=>v+(b[i]-v)*k);
  }
  blade.position.set(o[0],o[1],o[2]); blade.rotation.set(o[3],o[4],o[5]);
  return landed;
}
