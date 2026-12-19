import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GameStore } from '../src/state/Store.js';
import { CITIZEN_PROFILES, createCartoonCitizenMesh } from '../src/city/CityCitizens.js';
import { CANNON_RARITY_META, getRecommendedCannonBenchmark, evaluateCannonReadiness, getCannonTrackDelta } from '../src/state/EconomyBalance.js';
import { CANNON_SKINS } from '../src/game/AssetFactory.js';
import { GOLDEN_WHEEL_SEGMENTS } from '../src/ui/GoldenWheelRenderer.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

test('Overhaul QA 1: All 14 original Cartoon 3D PNG icons exist and are non-empty', () => {
  const icons = [
    'ico_heart.png',
    'ico_coin.png',
    'icon_diamond.png',
    'ico_chest.png',
    'ico_eye_horus.png',
    'nav_rewards.png',
    'nav_tournaments.png',
    'nav_home.png',
    'nav_kingdom.png',
    'nav_collection.png',
    'ico_gold_pouch.png',
    'ico_gold_stack.png',
    'ico_royal_seal.png',
    'ico_nile_boat.png',
  ];
  for (const name of icons) {
    const p = path.join(REPO_ROOT, 'public/assets/icons', name);
    assert.ok(fs.existsSync(p), `Missing 3D icon ${name}`);
    assert.ok(fs.statSync(p).size > 2000, `Icon ${name} looks unexpectedly small`);
  }
});

test('Overhaul QA 2: Kingdom World Living Human Community includes diverse men, women, and children with articulated rigs', () => {
  assert.ok(CITIZEN_PROFILES.length >= 12, 'Must have at least 12 diverse citizens');
  const roles = new Set(CITIZEN_PROFILES.map((p) => p.role));
  assert.ok(roles.has('man') && roles.has('woman') && roles.has('child'), 'Must include men, women, and children');
  const activities = new Set(CITIZEN_PROFILES.map((p) => p.activity));
  assert.ok(activities.has('talk_pair_a') && activities.has('stroll') && activities.has('play_run'));

  CITIZEN_PROFILES.forEach((profile) => {
    const mesh = createCartoonCitizenMesh(profile, null);
    assert.ok(mesh.root && mesh.torso && mesh.headPivot && mesh.leftArm && mesh.rightArm && mesh.leftLeg && mesh.rightLeg);
  });
});

test('Overhaul QA 3: Unified Hearts System tracks counts, regen timers, infinite hearts, and gold refills without data loss', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) || null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const s = new GameStore(storage);
  const startNow = 1_700_000_000_000;

  let hs = s.getHeartStatus(startNow);
  assert.equal(hs.current, 5);
  assert.equal(hs.max, 5);
  assert.equal(hs.isFull, true);

  // Spend 2 hearts and advance 31 minutes -> should naturally regenerate +1 heart!
  s.state.lives = 3;
  s.state.livesUpdatedAt = startNow;
  hs = s.getHeartStatus(startNow + 31 * 60 * 1000);
  assert.equal(hs.current, 4);
  assert.equal(hs.isFull, false);
  assert.ok(hs.formattedTimer.includes(':'), 'Should expose MM:SS regen countdown');

  // Refill with Gold (250)
  const goldBefore = s.state.coins;
  const ref = s.refillHeartsWithGold(250, startNow + 31 * 60 * 1000);
  assert.equal(ref.ok, true);
  assert.equal(s.state.lives, 5);
  assert.equal(s.state.coins, goldBefore - 250);

  // Grant 60 mins infinite hearts
  const inf = s.grantInfiniteHearts(60, startNow);
  assert.equal(inf.isInfinite, true);
  assert.ok(inf.infiniteRemainingSec >= 3599);
});

test('Overhaul QA 4: Interactive Golden Streak Wheel grants real persistent rewards & enforces daily free spin protection', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) || null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const s = new GameStore(storage);
  assert.equal(GOLDEN_WHEEL_SEGMENTS.length, 8);
  assert.equal(s.canFreeWheelSpin(), true);

  const coinsBefore = s.state.coins;
  const r1 = s.claimWheelSpinReward({ kind: 'coins', amount: 500 }, 0);
  assert.equal(r1.ok, true);
  assert.equal(r1.isFree, true);
  assert.equal(s.state.coins, coinsBefore + 500);
  assert.equal(s.canFreeWheelSpin(), false, 'Second spin same day must not be free');

  // Paid bonus spin costs 150 Gold and awards 12 Gems
  const gemsBefore = s.state.diamonds;
  const r2 = s.claimWheelSpinReward({ kind: 'diamonds', amount: 12 }, 150);
  assert.equal(r2.ok, true);
  assert.equal(r2.isFree, false);
  assert.equal(s.state.coins, coinsBefore + 500 - 150);
  assert.equal(s.state.diamonds, gemsBefore + 12);
});

test('Overhaul QA 5: EconomyBalance links level difficulty to recommended cannon power and measurable Current->Next stat deltas', () => {
  const b1 = getRecommendedCannonBenchmark(1);
  const b10 = getRecommendedCannonBenchmark(10);
  const b20 = getRecommendedCannonBenchmark(20);
  assert.ok(b1.recommendedPower < b10.recommendedPower && b10.recommendedPower < b20.recommendedPower);

  // Verify persistent IDs are preserved across all 5 cannons + rarity metadata
  const ids = CANNON_SKINS.map((c) => c.id);
  for (const reqId of ['giza', 'prism', 'horus', 'ra_solar', 'anubis']) {
    assert.ok(ids.includes(reqId), `Persistent cannon ID ${reqId} must remain intact`);
    assert.ok(CANNON_RARITY_META[reqId], `Missing rarity meta for ${reqId}`);
  }

  const skin = CANNON_SKINS[0];
  const up = { power: 1, sight: 1, charge: 1 };
  const dp = getCannonTrackDelta(skin, up, { powerMult: 1, sightBonus: 0 }, 'power');
  const ds = getCannonTrackDelta(skin, up, { powerMult: 1, sightBonus: 0 }, 'sight');
  const dc = getCannonTrackDelta(skin, up, { powerMult: 1, sightBonus: 0 }, 'charge');
  assert.equal(dp.currentText, '×1.00');
  assert.equal(dp.nextText, '×1.04');
  assert.equal(ds.currentText, '8 •');
  assert.equal(ds.nextText, '9 •');
  assert.equal(dc.currentText, '260ms');
  assert.equal(dc.nextText, '250ms');

  const readyLv1 = evaluateCannonReadiness(1, { cannonLevel: 1, powerMult: 1.0, sightDots: 8, fireIntervalSec: 0.26 });
  const underLv15 = evaluateCannonReadiness(15, { cannonLevel: 1, powerMult: 1.0, sightDots: 8, fireIntervalSec: 0.26 });
  assert.equal(readyLv1.status, 'optimal');
  assert.equal(underLv15.status, 'upgrade_recommended');
});

test('Overhaul QA 6: Exact 5 bottom-nav destinations, Missions title, Cairo typography, and hidden scrollbars verified in HTML/CSS', () => {
  const html = fs.readFileSync(path.join(REPO_ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(REPO_ROOT, 'src/styles.css'), 'utf8');

  for (const lbl of ['المكافآت', 'البطولات', 'الرئيسية', 'مملكتي', 'مجموعتي']) {
    assert.ok(html.includes(`>${lbl}</span>`), `Missing required 5-item bottom nav label: ${lbl}`);
  }
  assert.ok(html.includes('المهام والمكافآت'), 'Missions header must display المهام والمكافآت');
  assert.ok(html.includes('id="golden-wheel-canvas"'), 'Golden Streak Wheel must include 360-degree interactive canvas');
  assert.ok(css.includes('scrollbar-width: none'), 'Store and modal scroll areas must hide desktop scrollbars');
  assert.ok(css.includes('touch-action: pan-y'), 'Touch momentum scrolling must be enabled');
});
