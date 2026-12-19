import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

test('Milestone 2: Cairo Arabic typography & EGYSMASH Royal Blue branding replace legacy crimson metadata', () => {
  const html = fs.readFileSync(path.join(REPO_ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(REPO_ROOT, 'src/styles.css'), 'utf8');

  assert.match(html, /family=Cairo:wght@/, 'Cairo Google Font must be loaded in index.html');
  assert.match(html, /theme-color" content="#10348c"/, 'Theme color must use EGYSMASH Royal Lapis Blue');
  assert.doesNotMatch(html, /#7d0933|#8a0c39|#b51045/i, 'Legacy crimson Royal-Smash colors must be removed from index.html');
  assert.match(css, /--font-display:\s*'Cairo'/, 'Primary display font must be Cairo');
  assert.match(css, /--font-ui:\s*'Cairo'/, 'Primary UI font must be Cairo');
});

test('Milestone 2: All required screens, modals, visible dual-currency pills, and 5-item bottom navs exist cleanly', () => {
  const html = fs.readFileSync(path.join(REPO_ROOT, 'index.html'), 'utf8');

  // Required screens & panels
  const requiredIds = [
    'screen-loading',
    'screen-lobby',
    'screen-game',
    'screen-city',
    'panel-shop',
    'panel-leaderboard',
    'panel-team',
    'panel-levels',
    'modal-char-upgrade',
    'modal-cannon-upgrade',
    'modal-balls',
    'modal-season-pass',
    'modal-missions',
    'modal-daily',
    'modal-boatrace',
    'modal-towertrap',
    'modal-streakwheel',
    'modal-settings',
    'modal-profile',
    'modal-win',
    'modal-lose',
    'modal-city-building',
  ];
  for (const id of requiredIds) {
    assert.ok(html.includes(`id="${id}"`), `Missing required screen/modal #${id}`);
  }

  // Visible Gold & Gems pills on both Home Lobby and Kingdom City
  assert.ok(html.includes('id="btn-diamonds-quick"') && !html.includes('<span class="hidden" id="btn-diamonds-quick"'));
  assert.ok(html.includes('id="lobby-coins"') && html.includes('id="lobby-diamonds"'));
  assert.ok(html.includes('id="city-coins-val"') && html.includes('id="city-gems-val"'));

  // Exactly 5 bottom-nav items in both Lobby & Kingdom City
  const lobbyNavTabs = (html.match(/class="nav-tab/g) || []).length;
  const cityNavTabs = (html.match(/class="city-nav-item/g) || []).length;
  assert.equal(lobbyNavTabs, 5, 'Lobby must have exactly 5 bottom navigation items');
  assert.equal(cityNavTabs, 5, 'Kingdom City must have exactly 5 bottom navigation items');
});
