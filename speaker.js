// 音响：能量、投掷、“家门口”过场与结局
import * as THREE from 'three';
import { BOSS, SPEAKER } from './config.js';
import { scene, camera, loadModel } from './world.js';
import { boss, poseBoss, limbs } from './boss.js';
import { POSES, gait } from './poses.js';
import { arm } from './grabarm.js';
import { flash, sparks, debris, smoke, updateVfx } from './vfx.js';
import { sfx, volume } from './audio.js';
import { visible } from './collision.js';
const $=id=>document.getElementById(id);
const song=new Audio('wobunanguo.aac');
export const sp={ energy:0, used:false, active:false };

const box=new THREE.Group(); box.visible=false; scene.add(box);
loadModel('speaker1.glb', 1.3, m=>{ m.traverse(o=>{ if(o.material) o.material.metalness=Math.min(o.material.metalness,.2); }); box.add(m); });
// 家门口：放在远离海岛的位置
const home=new THREE.Group(); home.position.x=200; home.visible=false; // 只在过场里出现
 scene.add(home);
// 独立场景：home.png 作布景，1 像素≈1.55 厘米，门在 x=4
const flat=(w,h,color,map)=>new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,map,fog:false,toneMapped:false}));
const art=new THREE.TextureLoader().load('home.png'); art.colorSpace=THREE.SRGBColorSpace;
const backdrop=flat(18.6,10.5,0xcccccc,art); backdrop.position.set(0,4.8,-2.2);
const sky=flat(80,40,0x8fbdf0); sky.position.set(0,8,-2.4);
const pave=document.createElement('canvas'); pave.width=pave.height=256;
const g=pave.getContext('2d'); g.fillStyle='#5d5f66'; g.fillRect(0,0,256,256);
for(let y=0;y<8;y++) for(let x=-1;x<4;x++){ g.fillStyle=`hsl(225,6%,${52+Math.random()*14}%)`; g.fillRect(x*64+(y%2)*32+2,y*32+2,60,28); }
for(let i=0;i<900;i++){ g.fillStyle=Math.random()<.5?'#3d3f45':'#c4c6cc'; g.fillRect(Math.random()*256,Math.random()*256,2,2); }
const paving=new THREE.CanvasTexture(pave); paving.colorSpace=THREE.SRGBColorSpace; paving.wrapS=paving.wrapT=THREE.RepeatWrapping; paving.repeat.set(20,10);
const road=flat(40,20,0xffffff,paving); road.rotation.x=-Math.PI/2; road.position.z=7.8;
const pebbles=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.035),new THREE.MeshStandardMaterial({color:0x8d877e,roughness:1}),260);
const dummy=new THREE.Object3D();
for(let i=0;i<260;i++){
  dummy.position.set(4+(Math.random()-.5)*8,.015,Math.random()*11-2); dummy.rotation.set(Math.random()*3,Math.random()*3,0);
  dummy.scale.set(.4+Math.random(),.3+Math.random()*.5,.4+Math.random()); dummy.updateMatrix(); pebbles.setMatrixAt(i,dummy.matrix);
}
home.add(pebbles);
home.add(sky,backdrop,road);
const DOOR=204, START=8;
let hidden=[];
function enter(){ // 隐藏原场景、界面和手中武器
  home.visible=true; camera.userData.back=camera.userData.lift=0;
  hidden=[...scene.children,...camera.children].filter(o=>o.visible && o!==home && o!==boss.root && o!==camera && o!==arm && !o.isLight);
  hidden.forEach(o=>o.visible=false);
  document.body.classList.add('cine'); camera.fov=48; camera.updateProjectionMatrix();
  player.yaw=player.pitch=0;
}
function leave(){
  home.visible=false;
  hidden.forEach(o=>o.visible=true); hidden=[];
  document.body.classList.remove('cine'); camera.fov=72; camera.updateProjectionMatrix();
}

let t, stage, choice, mark, back, after=null, spot, rest=0, lastBeat=0, player;
const go=s=>{ stage=s; mark=t; };
const say=s=>$('sub').textContent=s;
export const canUse=p=>boss.phase===3 && !sp.used && sp.energy>=SPEAKER.max && boss.hp>0 && p.hp>0 && p.y===0
  && boss.pos.distanceTo(p.pos)>3 && boss.pos.distanceTo(p.pos)<12 && visible(boss.pos,p.pos);
export function throwSpeaker(p){
  player=p; t=0; choice=null; Object.assign(sp,{used:true,active:true});
  back={ player:p.pos.clone(), boss:boss.pos.clone() };
  boss.state='scripted'; boss.move=null; boss.pos.y=0; say(''); const boom=new Audio('xulivineboom.mp3'); boom.currentTime=1; boom.volume=volume; boom.play().catch(()=>{}); // 跳过前 1 秒，让爆点提前
  box.visible=true; go('throw');
  // 落点放在两人连线的斜侧面，玩家能看清
  const dx=back.boss.x-back.player.x, dz=back.boss.z-back.player.z, l=Math.hypot(dx,dz)||1;
  const side=k=>new THREE.Vector3((back.player.x+back.boss.x)/2+dz/l*k,0,(back.player.z+back.boss.z)/2-dx/l*k);
  spot=visible(back.player,side(2.4))?side(2.4):side(-2.4);
  song.muted=true; song.play().then(()=>{ if(stage!=='song') song.pause(); song.muted=false; }).catch(()=>{ song.muted=false; });
}
function lookAt(target,y){
  const p=player.pos, clamp=THREE.MathUtils.clamp;
  camera.position.set(p.x,1.65,p.z); camera.lookAt(target.x,y,target.z);
  if(hidden.length){ player.yaw=clamp(player.yaw,-.25,.25); player.pitch=clamp(player.pitch,-.18,.18); camera.rotateY(player.yaw); camera.rotateX(player.pitch); }
  boss.root.rotation.y=Math.atan2(p.x-boss.pos.x,p.z-boss.pos.z);
}
function freeLook(){ // 投掷阶段视角自由
  const j=()=>(Math.random()-.5)*player.shake*.35;
  camera.position.set(player.pos.x+j(),1.65+j(),player.pos.z); camera.rotation.set(player.pitch,player.yaw,0,'YXZ');
}
function reachArm(time){ // 伸手抓住手腕；选“放手”则抓一下再撇开
  const wrist=limbs()[1]?.[1].getWorldPosition(new THREE.Vector3()); if(!wrist) return;
  camera.updateMatrixWorld();
  const from=camera.localToWorld(new THREE.Vector3(.3,-.45,-.35)), dir=wrist.clone().sub(from).normalize();
  const r=THREE.MathUtils.smoothstep(time,0,.8), away=choice==='b'?THREE.MathUtils.smoothstep(time,1.4,1.9):0;
  arm.position.lerpVectors(from,wrist.addScaledVector(dir,-.07),r);
  arm.position.add(new THREE.Vector3(.5*away,-.25*away,0));
  arm.lookAt(arm.position.clone().sub(dir)); arm.rotateY(-away*.9);
}
export function updateSpeaker(dt){
  t+=dt; updateVfx(dt); player.shake=Math.max(0,player.shake-dt*1.4);
  const k=1-Math.exp(-dt*10);
  if(stage==='throw'){
    const u=Math.min(1,t/1.2);
    box.position.lerpVectors(back.player,spot,u); box.position.y=(1-u)+Math.sin(u*Math.PI)*2.2; box.rotation.y+=dt*8*(1-u);
    freeLook(); poseBoss(POSES.guard,k);
    if(u===1){ // 落地：震屏和烟尘
      player.shake=1; debris(spot); debris(spot.clone().add(new THREE.Vector3(.6,.1,.4)));
      for(let i=0;i<14;i++) smoke(new THREE.Vector3(spot.x+(Math.random()-.5)*2,.3,spot.z+(Math.random()-.5)*2));
      go('stare');
    }
  } else if(stage==='stare'){
    freeLook(); boss.root.rotation.y=Math.atan2(spot.x-boss.pos.x,spot.z-boss.pos.z); poseBoss(POSES.rest,k);
    if(t-mark>2){ $('black').style.opacity=1; go('fade'); }
  } else if(stage==='fade'){
    if(t-mark>.5){
      box.visible=false; enter(); player.pos.set(DOOR,0,START); boss.pos.set(DOOR,0,-1.4);
      $('black').style.opacity=0; song.currentTime=0; song.volume=volume; song.play().catch(()=>{}); go('song');
    }
  } else {
    if(song.error){ choice='b'; finish(); return; } // 音频缺失时不卡死
    const s=song.currentTime, reach=choice && !(choice==='b' && t-mark>2);
    player.pos.z=START-(START+.35)*Math.min(1,s/20); // 第 20 秒走到他面前
    if(s<20) player.pos.y=0;
    lookAt(boss.pos,1.45); if(s<20) camera.position.y+=Math.abs(Math.sin(s*5.5))*.04; poseBoss(s>21 && !(choice==='b'&&!reach)?POSES.offer:POSES.rest,k*.5);
    arm.visible=!!reach;
    if(reach) reachArm(t-mark);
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
  sp.active=false; leave(); player.yaw=Math.atan2(back.player.x-back.boss.x,back.player.z-back.boss.z); arm.visible=false; $('black').style.opacity=$('still').style.opacity=0;
  player.pos.copy(back.player); boss.pos.copy(back.boss);
  if(choice==='a'){ after='punish'; rest=5; boss.punishHp=boss.hp; boss.relic=true; }
  else { boss.weak=true; after='flee'; rest=SPEAKER.flee; player.boost=SPEAKER.boost; }
}
export function updateAfter(dt){ // 过场结束后的脚本行为
  if(!after || boss.hp<=0){ after=null; return; }
  rest-=dt; const k=1-Math.exp(-dt*30);
  if(after==='punish'){
    const beat=Math.floor((5-rest)/.16)%4; // 左拉开→砸脸→右拉开→砸脸
    poseBoss(POSES[['windL','selfL','windR','selfR'][beat]],1-Math.exp(-dt*40));
    if(beat!==lastBeat && beat%2){
      const head=boss.pos.clone(); head.y=1.65;
      flash(head,1.3); sparks(head,0xff5a4a,24); sparks(head,0xbdefff,14); sfx('akazapunch.mp3'); boss.flinch=.12;
    }
    lastBeat=beat;
    boss.hp=Math.max(0,boss.punishHp*rest/5);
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
  leave();
  Object.assign(sp,{energy:0,used:false,active:false}); after=null; boss.relic=false; song.pause();
  box.visible=arm.visible=false; $('black').style.opacity=$('still').style.opacity=0; $('choice').style.display='none';
}
