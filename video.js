// 罗针过场视频：播放期间游戏冻结
import { bgm, walk, volume } from './audio.js';
const el=document.getElementById('cutin');
function stop(){
  if(!cutin.active) return;
  cutin.active=false; el.pause(); el.style.display='none'; bgm.play().catch(()=>{});
}
export const cutin={
  active:false,
  unlock(){ // 手机需要在点击时先激活一次，之后才能带声音自动播放
    el.muted=true; el.play().then(()=>{ if(!this.active){ el.pause(); el.currentTime=0; } el.muted=false; }).catch(()=>{});
  },
  play(){
    this.active=true; bgm.pause(); walk.pause(); el.style.display='block'; el.currentTime=0; el.volume=volume;
    el.play().catch(()=>{ el.muted=true; el.play().catch(stop); });
  },
  pause(){ if(this.active) el.pause(); },
  resume(){ if(this.active) el.play().catch(stop); },
  reset(){ this.active=false; el.pause(); el.style.display='none'; },
};
el.onended=el.onerror=stop;
el.onclick=()=>{ if(el.currentTime===0) stop(); }; // 加载不出来时点一下跳过
