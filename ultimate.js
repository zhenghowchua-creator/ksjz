// 死拳：血量首次低于 30% 时的过场与连点格挡
import { BOSS, PLAYER, ULT } from './config.js';
import { camera } from './world.js';
import { boss, poseBoss, setArm } from './boss.js';
import { POSES } from './poses.js';
import { gust } from './vfx.js';
import { sfx, countdown } from './audio.js';
const $=id=>document.getElementById(id);
export const ult={ active:false, left:0 }; // left：死拳剩余秒数
let phase, t, taps, need, arm;
const say=text=>$('sub').textContent=text;
const go=(p,dur)=>{ phase=p; t=dur; };
const zoom=f=>{ camera.fov=f; camera.updateProjectionMatrix(); };
export function resetUlt(){ ult.active=false; ult.left=0; arm=1; zoom(72); $('taps').textContent=''; }
addEventListener('pointerdown',e=>{ if(ult.active&&!ult.paused&&phase==='punch'&&!e.target.closest?.('nav,#menu,#panel')){ taps++; if(countdown.paused) countdown.play().catch(()=>{}); } },true);

export function updateUlt(dt, player){
  if(arm<1){ arm=Math.min(1,arm+dt/10); setArm(arm); }
  if(!ult.active){
    if(boss.ulted || boss.broken || boss.hp<=0 || player.hp<=0 || boss.phase!==2 || boss.phaseTime<ULT.delay || boss.state==='compass') return;
    boss.ulted=ult.active=true; taps=0; need=ULT.tapsMin+Math.floor(Math.random()*(ULT.tapsMax-ULT.tapsMin+1));
    const ax=boss.pos.x-player.pos.x, az=boss.pos.z-player.pos.z, l=Math.hypot(ax,az)||1;
    boss.pos.set(player.pos.x+ax/l*2.4,0,player.pos.z+az/l*2.4); go('appear',5); sfx('akazavoice2.mp3'); say('溃烂的左眼、碎裂的肋骨、');
  }
  t-=dt;
  const dx=boss.pos.x-player.pos.x, dz=boss.pos.z-player.pos.z, d=Math.hypot(dx,dz)||1;
  player.yaw=Math.atan2(-dx,-dz); player.pitch=-.05;
  boss.root.rotation.y=Math.atan2(-dx,-dz);
  const place=r=>boss.pos.set(player.pos.x+dx/d*r,0,player.pos.z+dz/d*r);
  if(phase==='appear'){
    if(t<2.5) say('受损的内脏。已经无法挽回了。');
    poseBoss(POSES.charge,dt*5);
    if(t<=0){ say(''); zoom(52); go('punch',10); ult.left=10; countdown.currentTime=0; gust(boss.pos,0xbdefff); }
  } else if(phase==='punch'){
    const k=1-t/10; ult.left=Math.max(0,t); place(2.4-1.3*k); poseBoss(POSES.heavy,dt*(.08+k*.25)); zoom(52-14*k);
    $('taps').textContent=`连点格挡！ ${taps} / ${need}`; player.shake=Math.max(player.shake,.05+k*.12);
    const win=taps>=need;
    if(win||t<=0){
      $('taps').textContent=''; ult.left=0; zoom(72); player.shake=.8; gust(boss.pos,0xffffff); sfx('blood1.mp3');
      $('flash').style.opacity=1; setTimeout(()=>$('flash').style.opacity=0,250);
      if(win){ arm=.02; setArm(arm); boss.stun=ULT.stun; boss.slow=ULT.slowTime; ult.active=false; say(''); place(2.6); Object.assign(boss,{state:'chase',t:1,move:null}); }
      else { sfx('akazapunch.mp3'); player.hp=PLAYER.hp*.01; player.hurt=PLAYER.regenDelay; go('taunt',3); }
    }
  } else {
    poseBoss(POSES.taunt,dt*6);
    if(t<=0){ ult.active=false; Object.assign(boss,{state:'chase',t:1,move:null}); }
  }
}
