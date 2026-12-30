// 主菜单、设置面板与全屏按钮
import { setVolume } from './audio.js';
import { toggleBloom } from './vfx.js';
const $=id=>document.getElementById(id);
export const settings={ sens:1 };
let inGame=false, game;
const show=(id,on,mode='flex')=>$(id).style.display=on?mode:'none';
export function showMenu(result='',canContinue=true){
  inGame=false; $('result').textContent=result; $('continue').disabled=!canContinue;
  show('panel',false); show('menu',true);
}
export const hideMenu=()=>{ show('menu',false); show('panel',false); };
function openPanel(help,fromGame){
  inGame=fromGame; show('panel',true); show('opts',!help); show('help',help,'block'); show('toMenu',fromGame,'block');
}
export function initMenu(actions){
  game=actions;
  $('new').onclick=game.newGame; $('continue').onclick=game.resume;
  $('openSettings').onclick=()=>openPanel(false,false); $('openHelp').onclick=()=>openPanel(true,false);
  $('settings').onclick=()=>{ if(game.pause()) openPanel(false,true); };
  $('closePanel').onclick=()=>inGame?game.resume():show('panel',false);
  $('toMenu').onclick=()=>showMenu('',true);
  $('sens').oninput=e=>settings.sens=+e.target.value;
  $('vol').oninput=e=>setVolume(+e.target.value);
  $('fx').onclick=()=>$('fx').textContent=toggleBloom()?'光效 开':'光效 关';
  document.querySelectorAll('.fs').forEach(b=>b.onclick=()=>
    document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.());
}
