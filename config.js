// 所有数值与素材路径只在这里改
export const ASSET = n => `./${n}`;
export const PLAYER = { hp:200, speed:6, damage:35, range:3.2, cooldown:.38, regenPct:.015, regenDelay:4, jump:7,
  stamina:100, staminaRegen:11, staminaDelay:1.3, dodgeCost:8, dodgeTime:.4, dodgeInvuln:.3, dodgeSpeed:12, dodgeCooldown:.15 };
export const BOSS = { hp:4500, speed:5.5, runSpeed:11, height:1.9, phaseLock:.01, refillTime:5 };
export const SPEAKER = { guard:.2, choiceAt:23.1, flee:20, boost:23 };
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
export const RASEN = { stance:3, slamRadius:6, beats:48, beatGap:.38, beatLife:1 };

// 第三人称镜头：仰俯范围（弧度）与最低高度
export const CAMERA = { pitchDown:-1, pitchUp:.55, kneeHeight:.55, nearHeight:1 };

// 格挡：玄罡上限、每秒消耗/恢复、精准窗口、落空惩罚、减伤、移速倍率
export const GUARD = { max:100, rate:100/3, window:.18, failCost:50, reduce:.3, move:.35 };
// 极限闪避窗口、居合与紫炎
export const PERFECT_DODGE = .15;
// 心流：持续、敌人速度倍率、点按/蓄力时间、每道剑气伤害与回血
export const FLOW = { time:1.5, scale:.3, chargeScale:.1, tap:.2, step:.7, maxHold:3, range:12, damage:45, heal:.01 };
export const SHIEN = { max:50, time:20, heal:.01, cooldown:.28, range:4.2, burn:4, burnTime:3, wave:10, waveRate:.6 };
// 允中：精准招架扣多少、下落斩扣多少、失衡伤害倍率、闪避几次后恢复、最长持续、普通/下落攻击被闪开的概率
export const POISE = { max:100, parry:20, plunge:5, damage:2, dodges:4, maxTime:12, evade:.55, evadePlunge:.2 };
export const LIVES = 3; // 猗窝座的阶段数
