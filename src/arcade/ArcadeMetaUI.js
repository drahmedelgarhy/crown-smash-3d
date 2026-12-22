// EGYSMASH Arcade — Unified Meta Hub Controller
// Connects the bright Candy-3D Arcade shell to ALL existing Store systems:
//   - Unified Resources: Gold, Gems, Hearts (w/ live regen & refill)
//   - 5-Item Bottom Navigation: Rewards/Shop, Tournaments/Events, Home, Kingdom 3D, Collection & Season
//   - Real Bundles/Offers, Boosters Refills, Cannon Upgrades (w/ EconomyBalance deltas)
//   - Nile Boat Race, Tower Trap, Real Spinning Golden Wheel (zero emojis!), Missions (Daily/Weekly/Seasonal/Achievements), Leaderboard & Teams
//   - Cannons, Heroes, Special Balls (live 3D projectile swaps!), Lion Outfits, Season 1 Eye of Horus Free Track
// STRICT POLICY: ZERO flat SVGs, ZERO OS emojis, ZERO fake real-money IAP (honestly marked "Coming Soon").

import { store, DAILY_MILESTONES, EGYPT_TEAMS } from '../state/Store.js';
import { BALL_CATALOG, LION_OUTFIT_CATALOG, SEASON_TRACK_SCHEMA } from '../state/SeasonSystem.js';
import { getRecommendedCannonBenchmark, getCannonTrackDelta } from '../state/EconomyBalance.js';
import { CANNON_SKINS, HERO_CATALOG } from '../game/AssetFactory.js';
import { MonetizationService } from '../services/MonetizationService.js';

const monetization = new MonetizationService();

const BOOSTER_META = [
  { id: 'mega', icon: './assets/icons/ico_mega.png', nameAr: 'كرة عملاقة', nameEn: 'Mega Ball', descAr: 'تسحق الصناديق والموج بضربة واحدة', descEn: 'Heavy golden smash ball', costGold: 110 },
  { id: 'rocket', icon: './assets/icons/ico_rocket.png', nameAr: 'قنبلة صاروخية', nameEn: 'Rocket Blast', descAr: 'انفجار شعاعي يحطم الجوار', descEn: 'Radial explosion on impact', costGold: 120 },
  { id: 'infinity', icon: './assets/icons/ico_triple.png', nameAr: 'الضربة الثلاثية', nameEn: 'Triple Shot', descAr: '3 كرات منتشرة معاً', descEn: '3 spread cannonballs at once', costGold: 100 },
  { id: 'star', icon: './assets/icons/ico_star.png', nameAr: 'نجمة الصاعقة', nameEn: 'Star Orb', descAr: 'سرعة خارقة وضرر مضاعف', descEn: 'High-speed super orb', costGold: 110 },
];

const SHOP_BUNDLES = [
  { id: 'b_all_boosters', icon: './assets/icons/ico_chest.png', titleAr: 'حزمة المساعدات الشاملة', titleEn: 'All Boosters Pack', descAr: '×2 عملاقة + ×2 قنبلة + ×2 ثلاثية + ×2 نجمة', descEn: '×2 Mega, Rocket, Triple, Star', currency: 'coins', cost: 600, grant: { boosters: { mega: 2, rocket: 2, infinity: 2, star: 2 } } },
  { id: 'b_daily_crate', icon: './assets/icons/ico_gift.png', titleAr: 'صندوق القوة اليومي', titleEn: 'Daily Power Crate', descAr: '+250 ذهب + ×1 من كل معزز', descEn: '+250 Gold + ×1 every booster', currency: 'diamonds', cost: 12, grant: { coins: 250, boosters: { mega: 1, rocket: 1, infinity: 1, star: 1 } } },
  { id: 'b_gold_pouch', icon: './assets/icons/ico_gold_pouch.png', titleAr: 'كيس الذهب الملكي', titleEn: 'Royal Gold Pouch', descAr: '+800 ذهب فوري للترقيات والعروض', descEn: '+800 Gold instantly', currency: 'diamonds', cost: 18, grant: { coins: 800 } },
];

const WHEEL_PRIZES = [
  { id: 'w_c250', ar: '+250 ذهب', en: '+250 Gold', short: '250', kind: 'coins', amount: 250, icon: './assets/icons/ico_coin.png', a: '#1b64e0', b: '#0d368e' },
  { id: 'w_g6', ar: '+6 جواهر', en: '+6 Gems', short: '6', kind: 'diamonds', amount: 6, icon: './assets/icons/icon_diamond.png', a: '#8b2cf5', b: '#4f1299' },
  { id: 'w_st2', ar: '×2 نجمة', en: '×2 Star', short: '×2', kind: 'booster', booster: 'star', amount: 2, icon: './assets/icons/ico_star.png', a: '#12b86a', b: '#087542' },
  { id: 'w_pt120', ar: '+120 سلسلة', en: '+120 Pts', short: '120', kind: 'points', amount: 120, icon: './assets/icons/ico_flame.png', a: '#f59f00', b: '#b85c00' },
  { id: 'w_c500', ar: '+500 ذهب', en: '+500 Gold', short: '500', kind: 'coins', amount: 500, icon: './assets/icons/ico_gold_stack.png', a: '#e62e5c', b: '#941034' },
  { id: 'w_g12', ar: '+12 جوهرة', en: '+12 Gems', short: '12', kind: 'diamonds', amount: 12, icon: './assets/icons/icon_diamond.png', a: '#0ca8c4', b: '#066278' },
  { id: 'w_rk2', ar: '×2 قنبلة', en: '×2 Rocket', short: '×2', kind: 'booster', booster: 'rocket', amount: 2, icon: './assets/icons/ico_rocket.png', a: '#6b32eb', b: '#3d1296' },
  { id: 'w_c350', ar: '+350 ذهب', en: '+350 Gold', short: '350', kind: 'coins', amount: 350, icon: './assets/icons/ico_coin.png', a: '#1e78e8', b: '#103e94' },
];

const AR_TEXT = {
  mLevels: 'اربح 3 أدوار', mSmash: 'اسحق 40 قطعة', mUpgrade: 'رقّ المدفع مرة', mBoosters: 'استخدم 2 معزز', mTnt: 'فجّر 2 هدف متفجر',
  wkMissionLevels: 'اربح 8 أدوار هذا الأسبوع', wkMissionSmash: 'حطّم 80 قطعة', wkMissionUpgrades: 'نفّذ 5 ترقيات', wkMissionCity: 'نفّذ 3 مهام بالمملكة',
  smArenaWins: 'اربح 3 أدوار بالموسم', smSmashPieces: 'اسحق 30 قطعة', smCityActions: 'نفّذ مهمتين بالمملكة', smWorkshopUpg: 'رقّ الورشة مرتين',
  achFirstWin: 'أول انتصار', achFirstWinDesc: 'أكمل دورك الأول', achTenLevels: 'بطل العشرة', achTenLevelsDesc: 'أكمل 10 أدوار', achStars15: 'جامع النجوم', achStars15Desc: 'اجمع 15 نجمة',
  achSmash100: 'محطّم 100 قطعة', achLionLv5: 'أسد المستوى 5', achBallCollector: 'جامع الكرات', achCityBuilder: 'بنّاء المملكة', achEmpireZones: 'فاتح الأراضي', achSeasonXp: 'نجم الموسم', achWinStreak: 'سلسلة 5 انتصارات',
  skinGiza: 'مدفع الجيزة', skinGizaDesc: 'كلاسيكي متوازن', skinPrism: 'منشور النيل', skinPrismDesc: '+8% قوة', skinHorus: 'حورس المزدوج', skinHorusDesc: '+15% قوة',
  skinRaSolar: 'شمس رع', skinRaSolarDesc: '+22% قوة', skinAnubis: 'أنوبيس الصاعق', skinAnubisDesc: '+30% قوة',
  heroYoungPharaoh: 'الفرعون الصغير', heroYoungPharaohDesc: '+10% ذهب', heroKarnakEngineer: 'مهندس الكرنك', heroKarnakEngineerDesc: '+2 كرات + دقة',
  heroNileMage: 'ساحرة النيل', heroNileMageDesc: '+15% ذهب +12% قوة', heroDesertGuardian: 'حارس الصحراء', heroDesertGuardianDesc: 'درع ووفرة كرات',
  ballRoyalBlue: 'الأزرق الملكي', ballSolarGold: 'ذهب الشمس', ballHorusAmethyst: 'جمشت حورس', ballFireball: 'كرة النار', ballIceBall: 'كرة الجليد', ballEmeraldBlast: 'انفجار الزمرد', ballEmeraldBall: 'كرة الزمرد', ballRainbowMeteor: 'نيزك قوس قزح', ballRainbowBall: 'كرة قوس قزح',
  outfitPharaohDefault: 'الفرعون الذهبي', outfitScarabEmerald: 'جعران الزمرد (موسمي)', outfitSunKingGold: 'ملك الشمس', outfitAnubisPurple: 'أنوبيس الملكي', outfitNileGuardian: 'حارس النيل',
  seasonCoins500: '+500 ذهب', seasonMega2: '×2 كرة عملاقة', seasonCosmeticScarab: 'زي جعران الزمرد', seasonGrandChest: 'الصندوق الأعظم (2500 ذهب + 25 جوهرة)',
};

const EN_TEXT = {
  mLevels: 'Win 3 Levels', mSmash: 'Smash 40 Pieces', mUpgrade: 'Upgrade Cannon 1×', mBoosters: 'Use 2 Boosters', mTnt: 'Clear 2 Explosive',
  wkMissionLevels: 'Win 8 Levels This Week', wkMissionSmash: 'Smash 80 Pieces', wkMissionUpgrades: 'Do 5 Upgrades', wkMissionCity: '3 Kingdom Actions',
  smArenaWins: 'Win 3 Season Levels', smSmashPieces: 'Smash 30 Pieces', smCityActions: '2 Kingdom Actions', smWorkshopUpg: '2 Workshop Upgrades',
  achFirstWin: 'First Victory', achFirstWinDesc: 'Complete Level 1', achTenLevels: 'Ten Levels Cleared', achStars15: 'Star Collector', achStars15Desc: 'Collect 15 stars',
  achSmash100: 'Smash 100 Pieces', achLionLv5: 'Lion Level 5', achBallCollector: 'Ball Collector', achCityBuilder: 'Kingdom Builder', achEmpireZones: 'Land Unlocker', achSeasonXp: 'Season Star', achWinStreak: '5 Win Streak',
  skinGiza: 'Giza Royal', skinGizaDesc: 'Balanced starter', skinPrism: 'Nile Prism', skinPrismDesc: '+8% Power', skinHorus: 'Twin Horus', skinHorusDesc: '+15% Power',
  skinRaSolar: 'Solar Ra', skinRaSolarDesc: '+22% Power', skinAnubis: 'Anubis Shock', skinAnubisDesc: '+30% Power',
  heroYoungPharaoh: 'Young Pharaoh', heroYoungPharaohDesc: '+10% Gold', heroKarnakEngineer: 'Karnak Engineer', heroKarnakEngineerDesc: '+2 Balls + Sight',
  heroNileMage: 'Nile Mage', heroNileMageDesc: '+15% Gold +12% Power', heroDesertGuardian: 'Desert Guardian', heroDesertGuardianDesc: 'Extra balls & power',
  ballRoyalBlue: 'Royal Blue', ballSolarGold: 'Solar Gold', ballHorusAmethyst: 'Horus Amethyst', ballFireball: 'Fireball', ballIceBall: 'Ice Ball', ballEmeraldBlast: 'Emerald Blast', ballEmeraldBall: 'Emerald Ball', ballRainbowMeteor: 'Rainbow Meteor', ballRainbowBall: 'Rainbow Ball',
  outfitPharaohDefault: 'Golden Pharaoh', outfitScarabEmerald: 'Emerald Scarab', outfitSunKingGold: 'Sun King', outfitAnubisPurple: 'Royal Anubis', outfitNileGuardian: 'Nile Guardian',
  seasonCoins500: '+500 Gold', seasonMega2: '×2 Mega Ball', seasonCosmeticScarab: 'Emerald Scarab Outfit', seasonGrandChest: 'Grand Chest (2500 Gold + 25 Gems)',
};

export function formatNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

export class ArcadeMetaUI {
  constructor(root, { isAr, onPlayLevel, onOpenSettings, onLoadoutChanged, onJumpClassicCity, onSound }) {
    this.root = root;
    this.isAr = isAr;
    this.onPlayLevel = onPlayLevel;
    this.onOpenSettings = onOpenSettings;
    this.onLoadoutChanged = onLoadoutChanged;
    this.onJumpClassicCity = onJumpClassicCity;
    this.onSound = onSound;

    this.activeTab = 'home';
    this.shopSub = 'offers';
    this.tournSub = 'events';
    this.missSub = 'daily';
    this.boardScope = 'GLOBAL';
    this.colSub = 'cannons';
    this.visible = false;

    this.wheelAngle = -Math.PI / 2 - Math.PI / WHEEL_PRIZES.length;
    this.wheelSpinning = false;
    this.wheelWinIdx = -1;
    this.wheelIcons = {};
    this._toastTimer = null;
    this._heartTick = null;

    this._mount();
    this._preloadWheelIcons();
    this._heartTick = setInterval(() => this.refreshTopBar(), 15000);
  }

  _txt(key) {
    return (this.isAr() ? AR_TEXT[key] : EN_TEXT[key]) || key;
  }

  _preloadWheelIcons() {
    WHEEL_PRIZES.forEach((p) => {
      if (!this.wheelIcons[p.icon]) {
        const im = new Image();
        im.src = p.icon;
        im.onload = () => {
          if (this.activeTab === 'tournaments' && this.tournSub === 'events') this._drawWheel();
        };
        this.wheelIcons[p.icon] = im;
      }
    });
  }

  _mount() {
    this.elTopbar = document.createElement('div');
    this.elTopbar.className = 'arc-topbar hidden';
    this.elTopbar.id = 'arc-topbar';
    this.elTopbar.innerHTML = `
      <button class="arc-avatar-chip" id="arc-btn-profile" type="button" aria-label="Profile">
        <img src="./assets/icons/hero_young_pharaoh.png" id="arc-avatar-img" alt="Hero" draggable="false"/>
      </button>
      <div class="arc-res-group">
        <button class="arc-res-pill" id="arc-pill-gold" type="button">
          <img src="./assets/icons/ico_coin.png" alt="Gold" draggable="false"/>
          <span id="arc-val-gold">0</span>
        </button>
        <button class="arc-res-pill" id="arc-pill-gems" type="button">
          <img src="./assets/icons/icon_diamond.png" alt="Gems" draggable="false"/>
          <span id="arc-val-gems">0</span>
        </button>
        <button class="arc-res-pill" id="arc-pill-hearts" type="button">
          <img src="./assets/icons/ico_heart.png" alt="Hearts" draggable="false"/>
          <span id="arc-val-hearts">5/5</span>
          <span class="arc-res-plus" id="arc-hearts-plus">+</span>
        </button>
      </div>
      <button class="arc-topbar-gear" id="arc-top-gear" type="button" aria-label="Settings">
        <img src="./assets/arcade/ico_gear_3d.png" alt="Settings" draggable="false"/>
      </button>
    `;

    this.elLobby = document.createElement('div');
    this.elLobby.className = 'arc-lobby hidden';
    this.elLobby.id = 'arc-lobby';
    this.elLobby.innerHTML = `
      <div class="arc-lobby-logo">
        <img class="arc-logo-3d-img" src="./assets/arcade/logo_egysmash_3d.png" alt="EGYSMASH" draggable="false"/>
      </div>
      <div class="arc-lobby-mid">
        <div class="arc-side-col">
          <button class="arc-act-btn amber" id="arc-act-daily" type="button">
            <img src="./assets/icons/ico_gift.png" alt="Daily" draggable="false"/>
            <span id="arc-lbl-daily">هدية يومية</span>
            <i class="arc-notif-dot hidden" id="arc-dot-daily">!</i>
          </button>
          <button class="arc-act-btn teal" id="arc-act-missions" type="button">
            <img src="./assets/icons/ico_missions.png" alt="Missions" draggable="false"/>
            <span id="arc-lbl-missions">المهام</span>
            <i class="arc-notif-dot hidden" id="arc-dot-missions">!</i>
          </button>
        </div>
        <div class="arc-side-col">
          <button class="arc-act-btn purple" id="arc-act-wheel" type="button">
            <img src="./assets/icons/ico_star.png" alt="Wheel" draggable="false"/>
            <span id="arc-lbl-wheel">عجلة الحظ</span>
            <i class="arc-notif-dot hidden" id="arc-dot-wheel">!</i>
          </button>
          <button class="arc-act-btn" id="arc-act-season" type="button">
            <img src="./assets/icons/ico_eye_horus.png" alt="Season" draggable="false"/>
            <span id="arc-lbl-season">الموسم</span>
            <i class="arc-notif-dot hidden" id="arc-dot-season">!</i>
          </button>
        </div>
      </div>
      <div class="arc-lobby-cta">
        <div class="arc-lobby-lvl-meta" id="arc-lobby-meta"></div>
        <button class="arc-hero-play" id="arc-lobby-play" type="button">
          <span id="arc-lobby-play-txt">العب</span>
        </button>
      </div>
    `;

    this.elSheet = document.createElement('div');
    this.elSheet.className = 'arc-sheet hidden';
    this.elSheet.id = 'arc-sheet';
    this.elSheet.innerHTML = `
      <div class="arc-sheet-head">
        <h2 id="arc-sheet-title"></h2>
        <button class="arc-close-x" id="arc-sheet-close" type="button" aria-label="Close">
          <img class="arc-ico-3d closex" src="./assets/arcade/ico_close_x_3d.png" alt="Close" draggable="false"/>
        </button>
      </div>
      <div class="arc-subtabs" id="arc-sheet-subtabs"></div>
      <div class="arc-sheet-body" id="arc-sheet-body"></div>
    `;

    this.elDock = document.createElement('div');
    this.elDock.className = 'arc-dock hidden';
    this.elDock.id = 'arc-dock';
    const dockItems = [
      { id: 'shop', icon: './assets/icons/nav_rewards.png', ar: 'المكافآت', en: 'Shop' },
      { id: 'tournaments', icon: './assets/icons/nav_tournaments.png', ar: 'البطولات', en: 'Events' },
      { id: 'home', icon: './assets/icons/nav_home.png', ar: 'الرئيسية', en: 'Home' },
      { id: 'kingdom', icon: './assets/icons/nav_kingdom.png', ar: 'مملكتي', en: 'Kingdom' },
      { id: 'collection', icon: './assets/icons/nav_collection.png', ar: 'مجموعتي', en: 'Collection' },
    ];
    this.elDock.innerHTML = dockItems.map((it) => `
      <button class="arc-dock-btn" data-tab="${it.id}" type="button">
        <img src="${it.icon}" alt="${it.en}" draggable="false"/>
        <span data-ar="${it.ar}" data-en="${it.en}">${it.ar}</span>
        <i class="arc-notif-dot hidden" id="arc-dock-dot-${it.id}">!</i>
      </button>
    `).join('');

    this.elModal = document.createElement('div');
    this.elModal.className = 'arc-modal-backdrop hidden';
    this.elModal.id = 'arc-meta-modal';
    this.elModal.innerHTML = `
      <div class="arc-prelevel-card" style="max-height:82vh;display:flex;flex-direction:column;">
        <div class="arc-prelevel-header">
          <button class="arc-close-x" id="arc-meta-modal-close" type="button" aria-label="Close">
            <img class="arc-ico-3d closex" src="./assets/arcade/ico_close_x_3d.png" alt="Close" draggable="false"/>
          </button>
          <div class="arc-prelevel-title" id="arc-meta-modal-title"></div>
        </div>
        <div class="arc-prelevel-body" id="arc-meta-modal-body" style="overflow-y:auto;text-align:start;display:flex;flex-direction:column;gap:8px;"></div>
      </div>
    `;

    this.elToast = document.createElement('div');
    this.elToast.className = 'arc-toast';
    this.elToast.id = 'arc-toast';

    const stage = this.root.querySelector('.arc-stage') || this.root;
    stage.appendChild(this.elTopbar);
    stage.appendChild(this.elLobby);
    stage.appendChild(this.elSheet);
    stage.appendChild(this.elDock);
    stage.appendChild(this.elModal);
    stage.appendChild(this.elToast);

    this._bindEvents();
  }

  _bindEvents() {
    this.elTopbar.querySelector('#arc-btn-profile').onclick = () => this.openProfileModal();
    this.elTopbar.querySelector('#arc-pill-gold').onclick = () => this.openTab('shop', 'offers');
    this.elTopbar.querySelector('#arc-pill-gems').onclick = () => this.openTab('shop', 'offers');
    this.elTopbar.querySelector('#arc-pill-hearts').onclick = () => this._handleHeartClick();
    this.elTopbar.querySelector('#arc-top-gear').onclick = () => this.onOpenSettings();

    this.elLobby.querySelector('#arc-act-daily').onclick = () => this.openDailyGiftModal();
    this.elLobby.querySelector('#arc-act-missions').onclick = () => { this.tournSub = 'missions'; this.openTab('tournaments'); };
    this.elLobby.querySelector('#arc-act-wheel').onclick = () => { this.tournSub = 'events'; this.openTab('tournaments'); };
    this.elLobby.querySelector('#arc-act-season').onclick = () => { this.colSub = 'season'; this.openTab('collection'); };
    this.elLobby.querySelector('#arc-lobby-play').onclick = () => {
      this.hideShell();
      this.onPlayLevel(store.state.currentLevel || 1);
    };

    this.elSheet.querySelector('#arc-sheet-close').onclick = () => this.openTab('home');
    this.elModal.querySelector('#arc-meta-modal-close').onclick = () => this.elModal.classList.add('hidden');
    this.elDock.querySelectorAll('.arc-dock-btn').forEach((btn) => {
      btn.onclick = () => this.openTab(btn.dataset.tab);
    });
  }

  toast(msg) {
    this.elToast.textContent = msg;
    this.elToast.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.elToast.classList.remove('show'), 2100);
  }

  showShell(tab = 'home') {
    this.visible = true;
    this.elTopbar.classList.remove('hidden');
    this.elDock.classList.remove('hidden');
    this.openTab(tab);
  }

  hideShell() {
    this.visible = false;
    this.elTopbar.classList.add('hidden');
    this.elLobby.classList.add('hidden');
    this.elSheet.classList.add('hidden');
    this.elDock.classList.add('hidden');
    this.elModal.classList.add('hidden');
  }

  _hasClaimableSeason() {
    const xp = store.state.seasonXp || 0;
    const claimed = store.state.claimedSeasonFreeTiers || [];
    return SEASON_TRACK_SCHEMA.tiers.some((t) => xp >= t.xpRequired && !claimed.includes(t.tier));
  }

  _hasClaimableEvents() {
    const br = store.state.boatRace;
    const tt = store.state.towerTrap;
    return (
      (br && br.playerWins >= br.targetWins) ||
      (tt && tt.step >= tt.maxSteps) ||
      store.canFreeWheelSpin() ||
      store.hasUnclaimedMissions()
    );
  }

  refreshTopBar(levelInfo = null) {
    const ar = this.isAr();
    const s = store.state;
    const hs = store.getHeartStatus();
    const heroSpec = HERO_CATALOG.find((h) => h.id === s.equippedHero) || HERO_CATALOG[0];

    this.elTopbar.querySelector('#arc-avatar-img').src = heroSpec.icon;
    this.elTopbar.querySelector('#arc-val-gold').textContent = formatNum(s.coins);
    this.elTopbar.querySelector('#arc-val-gems').textContent = formatNum(s.diamonds);
    this.elTopbar.querySelector('#arc-val-hearts').textContent = hs.isInfinite
      ? hs.formattedTimer
      : hs.isFull
        ? `${hs.current}/${hs.max}`
        : `${hs.current} ${hs.formattedTimer}`;
    this.elTopbar.querySelector('#arc-hearts-plus').style.display = hs.isFull || hs.isInfinite ? 'none' : 'inline-flex';

    // Labels & dots
    this.elLobby.querySelector('#arc-lbl-daily').textContent = ar ? 'هدية يومية' : 'Daily';
    this.elLobby.querySelector('#arc-lbl-missions').textContent = ar ? 'المهام' : 'Missions';
    this.elLobby.querySelector('#arc-lbl-wheel').textContent = ar ? 'عجلة الحظ' : 'Wheel';
    this.elLobby.querySelector('#arc-lbl-season').textContent = ar ? 'الموسم' : 'Season';

    const dailyReady = store.canClaimDailyGift();
    const missionsReady = store.hasUnclaimedMissions();
    const wheelReady = store.canFreeWheelSpin();
    const seasonReady = this._hasClaimableSeason();
    this.elLobby.querySelector('#arc-dot-daily').classList.toggle('hidden', !dailyReady);
    this.elLobby.querySelector('#arc-dot-missions').classList.toggle('hidden', !missionsReady);
    this.elLobby.querySelector('#arc-dot-wheel').classList.toggle('hidden', !wheelReady);
    this.elLobby.querySelector('#arc-dot-season').classList.toggle('hidden', !seasonReady);

    this.elDock.querySelectorAll('.arc-dock-btn').forEach((btn) => {
      const sp = btn.querySelector('span');
      if (sp) sp.textContent = ar ? sp.dataset.ar : sp.dataset.en;
      btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
    });
    const dotT = this.elDock.querySelector('#arc-dock-dot-tournaments');
    if (dotT) dotT.classList.toggle('hidden', !this._hasClaimableEvents());
    const dotC = this.elDock.querySelector('#arc-dock-dot-collection');
    if (dotC) dotC.classList.toggle('hidden', !seasonReady);

    const curLv = s.currentLevel || 1;
    const diff = levelInfo?.difficulty || (curLv % 10 === 0 ? 'super_hard' : curLv % 5 === 0 ? 'hard' : 'normal');
    const diffLbl = ar
      ? (diff === 'super_hard' ? 'صعب جداً' : diff === 'hard' ? 'صعب' : 'عادي')
      : (diff === 'super_hard' ? 'SUPER HARD' : diff === 'hard' ? 'HARD' : 'NORMAL');
    const totalStars = Object.values(s.levelStars || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    this.elLobby.querySelector('#arc-lobby-meta').innerHTML = `
      <span>${ar ? `الدور ${formatNum(curLv)}` : `Level ${formatNum(curLv)}`}</span>
      <span class="arc-diff-chip ${diff}">${diffLbl}</span>
      <img src="./assets/icons/ico_star.png" style="width:16px;height:16px;object-fit:contain;" alt="Stars" draggable="false"/>
      <span>${formatNum(totalStars)}</span>
    `;
    this.elLobby.querySelector('#arc-lobby-play-txt').textContent = ar ? `العب — ${formatNum(curLv)}` : `Play ${formatNum(curLv)}`;
  }

  _handleHeartClick() {
    const ar = this.isAr();
    const hs = store.getHeartStatus();
    if (hs.isFull || hs.isInfinite) {
      this.toast(ar ? 'قلوبك ممتلئة وجاهزة للعب!' : 'Your hearts are full!');
      return;
    }
    const res = store.refillHeartsWithGold(250);
    if (res.ok) {
      this.onSound('win', 0.8);
      this.toast(ar ? 'تمت تعبئة القلوب 5/5!' : 'Hearts refilled to 5/5!');
      this.refreshTopBar();
    } else {
      this.toast(ar ? 'تحتاج 250 ذهب لتعبئة القلوب' : 'Need 250 Gold to refill hearts');
    }
  }

  openTab(tab, sub = null) {
    this.activeTab = tab;
    if (sub) {
      if (tab === 'shop') this.shopSub = sub;
      if (tab === 'tournaments') this.tournSub = sub;
      if (tab === 'collection') this.colSub = sub;
    }
    this.refreshTopBar();
    if (tab === 'home') {
      this.elSheet.classList.add('hidden');
      this.elLobby.classList.remove('hidden');
      return;
    }
    this.elLobby.classList.add('hidden');
    this.elSheet.classList.remove('hidden');
    this._renderSheet();
  }

  _renderSheet() {
    const ar = this.isAr();
    const titleEl = this.elSheet.querySelector('#arc-sheet-title');
    const subEl = this.elSheet.querySelector('#arc-sheet-subtabs');
    const bodyEl = this.elSheet.querySelector('#arc-sheet-body');
    subEl.innerHTML = '';
    bodyEl.innerHTML = '';

    if (this.activeTab === 'shop') {
      titleEl.textContent = ar ? 'المتجر والعروض' : 'Shop & Offers';
      this._renderSubtabs(subEl, [
        { id: 'offers', label: ar ? 'العروض' : 'Offers' },
        { id: 'boosters', label: ar ? 'المعززات' : 'Boosters' },
        { id: 'upgrades', label: ar ? 'ترقية المدفع' : 'Upgrades' },
      ], this.shopSub, (id) => { this.shopSub = id; this._renderSheet(); });
      this._renderShopBody(bodyEl);
    } else if (this.activeTab === 'tournaments') {
      titleEl.textContent = ar ? 'البطولات والتحديات' : 'Events & Tournaments';
      this._renderSubtabs(subEl, [
        { id: 'events', label: ar ? 'الفعاليات والعجلة' : 'Events & Wheel' },
        { id: 'missions', label: ar ? 'المهام' : 'Missions' },
        { id: 'ranks', label: ar ? 'الترتيب والفرق' : 'Ranks & Teams' },
      ], this.tournSub, (id) => { this.tournSub = id; this._renderSheet(); });
      this._renderTournBody(bodyEl);
    } else if (this.activeTab === 'kingdom') {
      titleEl.textContent = ar ? 'مملكتي ثلاثية الأبعاد' : 'My 3D Kingdom';
      this._renderKingdomBody(bodyEl);
    } else if (this.activeTab === 'collection') {
      titleEl.textContent = ar ? 'مجموعتي والموسم' : 'Collection & Season';
      this._renderSubtabs(subEl, [
        { id: 'cannons', label: ar ? 'المدافع' : 'Cannons' },
        { id: 'balls', label: ar ? 'الكرات' : 'Balls' },
        { id: 'heroes', label: ar ? 'الأبطال والأسد' : 'Heroes & Lion' },
        { id: 'season', label: ar ? 'الموسم 1' : 'Season 1' },
      ], this.colSub, (id) => { this.colSub = id; this._renderSheet(); });
      this._renderCollectionBody(bodyEl);
    }
  }

  _renderSubtabs(container, items, active, onPick) {
    items.forEach((it) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `arc-subtab ${it.id === active ? 'active' : ''}`;
      b.textContent = it.label;
      b.onclick = () => onPick(it.id);
      container.appendChild(b);
    });
  }

  _costPill(currency, cost) {
    const ico = currency === 'diamonds' ? './assets/icons/icon_diamond.png' : './assets/icons/ico_coin.png';
    return `<img src="${ico}" alt="${currency}" draggable="false"/><span>${formatNum(cost)}</span>`;
  }

  // ==================== SHOP & OFFERS ====================
  _renderShopBody(body) {
    const ar = this.isAr();
    const s = store.state;
    if (this.shopSub === 'offers') {
      SHOP_BUNDLES.forEach((bnd) => {
        const card = document.createElement('div');
        card.className = 'arc-card featured';
        card.innerHTML = `
          <div class="arc-row">
            <div class="arc-card-ico"><img src="${bnd.icon}" alt="" draggable="false"/></div>
            <div class="arc-card-info">
              <div class="arc-card-title">${ar ? bnd.titleAr : bnd.titleEn}</div>
              <div class="arc-card-sub">${ar ? bnd.descAr : bnd.descEn}</div>
            </div>
            <button class="arc-pill-btn ${bnd.currency === 'diamonds' ? 'purple' : ''}" type="button">${this._costPill(bnd.currency, bnd.cost)}</button>
          </div>
        `;
        card.querySelector('button').onclick = () => {
          const ok = bnd.currency === 'diamonds' ? store.spendDiamonds(bnd.cost) : store.spendCoins(bnd.cost);
          if (!ok) {
            this.toast(ar ? (bnd.currency === 'diamonds' ? 'جواهرك غير كافية' : 'ذهبك غير كافٍ') : 'Not enough currency');
            return;
          }
          if (bnd.grant.coins) store.addCoins(bnd.grant.coins);
          if (bnd.grant.boosters) {
            Object.entries(bnd.grant.boosters).forEach(([k, n]) => store.addBooster(k, n));
          }
          this.onSound('win', 0.9);
          this.toast(ar ? 'تم شراء العرض وإضافته لحقيبتك!' : 'Offer claimed!');
          this.refreshTopBar();
          this.onLoadoutChanged();
        };
        body.appendChild(card);
      });

      const hs = store.getHeartStatus();
      const hCard = document.createElement('div');
      hCard.className = 'arc-card';
      hCard.innerHTML = `
        <div class="arc-row">
          <div class="arc-card-ico"><img src="./assets/icons/ico_heart.png" alt="" draggable="false"/></div>
          <div class="arc-card-info">
            <div class="arc-card-title">${ar ? 'إعادة تعبئة القلوب' : 'Full Hearts Refill'}</div>
            <div class="arc-card-sub">${ar ? `الحالي: ${hs.current}/5` : `Current: ${hs.current}/5`}</div>
          </div>
          <button class="arc-pill-btn ${hs.isFull ? 'muted' : ''}" ${hs.isFull ? 'disabled' : ''} type="button">
            ${hs.isFull ? (ar ? 'ممتلئ' : 'Full') : this._costPill('coins', 250)}
          </button>
        </div>
      `;
      if (!hs.isFull) hCard.querySelector('button').onclick = () => { this._handleHeartClick(); this._renderSheet(); };
      body.appendChild(hCard);

      // Honest preview of future real-money store packs (HARD-DISABLED via MonetizationService)
      const status = monetization.getStatus();
      const fCard = document.createElement('div');
      fCard.className = 'arc-card';
      fCard.innerHTML = `
        <div class="arc-row">
          <div class="arc-card-ico"><img src="./assets/icons/ico_royal_seal.png" alt="" draggable="false"/></div>
          <div class="arc-card-info">
            <div class="arc-card-title">${ar ? 'باقات المتاجر الرسمية' : 'Store IAP Bundles'} <span class="arc-mini-badge offline">${ar ? 'قريباً' : 'Soon'}</span></div>
            <div class="arc-card-sub">${ar ? `تم تجهيز ${status.preparedSkusCount} باقات (Google Play / App Store) — الشراء الحقيقي مُعطّل حالياً` : `${status.preparedSkusCount} SKUs prepared — real billing disabled`}</div>
          </div>
        </div>
      `;
      body.appendChild(fCard);
    } else if (this.shopSub === 'boosters') {
      BOOSTER_META.forEach((bm) => {
        const owned = s.boosters?.[bm.id] || 0;
        const card = document.createElement('div');
        card.className = 'arc-card';
        card.innerHTML = `
          <div class="arc-row">
            <div class="arc-card-ico"><img src="${bm.icon}" alt="" draggable="false"/></div>
            <div class="arc-card-info">
              <div class="arc-card-title">${ar ? bm.nameAr : bm.nameEn} <span class="arc-mini-badge">×${owned}</span></div>
              <div class="arc-card-sub">${ar ? bm.descAr : bm.descEn}</div>
            </div>
            <button class="arc-pill-btn" type="button">${this._costPill('coins', bm.costGold)}</button>
          </div>
        `;
        card.querySelector('button').onclick = () => {
          if (!store.spendCoins(bm.costGold)) {
            this.toast(ar ? 'ذهبك غير كافٍ' : 'Not enough Gold');
            return;
          }
          store.addBooster(bm.id, 1);
          this.onSound('win', 0.8);
          this.toast(ar ? `تم شراء ×1 ${bm.nameAr}` : `Bought ×1 ${bm.nameEn}`);
          this.refreshTopBar();
          this.onLoadoutChanged();
          this._renderSheet();
        };
        body.appendChild(card);
      });
    } else {
      const skin = CANNON_SKINS.find((c) => c.id === s.equippedCannon) || CANNON_SKINS[0];
      const hero = HERO_CATALOG.find((h) => h.id === s.equippedHero) || HERO_CATALOG[0];
      const upg = store.getCannonUpgradeState(skin.id);
      const bench = getRecommendedCannonBenchmark(s.currentLevel || 1);

      const hdr = document.createElement('div');
      hdr.className = 'arc-card teal-banner';
      hdr.innerHTML = `
        <div class="arc-row">
          <div class="arc-card-ico"><img src="${skin.icon}" alt="" draggable="false"/></div>
          <div class="arc-card-info">
            <div class="arc-card-title">${this._txt(skin.nameKey)}</div>
            <div class="arc-card-sub">${ar ? `الموصى به للدور ${s.currentLevel}: مدفع Lv ${bench.recommendedCannonLevel} (×${bench.recommendedPower})` : `Lv ${s.currentLevel} target: Cannon Lv ${bench.recommendedCannonLevel} (×${bench.recommendedPower})`}</div>
          </div>
        </div>
      `;
      body.appendChild(hdr);

      [
        { key: 'power', ico: './assets/icons/ico_flame.png', ar: 'قوة الإطلاق', en: 'Cannon Power' },
        { key: 'sight', ico: './assets/icons/ico_eye_horus.png', ar: 'دقة التصويب', en: 'Aim Sight' },
        { key: 'charge', ico: './assets/icons/ico_rocket.png', ar: 'سرعة الشحن', en: 'Charge Speed' },
      ].forEach((tr) => {
        const curLv = upg[tr.key] || 1;
        const delta = getCannonTrackDelta(skin, upg, hero, tr.key);
        const maxLv = delta?.max || 10;
        const isMax = Boolean(delta?.maxed) || curLv >= maxLv;
        const cost = store.getUpgradeCost(curLv);
        const card = document.createElement('div');
        card.className = 'arc-card';
        card.innerHTML = `
          <div class="arc-row">
            <div class="arc-card-ico"><img src="${tr.ico}" alt="" draggable="false"/></div>
            <div class="arc-card-info">
              <div class="arc-card-title">${ar ? tr.ar : tr.en} <span class="arc-mini-badge">Lv ${curLv}/${maxLv}</span></div>
              <div class="arc-card-sub">${delta ? `<span dir="ltr" style="display:inline-block;">${delta.currentText} → ${delta.nextText}</span>` : ''}</div>
            </div>
            <button class="arc-pill-btn ${isMax ? 'muted' : ''}" ${isMax ? 'disabled' : ''} type="button">
              ${isMax ? (ar ? 'أقصى' : 'MAX') : this._costPill('coins', cost)}
            </button>
          </div>
          <div class="arc-prog-bar"><div style="width:${(curLv / maxLv) * 100}%"></div></div>
        `;
        if (!isMax) {
          card.querySelector('button').onclick = () => {
            const ok = store.upgradeCannonTrack(skin.id, tr.key);
            if (!ok) {
              this.toast(ar ? `تحتاج ${formatNum(cost)} ذهب` : `Need ${formatNum(cost)} Gold`);
              return;
            }
            this.onSound('win', 0.9);
            this.toast(ar ? `تمت ترقية ${tr.ar} إلى Lv ${curLv + 1}!` : `Upgraded to Lv ${curLv + 1}!`);
            this.refreshTopBar();
            this._renderSheet();
          };
        }
        body.appendChild(card);
      });
    }
  }

  // ==================== TOURNAMENTS, EVENTS, WHEEL & CHALLENGES ====================
  _renderTournBody(body) {
    const ar = this.isAr();
    const s = store.state;
    if (this.tournSub === 'events') {
      // 1. Real Interactive Golden Prize Wheel (zero emojis!)
      const freeReady = store.canFreeWheelSpin();
      const wheelCard = document.createElement('div');
      wheelCard.className = 'arc-card featured';
      wheelCard.innerHTML = `
        <div class="arc-row">
          <div class="arc-card-info">
            <div class="arc-card-title">${ar ? 'عجلة الحظ الذهبية' : 'Golden Streak Wheel'}</div>
            <div class="arc-card-sub">${ar ? (freeReady ? 'لفة مجانية متاحة اليوم!' : 'لفة إضافية مقابل 150 ذهب') : (freeReady ? 'Daily free spin ready!' : 'Extra spin: 150 Gold')}</div>
          </div>
        </div>
        <div class="arc-wheel-wrap">
          <canvas class="arc-wheel-canvas" id="arc-wheel-cv" width="496" height="496"></canvas>
          <button class="arc-pill-btn gold" id="arc-wheel-spin" type="button" style="font-size:0.95rem;padding:8px 24px;">
            ${freeReady ? (ar ? 'لف مجاناً!' : 'SPIN FREE!') : (ar ? 'لف (150 ذهب)' : 'SPIN (150 Gold)')}
          </button>
        </div>
      `;
      body.appendChild(wheelCard);
      this._drawWheel();
      wheelCard.querySelector('#arc-wheel-spin').onclick = () => this._spinWheel();

      // 2. Nile Boat Race
      const br = s.boatRace;
      const brReady = br.playerWins >= br.targetWins;
      const brCard = document.createElement('div');
      brCard.className = 'arc-card';
      brCard.innerHTML = `
        <div class="arc-row">
          <div class="arc-card-ico"><img src="./assets/icons/ico_nile_boat.png" alt="" draggable="false"/></div>
          <div class="arc-card-info">
            <div class="arc-card-title">${ar ? `سباق مراكب النيل — مرحلة ${br.stage}` : `Nile Boat Race — Stage ${br.stage}`}</div>
            <div class="arc-card-sub">${ar ? `انتصاراتك: ${br.playerWins}/${br.targetWins}` : `Wins: ${br.playerWins}/${br.targetWins}`}</div>
          </div>
          <button class="arc-pill-btn ${brReady ? 'gold' : 'muted'}" ${brReady ? '' : 'disabled'} type="button">
            ${brReady ? (ar ? 'استلم!' : 'Claim!') : `${br.playerWins}/${br.targetWins}`}
          </button>
        </div>
        <div class="arc-prog-bar"><div style="width:${Math.min(100, (br.playerWins / br.targetWins) * 100)}%"></div></div>
      `;
      if (brReady) {
        brCard.querySelector('button').onclick = () => {
          const rw = store.claimBoatRaceReward();
          if (rw) {
            this.onSound('win', 1.0);
            this.toast(ar ? `جائزة السباق: +${rw.coins} ذهب +${rw.diamonds} جوهرة!` : `Race prize: +${rw.coins}G +${rw.diamonds}D!`);
            this.refreshTopBar();
            this._renderSheet();
          }
        };
      }
      body.appendChild(brCard);

      // 3. Tower Trap
      const tt = s.towerTrap;
      const ttReady = tt.step >= tt.maxSteps;
      const ttCard = document.createElement('div');
      ttCard.className = 'arc-card';
      ttCard.innerHTML = `
        <div class="arc-row">
          <div class="arc-card-ico"><img src="./assets/icons/ico_pyramid.png" alt="" draggable="false"/></div>
          <div class="arc-card-info">
            <div class="arc-card-title">${ar ? 'تحدي برج الفخ' : 'Tower Trap Challenge'}</div>
            <div class="arc-card-sub">${ar ? `الخطوة ${tt.step}/${tt.maxSteps} • متبقٍ ${tt.playersLeft} منافس` : `Step ${tt.step}/${tt.maxSteps} • ${tt.playersLeft} left`}</div>
          </div>
          <button class="arc-pill-btn ${ttReady ? 'gold' : 'muted'}" ${ttReady ? '' : 'disabled'} type="button">
            ${ttReady ? (ar ? 'استلم!' : 'Claim!') : `${tt.step}/${tt.maxSteps}`}
          </button>
        </div>
        <div class="arc-prog-bar"><div style="width:${Math.min(100, (tt.step / tt.maxSteps) * 100)}%;background:linear-gradient(90deg,#9333ea,#c084fc)"></div></div>
      `;
      if (ttReady) {
        ttCard.querySelector('button').onclick = () => {
          const rw = store.claimTowerTrapReward();
          if (rw) {
            this.onSound('win', 1.0);
            this.toast(ar ? `جائزة البرج: +${rw.coins} ذهب +${rw.diamonds} جوهرة!` : `Tower prize: +${rw.coins}G +${rw.diamonds}D!`);
            this.refreshTopBar();
            this._renderSheet();
          }
        };
      }
      body.appendChild(ttCard);
    } else if (this.tournSub === 'missions') {
      const mRow = document.createElement('div');
      mRow.className = 'arc-subtabs';
      mRow.style.padding = '0';
      this._renderSubtabs(mRow, [
        { id: 'daily', label: ar ? 'يومية' : 'Daily' },
        { id: 'weekly', label: ar ? 'أسبوعية' : 'Weekly' },
        { id: 'seasonal', label: ar ? 'موسمية' : 'Seasonal' },
        { id: 'ach', label: ar ? 'إنجازات' : 'Achievements' },
      ], this.missSub, (id) => { this.missSub = id; this._renderSheet(); });
      body.appendChild(mRow);

      if (this.missSub === 'daily') {
        const msBar = document.createElement('div');
        msBar.className = 'arc-card featured';
        msBar.innerHTML = `<div class="arc-card-title">${ar ? `نقاط اليوم: ${s.dailyGainPoints || 0}/1000` : `Daily Points: ${s.dailyGainPoints || 0}/1000`}</div><div class="arc-prog-bar"><div style="width:${Math.min(100, ((s.dailyGainPoints || 0) / 1000) * 100)}%"></div></div><div class="arc-row" style="flex-wrap:wrap;gap:6px;" id="arc-ms-btns"></div>`;
        const msBtns = msBar.querySelector('#arc-ms-btns');
        DAILY_MILESTONES.forEach((ms) => {
          const can = store.canClaimMilestone(ms.id);
          const got = s.claimedMilestones?.includes(ms.id);
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `arc-pill-btn ${can ? 'gold' : 'muted'}`;
          b.disabled = !can;
          b.textContent = got ? (ar ? `${ms.threshold} ✓` : `${ms.threshold} ✓`) : `${ms.threshold}: +${ms.coins}`;
          b.onclick = () => {
            if (store.claimMilestone(ms.id)) {
              this.onSound('win', 0.9);
              this.toast(ar ? `مكافأة النقاط: +${ms.coins} ذهب!` : `+${ms.coins} Gold!`);
              this.refreshTopBar();
              this._renderSheet();
            }
          };
          msBtns.appendChild(b);
        });
        body.appendChild(msBar);

        s.missions.forEach((m) => this._appendMissionCard(body, {
          icon: m.icon, title: this._txt(m.titleKey), progress: m.progress, target: m.target,
          claimed: m.claimed, rewardTxt: `+${m.reward}`,
          onClaim: () => store.claimMission(m.id) > 0,
        }));
      } else if (this.missSub === 'weekly') {
        (s.weeklyMissions || []).forEach((m) => this._appendMissionCard(body, {
          icon: m.icon, title: this._txt(m.titleKey), progress: m.progress, target: m.target,
          claimed: m.claimed, rewardTxt: `+${m.coins} / +${m.diamonds}`,
          onClaim: () => Boolean(store.claimWeeklyMission(m.id)),
        }));
      } else if (this.missSub === 'seasonal') {
        (s.seasonalMissions || []).forEach((m) => this._appendMissionCard(body, {
          icon: m.icon, title: this._txt(m.titleKey), progress: m.progress, target: m.target,
          claimed: m.claimed, rewardTxt: `+${m.xpReward} XP`,
          onClaim: () => Boolean(store.claimSeasonalMission(m.id)),
        }));
      } else {
        store.getAchievements().forEach((a) => this._appendMissionCard(body, {
          icon: a.icon, title: this._txt(a.titleKey), progress: Math.min(a.target, a.progress || 0), target: a.target,
          claimed: a.claimed, rewardTxt: `+${a.coins} / +${a.diamonds}`,
          onClaim: () => Boolean(store.claimAchievement(a.id)),
        }));
      }
    } else {
      // Honest offline leaderboard & Egyptian Teams
      const hdr = document.createElement('div');
      hdr.className = 'arc-card';
      hdr.innerHTML = `
        <div class="arc-row">
          <div class="arc-card-title">${ar ? 'المتصدرون والفرق' : 'Leaderboard & Teams'}</div>
          <span class="arc-mini-badge offline">${ar ? 'معاينة محلية (أوفلاين)' : 'Offline Preview'}</span>
        </div>
        <div class="arc-row">
          <button class="arc-subtab ${this.boardScope === 'GLOBAL' ? 'active' : ''}" id="arc-bd-gl" type="button">${ar ? 'عالمي' : 'Global'}</button>
          <button class="arc-subtab ${this.boardScope === 'LOCAL' ? 'active' : ''}" id="arc-bd-lc" type="button">${ar ? 'مصر' : 'Egypt'}</button>
        </div>
      `;
      hdr.querySelector('#arc-bd-gl').onclick = () => { this.boardScope = 'GLOBAL'; this._renderSheet(); };
      hdr.querySelector('#arc-bd-lc').onclick = () => { this.boardScope = 'LOCAL'; this._renderSheet(); };
      body.appendChild(hdr);

      const list = store.getLeaderboard(this.boardScope, ar ? 'أنت' : 'You').slice(0, 8);
      list.forEach((p, idx) => {
        const c = document.createElement('div');
        c.className = `arc-card ${p.isMe ? 'featured' : ''}`;
        c.style.padding = '7px 10px';
        c.innerHTML = `
          <div class="arc-row">
            <span class="arc-mini-badge">#${idx + 1}</span>
            <div class="arc-card-ico" style="width:36px;height:36px;flex-basis:36px;"><img src="${p.badge || './assets/icons/hero_young_pharaoh.png'}" alt="" draggable="false"/></div>
            <div class="arc-card-info"><div class="arc-card-title">${p.name}</div></div>
            <b style="color:#0b417a;font-size:0.86rem;">${formatNum(p.score)}</b>
          </div>
        `;
        body.appendChild(c);
      });

      const tTitle = document.createElement('div');
      tTitle.className = 'arc-card-title';
      tTitle.style.padding = '4px 4px 0';
      tTitle.textContent = ar ? 'الفرق المصرية' : 'Egypt Teams';
      body.appendChild(tTitle);

      EGYPT_TEAMS.forEach((tm) => {
        const joined = s.teamId === tm.id;
        const tc = document.createElement('div');
        tc.className = `arc-card ${joined ? 'featured' : ''}`;
        tc.innerHTML = `
          <div class="arc-row">
            <div class="arc-card-ico"><img src="${tm.badge}" alt="" draggable="false"/></div>
            <div class="arc-card-info">
              <div class="arc-card-title">${tm.name}</div>
              <div class="arc-card-sub">${tm.capacity} • ${formatNum(tm.points)} pts</div>
            </div>
            <button class="arc-pill-btn ${joined ? 'muted' : 'blue'}" ${joined ? 'disabled' : ''} type="button">
              ${joined ? (ar ? 'منضم' : 'Joined') : (ar ? 'انضم' : 'Join')}
            </button>
          </div>
        `;
        if (!joined) {
          tc.querySelector('button').onclick = () => {
            store.joinTeam(tm.id);
            this.toast(ar ? `انضممت إلى فريق ${tm.name}!` : `Joined ${tm.name}!`);
            this._renderSheet();
          };
        }
        body.appendChild(tc);
      });
    }
  }

  _appendMissionCard(body, { icon, title, progress, target, claimed, rewardTxt, onClaim }) {
    const ar = this.isAr();
    const ready = !claimed && progress >= target;
    const c = document.createElement('div');
    c.className = `arc-card ${ready ? 'featured' : ''}`;
    c.innerHTML = `
      <div class="arc-row">
        <div class="arc-card-ico"><img src="${icon || './assets/icons/ico_trophy.png'}" alt="" draggable="false"/></div>
        <div class="arc-card-info">
          <div class="arc-card-title">${title}</div>
          <div class="arc-card-sub">${progress}/${target} • ${rewardTxt}</div>
        </div>
        <button class="arc-pill-btn ${ready ? 'gold' : 'muted'}" ${ready ? '' : 'disabled'} type="button">
          ${claimed ? (ar ? 'مُستلم' : 'Done') : ready ? (ar ? 'استلم!' : 'Claim!') : `${progress}/${target}`}
        </button>
      </div>
      <div class="arc-prog-bar"><div style="width:${Math.min(100, (progress / Math.max(1, target)) * 100)}%"></div></div>
    `;
    if (ready) {
      c.querySelector('button').onclick = () => {
        if (onClaim()) {
          this.onSound('win', 0.9);
          this.toast(ar ? `تم استلام ${rewardTxt}!` : `Claimed ${rewardTxt}!`);
          this.refreshTopBar();
          this._renderSheet();
        }
      };
    }
    body.appendChild(c);
  }

  _drawWheel() {
    const cv = this.elSheet.querySelector('#arc-wheel-cv');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width;
    const H = cv.height;
    const cx = W / 2;
    const cy = H / 2 + 10;
    const outerR = 208;
    const innerR = 178;
    const n = WHEEL_PRIZES.length;
    const arc = (Math.PI * 2) / n;

    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    ctx.arc(cx, cy + 8, outerR + 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(4, 18, 42, 0.34)';
    ctx.fill();

    const rim = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
    rim.addColorStop(0, '#fff7bd');
    rim.addColorStop(0.5, '#f59e0b');
    rim.addColorStop(1, '#92400e');
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = rim;
    ctx.fill();

    WHEEL_PRIZES.forEach((seg, i) => {
      const a0 = this.wheelAngle + i * arc;
      const a1 = a0 + arc;
      const mid = (a0 + a1) / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, innerR, a0, a1);
      ctx.closePath();
      const wg = ctx.createRadialGradient(cx, cy, 24, cx, cy, innerR);
      wg.addColorStop(0, seg.a);
      wg.addColorStop(1, seg.b);
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = i === this.wheelWinIdx ? '#ffffff' : '#ffe270';
      ctx.stroke();

      ctx.save();
      ctx.translate(cx + Math.cos(mid) * 116, cy + Math.sin(mid) * 116);
      ctx.rotate(mid + Math.PI / 2);
      const im = this.wheelIcons[seg.icon];
      if (im && im.complete && im.naturalWidth > 0) ctx.drawImage(im, -20, -34, 40, 40);
      ctx.font = 'bold 26px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#1b0b38';
      ctx.strokeText(seg.short, 0, 28);
      ctx.fillText(seg.short, 0, 28);
      ctx.restore();
    });

    // Rim pegs
    for (let p = 0; p < 16; p++) {
      const pa = this.wheelAngle + (p * Math.PI * 2) / 16;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(pa) * 193, cy + Math.sin(pa) * 193, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#fff9d6';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#92400e';
      ctx.stroke();
    }

    // Center gold hub
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd43b';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#78350f';
    ctx.stroke();

    // Top pointer triangle
    ctx.beginPath();
    ctx.moveTo(cx, cy - innerR + 18);
    ctx.lineTo(cx - 20, cy - outerR - 14);
    ctx.lineTo(cx + 20, cy - outerR - 14);
    ctx.closePath();
    ctx.fillStyle = '#ff2644';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffe57a';
    ctx.stroke();
  }

  _spinWheel() {
    if (this.wheelSpinning) return;
    const ar = this.isAr();
    const isFree = store.canFreeWheelSpin();
    if (!isFree && (store.state.coins || 0) < 150) {
      this.toast(ar ? 'تحتاج 150 ذهب للفة إضافية' : 'Need 150 Gold for extra spin');
      return;
    }
    this.wheelSpinning = true;
    const winIdx = Math.floor(Math.random() * WHEEL_PRIZES.length);
    const arc = (Math.PI * 2) / WHEEL_PRIZES.length;
    const targetMod = -Math.PI / 2 - (winIdx + 0.5) * arc;
    const startAngle = this.wheelAngle;
    const endAngle = startAngle + Math.PI * 2 * 5 + (((targetMod - startAngle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const t0 = performance.now();
    const dur = 2600;
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - t, 4);
      this.wheelAngle = startAngle + (endAngle - startAngle) * ease;
      this._drawWheel();
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        this.wheelSpinning = false;
        this.wheelWinIdx = winIdx;
        this._drawWheel();
        const prize = WHEEL_PRIZES[winIdx];
        const res = store.claimWheelSpinReward(prize, isFree ? 0 : 150);
        if (res.ok) {
          this.onSound('win', 1.0);
          this.toast(ar ? `ربحت: ${prize.ar}!` : `You won: ${prize.en}!`);
          this.refreshTopBar();
          this._renderSheet();
        }
      }
    };
    requestAnimationFrame(step);
  }

  // ==================== KINGDOM 3D BRIDGE ====================
  _renderKingdomBody(body) {
    const ar = this.isAr();
    const city = store.getCityState ? store.getCityState() : store.state.city;
    const bCount = (city?.buildings || []).length;
    const zones = (city?.unlockedLandZones || ['center']).length;

    const hero = document.createElement('div');
    hero.className = 'arc-card teal-banner';
    hero.innerHTML = `
      <div class="arc-row">
        <div class="arc-card-ico" style="width:68px;height:68px;flex-basis:68px;"><img src="./assets/icons/nav_kingdom.png" alt="" draggable="false"/></div>
        <div class="arc-card-info">
          <div class="arc-card-title">${ar ? 'المدينة المصرية ثلاثية الأبعاد' : '3D Egyptian Kingdom City'}</div>
          <div class="arc-card-sub">${ar ? `استكشف مدينتك بالأسد الفرعوني • ابنِ وطوّر القصر والمناجم والمعبد` : `Explore with the Pharaoh Lion • Build & upgrade freely`}</div>
        </div>
      </div>
      <div class="arc-grid-2">
        <div class="arc-card" style="padding:8px;align-items:center;"><b style="color:#0b396c;font-size:1.1rem;">${bCount}</b><span class="arc-card-sub">${ar ? 'مبانٍ قائمة' : 'Buildings'}</span></div>
        <div class="arc-card" style="padding:8px;align-items:center;"><b style="color:#0b396c;font-size:1.1rem;">${zones}/4</b><span class="arc-card-sub">${ar ? 'أراضٍ مفتوحة' : 'Land Zones'}</span></div>
      </div>
      <button class="arc-hero-play" id="arc-enter-city" type="button" style="width:100%;font-size:1.25rem;padding:11px 20px;">
        ${ar ? 'دخول المملكة 3D' : 'Enter 3D Kingdom'}
      </button>
    `;
    hero.querySelector('#arc-enter-city').onclick = () => this.onJumpClassicCity();
    body.appendChild(hero);
  }

  // ==================== COLLECTION & SEASON ====================
  _renderCollectionBody(body) {
    const ar = this.isAr();
    const s = store.state;
    if (this.colSub === 'cannons') {
      CANNON_SKINS.forEach((c) => {
        const owned = s.ownedCannons.includes(c.id);
        const eq = s.equippedCannon === c.id;
        const card = document.createElement('div');
        card.className = `arc-card ${eq ? 'featured' : ''}`;
        card.innerHTML = `
          <div class="arc-row">
            <div class="arc-card-ico"><img src="${c.icon}" alt="" draggable="false"/></div>
            <div class="arc-card-info">
              <div class="arc-card-title">${this._txt(c.nameKey)}</div>
              <div class="arc-card-sub">${this._txt(c.descKey)}</div>
            </div>
            <button class="arc-pill-btn ${eq ? 'muted' : owned ? 'blue' : ''}" ${eq ? 'disabled' : ''} type="button">
              ${eq ? (ar ? 'مُجهّز' : 'Equipped') : owned ? (ar ? 'استخدام' : 'Equip') : this._costPill(c.currency, c.cost)}
            </button>
          </div>
        `;
        if (!eq) {
          card.querySelector('button').onclick = () => {
            if (!store.buyOrEquipCannon(c.id)) {
              this.toast(ar ? 'رصيد غير كافٍ' : 'Not enough currency');
              return;
            }
            this.onSound('win', 0.85);
            this.onLoadoutChanged();
            this.refreshTopBar();
            this._renderSheet();
          };
        }
        body.appendChild(card);
      });
    } else if (this.colSub === 'balls') {
      BALL_CATALOG.forEach((b) => {
        const owned = s.ownedBalls.includes(b.id);
        const eq = s.equippedBall === b.id;
        const isSeason = b.source === 'season_s1' && !owned;
        const card = document.createElement('div');
        card.className = `arc-card ${eq ? 'featured' : ''}`;
        card.innerHTML = `
          <div class="arc-row">
            <div class="arc-card-ico"><img src="${b.icon}" alt="" draggable="false"/></div>
            <div class="arc-card-info">
              <div class="arc-card-title">${this._txt(b.nameKey)}</div>
              <div class="arc-card-sub">${ar ? `وزن ${b.mass} • سرعة ×${b.speedMult}` : `Mass ${b.mass} • Speed ×${b.speedMult}`}</div>
            </div>
            <button class="arc-pill-btn ${eq ? 'muted' : owned ? 'blue' : isSeason ? 'purple' : ''}" ${eq || isSeason ? 'disabled' : ''} type="button">
              ${eq ? (ar ? 'مُجهّزة' : 'Equipped') : owned ? (ar ? 'استخدام' : 'Equip') : isSeason ? (ar ? 'الموسم' : 'Season') : this._costPill(b.currency, b.cost)}
            </button>
          </div>
        `;
        if (!eq && !isSeason) {
          card.querySelector('button').onclick = () => {
            const ok = owned ? store.equipBall(b.id) : store.buyBall(b.id);
            if (!ok) {
              this.toast(ar ? 'رصيد غير كافٍ' : 'Not enough currency');
              return;
            }
            this.onSound('win', 0.85);
            this.onLoadoutChanged();
            this.refreshTopBar();
            this._renderSheet();
          };
        }
        body.appendChild(card);
      });
    } else if (this.colSub === 'heroes') {
      HERO_CATALOG.forEach((h) => {
        const owned = s.ownedHeroes.includes(h.id);
        const eq = s.equippedHero === h.id;
        const card = document.createElement('div');
        card.className = `arc-card ${eq ? 'featured' : ''}`;
        card.innerHTML = `
          <div class="arc-row">
            <div class="arc-card-ico"><img src="${h.icon}" alt="" draggable="false"/></div>
            <div class="arc-card-info">
              <div class="arc-card-title">${this._txt(h.nameKey)}</div>
              <div class="arc-card-sub">${this._txt(h.descKey)}</div>
            </div>
            <button class="arc-pill-btn ${eq ? 'muted' : owned ? 'blue' : ''}" ${eq ? 'disabled' : ''} type="button">
              ${eq ? (ar ? 'نشط' : 'Active') : owned ? (ar ? 'اختيار' : 'Equip') : this._costPill(h.currency, h.cost)}
            </button>
          </div>
        `;
        if (!eq) {
          card.querySelector('button').onclick = () => {
            if (!store.buyOrEquipHero(h.id)) {
              this.toast(ar ? 'رصيد غير كافٍ' : 'Not enough currency');
              return;
            }
            this.onSound('win', 0.85);
            this.refreshTopBar();
            this._renderSheet();
          };
        }
        body.appendChild(card);
      });
      const oTitle = document.createElement('div');
      oTitle.className = 'arc-card-title';
      oTitle.style.padding = '4px 4px 0';
      oTitle.textContent = ar ? 'أزياء الأسد الفرعوني' : 'Pharaoh Lion Outfits';
      body.appendChild(oTitle);
      LION_OUTFIT_CATALOG.forEach((o) => {
        const owned = (s.ownedLionCosmetics || []).includes(o.id);
        const eq = s.equippedLionCosmetic === o.id;
        const isSeason = o.source === 'season_s1' && !owned;
        const c = document.createElement('div');
        c.className = `arc-card ${eq ? 'featured' : ''}`;
        c.innerHTML = `
          <div class="arc-row">
            <div class="arc-card-ico"><img src="${o.icon}" alt="" draggable="false"/></div>
            <div class="arc-card-info"><div class="arc-card-title">${this._txt(o.nameKey)}</div></div>
            <button class="arc-pill-btn ${eq ? 'muted' : owned ? 'blue' : isSeason ? 'purple' : ''}" ${eq || isSeason ? 'disabled' : ''} type="button">
              ${eq ? (ar ? 'مُجهّز' : 'Equipped') : owned ? (ar ? 'ارتداء' : 'Equip') : isSeason ? (ar ? 'الموسم' : 'Season') : this._costPill(o.currency, o.cost)}
            </button>
          </div>
        `;
        if (!eq && !isSeason) {
          c.querySelector('button').onclick = () => {
            const ok = owned ? store.equipLionCosmetic(o.id) : store.buyLionCosmetic(o.id);
            if (!ok) {
              this.toast(ar ? 'رصيد غير كافٍ' : 'Not enough currency');
              return;
            }
            this.onSound('win', 0.85);
            this.refreshTopBar();
            this._renderSheet();
          };
        }
        body.appendChild(c);
      });
    } else {
      const xp = s.seasonXp || 0;
      const claimed = s.claimedSeasonFreeTiers || [];
      const hdr = document.createElement('div');
      hdr.className = 'arc-card teal-banner';
      hdr.innerHTML = `
        <div class="arc-row">
          <div class="arc-card-ico"><img src="./assets/icons/ico_eye_horus.png" alt="" draggable="false"/></div>
          <div class="arc-card-info">
            <div class="arc-card-title">${ar ? 'الموسم 1: عين حورس' : 'Season 1: Eye of Horus'}</div>
            <div class="arc-card-sub">${ar ? `نقاط الموسم: ${xp} / 800 XP • المسار المميز قريباً` : `Season XP: ${xp}/800 • Premium Coming Soon`}</div>
          </div>
        </div>
        <div class="arc-prog-bar"><div style="width:${Math.min(100, (xp / 800) * 100)}%;background:linear-gradient(90deg,#ffd43b,#f59e0b)"></div></div>
      `;
      body.appendChild(hdr);

      SEASON_TRACK_SCHEMA.tiers.forEach((tr) => {
        const isClaimed = claimed.includes(tr.tier);
        const ready = !isClaimed && xp >= tr.xpRequired;
        const c = document.createElement('div');
        c.className = `arc-card ${ready ? 'featured' : ''}`;
        c.innerHTML = `
          <div class="arc-row">
            <div class="arc-card-ico"><img src="${tr.freeReward.icon}" alt="" draggable="false"/></div>
            <div class="arc-card-info">
              <div class="arc-card-title">${ar ? `المستوى ${tr.tier}` : `Tier ${tr.tier}`} — ${this._txt(tr.freeReward.labelKey)}</div>
              <div class="arc-card-sub">${tr.xpRequired} XP</div>
            </div>
            <button class="arc-pill-btn ${ready ? 'gold' : 'muted'}" ${ready ? '' : 'disabled'} type="button">
              ${isClaimed ? (ar ? 'مُستلم' : 'Claimed') : ready ? (ar ? 'استلم!' : 'Claim!') : `${xp}/${tr.xpRequired}`}
            </button>
          </div>
        `;
        if (ready) {
          c.querySelector('button').onclick = () => {
            const res = store.claimSeasonFreeTier(tr.tier, SEASON_TRACK_SCHEMA);
            if (res) {
              this.onSound('win', 1.0);
              this.toast(ar ? `استلمت جائزة المستوى ${tr.tier}!` : `Claimed Tier ${tr.tier}!`);
              this.refreshTopBar();
              this._renderSheet();
            }
          };
        }
        body.appendChild(c);
      });
    }
  }

  // ==================== QUICK MODALS ====================
  openDailyGiftModal() {
    const ar = this.isAr();
    const can = store.canClaimDailyGift();
    const reward = { kind: 'coins', amount: 250 };
    this.elModal.querySelector('#arc-meta-modal-title').textContent = ar ? 'الهدية اليومية' : 'Daily Gift';
    this.elModal.querySelector('#arc-meta-modal-body').innerHTML = `
      <div class="arc-card featured" style="align-items:center;text-align:center;">
        <img src="./assets/icons/ico_gift.png" style="width:76px;height:76px;object-fit:contain;" alt="Gift" draggable="false"/>
        <div class="arc-card-title">${ar ? '+250 ذهب يومي مجاني!' : '+250 Free Daily Gold!'}</div>
        <button class="arc-green-btn" id="arc-claim-daily-btn" ${can ? '' : 'disabled'} style="min-width:170px;">
          ${can ? (ar ? 'استلم الآن!' : 'Claim Now!') : (ar ? 'استُلمت اليوم' : 'Claimed Today')}
        </button>
      </div>
    `;
    if (can) {
      this.elModal.querySelector('#arc-claim-daily-btn').onclick = () => {
        store.claimDailyGift(reward);
        this.onSound('win', 1.0);
        this.toast(ar ? 'تم استلام +250 ذهب!' : 'Claimed +250 Gold!');
        this.elModal.classList.add('hidden');
        this.refreshTopBar();
      };
    }
    this.elModal.classList.remove('hidden');
  }

  openProfileModal() {
    const ar = this.isAr();
    const s = store.state;
    const stars = Object.values(s.levelStars || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    const ledger = store.getRewardHistory(6);
    this.elModal.querySelector('#arc-meta-modal-title').textContent = ar ? 'ملف اللاعب' : 'Player Profile';
    this.elModal.querySelector('#arc-meta-modal-body').innerHTML = `
      <div class="arc-grid-2">
        <div class="arc-card" style="align-items:center;"><b style="color:#0b396c;font-size:1.2rem;">${(s.completedLevels || []).length}</b><span class="arc-card-sub">${ar ? 'أدوار مكتملة' : 'Cleared'}</span></div>
        <div class="arc-card" style="align-items:center;"><b style="color:#0b396c;font-size:1.2rem;">${stars}</b><span class="arc-card-sub">${ar ? 'إجمالي النجوم' : 'Total Stars'}</span></div>
        <div class="arc-card" style="align-items:center;"><b style="color:#0b396c;font-size:1.2rem;">${formatNum(s.totalSmashed)}</b><span class="arc-card-sub">${ar ? 'قطع محطمة' : 'Smashed'}</span></div>
        <div class="arc-card" style="align-items:center;"><b style="color:#0b396c;font-size:1.2rem;">${s.bestStreak || 0}</b><span class="arc-card-sub">${ar ? 'أفضل سلسلة' : 'Best Streak'}</span></div>
      </div>
      <div class="arc-card-title">${ar ? 'آخر العمليات' : 'Recent Rewards'}</div>
      ${ledger.length ? ledger.map((e) => `<div class="arc-card" style="padding:6px 10px;"><div class="arc-row"><span class="arc-card-sub">${e.source}</span><b style="color:${e.deltaCoins >= 0 ? '#15803d' : '#b91c1c'};font-size:0.82rem;">${e.deltaCoins >= 0 ? '+' : ''}${e.deltaCoins}G ${e.deltaDiamonds ? `(${e.deltaDiamonds > 0 ? '+' : ''}${e.deltaDiamonds}D)` : ''}</b></div></div>`).join('') : `<div class="arc-card-sub">${ar ? 'لا توجد عمليات بعد' : 'No history yet'}</div>`}
    `;
    this.elModal.classList.remove('hidden');
  }
}
