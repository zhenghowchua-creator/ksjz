// 所有数值与素材路径只在这里改
export const ASSET = n => `./${n}`;
export const PLAYER = { hp:200, speed:6, damage:35, range:3.2, cooldown:.38, regenPct:.015, regenDelay:4, jump:7,
  stamina:100, staminaRegen:11, staminaDelay:1.3, dodgeCost:8, dodgeTime:.4, dodgeInvuln:.3, dodgeSpeed:12, dodgeCooldown:.15 };
export const BOSS = { hp:4500, speed:5.5, runSpeed:11, height:1.9, phaseLock:.01, refillTime:5 };
export const SPEAKER = { max:50, guard:.2, choiceAt:23.1, flee:20, boost:23 };
export const ULT = { tapsMin:90, tapsMax:100, delay:5, stun:5, slowTime:10, slowRate:.2 };
const g='guard';
const K=['hookBack','chop'], T=['charge','thrust'];  // 手刀劈、手刀刺
const A=[g,'jab'], B=[g,'straight'], C=['hookBack','hook'], D=['upperBack','upper'], E=['charge','heavy'];
export const MOVES = {
  combo:  { maxDist:12, castAt:3, windup:.3, windPose:g, seq:[A,B,K,D], gap:.2, range:2.8, damage:6, recover:.3, lunge:0, walk:true, color:0x6fd8ff },
  heavy:  { maxDist:12, castAt:5, windup:.6, windPose:'charge', seq:[E], gap:.3, range:4.2, damage:40, pathLength:9, pathWidth:1.3, recover:.4, lunge:18, color:0xbdefff },
  flurry: { maxDist:12, windup:.5, windPose:g, seq:[A,B,C,K,A,T,C,E], gap:.22, range:2.9, damage:5, finisher:20, recover:.9, rush:10, turn:4.71, slowAt:[[270,5.5],[180,8]], color:0x55c8ff },
  compass:{ maxDist:12, first:30, cooldown:[80,130], windup:0, range:4, color:0x3fa9ff },
};
export const PLUNGE = { window:.35, apex:3.5, speed:18, radius:4, multiplier:2.2, lifesteal:.08, staminaCost:8 };
export const PACK = { interval:15, maxOnMap:2, maxCarry:5, flat:.15, missing:.2, cooldown:3, castTime:2, slow:.65 };
export const RASEN = { stance:3, slamRadius:6, beats:48, beatGap:.38, beatLife:1 };
export const CHURCH_MODEL = { book:null, turn:0, width:27, maxHeight:32, front:-9,
  urls:['https://huggingface.co/datasets/autbli/ksjz/resolve/main/church2-v1.glb'] };
// 第三人称镜头：仰角范围、最低高度；镜头低于角色腰部时角色淡出
export const CAMERA = { pitchDown:-1, pitchUp:1.15, minHeight:.15, fadeHeight:1.05, fadeFull:.8, fadeAngle:.08, fadeNear:8, fadeFar:10 };
