// Boss 倒下后掉落钥匙，拾取即弹出提示
import * as THREE from 'three';
import { scene } from './world.js';
import { snowflake } from './fx.js';
import { sfx } from './audio.js';
const $=id=>document.getElementById(id);
const key=new THREE.Group(), gold=new THREE.MeshStandardMaterial({color:0xe8c465,metalness:.9,roughness:.25,emissive:0x5a4210});
for(const [geo,x,y] of [[new THREE.TorusGeometry(.14,.035,8,24),-.22,0],[new THREE.BoxGeometry(.4,.05,.05),.08,0],[new THREE.BoxGeometry(.05,.13,.05),.24,-.08]]){
  const m=new THREE.Mesh(geo,gold); m.position.set(x,y,0); key.add(m);
}
scene.add(key);
const relic=snowflake(); relic.scale.setScalar(.4); key.add(relic); // 特殊结局掉落小罗针
let dropped=false;
export function resetFinale(){ dropped=false; key.visible=false; $('modal').style.display='none'; }
export function updateFinale(dt, player, boss){
  if(boss.hp<=0 && boss.dead>2.4 && !dropped){ dropped=true; key.children.forEach(m=>m.visible=(m===relic)===!!boss.relic); key.visible=true; key.position.set(boss.pos.x,.7,boss.pos.z); }
  key.rotation.y+=dt*2;
  if(key.visible && Math.hypot(player.pos.x-key.position.x,player.pos.z-key.position.z)<1.6){ key.visible=false; sfx('tips.mp3'); $('modal').style.display='grid'; }
}
$('modal').onclick=()=>$('modal').style.display='none';
