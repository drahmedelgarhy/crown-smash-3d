import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { GameStore } from '../src/state/Store.js';
import { SocialService, SOCIAL_SERVICE_MODE } from '../src/services/SocialService.js';
import {
  MonetizationService,
  MONETIZATION_CONFIG,
  PREPARED_SKU_CATALOG,
} from '../src/services/MonetizationService.js';

function withStorage(fn) {
  const prev = globalThis.localStorage;
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
  try {
    return fn();
  } finally {
    if (prev === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prev;
  }
}

test('M10: SocialService reports honest offline_preview status, validates Kingdom snapshots & docs exist', () => {
  const docPath = path.resolve(process.cwd(), 'docs/BACKEND_ARCHITECTURE.md');
  assert.ok(fs.existsSync(docPath), 'docs/BACKEND_ARCHITECTURE.md must exist');

  withStorage(() => {
    const s = new GameStore();
    const social = new SocialService(s);

    const status = social.getServiceStatus();
    assert.equal(status.mode, SOCIAL_SERVICE_MODE);
    assert.equal(status.serverValidated, false, 'Must NEVER claim local rankings are server-validated');
    assert.equal(status.requiresBackendApproval, true);

    const lb = social.getLeaderboard('GLOBAL', 'Pharaoh Test');
    assert.equal(lb.serverValidated, false);
    assert.ok(lb.entries.length >= 2);

    const snap = social.exportKingdomSnapshot('Pharaoh Test');
    const validated = social.validateKingdomSnapshot(snap);
    assert.equal(validated.ok, true);
    assert.equal(validated.readOnly, true);
    assert.ok(validated.snapshot.buildings.length >= 5);

    // Reject invalid/empty payloads cleanly
    assert.equal(social.validateKingdomSnapshot(null).ok, false);
    assert.equal(social.validateKingdomSnapshot({ buildings: [] }).ok, false);
  });
});

test('M11: MonetizationService enforces hard-disabled billing & ads pending owner approval and zero gameplay ads', async () => {
  const docPath = path.resolve(process.cwd(), 'docs/MONETIZATION_ARCHITECTURE.md');
  assert.ok(fs.existsSync(docPath), 'docs/MONETIZATION_ARCHITECTURE.md must exist');

  assert.equal(MONETIZATION_CONFIG.BILLING_ENABLED, false);
  assert.equal(MONETIZATION_CONFIG.ADS_ENABLED, false);
  assert.equal(MONETIZATION_CONFIG.ALLOW_ADS_DURING_GAMEPLAY, false);
  assert.equal(MONETIZATION_CONFIG.ALLOW_PAY_TO_WIN, false);

  const mon = new MonetizationService();
  const status = mon.getStatus();
  assert.equal(status.billingEnabled, false);
  assert.equal(status.adsEnabled, false);
  assert.equal(status.awaitingOwnerApproval, true);

  const catalog = mon.getPreparedCatalog();
  assert.equal(catalog.length, PREPARED_SKU_CATALOG.length);
  assert.ok(catalog.every((item) => item.purchasable === false), 'No SKU may be purchasable while billing is disabled');

  const buyRes = await mon.requestPurchase('egysmash_season1_premium_pass');
  assert.equal(buyRes.ok, false);
  assert.equal(buyRes.reason, 'billing_disabled_pending_owner_approval');

  const adRes = await mon.requestOptionalRewardedAd('lobby_daily_bonus_chest', 'lobby');
  assert.equal(adRes.ok, false);
  assert.equal(adRes.reason, 'ads_disabled_pending_owner_approval');

  // Even under a simulated future ads-enabled config, active gameplay MUST block ads!
  const simMon = new MonetizationService({ ...MONETIZATION_CONFIG, ADS_ENABLED: true });
  const blockedGameplayAd = await simMon.requestOptionalRewardedAd('lobby_daily_bonus_chest', 'game');
  assert.equal(blockedGameplayAd.ok, false);
  assert.equal(blockedGameplayAd.reason, 'ads_forbidden_during_active_gameplay');
});

test('M12: PWA manifest, mobile meta tags, honest offline notices & Adaptive Quality setting persist cleanly', () => {
  const manifestPath = path.resolve(process.cwd(), 'public/manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'public/manifest.json must exist');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.short_name, 'EGYSMASH');
  assert.equal(manifest.orientation, 'portrait');
  assert.equal(manifest.display, 'standalone');
  for (const ic of manifest.icons) {
    const abs = path.resolve(process.cwd(), 'public', ic.src.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Manifest icon missing: ${ic.src}`);
  }

  const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  assert.ok(html.includes('rel="manifest" href="./manifest.json"'), 'index.html must link manifest.json');
  assert.ok(html.includes('id="quality-picker-row"'), 'Settings modal must expose Adaptive Graphics Quality');
  assert.ok(html.includes('egy-offline-pill'), 'Social panels must transparently display Offline Preview status');

  withStorage(() => {
    const s1 = new GameStore();
    assert.equal(s1.state.settings.quality, 'auto');
    assert.equal(s1.setQualitySetting('eco'), 'eco');

    const s2 = new GameStore();
    assert.equal(s2.state.settings.quality, 'eco', 'Adaptive Graphics Quality tier must persist across reload');
  });
});
