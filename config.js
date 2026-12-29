// 所有数值与素材路径只在这里改
export const ASSET = n => `./${n}`;
export const PLAYER = { hp:100, speed:6, damage:30, range:3.2, cooldown:.38, regen:1.2, regenDelay:4, jump:7, dodgeTime:.15, dodgeSpeed:17, dodgeCooldown:1.3 };
export const BOSS = { hp:4000, speed:PLAYER.speed*.9, height:1.9 };
export const ULT = { tapsMin:90, tapsMax:101 };
const g='guard';
const A=[g,'jab'], B=[g,'straight'], C=['hookBack','hook'], D=['upperBack','upper'], E=['charge','heavy'];
export const MOVES = {
  combo:  { maxDist:3, windup:.35, windPose:g, seq:[A,B,C,D], gap:.24, range:2.8, damage:5, recover:.35, lunge:2, color:0x6fd8ff },
  heavy:  { maxDist:8, windup:1.2, windPose:'charge', seq:[E], gap:.3, range:4.2, damage:25, recover:1.1, lunge:18, color:0xbdefff },
  flurry: { maxDist:5, windup:.5, windPose:g, seq:[A,B,C,D,A,B,C,E], gap:.14, range:2.9, damage:3, finisher:12, recover:.9, lunge:4, color:0x55c8ff },
  compass:{ maxDist:12, windup:1.1, windPose:'compass', seq:[A,C,B,D,E], gap:.18, range:3, damage:5, finisher:14, recover:.8, lunge:20, color:0x3fa9ff },
};
export const PLUNGE = { window:.35, apex:3.5, speed:18, radius:4, multiplier:2.6 };
export const GUN = { damage:18, mag:14, cooldown:.26, reload:1.6, bulletSpeed:60, modelTurn:Math.PI };
export const PACK = { interval:15, maxOnMap:3, flat:.15, missing:.2, cooldown:10, castTime:2, slow:.65 };
