# EGYSMASH — Fair Monetization Readiness Architecture (Milestone 11)

> **Strict Gate:** Both `BILLING_ENABLED` and `ADS_ENABLED` are **hard-locked to `false`** inside `src/services/MonetizationService.js`. No live payment provider, subscription, real-money checkout, or advertising SDK is active or bundled until explicit owner approval.

---

## 1. Fair-Play & Player-Trust Guarantees
1. **Zero Pay-to-Win:** Every Smash Arena level (1–20+) is physics-validated as solvable with standard default gear (`LevelValidator.js`). All 5 Kingdom districts can be unlocked via earned gameplay Gold or Gems.
2. **Zero Intrusive Ads:** Ads are strictly prohibited during aiming, shooting, physics resolution, or city building (`ALLOW_ADS_DURING_GAMEPLAY = false`). Only explicit opt-in rewarded placements (`lobby_daily_bonus_chest`, `post_defeat_optional_extra_balls`) are designed.
3. **Clear Free vs. Paid Labeling:** Season Pass Free Track rewards are 100% playable and claimable; Premium Track rows are visually locked and clearly labeled as preview-only until activated.
4. **Server Receipt Verification Required:** Before enabling live billing, every Google Play PurchaseToken and Apple StoreKit 2 signed JWS transaction must be verified on the authoritative backend (`docs/BACKEND_ARCHITECTURE.md`) prior to granting entitlements.

---

## 2. Native Wrapper Integration Path (Capacitor / Android & iOS)
- **Android:** Google Play Billing Library v7 via Capacitor plugin bridged to `MonetizationService.requestPurchase(sku)`.
- **iOS:** Apple StoreKit 2 (`Product.purchase()`, `Transaction.currentEntitlements`, `AppStore.sync()` for Restore Purchases button in Settings).
- **Privacy & Compliance:** App Tracking Transparency (ATT) prompt only if ads are later approved; GDPR/CCPA consent dialog + age-appropriate ad tagging before initializing any ad mediation SDK.
