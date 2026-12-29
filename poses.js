// 姿势 = 四肢方向（+x 是他的左侧，+z 是前方）+ 身体参数
const legs={ lL:[.25,-1,.45], sL:[0,-1,-.2], lR:[-.35,-1,-.35], sR:[0,-1,-.45] };
const P=(aL,fL,aR,fR,lean,crouch,twist,extra)=>({aL,fL,aR,fR,lean,crouch,twist,...legs,...extra});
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
  rest:     P([.25,-1,0],[.1,-1,.2],[-.25,-1,0],[-.1,-1,.2],0,0,0,{lL:[.1,-1,0],sL:[0,-1,0],lR:[-.1,-1,0],sR:[0,-1,0]}),
};
export function blend(cur,target,k){
  for(const n in target){
    if(Array.isArray(target[n])) cur[n]=cur[n].map((v,i)=>v+(target[n][i]-v)*k);
    else cur[n]+=(target[n]-cur[n])*k;
  }
}
