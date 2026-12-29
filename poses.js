// 姿势 = 四肢方向（+x 是他的左侧，+z 是前方）+ 身体参数
const legs={ lL:[.25,-1,.45], sL:[0,-1,-.2], lR:[-.35,-1,-.35], sR:[0,-1,-.45] };
const P=(aL,fL,aR,fR,lean,crouch,twist,extra)=>({aL,fL,aR,fR,lean,crouch,twist,oL:0,oR:0,...legs,...extra});
const gl=[.5,-.7,.3], gfl=[-.3,.5,1], gr=[-.6,-.6,0], gfr=[.3,.6,1], f=[0,0,1];
export const POSES={
  guard:    P(gl,gfl,gr,gfr,.25,.08,.2),
  jab:      P([0,.05,1],f,gr,gfr,.3,.08,-.4),
  straight: P([.6,-.6,-.4],gfl,[.1,0,1],f,.4,.1,.8),
  hookBack: P([1,0,-.4],[.2,0,1],gr,gfr,.2,.12,.7),
  hook:     P([.6,0,.8],[-1,.05,.4],gr,gfr,.3,.1,-.9),
  upperBack:P(gl,gfl,[-.4,-1,-.1],[-.1,-.1,1],.45,.17,-.6),
  upper:    P(gl,gfl,[-.2,-.4,.9],[.1,1,.3],0,.04,.7),
  charge:   P([.2,0,1],f,[-.6,0,-1],[-.2,.2,.6],.35,.19,-1),
  heavy:    P([.6,-.4,-.8],[.4,-.4,-.4],f,f,.55,.16,.9,{lL:[.2,-.7,1],sL:[0,-1,0],lR:[-.2,-.7,-1],sR:[0,-.4,-1]}),
  compass:  P([.3,-.15,1],[0,.35,1],[-.8,-.5,-.5],[.2,0,1],.1,.2,.5,{lL:[.6,-.8,.6],sL:[0,-1,0],lR:[-.7,-.7,-.4],sR:[0,-1,0]}),
  taunt:    P([.6,-.3,.7],[-.3,1,.3],[-.3,-1,0],[-.1,-1,.1],-.15,0,.3),
  crouch:   P([.5,-.8,.3],[0,-.3,1],[-.5,-.8,.3],[0,-.3,1],.6,.34,0,{lL:[.4,-.4,1],sL:[0,-1,-.6],lR:[-.4,-.4,1],sR:[0,-1,-.6]}),
  slam:     P([.1,-.4,1],[-.25,-.8,.6],[-.1,-.4,1],[.25,-.8,.6],.7,0,0),
  knee:     P([.6,-.2,.6],[-.2,.5,1],[-.6,-.2,.6],[.2,.5,1],-.2,0,0,{lL:[.1,-1,0],sL:[0,-1,0],lR:[-.1,.25,1],sR:[0,-1,-.2]}),
  limp:     P([.3,-.9,.5],[-.2,-.5,.8],[-.2,-1,-.3],[.3,-.9,.2],.6,.22,.3,{lL:[.15,-.7,.7],sL:[0,-.7,-.7],lR:[-.2,-1,.2],sR:[0,-.8,-.6]}),
  chop:     P([.5,-.6,-.4],[-.1,.3,1],[.5,-.35,.9],[.7,-.45,.7],.4,.12,.8,{oR:1}),
  thrust:   P([.6,-.5,-.5],[-.1,.3,1],[.08,-.05,1],[.02,-.02,1],.45,.12,.9,{oR:1}),
  rest:     P([.25,-1,0],[.1,-1,.2],[-.25,-1,0],[-.1,-1,.2],0,0,0,{lL:[.1,-1,0],sL:[0,-1,0],lR:[-.1,-1,0],sR:[0,-1,0]}),
};
export function blend(cur,target,k){
  for(const n in target){
    if(Array.isArray(target[n])) cur[n]=cur[n].map((v,i)=>v+(target[n][i]-v)*k);
    else cur[n]+=(target[n]-cur[n])*k;
  }
}
// 走/跑步态：大腿摆动，小腿在迈步时单独屈膝，手臂反向摆
export function gait(ph,run){
  const amp=run?.9:.5, knee=run?1.8:1, out={ oL:0, oR:0, lean:run?.42:.1, twist:Math.sin(ph)*(run?.18:.1),
    crouch:run?.05+.04*Math.abs(Math.sin(ph)):.02+.02*Math.abs(Math.cos(ph)) };
  for(const [side,x,off] of [['L',1,0],['R',-1,Math.PI]]){
    const p=ph+off, a=amp*Math.sin(p), b=.1+knee*Math.max(0,Math.cos(p)), q=-amp*.8*Math.sin(p), f=q+(run?1.6:.5);
    out['l'+side]=[x*.1,-Math.cos(a),Math.sin(a)]; out['s'+side]=[x*.03,-Math.cos(a-b),Math.sin(a-b)];
    out['a'+side]=[x*.25,-Math.cos(q),Math.sin(q)]; out['f'+side]=[x*.05,-Math.cos(f),Math.sin(f)];
  }
  return out;
}
