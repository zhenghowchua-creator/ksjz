// 所有数值与素材路径只在这里改
export const ASSET = n => `./${n}`;
export const PLAYER = { hp:100, speed:6, damage:22, range:3.2, cooldown:.38, regen:1.2, regenDelay:4, jump:7, dodgeTime:.22, dodgeSpeed:20 };
export const BOSS = { hp:4000, speed:PLAYER.speed*.9, height:1.9 };
export const MOVES = {
  combo:{ maxDist:3, windup:.35, hits:4, gap:.22, range:2.8, damage:5, recover:.35, lunge:2, color:0x6fd8ff },
  dash: { maxDist:12, windup:.55, hits:1, gap:.25, range:2.8, damage:12, recover:.6, lunge:34, color:0x3fa9ff },
  heavy:{ maxDist:8, windup:1.2, hits:1, gap:.3, range:4.2, damage:25, recover:1.1, lunge:16, color:0xbdefff },
};
export const PLUNGE = { window:.35, apex:3.5, speed:18, radius:4, multiplier:2.6 };
export const GUN = { damage:14, mag:7, cooldown:.45, reload:1.6, bulletSpeed:60, modelTurn:0 };
export const PACK = { interval:15, maxOnMap:3, flat:.15, missing:.2 };
