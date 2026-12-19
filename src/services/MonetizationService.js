// EGYSMASH Milestone 11 — Fair Monetization Readiness Architecture
// STRICT POLICY: Billing, live IAP, subscriptions, and live advertising remain
// HARD-DISABLED (`BILLING_ENABLED = false`, `ADS_ENABLED = false`) until explicit
// owner approval and full mobile store compliance verification.

export const MONETIZATION_CONFIG = Object.freeze({
  BILLING_ENABLED: false,
  ADS_ENABLED: false,
  ALLOW_ADS_DURING_GAMEPLAY: false, // Hard invariant: NEVER interrupt aiming/shooting
  ALLOW_PAY_TO_WIN: false, // Hard invariant: zero exclusive gameplay power paywalls
  providers: Object.freeze({
    googlePlayBilling: { configured: false, active: false },
    appleStoreKit2: { configured: false, active: false },
    rewardedAdsAdapter: { configured: false, active: false },
  }),
});

export const PREPARED_SKU_CATALOG = Object.freeze([
  {
    sku: 'egysmash_season1_premium_pass',
    category: 'season_pass',
    type: 'non_consumable_seasonal',
    cosmeticOnly: true,
    enabled: false,
    titleKey: 'seasonPremiumTrack',
  },
  {
    sku: 'egysmash_remove_optional_ads',
    category: 'convenience',
    type: 'non_consumable',
    cosmeticOnly: false,
    enabled: false,
    titleKey: 'monRemoveAds',
  },
  {
    sku: 'egysmash_royal_cosmetic_bundle',
    category: 'cosmetic_bundle',
    type: 'non_consumable',
    cosmeticOnly: true,
    enabled: false,
    titleKey: 'monCosmeticBundle',
  },
  {
    sku: 'egysmash_gems_pouch_120',
    category: 'currency_pack',
    type: 'consumable',
    cosmeticOnly: false,
    enabled: false,
    titleKey: 'monGemPouch',
  },
]);

export const OPTIONAL_REWARDED_PLACEMENTS = Object.freeze([
  {
    placementId: 'lobby_daily_bonus_chest',
    allowedScreens: ['lobby'],
    interruptsGameplay: false,
    enabled: false,
  },
  {
    placementId: 'post_defeat_optional_extra_balls',
    allowedScreens: ['defeat_modal'],
    interruptsGameplay: false,
    enabled: false,
  },
]);

export class MonetizationService {
  constructor(config = MONETIZATION_CONFIG) {
    this.config = config;
  }

  getStatus() {
    return {
      billingEnabled: Boolean(this.config.BILLING_ENABLED),
      adsEnabled: Boolean(this.config.ADS_ENABLED),
      allowAdsDuringGameplay: false,
      allowPayToWin: false,
      awaitingOwnerApproval: !this.config.BILLING_ENABLED && !this.config.ADS_ENABLED,
      preparedSkusCount: PREPARED_SKU_CATALOG.length,
    };
  }

  getPreparedCatalog() {
    return PREPARED_SKU_CATALOG.map((item) => ({
      ...item,
      purchasable: Boolean(this.config.BILLING_ENABLED && item.enabled),
    }));
  }

  async requestPurchase(sku) {
    if (!this.config.BILLING_ENABLED) {
      return {
        ok: false,
        reason: 'billing_disabled_pending_owner_approval',
        sku,
      };
    }
    const found = PREPARED_SKU_CATALOG.find((s) => s.sku === sku);
    if (!found || !found.enabled) {
      return { ok: false, reason: 'sku_not_enabled', sku };
    }
    return { ok: false, reason: 'native_store_bridge_not_attached', sku };
  }

  async requestOptionalRewardedAd(placementId, currentScreen = 'lobby') {
    if (!this.config.ADS_ENABLED) {
      return {
        ok: false,
        reason: 'ads_disabled_pending_owner_approval',
        placementId,
      };
    }
    if (currentScreen === 'game' || currentScreen === 'aiming' || currentScreen === 'city_build') {
      return {
        ok: false,
        reason: 'ads_forbidden_during_active_gameplay',
        placementId,
      };
    }
    const placement = OPTIONAL_REWARDED_PLACEMENTS.find((p) => p.placementId === placementId);
    if (!placement || !placement.enabled || !placement.allowedScreens.includes(currentScreen)) {
      return { ok: false, reason: 'placement_not_allowed', placementId };
    }
    return { ok: false, reason: 'ad_sdk_bridge_not_attached', placementId };
  }
}
