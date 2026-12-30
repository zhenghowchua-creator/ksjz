// 音响：能量、投掷、“家门口”过场与结局
import * as THREE from 'three';
import { BOSS, SPEAKER } from './config.js';
import { scene, camera, loadModel } from './world.js';
import { boss, poseBoss } from './boss.js';
import { POSES, gait } from './poses.js';
import { sfx, volume } from './audio.js';
import { visible } from './collision.js';
const $=id=>document.getElementById(id);
const song=new Audio('wobunanguo.aac');
export const sp={ energy:0, used:false, active:false };

const box=new THREE.Group(); box.visible=false; scene.add(box);
loadModel('speaker.glb', .7, m=>box.add(m));
// 家门口：放在远离海岛的位置
const home=new THREE.Group(); home.position.x=200; scene.add(home);
function part(w,h,d,color,x,y,z){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.85}));
  m.position.set(x,y,z); m.receiveShadow=true; home.add(m); return m;
}
part(14,.1,10,0x5a5560,0,-.05,0); part(9,5,.3,0xb9a48c,0,2.5,-2.2);           // 地面、外墙
part(1.5,2.7,.1,0x4a2a1c,0,1.35,-2); part(.08,.08,.1,0xd9b45b,.5,1.3,-1.93); // 木门、把手
part(2.4,.18,1,0x8a8580,0,.09,-1.6); part(1,.03,.5,0x6b3b2a,0,.2,-1.4);      // 台阶、鞋垫
part(.4,.5,.1,0x2f4a63,1.4,1.5,-2); part(.45,.18,.05,0x223344,-1.2,1.9,-2);   // 信箱、门牌
for(const x of [-2.2,2.3]){ part(.5,.45,.5,0x9a5a3c,x,.22,-1.6); part(.65,.6,.65,0x3f6b3a,x,.72,-1.6); }
part(.25,.3,.2,0xffd9a0,1.1,2.5,-2).material.emissive.set(0xffa84a);
const lamp=new THREE.PointLight(0xffb060,14,9); lamp.position.set(1,2.4,-1.4); home.add(lamp);
const hand=new THREE.Mesh(new THREE.CapsuleGeometry(.05,.45,4,8).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:0xd9a98a}));
hand.visible=false; camera.add(hand);

let t, stage, choice, mark, back, after=null, rest=0, player;
const go=s=>{ stage=s; mark=t; };
const say=s=>$('sub').textContent=s;
export const canUse=p=>boss.phase===3 && !sp.used && sp.energy>=SPEAKER.max && boss.hp>0 && p.hp>0 && p.y===0
  && boss.pos.distanceTo(p.pos)>3 && boss.pos.distanceTo(p.pos)<12 && visible(boss.pos,p.pos);
export function throwSpeaker(p){
  player=p; t=0; choice=null; Object.assign(sp,{used:true,active:true});
  back={ player:p.pos.clone(), boss:boss.pos.clone() };
  boss.state='scripted'; boss.move=null; boss.pos.y=0; say(''); sfx('xulivineboom.mp3');
  box.visible=true; go('throw');
  song.muted=true; song.play().then(()=>{ if(stage!=='song') song.pause(); song.muted=false; }).catch(()=>{ song.muted=false; });
}
function lookAt(target,y){
  const p=player.pos;
  camera.position.set(p.x,1.65,p.z); camera.lookAt(target.x,y,target.z);
  boss.root.rotation.y=Math.atan2(p.x-boss.pos.x,p.z-boss.pos.z);
}
export function updateSpeaker(dt){
  t+=dt;
  const k=1-Math.exp(-dt*10), mid=back.player.clone().lerp(back.boss,.5);
  if(stage==='throw'){
    const u=Math.min(1,t/1.2);
    box.position.lerpVectors(back.player,mid,u); box.position.y=1.4*(1-u)+Math.sin(u*Math.PI)*2; box.rotation.y+=dt*8*(1-u);
    lookAt(box.position,box.position.y); poseBoss(POSES.guard,k);
    if(u===1){ player.shake=0; go('stare'); }
  } else if(stage==='stare'){
    lookAt(mid,.4); poseBoss(POSES.rest,k);
    if(t-mark>2){ $('black').style.opacity=1; go('fade'); }
  } else if(stage==='fade'){
    if(t-mark>.5){
      box.visible=false; player.pos.set(200,0,1); boss.pos.set(200,0,-.5);
      $('black').style.opacity=0; song.currentTime=0; song.volume=volume; song.play().catch(()=>{}); go('song');
    }
  } else {
    if(song.error){ choice='b'; finish(); return; } // 音频缺失时不卡死
    const s=song.currentTime, reach=choice && !(choice==='b' && t-mark>2);
    lookAt(boss.pos,1.45); poseBoss(s>21 && !(choice==='b'&&!reach)?POSES.offer:POSES.rest,k*.5);
    hand.visible=!!reach;
    if(reach) hand.position.set(.16,-.28,-.3-Math.min(.5,(t-mark)*.6));
    if(stage==='song'){
      say(s>=6&&s<8?'你：（……）\n猗窝座：（……）':s>=21.5&&s<23.1?'猗窝座：“她很温柔。”':'');
      if(s>=SPEAKER.choiceAt){ song.pause(); say(''); $('choice').style.display='flex'; go('ask'); }
    } else if(stage==='play'){
      if(choice==='a' && t-mark>1.5){ $('black').style.opacity=1; $('still').style.opacity=1; }
      if(choice==='b' && t-mark>2 && boss.hp>BOSS.hp*.08) boss.hp=BOSS.hp*.08;
      if(song.ended || (song.paused && s>SPEAKER.choiceAt+2)) finish();
    }
  }
}
for(const c of ['a','b']) $('pick-'+c).onclick=()=>{
  choice=c; $('choice').style.display='none'; song.play().catch(()=>{}); go('play');
};
function finish(){
  sp.active=false; hand.visible=false; $('black').style.opacity=$('still').style.opacity=0;
  player.pos.copy(back.player); boss.pos.copy(back.boss);
  if(choice==='a'){ after='punish'; rest=5; boss.punishHp=boss.hp; boss.relic=true; }
  else { after='flee'; rest=SPEAKER.flee; player.boost=SPEAKER.boost; }
}
export function updateAfter(dt){ // 过场结束后的脚本行为
  if(!after || boss.hp<=0){ after=null; return; }
  rest-=dt; const k=1-Math.exp(-dt*30);
  if(after==='punish'){
    poseBoss(POSES[Math.floor(rest*9)%2?'selfL':'selfR'],k);
    boss.hp=Math.max(0,boss.punishHp*rest/5);
    if(Math.random()<dt*7) sfx('akazapunch.mp3');
    if(boss.hp<=0){ sfx('akazadead.aac'); after=null; }
  } else {
    const a=Math.atan2(boss.pos.x-player.pos.x,boss.pos.z-player.pos.z);
    boss.root.rotation.y=a; boss.pos.x+=Math.sin(a)*BOSS.runSpeed*dt; boss.pos.z+=Math.cos(a)*BOSS.runSpeed*dt; boss.pos.clampLength(0,32);
    poseBoss(gait(rest*13,true),k);
    if(rest<=0){ after=null; Object.assign(boss,{state:'chase',t:1}); }
  }
}
export const pauseSong=()=>song.pause();
export const resumeSong=()=>{ if(sp.active && (stage==='song'||stage==='play')) song.play().catch(()=>{}); };
export function resetSpeaker(){
  Object.assign(sp,{energy:0,used:false,active:false}); after=null; boss.relic=false; song.pause();
  box.visible=hand.visible=false; $('black').style.opacity=$('still').style.opacity=0; $('choice').style.display='none';
}
