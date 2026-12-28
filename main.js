import { BOSS, PLAYER } from './config.js';
import { scene, camera, renderer, updateWorld } from './world.js';
import { player, resetPlayer, updatePlayer, attack, jump, dodge, hurtPlayer } from './player.js';
import { boss, resetBoss, updateBoss, damageBoss } from './boss.js';
import { sfx, bgm, walk, setLoop } from './audio.js';

const $=id=>document.getElementById(id);
const input={x:0,y:0}, keys=new Set();
let running=false, over=true, stickId=null, lookId=null, last={};

function popDamage(n){
  const e=Object.assign(document.createElement('div'),{className:'dmg',textContent:n});
  e.style.left=45+Math.random()*10+'%'; e.style.top=35+Math.random()*10+'%';
  document.body.append(e); setTimeout(()=>e.remove(),700);
}
function strike(){
  const dx=boss.pos.x-player.pos.x, dz=boss.pos.z-player.pos.z, d=Math.hypot(dx,dz);
  const facing=(-Math.sin(player.yaw)*dx-Math.cos(player.yaw)*dz)/(d||1);
  if(boss.hp<=0 || d>PLAYER.range || facing<.6) return;
  const n=PLAYER.damage+Math.floor(Math.random()*6);
  damageBoss(n); popDamage(n); sfx(Math.random()<.5?'blood1.mp3':'blood2.mp3');
  if(boss.hp<=0) end('胜利');
}
function onBossHit(n){
  if(!hurtPlayer(n)) return;
  $('flash').style.opacity=1; setTimeout(()=>$('flash').style.opacity=0,150);
  if(player.hp<=0){ sfx('akazavoice3.mp3'); $('sub').textContent='那种程度的伤，如果是鬼的话，不过是点擦伤罢了。'; end('败北'); }
}
function end(text){
  over=true;
  setTimeout(()=>{ running=false; setLoop(walk,false); $('start').textContent=text+'，再战'; $('menu').hidden=false; $('menu').style.display='flex'; },3000);
}
function start(){
  if(over){ resetPlayer(); resetBoss(); $('sub').textContent=''; over=false; }
  running=true; $('menu').style.display='none'; setLoop(bgm,true);
}
function pause(){
  if(!running||over) return;
  running=false; setLoop(bgm,false); setLoop(walk,false);
  $('start').textContent='继续'; $('menu').style.display='flex';
}
const press=(id,fn)=>$(id).addEventListener('pointerdown',()=>running&&!over&&fn());
press('attack',()=>attack(strike)); press('jump',jump); press('dodge',dodge);
$('start').onclick=start; $('pause').onclick=pause;
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
document.addEventListener('visibilitychange',()=>document.hidden&&pause());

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
  if(e.pointerId!==lookId||!running) return;
  player.yaw-=(e.clientX-last.clientX)*.006;
  player.pitch=Math.max(-1.2,Math.min(1.2,player.pitch-(e.clientY-last.clientY)*.004)); last=e;
};
$('look').onpointerup=$('look').onpointercancel=()=>lookId=null;
addEventListener('keydown',e=>{
  keys.add(e.code); if(!running||over) return;
  if(e.code==='KeyJ') attack(strike); if(e.code==='Space') jump(); if(e.code==='ShiftLeft') dodge(); if(e.code==='Escape') pause();
});
addEventListener('keyup',e=>keys.delete(e.code));

resetPlayer(); resetBoss();
let prev=performance.now();
renderer.setAnimationLoop(now=>{
  const dt=Math.min(.05,(now-prev)/1000); prev=now;
  if(running){
    const kx=keys.has('KeyD')-keys.has('KeyA'), ky=keys.has('KeyS')-keys.has('KeyW');
    updatePlayer(dt, kx||ky?{x:kx,y:ky}:input);
    updateBoss(dt, player, onBossHit);
    updateWorld(dt);
    $('hp').style.width=player.hp/PLAYER.hp*100+'%'; $('bossHp').style.width=boss.hp/BOSS.hp*100+'%';
  } else updatePlayer(0,{x:0,y:0});
  renderer.render(scene,camera);
});
