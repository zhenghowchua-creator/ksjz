// 破坏杀·罗针：每一式是一个生成器，按帧推进
import * as THREE from 'three';
import { targetPos } from './player.js';
import { MOVES, RASEN } from './config.js';
import { scene } from './world.js';
import { boss, poseBoss, punchImpact } from './boss.js';
import { POSES } from './poses.js';
import { burst, marker } from './fx.js';
import { crack, debris, sparks } from './vfx.js';
import { cutin } from './video.js';
import { sfx } from './audio.js';

let gen=null, ctx, warn=null;
const P=()=>ctx.player.pos;
const dist=()=>{ const a=targetPos(); return Math.hypot(boss.pos.x-a.x, boss.pos.z-a.z); };
const strikeIf=(range,n)=>{ if(dist()<range) ctx.hit(n); };
const face=()=>boss.root.rotation.y=Math.atan2(P().x-boss.pos.x, P().z-boss.pos.z);
function place(angle,r){ // 相对玩家视线：0 前，正数偏左
  const a=ctx.player.yaw+angle;
  boss.pos.set(P().x-Math.sin(a)*r, 0, P().z-Math.cos(a)*r); face(); burst(boss.pos,0x6fd8ff,.35,2);
}
const pose=(name,speed=20)=>poseBoss(POSES[name], 1-Math.exp(-ctx.dt*speed));
function* during(sec,fn){ for(let t=0;t<sec;){ t+=ctx.dt; fn(Math.min(1,t/sec)); yield; } }
const hold=(sec,name,speed)=>during(sec,()=>pose(name,speed));
const focus=()=>{ ctx.player.yaw=Math.atan2(P().x-boss.pos.x, P().z-boss.pos.z); ctx.player.pitch=-.05; face(); };

function* barrage(){ // 第一式：边逼近边连拳
  place(.65,3.2); yield* hold(.3,'charge');
  for(let i=0;i<10;i++){
    yield* during(.25,()=>{
      face(); if(dist()>1.3) boss.pos.addScaledVector(P().clone().sub(boss.pos).setY(0).normalize(),8*ctx.dt);
      pose(i%2?'jab':'straight',40);
    });
    strikeIf(2.4,3);
  }
}
function* skyKick(){ // 第二式
  for(const side of [-.65,.65]){ // 两次空中突进踢
    place(side,4); yield* during(.2,k=>{ boss.pos.y=1.8*k; pose('guard'); });
    const start=boss.pos.clone(), aim=P().clone().lerp(start,.15);
    yield* during(.22,k=>{ boss.pos.lerpVectors(start,aim,k); pose('kick',50); });
    strikeIf(2.2,13); burst(boss.pos,0x8fe4ff,.3,2.5);
  }
  boss.pos.y=1.5;
  const from=boss.pos.clone(), to=P().clone().lerp(from,.3);
  yield* during(.6,k=>{ boss.pos.lerpVectors(from,to,k); boss.pos.y=1.5*(1-k)+Math.sin(k*Math.PI); boss.body.rotation.x=k*Math.PI*2; pose('kick'); });
  boss.body.rotation.x=0; strikeIf(2.2,10); yield* hold(.25,'guard');
  const p=ctx.player; place(0,1.1); Object.assign(p,{ slow:.05, noDodge:true, invuln:0 });
  yield* during(1.3,k=>{ focus(); pose('knee',1+k*6); });
  p.invuln=p.dodge=0; ctx.hit(15); p.vy=6; // 必中并击飞
  const away=P().clone().sub(boss.pos).setY(0).normalize();
  yield* during(.4,()=>P().addScaledVector(away,9*ctx.dt));
  Object.assign(p,{ slow:1, noDodge:false });
}
function* meteor(){ // 第三式
  yield* hold(.8,'crouch'); crack(boss.pos,5); ctx.player.shake=.4;
  const from=boss.pos.clone(); warn=marker(P(),RASEN.slamRadius);
  const track=(k,y)=>{ warn.position.set(P().x,.07,P().z); boss.pos.lerpVectors(from,P(),k); boss.pos.y=y; face(); pose('slam'); };
  yield* during(.35,k=>track(k,Math.sin(k*Math.PI/2)*2));
  yield* during(.45,k=>track(1,2*(1-k*k*k)));
  scene.remove(warn); warn=null; sfx('rockbroke.mp3'); crack(P(),5);
  ctx.player.shake=.6; debris(P()); sparks({x:P().x,y:.3,z:P().z},0x8fe4ff,60); ctx.hit(60); // 锁定必中，只有闪避无敌能躲开
  place(0,1.6);
}
function* fourSides(){ // 第四式
  for(const a of [0,Math.PI,Math.PI/2,-Math.PI/2].sort(()=>Math.random()-.5)){
    place(a,2.3); burst(boss.pos,0xbdefff,.4,3); yield* hold(.4,'charge');
    yield* hold(.15,'heavy',50); punchImpact({ ...MOVES.heavy, range:3 },35,ctx.player,ctx.hit); yield* hold(.2,'heavy');
  }
}
function* finale(){ // 第五式：音游格挡
  const p=ctx.player, beats=[]; let made=0, t=0;
  place(0,1.8); Object.assign(p,{ bound:true, noDodge:true, invuln:0 });
  try{
    while(made<RASEN.beats || beats.length){
      focus(); pose(['jab','straight','kick','hook','upper'][made%5],30);
      if((t-=ctx.dt)<=0 && made<RASEN.beats){
        t=RASEN.beatGap; made++;
        const el=Object.assign(document.createElement('button'),{className:'beat'});
        el.style.left=25+Math.random()*50+'%'; el.style.top=25+Math.random()*45+'%';
        const beat={el,life:RASEN.beatLife,ok:false}; el.onpointerdown=()=>beat.ok=true;
        document.body.append(el); beats.push(beat);
      }
      for(let i=beats.length-1;i>=0;i--){
        const b=beats[i]; b.life-=ctx.dt;
        if(!b.ok && b.life>0) continue;
        beats.splice(i,1);
        if(b.ok){ sfx('swordparry.mp3'); ctx.counter(6); b.el.classList.add('ripple'); b.el.onanimationend=()=>b.el.remove(); }
        else { b.el.remove(); ctx.hit(6); }
      }
      yield;
    }
  } finally { beats.forEach(b=>b.el.remove()); Object.assign(p,{ bound:false, noDodge:false }); }
}
function* sequence(){
  if(boss.phase===2){ // 0.6 秒内把视角转向他，再放视频
    const p=ctx.player, from=p.yaw; p.bound=true;
    yield* during(.6,k=>{ const to=Math.atan2(P().x-boss.pos.x,P().z-boss.pos.z);
      p.yaw=from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*Math.min(1,k*1.5); p.pitch*=.85; face(); pose('compass',6); });
    p.bound=false; cutin.play();
  }
  yield* during(RASEN.stance,k=>{ if(k<1/3) ctx.player.shake=.22; boss.stance=Math.max(.001,k*RASEN.stance); pose('compass',6); }); boss.stance=0;
  const forms=boss.phase===1?[barrage,skyKick,fourSides]:[barrage,skyKick,meteor,fourSides];
  for(const form of forms.sort(()=>Math.random()-.5)){ yield* form(); yield* hold(.4,'guard'); }
  if(boss.phase>=2) yield* finale();
}
function cleanup(){
  gen.return(); gen=null;
  if(warn){ scene.remove(warn); warn=null; }
  Object.assign(ctx.player,{ slow:1, noDodge:false, bound:false });
  boss.stance=false; boss.pos.y=0; boss.body.rotation.x=0;
}
export function updateCompass(dt, player, hit, counter){
  if(boss.state!=='compass' || boss.hp<=0 || player.hp<=0){
    if(gen) cleanup();
    if(boss.state==='compass') Object.assign(boss,{state:'chase',t:1});
    return;
  }
  ctx={dt,player,hit,counter};
  gen??=sequence();
  if(boss.stagger>0) return; // 硬直时招式暂停
  if(gen.next().done){ cleanup(); Object.assign(boss,{state:'chase',t:1}); return; }
}
