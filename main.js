import { BOSS, PLAYER, PLUNGE, PACK, GUN, SPEAKER } from './config.js';
import { scene, camera, renderer, updateWorld } from './world.js';
import { player, resetPlayer, updatePlayer, attack, jump, dodge, hurtPlayer, showBlades } from './player.js';
import { boss, resetBoss, updateBoss, damageBoss } from './boss.js';
import { sfx, bgm, walk, countdown, setLoop } from './audio.js';

import { gun, fire, updateGun, showGun, resetGun } from './gun.js';
import { bag, updateItems, usePack, resetItems, cancelHeal } from './items.js';
import { updateFx, goldRing } from './fx.js';
import { updateFinale, resetFinale } from './finale.js';
import { ult, updateUlt, resetUlt } from './ultimate.js';
import { updateCompass } from './compass.js';
import './church.js';
import { collide } from './collision.js';
import { render, sparks, flameWave } from './vfx.js';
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

function popDamage(n){
  const e=Object.assign(document.createElement('div'),{className:'dmg',textContent:n});
  e.style.left=45+Math.random()*10+'%'; e.style.top=35+Math.random()*10+'%';
  document.body.append(e); setTimeout(()=>e.remove(),700);
}
let weapon='blade';
function setWeapon(w){
  if(player.plunge) return;
  weapon=w; showBlades(w==='blade'); showGun(w==='gun'); $('cross').hidden=w!=='gun'; $('attack').textContent=w==='blade'?'斩':'射';
}
function useWeapon(){
  if(player.healing>0 || player.bound) return;
  if(weapon==='blade') attack(strike);
  else if(player.stamina>=GUN.staminaCost && fire()){ player.stamina-=GUN.staminaCost; player.rest=PLAYER.staminaDelay; }
}
const heal=()=>{ if(!player.bound) usePack(player); };
function deal(n){
  if(over||boss.hp<=0) return;
  const done=damageBoss(n);
  if(done){ player.hurt=PLAYER.regenDelay; if(boss.phase===3) sp.energy=Math.min(SPEAKER.max,sp.energy+1); popDamage(done); sparks({x:boss.pos.x,y:1.2,z:boss.pos.z},0xff5a4a,14); }
}
function reflect(n){ // 格挡反弹：不飘数字，同样算造成伤害
  if(damageBoss(n)) player.hurt=PLAYER.regenDelay;
}
function plungeImpact(){
  boss.hp>0 ? flameWave(player.pos,PLUNGE.radius) : goldRing(player.pos,PLUNGE.radius);
  if(Math.hypot(boss.pos.x-player.pos.x,boss.pos.z-player.pos.z)<PLUNGE.radius && boss.hp>0){
    sfx('blood2.mp3'); const n=Math.round((PLAYER.damage+Math.floor(Math.random()*6))*PLUNGE.multiplier);
    if(boss.state!=='transition'){ // 吸血并回体力
      player.hp=Math.min(PLAYER.hp,player.hp+n*PLUNGE.lifesteal);
    }
    deal(n);
  }
}
function strike(){
  const dx=boss.pos.x-player.pos.x, dz=boss.pos.z-player.pos.z, d=Math.hypot(dx,dz);
  const facing=(-Math.sin(player.yaw)*dx-Math.cos(player.yaw)*dz)/(d||1);
  if(boss.hp<=0 || d>PLAYER.range || (!view.third && facing<.6)) return;
  const n=PLAYER.damage+Math.floor(Math.random()*6);
  sfx(Math.random()<.5?'blood1.mp3':'blood2.mp3'); deal(n);
}
function onBossHit(n){
  if(!hurtPlayer(n)) return;
  cancelHeal(player); sparks({x:(player.pos.x*3+boss.pos.x)/4,y:1.4,z:(player.pos.z*3+boss.pos.z)/4}); sfx('akazapunch.mp3');
  $('flash').style.opacity=1; setTimeout(()=>$('flash').style.opacity=0,150);
  if(player.hp<=0){ sfx('akazavoice3.mp3'); showBlades(false); showGun(false); $('sub').textContent='那种程度的伤，如果是鬼的话，不过是点擦伤罢了。'; end('败北'); }
}
function end(text){
  over=true;
  setTimeout(()=>{ running=false; setLoop(walk,false); showMenu(text,false); },3000);
}
function start(){
  if(over){ resetPlayer(); resetBoss(); resetGun(); resetItems(); resetFinale(); resetUlt(); resetSpeaker(); setWeapon('blade'); cutin.reset(); bgm.currentTime=0; $('sub').textContent=''; over=false; }
  running=true; hideMenu();
  if(cutin.active) cutin.resume(); else if(sp.active) resumeSong(); else setLoop(bgm,true);
}
function newGame(){ over=true; cutin.unlock(); start(); }
function pause(){ // 返回是否真的暂停了
  if(!running||over) return false;
  running=false; ult.paused=true; cutin.pause(); pauseSong(); setLoop(countdown,false); setLoop(bgm,false); setLoop(walk,false);
  return true;
}
const pauseToMenu=()=>{ if(pause()) showMenu(); };
const press=(id,fn)=>$(id).addEventListener('pointerdown',()=>running&&!over&&!ult.active&&!sp.active&&fn());
press('attack',useWeapon); press('pack',heal);
let swipeY=null;
$('weapon').addEventListener('pointerdown',e=>{ swipeY=e.clientY; $('weapon').setPointerCapture(e.pointerId); });
$('weapon').addEventListener('pointerup',e=>{
  if(running&&!over&&swipeY!==null&&swipeY-e.clientY>25) setWeapon(weapon==='blade'?'gun':'blade');
  swipeY=null;
}); press('jump',jump);
press('speaker',()=>{
  if(!canUse(player)) return;
  setLoop(bgm,false); setLoop(walk,false); releaseStick(); throwSpeaker(player);
  updateCompass(0,player,onBossHit,reflect); // 打断罗针并清掉格挡圆圈
}); press('dodge',dodge);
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
const zone=$('zone'), stick=$('stick'); // 浮动摇杆：按哪儿出现在哪儿
zone.onpointerdown=e=>{ stickId=e.pointerId; zone.setPointerCapture(e.pointerId); Object.assign(stick.style,{ left:e.clientX-60+'px', top:e.clientY-60+'px', bottom:'auto' }); moveStick(e); };
zone.onpointermove=e=>e.pointerId===stickId&&moveStick(e);
zone.onpointerup=zone.onpointercancel=()=>{ releaseStick(); Object.assign(stick.style,{ left:'', top:'', bottom:'' }); };
$('lock').onclick=()=>{ view.locked=!view.locked; $('lock').classList.toggle('on',view.locked); };
addEventListener('keydown',e=>e.code==='KeyR'&&$('lock').click());
$('look').onpointerdown=e=>{ lookId=e.pointerId; last=e; };
$('look').onpointermove=e=>{
  if(e.pointerId!==lookId||!running||player.hp<=0||view.pinching) return;
  player.yaw-=(e.clientX-last.clientX)*.006*settings.sens;
  player.pitch=Math.max(-1.2,Math.min(1.2,player.pitch-(e.clientY-last.clientY)*.004*settings.sens)); last=e;
};
$('look').onpointerup=$('look').onpointercancel=()=>lookId=null;
addEventListener('keydown',e=>{
  keys.add(e.code); if(!running||over||ult.active||sp.active) return;
  if(e.code==='KeyJ') useWeapon(); if(e.code==='KeyQ') setWeapon(weapon==='blade'?'gun':'blade'); if(e.code==='KeyH') heal(); if(e.code==='Space') jump(); if(e.code==='ShiftLeft') dodge(); if(e.code==='Escape') pauseToMenu();
});
addEventListener('keyup',e=>keys.delete(e.code));

resetPlayer(); resetBoss();
let prev=performance.now();
renderer.setAnimationLoop(now=>{
  const dt=Math.min(.05,(now-prev)/1000); prev=now;
  ult.paused=!running;
  const live=running&&!cutin.active&&!sp.active;
  if(running&&sp.active) updateSpeaker(dt);
  if(live){
    updateAfter(dt);
    $('speaker').hidden=boss.phase!==3||sp.used; $('speaker').style.opacity=canUse(player)?1:.45;
    $('energy').style.width=sp.energy/SPEAKER.max*100+'%';
    const kx=keys.has('KeyD')-keys.has('KeyA'), ky=keys.has('KeyS')-keys.has('KeyW');
    if(updatePlayer(dt, ult.active?{x:0,y:0}:kx||ky?{x:kx,y:ky}:input)) plungeImpact();
    updateGun(dt, boss, deal); if(!over) updateItems(dt, player);
    $('weapon').textContent=weapon==='blade'?'长刀':`沙鹰 ${gun.reload>0?'装弹中':gun.ammo}`;
    $('pack').textContent=bag.cast>0?`医疗包 ${bag.packs}`:bag.cd>0?`冷却 ${Math.ceil(bag.cd)}`:`医疗包 ${bag.packs}`;
    updateUlt(dt, player); if(!ult.active) updateBoss(dt, player, onBossHit);
    updateCompass(dt, player, onBossHit, reflect); collide(boss.pos,.5); // 反弹伤害不飘数字
    $('boss').style.display=boss.hp>0?'':'none';
    updateWorld(dt); updateFx(dt); updateFinale(dt,player,boss);
    $('dodge').style.opacity=player.dodgeCd>0||player.stamina<PLAYER.dodgeCost?.35:1;
    $('stamina').style.width=player.stamina/PLAYER.stamina*100+'%';
    $('cast').hidden=!(bag.cast>0); $('cast').firstChild.style.width=(1-bag.cast/PACK.castTime)*100+'%';
    $('red').style.opacity=player.hp<=0?.5:0;
    $('red').classList.toggle('low', player.hp>0 && player.hp<=PLAYER.hp*.18);
    $('count').textContent=ult.left>0?Math.ceil(ult.left):''; setLoop(countdown, ult.left>0);
    if(boss.phase===3&&!sp.used&&boss.state==='transition') $('taps').textContent='获得道具：音响';
    else if(!ult.active) $('taps').textContent='';
    if(player.hp<=0||boss.hp<=0) setLoop(bgm,false);
    $('hp').style.width=player.hp/PLAYER.hp*100+'%'; $('bossHp').style.width=boss.hp/BOSS.hp*100+'%';
  } else if(!sp.active) updatePlayer(0,{x:0,y:0});
  if(live){ updateHero(dt,weapon==='blade',boss); updateCamera(dt,ult.active,boss); updateEffects(dt); }
  else if(sp.active) hideHero();
  renderView(render,view.third&&!sp.active);
});
