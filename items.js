import * as THREE from 'three';
import { PACK, PLAYER } from './config.js';
import { scene, camera } from './world.js';

export const bag={ packs:0, cd:0, cast:0 };
const onMap=[]; let timer=0;
const geo=new THREE.BoxGeometry(.45,.3,.45), mat=new THREE.MeshStandardMaterial({color:0xf1ead8,emissive:0x8a1f25});

export function resetItems(){ bag.packs=bag.cd=bag.cast=0; timer=5; onMap.splice(0).forEach(m=>scene.remove(m)); }
export function updateItems(dt, player){
  bag.cd=Math.max(0,bag.cd-dt);
  if(bag.cast>0 && (bag.cast-=dt)<=0 && bag.packs--) player.hp=Math.min(PLAYER.hp, player.hp+PLAYER.hp*PACK.flat+(PLAYER.hp-player.hp)*PACK.missing);
  player.healing=Math.max(0,bag.cast);
  if((timer-=dt)<=0 && onMap.length<PACK.maxOnMap){
    timer=PACK.interval;
    const m=new THREE.Mesh(geo,mat), a=Math.random()*Math.PI, r=5+Math.random()*10; // 只刷在庭院南侧，保证拿得到
    m.position.set(Math.cos(a)*r,.5,Math.sin(a)*r); m.castShadow=true; scene.add(m); onMap.push(m);
  }
  for(let i=onMap.length-1;i>=0;i--){
    const m=onMap[i]; m.rotation.y+=dt; m.visible=camera.position.distanceTo(m.position)>1.8; // 贴脸时隐藏，避免挡屏
    if(Math.hypot(m.position.x-player.pos.x,m.position.z-player.pos.z)<1.2 && bag.packs<PACK.maxCarry){ scene.remove(m); onMap.splice(i,1); bag.packs++; }
  }
}
export function usePack(player){
  if(!bag.packs || bag.cd>0 || bag.cast>0 || player.hp>=PLAYER.hp) return;
  bag.cast=player.healing=PACK.castTime; bag.cd=PACK.cooldown;
}
export function cancelHeal(player){ bag.cast=player.healing=0; } // 受击打断，不消耗医疗包
