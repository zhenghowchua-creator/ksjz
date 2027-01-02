// 主角关键帧动画（+x 是她的左侧，+z 是前方）。挥刀顺序与第一人称 SWINGS 一一对应
import { gait } from './poses.js';
const legs={ lL:[.15,-1,.25], sL:[.02,-1,-.1], lR:[-.2,-1,-.2], sR:[-.02,-1,-.25] };
const H=(aR,fR,sw,lean,twist,extra)=>({ aL:[.35,-1,.1],fL:[.1,-.7,.6], aR,fR,sw,lean,twist,crouch:.03,nod:0,oL:0,oR:0,...legs,...extra });
export const IDLE=H([-.24,-1,.04],[-.12,-1,.28],[.05,-.45,1],.02,.04,{ aL:[.2,-1,.02],fL:[.1,-1,.12] }); // 放松站立
const guard={ aL:[.6,-.5,.5], fL:[-.2,.2,1], crouch:.09 };
const k=(aR,fR,sw,lean,twist,extra)=>H(aR,fR,sw,lean,twist,{ ...guard,...extra });
export const ATTACKS=[ // [时间, 姿势]：蓄势 → 出刀 → 随势 → 收刀
  [k([-.8,.5,-.2],[-.1,1,.1],[-.4,.7,-.6],.02,-.7), k([0,-.3,1],[.5,-.3,.8],[.4,-.1,1],.25,.3), k([.4,-.8,.5],[.7,-.6,.2],[.9,-.5,0],.35,.8)], // 袈裟斩
  [k([.3,-.3,.6],[1,.1,.2],[.8,.1,-.6],.12,.9), k([-.2,-.2,1],[0,0,1],[0,0,1],.18,0), k([-1,-.2,.2],[-.9,0,.4],[-1,0,-.2],.15,-.8)],        // 横斩
  [k([.2,-.9,.3],[.5,-.7,.3],[.7,-.6,-.3],.35,.7,{crouch:.15}), k([-.3,-.2,1],[-.2,.2,1],[-.1,.3,1],.1,0), k([-.6,.7,.2],[-.2,1,0],[-.4,.8,-.4],-.08,-.6)], // 上撩
  [k([-.6,-.6,-.6],[-.2,-.1,1],[0,.05,1],.1,-.7), k([-.05,-.05,1],[0,0,1],[0,0,1],.4,.5,{lL:[.15,-.8,.8],sL:[0,-1,0],crouch:.14}), k([-.15,-.2,1],[0,0,1],[0,-.05,1],.35,.4,{crouch:.14})], // 突刺
  [k([-.3,.9,.1],[0,.7,-.7],[0,.1,-1],-.18,-.1), k([-.2,.1,1],[0,-.3,1],[0,-.2,1],.3,0), k([-.2,-.8,.6],[.1,-.8,.5],[0,-.8,.6],.55,.1,{crouch:.18})], // 直劈
];
const JUMP=H([-.7,-.5,-.3],[-.3,-.2,.8],[-.3,.2,-.9],.12,0,{ aL:[.8,-.5,.1],fL:[.4,-.2,.7], lL:[.1,-.45,1],sL:[0,-1,-.4],lR:[-.1,-1,-.2],sR:[0,-.5,-1] });
const FALL=H([-.8,-.3,0],[-.6,.1,.6],[-.3,.3,-.8],.05,0,{ aL:[.9,-.2,0],fL:[.6,.1,.5], lL:[.12,-1,.3],sL:[0,-1,-.3],lR:[-.12,-1,-.15],sR:[0,-.9,-.4] });
const PLUNGE=H([-.1,-.2,1],[.3,-.5,.8],[0,-1,.2],.95,0,{ nod:.55, aL:[.1,-.2,1],fL:[-.3,-.5,.8], lL:[.15,-.6,.8],sL:[0,-1,-.6],lR:[-.15,-.8,-.5],sR:[0,-.6,-1] });
const LAND=H([-.4,-.8,.4],[-.1,-.6,.8],[0,-.5,1],.55,.1,{ crouch:.24, lL:[.35,-.6,.8],sL:[0,-1,-.6],lR:[-.35,-.7,-.5],sR:[0,-.6,-.9] });
const DASH=H([-.4,-.7,-.7],[-.2,-.8,-.4],[-.2,-.3,-1],.75,0,{ aL:[.5,-.6,-.7],fL:[.3,-.4,-.8], crouch:.14, lL:[.1,-.7,.9],sL:[0,-1,-.2],lR:[-.1,-.6,-1],sR:[0,-.3,-1] });
const HURT=H([-.6,-.8,0],[-.3,-.5,.7],[-.2,.2,1],-.28,.35,{ aL:[.7,-.6,.1], crouch:.08 });
const DOWN=H([-.9,-.5,0],[-.7,-.3,.3],[-1,0,.3],-.1,0,{ aL:[.9,-.5,0],fL:[.7,-.3,.3], crouch:.02 });

const ease=x=>x*x*(3-2*x);
const mix=(a,b,t)=>Object.fromEntries(Object.keys(a).map(n=>[n,Array.isArray(a[n])?a[n].map((v,i)=>v+(b[n][i]-v)*t):a[n]+(b[n]-a[n])*t]));
function attack(n,t){
  const [wind,hit,follow]=ATTACKS[n];
  const keys=[[0,IDLE],[.25,wind],[.45,hit],[.66,follow],[1,IDLE]];
  const i=keys.findIndex(([at])=>at>t), [t0,a]=keys[i-1], [t1,b]=keys[i];
  return mix(a,b,ease((t-t0)/(t1-t0)));
}
const BLOCK=H([-.25,-.65,.65],[.35,.25,1],[1,.35,.15],.18,.3,{ aL:[.25,-.6,.7],fL:[-.45,.35,1], crouch:.13, lL:[.3,-1,.4],sL:[0,-1,-.3],lR:[-.35,-1,-.35],sR:[0,-1,-.4] });
const PARRY=H([-.65,.15,.75],[-.1,.85,.6],[.45,.9,.2],-.1,-.55,{ aL:[.7,-.4,-.3],fL:[.4,-.2,.5], crouch:.1, lL:[.25,-1,.5],sL:[0,-1,-.2],lR:[-.3,-1,-.4],sR:[0,-1,-.3] });
const IAIPOSE=H([.15,-.7,.65],[.75,-.2,.5],[.25,-.15,-1],.55,.5,{ aL:[.15,-.8,.35],fL:[-.35,-.1,.9], crouch:.4, nod:.15, lL:[.1,-.3,1],sL:[0,-1,.05],lR:[-.12,-1,-.05],sR:[0,-.12,-1] });
export function heroPose(s){ // 按优先级挑选当前动作
  if(s.dead) return DOWN;
  if(s.iai>0) return IAIPOSE;
  if(s.plunge) return PLUNGE;
  if(s.parry>0) return PARRY;
  if(s.guard) return BLOCK;
  if(s.swing<1) return attack(s.combo,s.swing);
  if(s.hurt>0) return HURT;
  if(s.dash) return DASH;
  if(s.air) return s.vy>0?JUMP:mix(JUMP,FALL,Math.min(1,-s.vy/5));
  if(s.land>0) return mix(IDLE,LAND,s.land);
  const breathe=Math.sin(s.time*2.2);
  const idle={ ...IDLE, lean:IDLE.lean+breathe*.015, crouch:IDLE.crouch+breathe*.004 };
  if(s.speed<.3) return idle;
  const run=Math.min(1,Math.max(0,(s.speed-2.5)/3)), walk=gait(s.phase,false), sprint=gait(s.phase,true);
  const g=mix(walk,sprint,run), out={ ...idle };
  for(const n of ['lL','sL','lR','sR','aL','fL','lean','crouch','twist']) out[n]=g[n];
  out.aR=[-.48,-1,-.25*run+Math.sin(s.phase)*.25]; out.fR=[-.15,-.6+.3*run,.8]; out.sw=[-.3,-.1+.2*(1-run),run>.5?-1:1]; // 跑动时拖刀
  return mix(idle,out,Math.min(1,s.speed/2));
}
