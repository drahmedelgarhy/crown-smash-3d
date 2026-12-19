// EGYSMASH Economy & Progression Balancing Engine
// Connects handcrafted level difficulty curves (durability, ammo, multi-layer objectives)
// directly to measurable Cannon Upgrade guidance (Power, Sight Dots, Fire Interval)
// without pay-to-win walls or arbitrary stat inflation.

export const CANNON_RARITY_META = Object.freeze({
  giza: { tier: 'royal', ar: 'ملكي', en: 'Royal', color: '#2b7fff' },
  prism: { tier: 'rare', ar: 'نادر', en: 'Rare', color: '#0fb5c9' },
  horus: { tier: 'epic', ar: 'ملحمي', en: 'Epic', color: '#a838f5' },
  ra_solar: { tier: 'legendary', ar: 'أسطوري', en: 'Legendary', color: '#ff922b' },
  anubis: { tier: 'mythic', ar: 'فرعوني فائق', en: 'Mythic', color: '#e64980' },
});

/**
 * Returns recommended cannon benchmarks derived from actual handcrafted level tiers:
 * - Lv 1–5 (Normal): Standard glass/wood/early stone structures (Rec Power 1.00–1.08x)
 * - Lv 6–10 (Hard + Boss): Reinforced stone & Boss Guardian cores (Rec Power 1.10–1.24x)
 * - Lv 11–15 (Hard/Super Hard): Multi-layer lockgates & heavy slabs (Rec Power 1.25–1.38x)
 * - Lv 16–20+ / Lv 86 (Super Hard): Complex multi-objective temples (Rec Power 1.40–1.60x)
 */
export function getRecommendedCannonBenchmark(levelNum = 1) {
  const lv = Math.max(1, Math.floor(Number(levelNum) || 1));
  if (lv <= 5) {
    return {
      tierKey: 'normal',
      recommendedCannonLevel: Math.min(3, lv),
      recommendedPower: Number((1.0 + (lv - 1) * 0.02).toFixed(2)),
      recommendedSight: 8 + Math.floor(lv / 3),
      recommendedFireMs: 260 - (lv - 1) * 5,
    };
  }
  if (lv <= 10) {
    const step = lv - 5;
    return {
      tierKey: 'hard',
      recommendedCannonLevel: 3 + step,
      recommendedPower: Number((1.08 + step * 0.032).toFixed(2)),
      recommendedSight: 9 + Math.floor(step / 2),
      recommendedFireMs: 240 - step * 6,
    };
  }
  if (lv <= 15) {
    const step = lv - 10;
    return {
      tierKey: 'reinforced',
      recommendedCannonLevel: 8 + step,
      recommendedPower: Number((1.24 + step * 0.03).toFixed(2)),
      recommendedSight: 11 + Math.floor(step / 2),
      recommendedFireMs: 210 - step * 6,
    };
  }
  const extra = Math.min(10, lv - 15);
  return {
    tierKey: 'master',
    recommendedCannonLevel: Math.min(24, 13 + extra),
    recommendedPower: Number(Math.min(1.68, 1.38 + extra * 0.028).toFixed(2)),
    recommendedSight: Math.min(16, 13 + Math.floor(extra / 3)),
    recommendedFireMs: Math.max(140, 180 - extra * 4),
  };
}

/**
 * Evaluates the player's equipped cannon against the current level benchmark
 * and recommends the most helpful non-pay-to-win upgrade track.
 */
export function evaluateCannonReadiness(levelNum, loadout) {
  const bench = getRecommendedCannonBenchmark(levelNum);
  const curLv = loadout ? loadout.cannonLevel || 1 : 1;
  const curPower = loadout ? loadout.powerMult || 1.0 : 1.0;
  const curSight = loadout ? loadout.sightDots || 8 : 8;
  const curFireMs = loadout ? Math.round((loadout.fireIntervalSec || 0.26) * 1000) : 260;

  let priorityTrack = 'power';
  if (curPower < bench.recommendedPower - 0.02) {
    priorityTrack = 'power';
  } else if (curSight < bench.recommendedSight) {
    priorityTrack = 'sight';
  } else if (curFireMs > bench.recommendedFireMs + 10) {
    priorityTrack = 'charge';
  }

  let status = 'optimal';
  if (curPower < bench.recommendedPower - 0.1 || curLv < bench.recommendedCannonLevel - 2) {
    status = 'upgrade_recommended';
  } else if (curPower < bench.recommendedPower || curLv < bench.recommendedCannonLevel) {
    status = 'upgrade_helpful';
  }

  return {
    levelNum,
    ...bench,
    currentCannonLevel: curLv,
    currentPower: curPower,
    currentSight: curSight,
    currentFireMs: curFireMs,
    priorityTrack,
    status,
  };
}

/**
 * Computes exact measurable Current -> Next gameplay values for a cannon upgrade track.
 */
export function getCannonTrackDelta(skin, upgrades, hero = { powerMult: 1, sightBonus: 0 }, track = 'power') {
  const basePower = skin ? skin.basePower || 1.0 : 1.0;
  const heroPower = hero ? hero.powerMult || 1.0 : 1.0;
  const heroSight = hero ? hero.sightBonus || 0 : 0;

  if (track === 'power') {
    const cur = upgrades.power || 1;
    const max = 20;
    const curVal = Math.round((basePower * (1 + (cur - 1) * 0.035) * heroPower + 1e-9) * 100) / 100;
    const nextVal = cur < max ? Math.round((basePower * (1 + cur * 0.035) * heroPower + 1e-9) * 100) / 100 : curVal;
    return {
      track: 'power',
      level: cur,
      max,
      maxed: cur >= max,
      currentText: `×${curVal.toFixed(2)}`,
      nextText: cur < max ? `×${nextVal.toFixed(2)}` : `×${curVal.toFixed(2)}`,
      benefitAr: '+3.5% قوة تحطيم',
      benefitEn: '+3.5% Impact Force',
    };
  }

  if (track === 'sight') {
    const cur = upgrades.sight || 1;
    const max = 16;
    const curDots = Math.min(16, 8 + Math.floor(cur * 0.5) + heroSight);
    const nextDots = cur < max ? Math.min(16, 8 + Math.floor((cur + 1) * 0.5) + heroSight) : curDots;
    return {
      track: 'sight',
      level: cur,
      max,
      maxed: cur >= max,
      currentText: `${curDots} •`,
      nextText: `${nextDots} •`,
      benefitAr: nextDots > curDots ? '+1 نقطة تصويب' : 'ثبات مسار أعلى',
      benefitEn: nextDots > curDots ? '+1 Aim Arc Dot' : 'Sharper Aim Arc',
    };
  }

  const cur = upgrades.charge || 1;
  const max = 16;
  const curMs = Math.round(Math.max(0.11, 0.26 - (cur - 1) * 0.01) * 1000);
  const nextMs = cur < max ? Math.round(Math.max(0.11, 0.26 - cur * 0.01) * 1000) : curMs;
  return {
    track: 'charge',
    level: cur,
    max,
    maxed: cur >= max,
    currentText: `${curMs}ms`,
    nextText: `${nextMs}ms`,
    benefitAr: '-10ms زمن الإطلاق',
    benefitEn: '-10ms Fire Cooldown',
  };
}
