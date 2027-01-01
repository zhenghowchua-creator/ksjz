// 格挡状态机：只管输入、玄罡与判定；硬直在 boss.js，动画在 player.js / clips.js
import { GUARD } from './config.js';
import { player } from './player.js';
export const guard={ posture:GUARD.max, state:null, t:0, held:false }; // state: null | parry | pending | block
const sync=()=>player.guarding=guard.state==='block'||guard.state==='parry';
export function pressGuard(){
  if(guard.held || player.hp<=0 || player.bound) return;
  guard.held=true;
  if(guard.posture<=0) return;
  player.dodge=player.invuln=0; player.plunge=false; // 打断冲刺，无敌不继承
  guard.state=guard.posture>=GUARD.max?'parry':'pending'; guard.t=GUARD.window; sync();
}
export function releaseGuard(){ guard.held=false; if(guard.state==='block') guard.state=null; sync(); } // 点按的判定窗口照常走完
export function cancelGuard(){ guard.state=null; sync(); } // 被冲刺打断：不扣罚
export function resetGuard(){ Object.assign(guard,{ posture:GUARD.max, state:null, t:0, held:false }); sync(); }
export function updateGuard(dt){
  if(guard.state==='parry'||guard.state==='pending'){
    if((guard.t-=dt)<=0){
      if(guard.state==='parry' && !guard.held) guard.posture-=GUARD.failCost; // 只有点按落空才受罚
      guard.state=guard.held&&guard.posture>0?'block':null;
    }
  } else if(guard.state==='block'){
    guard.posture=Math.max(0,guard.posture-GUARD.rate*dt); if(!guard.posture) guard.state=null;
  } else guard.posture=Math.min(GUARD.max,guard.posture+GUARD.rate*dt);
  sync();
}
export function resolveHit(damage){ // 返回本次实际伤害与招架结果
  if(guard.state==='parry'){ guard.state=null; sync(); return { damage:0, result:'parry' }; }
  if(guard.state==='block') return { damage:damage*(1-GUARD.reduce), result:'block' };
  return { damage, result:null };
}
