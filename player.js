import * as THREE from 'three';
import { collide } from './collision.js';
import { PLAYER, PLUNGE, PACK } from './config.js';
import { camera, loadModel, ISLAND_R } from './world.js';
import { sfx, walk, setLoop } from './audio.js';

const ZERO=[0,0,0,0,0,0]; // [x,y,z,rx,ry,rz]，左手自动镜像
const slash={ from:[.08,.28,0,.9,0,-.6], to:[-.65,-.08,-.25,-1.6,.9,1.3] };
const SWINGS=[
  { sides:[1], ...slash }, { sides:[-1], ...slash },
  { sides:[-1,1], ...slash },                                                  // 交叉斩
  { sides:[-1,1], from:[-.18,.4,.05,1.5,0,0], to:[-.22,-.18,-.35,-1.8,0,0] },  // 双刀下劈
];
export const player = { pos:new THREE.Vector3(0,0,14), yaw:0, pitch:0 };
const blades=[-1,1].map(side=>{
  const g=new THREE.Group(); g.position.set(side*.42,-.34,-.7); camera.add(g);
  const temp=new THREE.Mesh(new THREE.BoxGeometry(.03,.07,.8), new THREE.MeshStandardMaterial({color:0xcfd8e6,metalness:.8,roughness:.25}));
  temp.position.z=-.3; g.add(temp);
  loadModel('blade.glb', .9, m=>{ g.remove(temp); g.add(m); });
  return { g, side };
});

export const bladeGroups=blades.map(b=>b.g);
export function resetPlayer(){
  Object.assign(player,{ hp:PLAYER.hp, vy:0, y:0, cd:0, swing:1, hand:0, dodge:0, hurt:0, shake:0, airSlash:0, dodgeCd:0, healing:0, combo:-1, doubled:false, plunge:false, slow:1, noDodge:false, bound:false, invuln:0, stamina:PLAYER.stamina, rest:0, fall:0 });
  player.pos.set(0,0,14); player.yaw=player.pitch=0;
}
export function attack(onHit){
  if(player.healing>0) return;
  if(player.y>0 && player.doubled && !player.plunge && Math.abs(player.vy)<PLUNGE.apex && player.stamina>=PLUNGE.staminaCost){
    player.stamina-=PLUNGE.staminaCost; player.rest=PLAYER.staminaDelay;
    player.plunge=true; player.vy=-PLUNGE.speed; sfx('swordswing.mp3'); return;
  }
  if(player.cd>0 || player.plunge) return;
  if(player.y>0) player.airSlash=PLUNGE.window;
  player.cd=PLAYER.cooldown; player.swing=0; player.combo=(player.combo+1)%SWINGS.length; sfx('swordswing.mp3'); onHit();
}
export function jump(){
  if(player.bound || player.slow<1) return;
  if(player.y===0) player.vy=PLAYER.jump;
  else if(player.airSlash>0 && !player.doubled){ Object.assign(player,{doubled:true,vy:PLAYER.jump,airSlash:0}); }
}
export function showBlades(on){ blades.forEach(b=>b.g.visible=on); }
export function dodge(){
  if(player.noDodge || player.dodgeCd>0 || player.stamina<PLAYER.dodgeCost) return;
  Object.assign(player,{ stamina:player.stamina-PLAYER.dodgeCost, dodge:PLAYER.dodgeTime, invuln:PLAYER.dodgeInvuln,
    dodgeCd:PLAYER.dodgeTime+PLAYER.dodgeCooldown, rest:PLAYER.dodgeTime+PLAYER.staminaDelay, cd:0 });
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
  if(player.dodge>0 && !x && !z) z=-1;
  const speed=player.dodge>0?PLAYER.dodgeSpeed:PLAYER.speed*(player.healing>0?PACK.slow:1);
  const rate=player.bound?0:player.slow;
  player.pos.x+=(x*c+z*s)*speed*rate*dt; player.pos.z+=(z*c-x*s)*speed*rate*dt;
  player.pos.clampLength(0,ISLAND_R);
  const p=player.pos;
  collide(p,.35);
  player.vy-=20*dt; player.y=Math.max(0,player.y+player.vy*dt); let landed=false;
  if(!player.y){ player.vy=0; player.doubled=false; if(player.plunge){ player.plunge=false; player.shake=.35; landed=true; } }
  for(const k of ['cd','dodge','hurt','shake','airSlash','dodgeCd','invuln','rest']) player[k]=Math.max(0,player[k]-dt);
  if(!player.hurt && player.hp>0) player.hp=Math.min(PLAYER.hp,player.hp+PLAYER.hp*PLAYER.regenPct*dt);
  if(!player.rest) player.stamina=Math.min(PLAYER.stamina,player.stamina+PLAYER.staminaRegen*dt);

  const moving=Math.hypot(x,z)>.1 && !player.y;
  walk.playbackRate=Math.hypot(x,z)>.85?1.5:1; setLoop(walk,moving);

  const jitter=()=>(Math.random()-.5)*player.shake*.4;
  const f=player.fall*player.fall; // 倒地
  camera.position.set(p.x+jitter(), (1.65+player.y)*(1-f)+.25*f+jitter(), p.z);
  camera.rotation.set(player.pitch, player.yaw, f*1.25, 'YXZ');

  player.swing=Math.min(1,player.swing+dt/.34);
  const t=player.swing, move=SWINGS[Math.max(0,player.combo)];
  blades.forEach(({g,side})=>{
    let o=ZERO;
    if(move.sides.includes(side) && t<1){ // 蓄势 → 劈出 → 收刀
      const [from,to,k]=t<.25?[ZERO,move.from,t/.25]:t<.65?[move.from,move.to,((t-.25)/.4)**.6]:[move.to,ZERO,(t-.65)/.35];
      o=from.map((v,i)=>v+(to[i]-v)*k);
    }
    g.position.set(side*(.42+o[0]), -.34+o[1], -.7+o[2]);
    g.rotation.set(.35+o[3], side*(.15+o[4]), side*o[5]);
    if(player.plunge){ g.position.set(side*.1,-.2,-.65); g.rotation.set(-1.5,0,0); }
  });
  return landed;
}
