import { drain } from './poise.js';
import { BOSS, PLAYER, PLUNGE, POISE, LIVES, SPEAKER, SHIEN, PERFECT_DODGE } from './config.js';
import { scene, camera, renderer, updateWorld, ISLAND_R } from './world.js';
import { player, resetPlayer, updatePlayer, attack, jump, dodge, hurtPlayer, showBlades } from './player.js';
import { boss, resetBoss, updateBoss, damageBoss } from './boss.js';
import { sfx, bgm, walk, countdown, setLoop } from './audio.js';

import { updateSky } from './skyisland.js';
import { skill, resetSkills, updateSkills, pressFlow, releaseFlow, cancelFlow, timeScale, heal, startShien, shienSwing, perfectDodge, gain } from './skills.js';
import { guard, pressGuard, releaseGuard, cancelGuard, resetGuard, updateGuard, resolveHit } from './guard.js';
import { visible } from './collision.js';
import { updateFx, goldRing } from './fx.js';
import { updateFinale, resetFinale } from './finale.js';
import { ult, updateUlt, resetUlt } from './ultimate.js';
import { updateCompass } from './compass.js';
import { collide } from './collision.js';
import { render, sparks, flameWave, flash } from './vfx.js';
import { updateEffects } from './effects.js';
import { initMenu, showMenu, hideMenu, settings } from './menu.js';
import { cutin } from './video.js';
import { sp, canUse, throwSpeaker, updateSpeaker, updateAfter, pauseSong, resumeSong, resetSpeaker } from './speaker.js';
import './scenery.js';
import { updateHero, hideHero } from './hero.js';
import { view, updateCamera, renderView } from './camera.js';
const $=id=>document.getElementById(id);
const input={x:0,y:0}, keys=new Set();
let running=false, over=true, stickId=null, lookId=null, last={};

function keepOnIsland(p){ // 任何招式位移后都不能出场地
  const k=(ISLAND_R-.8)/Math.hypot(p.x,p.z); if(k<1){ p.x*=k; p.z*=k; }
}
function useWeapon(){
  if(player.bound || player.guarding || pressFlow()) return;
  attack(()=>{ shienSwing(); strike(); });
}
function evade(){ cancelFlow(); if(dodge(view.third?view.heading:null)) cancelGuard(); }
const clear=()=>visible(player.pos,boss.pos,.1); // 中间有石柱则打不到
function deal(n,evade=0){
  if(over||boss.hp<=0) return;
  const done=damageBoss(n,evade,player.pos);
  if(done){ player.hurt=PLAYER.regenDelay; sparks({x:boss.pos.x,y:1.2,z:boss.pos.z},0xff5a4a,14); }
}
function reflect(n){ // 格挡反弹：不飘数字，同样算造成伤害
  if(damageBoss(n)) player.hurt=PLAYER.regenDelay;
}

function plungeImpact(){
  if(player.shien){ goldRing(player.pos,PLUNGE.radius,0xb266ff); flameWave(player.pos,PLUNGE.radius,true); }
  else goldRing(player.pos,PLUNGE.radius);
  if(Math.hypot(boss.pos.x-player.pos.x,boss.pos.z-player.pos.z)<PLUNGE.radius && boss.hp>0 && clear()){
    const n=Math.round((PLAYER.damage+Math.floor(Math.random()*6))*PLUNGE.multiplier);
    const before=boss.hp; deal(n,POISE.evadePlunge); if(boss.hp<before){ drain(boss,POISE.plunge); if(player.shien) heal(SHIEN.heal); } // 按实际扣掉的血量吸血
    player.hp=Math.min(PLAYER.hp,player.hp+Math.max(0,before-boss.hp)*PLUNGE.lifesteal);
  }
}
function strike(){
  const dx=boss.pos.x-player.pos.x, dz=boss.pos.z-player.pos.z, d=Math.hypot(dx,dz);
  const facing=(-Math.sin(player.yaw)*dx-Math.cos(player.yaw)*dz)/(d||1);
  if(boss.hp<=0 || !clear() || d>(player.shien?SHIEN.range:PLAYER.range) || (!view.third && facing<.6)) return;
  const n=PLAYER.damage+Math.floor(Math.random()*6);
  const before=boss.hp; deal(n,POISE.evade); if(boss.hp<before && player.shien) heal(SHIEN.heal);
}
let hitstop=0;
function onBossHit(raw){
  if(player.hp<=0 || !clear()) return;
  if(player.invuln>0){ if(player.dodgeAge<=PERFECT_DODGE && !player.perfect){ player.perfect=true; perfectDodge(); hitstop=.1; } return; }
  const at={x:(player.pos.x*3+boss.pos.x)/4,y:1.35,z:(player.pos.z*3+boss.pos.z)/4};
  const {damage:n,result}=resolveHit(raw);
  if(result==='parry'){ gain(5); sfx('bigparry.mp3'); sparks(at,0xfff2c0,90); sparks(at,0xff9a30,50); flash(at,1.6); player.parry=.35; player.shake=.4; hitstop=.12; drain(boss,POISE.parry); return; }
  if(!hurtPlayer(n)) return;
  if(result==='block'){ gain(1); sfx('smallparry.mp3'); sparks(at,0xffc860,22); player.shake=.12; } else { sparks(at); sfx('akazapunch.mp3'); }
  $('flash').style.opacity=1; setTimeout(()=>$('flash').style.opacity=0,150);
  if(player.hp<=0){ sfx('akazavoice3.mp3'); showBlades(false); $('sub').textContent='那种程度的伤，如果是鬼的话，不过是点擦伤罢了。'; end('败北'); }
}
function end(text){
  over=true;
  setTimeout(()=>{ running=false; setLoop(walk,false); showMenu(text,false); },3000);
}
function start(){
  if(over){ resetPlayer(); resetBoss(); resetGuard(); resetSkills(deal); resetFinale(); resetUlt(); resetSpeaker(); showBlades(true); cutin.reset(); bgm.currentTime=0; $('sub').textContent=''; over=false; }
  running=true; hideMenu();
  if(cutin.active) cutin.resume(); else if(sp.active) resumeSong(); else setLoop(bgm,true);
}
function newGame(){ over=true; cutin.unlock(); start(); }
function pause(){ // 返回是否真的暂停了
  if(!running||over) return false;
  releaseGuard(); cancelFlow(); running=false; ult.paused=true; cutin.pause(); pauseSong(); setLoop(countdown,false); setLoop(bgm,false); setLoop(walk,false);
  return true;
}
const pauseToMenu=()=>{ if(pause()) showMenu(); };
const press=(id,fn)=>$(id).addEventListener('pointerdown',()=>running&&!over&&!ult.active&&!sp.active&&fn());
press('attack',useWeapon);
$('attack').addEventListener('pointerdown',e=>$('attack').setPointerCapture(e.pointerId));
for(const n of ['pointerup','pointercancel','lostpointercapture']) $('attack').addEventListener(n,releaseFlow); press('guard',pressGuard); press('shien',startShien);
$('guard').addEventListener('pointerdown',e=>$('guard').setPointerCapture(e.pointerId));
for(const n of ['pointerup','pointercancel','lostpointercapture']) $('guard').addEventListener(n,releaseGuard);
 press('jump',jump);
press('speaker',()=>{
  if(!canUse(player)) return;
  setLoop(bgm,false); setLoop(walk,false); releaseStick(); throwSpeaker(player);
  updateCompass(0,player,onBossHit,reflect); // 打断罗针并清掉格挡圆圈
}); press('dodge',evade);
$('pause').onclick=pauseToMenu;
const toggleView=()=>{ view.third=!view.third; $('view').textContent=view.third?'第三人称':'第一人称'; };
$('view').onclick=toggleView;
addEventListener('keydown',e=>e.code==='KeyV'&&toggleView());
initMenu({ newGame, resume:start, pause });
document.addEventListener('visibilitychange',()=>document.hidden&&pauseToMenu());

function moveStick(e){
  const r=$('stick').getBoundingClientRect();
  let x=(e.clientX-r.left-60)/50, y=(e.clientY-r.top-60)/50; const l=Math.max(1,Math.hypot(x,y));
  input.x=x/l; input.y=y/l; $('stick').firstChild.style.transform=`translate(${input.x*35}px,${input.y*35}px)`;
}
function releaseStick(){ stickId=null; input.x=input.y=0; $('stick').firstChild.style.transform=''; }
$('stick').onpointerdown=e=>{ stickId=e.pointerId; $('stick').setPointerCapture(e.pointerId); moveStick(e); };
$('stick').onpointermove=e=>e.pointerId===stickId&&moveStick(e);
$('stick').onpointerup=$('stick').onpointercancel=releaseStick;
$('look').onpointerdown=e=>{ lookId=e.pointerId; last=e; };
$('look').onpointermove=e=>{
  if(e.pointerId!==lookId||!running||player.hp<=0||view.pinching) return;
  player.yaw-=(e.clientX-last.clientX)*.006*settings.sens;
  player.pitch=Math.max(-1.2,Math.min(1.2,player.pitch-(e.clientY-last.clientY)*.004*settings.sens)); last=e;
};
$('look').onpointerup=$('look').onpointercancel=()=>lookId=null;
addEventListener('keydown',e=>{
  keys.add(e.code); if(!running||over||ult.active||sp.active) return;
  if(e.code==='KeyJ'&&!e.repeat) useWeapon(); if(e.code==='KeyK'&&!e.repeat) pressGuard(); if(e.code==='KeyL') startShien(); if(e.code==='Space') jump(); if(e.code==='ShiftLeft') evade(); if(e.code==='Escape') pauseToMenu();
});
addEventListener('keyup',e=>{ keys.delete(e.code); if(e.code==='KeyK') releaseGuard(); if(e.code==='KeyJ') releaseFlow(); });
addEventListener('blur',releaseGuard);

resetPlayer(); resetBoss(); updatePlayer(0,{x:0,y:0});
let prev=performance.now();
renderer.setAnimationLoop(now=>{ try{ frame(now); } catch(err){ console.error(err); } render_(); });
function render_(){ renderView(render,view.third&&!sp.active); }
function frame(now){
  let dt=Math.min(.05,(now-prev)/1000); prev=now;
  if(hitstop>0){ hitstop-=dt; dt*=.08; } // 精准招架的顿帧
  ult.paused=!running; document.body.classList.toggle('paused',!running);
  const live=running&&!cutin.active&&!sp.active;
  if(running&&sp.active) updateSpeaker(dt);
  if(live){
    updateAfter(dt);
    $('speaker').hidden=boss.phase!==3||sp.used; $('speaker').style.opacity=canUse(player)?1:.45;
    $('poise').style.width=boss.poise/POISE.max*100+'%';
    [...$('lives').children].forEach((d,i)=>d.classList.toggle('off',i>=LIVES-boss.phase+1));

    const kx=keys.has('KeyD')-keys.has('KeyA'), ky=keys.has('KeyS')-keys.has('KeyW');
    if(updatePlayer(dt, ult.active?{x:0,y:0}:kx||ky?{x:kx,y:ky}:input)) plungeImpact();
    updateSkills(dt); $('shienBar').style.width=(player.shien>0?player.shien/SHIEN.time:skill.energy/SHIEN.max)*100+'%';
    $('shien').style.opacity=skill.energy>=SHIEN.max||player.shien>0?1:.4; $('attack').textContent=skill.flow>0?'居':'斩'; $('flow').classList.toggle('on',skill.flow>0);
    updateGuard(dt); $('posture').style.width=guard.posture+'%';
    updateUlt(dt, player); if(!ult.active) updateBoss(dt*timeScale(), player, onBossHit);
    updateCompass(dt*timeScale(), player, onBossHit, reflect); collide(boss.pos,.5); keepOnIsland(boss.pos); // 反弹伤害不飘数字
    $('boss').style.display=boss.hp>0?'':'none';
    updateWorld(dt*timeScale()); updateSky(dt); updateFx(dt*timeScale()); updateFinale(dt,player,boss);
    $('dodge').style.opacity=player.dodgeCd>0||player.stamina<PLAYER.dodgeCost?.35:1;
    $('stamina').style.width=player.stamina/PLAYER.stamina*100+'%';
    $('red').style.opacity=player.hp<=0?.5:0;
    $('red').classList.toggle('low', player.hp>0 && player.hp<=PLAYER.hp*.18);
    $('count').textContent=ult.left>0?Math.ceil(ult.left):''; setLoop(countdown, ult.left>0);
    if(boss.phase===3&&!sp.used&&boss.state==='transition') $('taps').textContent='获得道具：音响（打空允中后可用）';
    else if(!ult.active) $('taps').textContent='';
    if(player.hp<=0||boss.hp<=0) setLoop(bgm,false);
    $('hp').style.width=player.hp/PLAYER.hp*100+'%'; $('bossHp').style.width=boss.hp/BOSS.hp*100+'%';
  } // 暂停时不更新任何东西，画面定格
  if(live){ updateHero(dt,true,boss); updateCamera(dt,ult.active); updateEffects(dt); }
  else if(sp.active) hideHero();
}
