/**
 * EGYSMASH Seasonal Reward Track Architecture (Prototype Shell — Season 1: Eye of Horus)
 * Structured cleanly for Free Track, Premium Track, Exclusive Cannon Ball,
 * Character Cosmetic, Seasonal Cannon Skin, and Final Completion Reward.
 * Content is intentionally scoped to a 5-tier prototype architecture preview.
 */
export const BALL_CATALOG = [
  {
    id: 'royal_blue',
    nameKey: 'ballRoyalBlue',
    descKey: 'ballRoyalBlueDesc',
    icon: './assets/icons/ico_mega.png',
    coreMode: 'sniper',
    trailHex: 0x3da8ff,
    glowHex: 0x7ae2ff,
    currency: 'coins',
    cost: 0,
    source: 'default',
  },
  {
    id: 'solar_gold',
    nameKey: 'ballSolarGold',
    descKey: 'ballSolarGoldDesc',
    icon: './assets/icons/ico_star.png',
    coreMode: 'heavy',
    trailHex: 0xffd238,
    glowHex: 0xfff08a,
    currency: 'coins',
    cost: 1200,
    source: 'shop',
  },
  {
    id: 'horus_amethyst',
    nameKey: 'ballHorusAmethyst',
    descKey: 'ballHorusAmethystDesc',
    icon: './assets/icons/ico_triple.png',
    coreMode: 'star',
    trailHex: 0xc24dff,
    glowHex: 0xf2b5ff,
    currency: 'season',
    cost: 0,
    source: 'season_s1',
  },
];

export const SEASON_TRACK_SCHEMA = Object.freeze({
  seasonId: 's1_eye_of_horus',
  titleKey: 'seasonTitleHorus',
  daysRemaining: 8,
  premiumEnabled: false, // Live purchase disabled pending QA approval
  tiers: [
    {
      tier: 1,
      xpRequired: 50,
      freeReward: { kind: 'coins', amount: 500, labelKey: 'seasonCoins500', icon: './assets/icons/ico_coin.png' },
      premiumReward: { kind: 'ball', itemId: 'horus_amethyst', labelKey: 'ballHorusAmethyst', icon: './assets/icons/ico_triple.png', tag: 'exclusiveBall' },
    },
    {
      tier: 2,
      xpRequired: 150,
      freeReward: { kind: 'booster', itemId: 'rocket', amount: 1, labelKey: 'seasonRocket1', icon: './assets/icons/ico_rocket.png' },
      premiumReward: { kind: 'diamonds', amount: 25, labelKey: 'seasonGems25', icon: './assets/icons/icon_diamond.png' },
    },
    {
      tier: 3,
      xpRequired: 300,
      freeReward: { kind: 'coins', amount: 1000, labelKey: 'seasonCoins1000', icon: './assets/icons/ico_coin.png' },
      premiumReward: { kind: 'cosmetic', itemId: 'scarab_emerald', labelKey: 'seasonCosmeticScarab', icon: './assets/icons/hero_young_pharaoh.png', tag: 'exclusiveCosmetic' },
    },
    {
      tier: 4,
      xpRequired: 500,
      freeReward: { kind: 'booster', itemId: 'mega', amount: 2, labelKey: 'seasonMega2', icon: './assets/icons/ico_mega.png' },
      premiumReward: { kind: 'cannonSkin', itemId: 'anubis', labelKey: 'skinAnubis', icon: './assets/icons/cannon_anubis_shock.png', tag: 'exclusiveCannon' },
    },
    {
      tier: 5,
      xpRequired: 800,
      freeReward: { kind: 'chest', amount: 2500, labelKey: 'seasonGrandChest', icon: './assets/icons/ico_chest.png', tag: 'finalReward' },
      premiumReward: { kind: 'grandVault', amount: 5000, labelKey: 'seasonGrandVault', icon: './assets/icons/ico_trophy.png', tag: 'finalReward' },
    },
  ],
});

export function getBallSpec(ballId = 'royal_blue') {
  return BALL_CATALOG.find((b) => b.id === ballId) || BALL_CATALOG[0];
}
