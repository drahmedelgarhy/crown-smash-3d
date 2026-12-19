/**
 * EGYSMASH Projectile Ball Catalog & Seasonal Reward Track (Season 1: Eye of Horus)
 * Every ball defines distinct 3D mesh styling, physics radius/mass, launch speed factor,
 * trail color, and impact shockwave behavior.
 * Free track rewards are genuinely earnable and claimable once via Store.
 * Premium track remains strictly disabled (preview-only) pending separate approval.
 */
export const BALL_CATALOG = [
  {
    id: 'royal_blue',
    nameKey: 'ballRoyalBlue',
    descKey: 'ballRoyalBlueDesc',
    icon: './assets/icons/ico_mega.png',
    coreMode: 'sniper',
    radius: 0.21,
    mass: 3.8,
    speedMult: 1.0,
    impactRadius: 0,
    impactImpulse: 0,
    bodyHex: 0x1652e8,
    accentHex: 0xffd238,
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
    radius: 0.255,
    mass: 7.4,
    speedMult: 0.96,
    impactRadius: 0.95,
    impactImpulse: 6.0,
    bodyHex: 0xffa812,
    accentHex: 0xfff59e,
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
    coreMode: 'amethyst',
    radius: 0.24,
    mass: 5.2,
    speedMult: 1.03,
    impactRadius: 1.38,
    impactImpulse: 8.6,
    bodyHex: 0x9224ff,
    accentHex: 0x52f2ff,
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
  premiumEnabled: false, // Live IAP disabled pending separate approval
  tiers: [
    {
      tier: 1,
      xpRequired: 50,
      freeReward: { kind: 'coins', amount: 500, labelKey: 'seasonCoins500', icon: './assets/icons/ico_coin.png' },
      premiumReward: { kind: 'preview', labelKey: 'seasonPremLockedShort', icon: './assets/icons/ico_coin.png' },
    },
    {
      tier: 2,
      xpRequired: 150,
      freeReward: { kind: 'ball', itemId: 'horus_amethyst', labelKey: 'ballHorusAmethyst', icon: './assets/icons/ico_triple.png', tag: 'exclusiveBall' },
      premiumReward: { kind: 'preview', labelKey: 'seasonPremLockedShort', icon: './assets/icons/icon_diamond.png' },
    },
    {
      tier: 3,
      xpRequired: 300,
      freeReward: { kind: 'cosmetic', itemId: 'scarab_emerald', labelKey: 'seasonCosmeticScarab', icon: './assets/icons/hero_nile_mage.png', tag: 'exclusiveCosmetic' },
      premiumReward: { kind: 'preview', labelKey: 'seasonPremLockedShort', icon: './assets/icons/hero_young_pharaoh.png' },
    },
    {
      tier: 4,
      xpRequired: 500,
      freeReward: { kind: 'booster', itemId: 'mega', amount: 2, labelKey: 'seasonMega2', icon: './assets/icons/ico_mega.png' },
      premiumReward: { kind: 'preview', labelKey: 'seasonPremLockedShort', icon: './assets/icons/cannon_anubis_shock.png' },
    },
    {
      tier: 5,
      xpRequired: 800,
      freeReward: { kind: 'grandChest', coins: 2500, diamonds: 25, labelKey: 'seasonGrandChest', icon: './assets/icons/ico_chest.png', tag: 'finalReward' },
      premiumReward: { kind: 'preview', labelKey: 'seasonPremLockedShort', icon: './assets/icons/ico_trophy.png' },
    },
  ],
});

export function getBallSpec(ballId = 'royal_blue') {
  return BALL_CATALOG.find((b) => b.id === ballId) || BALL_CATALOG[0];
}
