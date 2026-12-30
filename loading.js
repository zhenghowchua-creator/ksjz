// 加载进度：每个资源登记一个任务，失败也算完成（游戏会用占位体）
const $=id=>document.getElementById(id);
const TIPS=[
  '闪避自带短暂无敌，看准出拳的瞬间再按。',
  '二段跳：空中挥刀后立刻按“跃”，在最高点附近再挥刀就是下落斩。',
  '下落斩消耗体力，但命中后可以吸血。',
  '重拳的拳风也有一半伤害，向侧面躲开。',
  '沙鹰每发都消耗体力，记得给闪避留一点。',
  '治疗被打断时不会消耗医疗包。',
  '罗针第三式会锁定追踪，只能靠闪避躲开。',
  '罗针第五式：点中圆圈即可格挡并反弹伤害。',
  '小知识：猗窝座的术式名为“破坏杀·罗针”。',
];
const tasks=[];
let tip=Math.floor(Math.random()*TIPS.length);
const nextTip=()=>$('tip').textContent=TIPS[tip++%TIPS.length];
const timer=setInterval(nextTip,3500); nextTip();
function finish(){ clearInterval(timer); $('loading').style.display='none'; }
setTimeout(finish,90000); // 网络卡死时也能进入
function refresh(){
  const total=tasks.reduce((s,t)=>s+t.weight,0);
  const p=tasks.reduce((s,t)=>s+t.weight*t.value,0)/total;
  $('loadBar').style.width=p*100+'%'; $('loadText').textContent=Math.floor(p*100)+'%';
  if(tasks.every(t=>t.value===1)) setTimeout(finish,300);
}
export function track(weight=1){
  const t={ weight, value:0 }; tasks.push(t);
  return {
    progress:v=>{ t.value=Math.max(t.value,Math.min(.99,v)); refresh(); },
    done:()=>{ t.value=1; refresh(); },
  };
}
