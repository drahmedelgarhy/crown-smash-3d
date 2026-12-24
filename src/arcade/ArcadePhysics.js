// EGYSMASH Arcade — Precision Discrete-Euler Ballistics, Sleek Ball Scaling & 7-Language i18n
// Matches cannon-es semi-implicit Euler integration (dt = 1/60, linearDamping = 0) to sub-centimeter accuracy!

export const ARCADE_GRAVITY = -19.0;
export const ARCADE_FIXED_DT = 1 / 60;
export const ARCADE_BALL_SPEED = 28.5;
export const ARCADE_BALL_MASS = 2.65;
export const ARCADE_BASE_BALL_RADIUS = 0.145;

/**
 * Solve EXACT cannon-es discrete semi-implicit Euler launch velocity from `origin` to `target`.
 * In cannon-es with linearDamping=0 and fixed timestep dt:
 *   v_y(k) = v_y0 + k * g * dt
 *   y(N)   = y0 + v_y0 * (N * dt) + 0.5 * g * (N * dt) * (N * dt + dt)
 * Solving directly for integer step count N guarantees the simulated sphere center hits `target`
 * within < 1 mm when flying unobstructed!
 */
export function solveArcadeVelocity(origin, target, speed = ARCADE_BALL_SPEED, g = ARCADE_GRAVITY, dt = ARCADE_FIXED_DT) {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dz = target.z - origin.z;
  const R = Math.hypot(dx, dz);
  if (R < 1e-4) {
    return { vx: 0, vy: speed, vz: -0.01, yaw: 0, pitch: 0.4, flightTime: 0.4, steps: 24 };
  }
  const yaw = Math.atan2(-dx, -dz);
  const absG = Math.abs(g);
  const v2 = speed * speed;
  const a = (absG * R * R) / (2 * v2);
  const disc = R * R - 4 * a * (a + dy);
  const tanP = disc >= 0 ? (R - Math.sqrt(disc)) / (2 * a) : v2 / (absG * R);
  const rawPitch = Math.max(-0.22, Math.min(1.05, Math.atan(tanP)));
  const vhApprox = Math.max(4.0, speed * Math.cos(rawPitch));
  const rawFlightTime = Math.max(dt * 4, Math.min(1.6, R / vhApprox));
  const steps = Math.max(4, Math.round(rawFlightTime / dt));
  const T = steps * dt;

  // Exact semi-implicit Euler solution so step N lands dead-center on target (x, y, z)!
  const vx = dx / T;
  const vz = dz / T;
  const vy = (dy - 0.5 * g * T * (T + dt)) / T;
  const actualHoriz = Math.hypot(vx, vz);
  const pitch = Math.max(-0.26, Math.min(1.08, Math.atan2(vy, Math.max(1e-4, actualHoriz))));

  return {
    vx,
    vy,
    vz,
    yaw,
    pitch,
    flightTime: T,
    steps,
  };
}

/**
 * Step exact semi-implicit Euler trajectory matching cannon-es step-by-step and sample evenly spaced dots.
 * Optionally accepts `hitCheck(x, y, z)` returning `null` or `{ hit: true, isTarget: boolean }` to stop
 * the dotted arc at the EXACT first real collision (table lip, pillar, moving shield, or target piece)!
 */
export function simulateDiscreteTrajectory(
  origin,
  sol,
  dotCount = 10,
  { g = ARCADE_GRAVITY, dt = ARCADE_FIXED_DT, hitCheck = null, maxSteps = 96 } = {}
) {
  const count = Math.max(4, Math.min(16, Math.round(dotCount || 10)));
  const targetSteps = Math.max(4, sol.steps || 24);
  const limitSteps = Math.min(maxSteps, targetSteps + (hitCheck ? 10 : 0));
  let x = origin.x;
  let y = origin.y;
  let z = origin.z;
  let vx = sol.vx;
  let vy = sol.vy;
  let vz = sol.vz;

  const path = [];
  let hitPoint = null;
  let hitIsTarget = true;
  let hitDetected = false;

  for (let s = 1; s <= limitSteps; s++) {
    const px = x;
    const py = y;
    const pz = z;
    vy += g * dt;
    x += vx * dt;
    y += vy * dt;
    z += vz * dt;

    if (hitCheck) {
      // 3x sub-step sweep along each 1/60s step so thin moving shields / shelf lips are never skipped
      for (let sub = 1; sub <= 3; sub++) {
        const f = sub / 3;
        const sx = px + (x - px) * f;
        const sy = py + (y - py) * f;
        const sz = pz + (z - pz) * f;
        const hit = hitCheck(sx, sy, sz);
        if (hit) {
          hitPoint = { x: sx, y: sy, z: sz };
          hitIsTarget = Boolean(hit.isTarget);
          hitDetected = true;
          path.push(hitPoint);
          break;
        }
      }
      if (hitDetected) break;
    }

    path.push({ x, y, z });
    if (!hitCheck && s >= targetSteps) {
      hitPoint = { x, y, z };
      break;
    }
  }

  // If aiming at open air and nothing intersected along the extended arc, trim cleanly to the aimed step
  if (!hitDetected && path.length > targetSteps) {
    path.length = targetSteps;
  }
  if (!hitPoint && path.length > 0) {
    hitPoint = path[path.length - 1];
  }

  const pts = [];
  const totalLen = path.length;
  if (totalLen > 0) {
    for (let i = 1; i <= count; i++) {
      const frac = i / (count + 0.35);
      const idx = Math.min(totalLen - 1, Math.max(0, Math.round(frac * (totalLen - 1))));
      const p = path[idx];
      pts.push({ x: p.x, y: p.y, z: p.z, frac });
    }
  }
  return { pts, hitPoint, hitIsTarget, hitDetected };
}

/**
 * Convenience wrapper returning just the sampled 3D points along the exact discrete ballistic curve.
 */
export function sampleTrajectoryPoints(origin, sol, dotCount = 8, g = ARCADE_GRAVITY) {
  return simulateDiscreteTrajectory(origin, sol, dotCount, { g }).pts;
}

/**
 * Convert Store's active loadout + equipped ball spec into sleek, crisp, balanced ArcadeEngine physics attributes.
 * Ball radii are ~25% sleeker (0.140m–0.168m) for surgical precision between pillars and tiers!
 */
export function resolveArcadeBallLoadout({ loadout = {}, ballSpec = null, cannonSpec = null } = {}) {
  const powerMult = Math.max(1.0, Math.min(2.2, Number(loadout.powerMult) || 1.0));
  const sightDots = Math.max(6, Math.min(16, Math.round(Number(loadout.sightDots) || 8)));
  const fireIntervalSec = Math.max(0.10, Math.min(0.26, Number(loadout.fireIntervalSec) || 0.20));
  const recoilRecoveryRate = Math.max(12, Math.min(34, Number(loadout.recoilRecoveryRate) || 16));
  const bonusBalls = Math.max(0, Math.min(6, Math.floor(Number(loadout.bonusBalls) || 0)));

  const ballId = ballSpec?.id || loadout.equippedBall || 'royal_blue';
  const ballSpeedFactor = Number(ballSpec?.speedMult) || 1.0;
  const ballMassRatio = (Number(ballSpec?.mass) || 3.8) / 3.8;
  const speed = Number(Math.max(26.0, Math.min(34.5, ARCADE_BALL_SPEED * ballSpeedFactor * (1 + (powerMult - 1) * 0.07))).toFixed(2));
  const mass = Number(Math.max(2.3, Math.min(6.6, ARCADE_BALL_MASS * ballMassRatio * (1 + (powerMult - 1) * 0.24))).toFixed(2));
  // Sleeker ~25% smaller projectile radius for pinpoint accuracy & threading gaps cleanly
  const radius = Number(Math.max(0.140, Math.min(0.168, (Number(ballSpec?.radius) || 0.21) * 0.69)).toFixed(3));
  const impactRadius = Number(Math.max(0, Math.min(1.5, (Number(ballSpec?.impactRadius) || 0) * 0.72)).toFixed(2));
  const impactImpulse = Number(Math.max(0, Math.min(10.0, (Number(ballSpec?.impactImpulse) || 0) * 0.65 * powerMult)).toFixed(2));

  const isDefaultCannon = !cannonSpec || cannonSpec.id === 'giza';
  return {
    ballId,
    specialEffect: ballSpec?.specialEffect || 'balanced',
    powerMult,
    sightDots,
    fireIntervalSec,
    recoilRecoveryRate,
    bonusBalls,
    speed,
    mass,
    radius,
    impactRadius,
    impactImpulse,
    bodyHex: ballSpec?.bodyHex ?? 0x1652e8,
    accentHex: ballSpec?.accentHex ?? 0xffd238,
    trailHex: ballSpec?.trailHex ?? 0x3da8ff,
    glowHex: ballSpec?.glowHex ?? 0x7ae2ff,
    cannonBodyHex: isDefaultCannon ? 0xd91c28 : cannonSpec.body,
    cannonCollarHex: isDefaultCannon ? 0x0b6cff : cannonSpec.collar,
    cannonAccentHex: cannonSpec?.accent ?? 0xf6c93e,
  };
}

export const ARCADE_I18N = {
  ar: {
    dir: 'rtl',
    balls: 'الكرات',
    level: 'الدور',
    tapTut: 'اضغط أو اسحب للتصويب بدقة وإطلاق المدفع!',
    wellDone: 'أحسنت!',
    unlockProg: 'أكمل الأدوار لفتح عنصر جديد!',
    cont: 'متابعة',
    home: 'الرئيسية',
    outOfBalls: 'انتهت الكرات!',
    outOfBallsSub: 'احصل على 5 كرات إضافية أو أعد المحاولة!',
    rescueBalls: '+5 كرات (150 ذهب)',
    needGoldRescue: 'تحتاج 150 ذهب لشراء +5 كرات',
    addedBalls: '+5 كرات إضافية!',
    retry: 'إعادة',
    noHeartsSub: 'نفدت القلوب! عبّئ القلوب أو انتظر التجديد',
    refillHearts: 'تعبئة القلوب (250 ذهب)',
    needGoldHearts: 'تحتاج 250 ذهب لتعبئة القلوب',
    heartsRefilled: 'تمت تعبئة القلوب 5/5!',
    heartsLabel: 'القلوب',
    preSub: 'المعززات المتاحة بالمعركة:',
    play: 'العب',
    unlockHead: 'تم فتح<br/>عنصر جديد!',
    tapContinue: 'اضغط للمتابعة',
    settings: 'الإعدادات',
    jumpLbl: 'الانتقال السريع للدور (1–1,000,000):',
    go: 'انطلق',
    soundOn: 'الصوت: يعمل',
    soundOff: 'الصوت: صامت',
    restart: 'إعادة الدور',
    enterKingdom: 'دخول المملكة 3D',
    outOfBooster: 'نفد المعزز! اشتره من المتجر',
    envs: {
      oasis: 'واحة الجيزة',
      lagoon: 'بحيرة النيل',
      beach: 'شاطئ الإسكندرية',
      alpine: 'القلعة الجبلية',
      waterfall: 'شلالات الكرنك',
    },
  },
  en: {
    dir: 'ltr',
    balls: 'Balls',
    level: 'Level',
    tapTut: 'Tap or drag for pinpoint aim & fire!',
    wellDone: 'Well Done!',
    unlockProg: 'Complete levels to unlock new item!',
    cont: 'Continue',
    home: 'Home',
    outOfBalls: 'Out of Balls!',
    outOfBallsSub: 'Get 5 extra balls or retry!',
    rescueBalls: '+5 Balls (150 Gold)',
    needGoldRescue: 'Need 150 Gold for +5 Balls',
    addedBalls: '+5 Extra Balls!',
    retry: 'Retry',
    noHeartsSub: 'Out of hearts! Refill or wait for regen',
    refillHearts: 'Refill Hearts (250 Gold)',
    needGoldHearts: 'Need 250 Gold to refill hearts',
    heartsRefilled: 'Hearts refilled 5/5!',
    heartsLabel: 'Hearts',
    preSub: 'Available Battle Boosters:',
    play: 'Play',
    unlockHead: 'New Item<br/>Unlocked!',
    tapContinue: 'Tap to Continue',
    settings: 'Settings',
    jumpLbl: 'Jump to Level (1–1,000,000):',
    go: 'Go',
    soundOn: 'Sound: On',
    soundOff: 'Sound: Muted',
    restart: 'Restart',
    enterKingdom: 'Enter 3D Kingdom',
    outOfBooster: 'Out of booster! Refill in Shop',
    envs: {
      oasis: 'Giza Oasis',
      lagoon: 'Nile Lagoon',
      beach: 'Alexandria Beach',
      alpine: 'Alpine Citadel',
      waterfall: 'Karnak Falls',
    },
  },
  fr: {
    dir: 'ltr',
    balls: 'Boules',
    level: 'Niveau',
    tapTut: 'Touchez ou glissez pour viser et tirer !',
    wellDone: 'Bravo !',
    unlockProg: 'Terminez des niveaux pour débloquer !',
    cont: 'Continuer',
    home: 'Accueil',
    outOfBalls: 'Plus de boules !',
    outOfBallsSub: 'Obtenez 5 boules ou réessayez !',
    rescueBalls: '+5 Boules (150 Or)',
    needGoldRescue: '150 Or requis pour +5 Boules',
    addedBalls: '+5 Boules ajoutées !',
    retry: 'Rejouer',
    noHeartsSub: 'Plus de cœurs ! Rechargez ou attendez',
    refillHearts: 'Recharger Cœurs (250 Or)',
    needGoldHearts: '250 Or requis pour les cœurs',
    heartsRefilled: 'Cœurs rechargés 5/5 !',
    heartsLabel: 'Cœurs',
    preSub: 'Boosters disponibles :',
    play: 'Jouer',
    unlockHead: 'Nouvel objet<br/>débloqué !',
    tapContinue: 'Touchez pour continuer',
    settings: 'Paramètres',
    jumpLbl: 'Aller au niveau (1–1 000 000) :',
    go: 'Aller',
    soundOn: 'Son : Activé',
    soundOff: 'Son : Muet',
    restart: 'Recommencer',
    enterKingdom: 'Royaume 3D',
    outOfBooster: 'Booster épuisé ! Voir la boutique',
    envs: {
      oasis: 'Oasis de Gizeh',
      lagoon: 'Lagune du Nil',
      beach: "Plage d'Alexandrie",
      alpine: 'Citadelle Alpine',
      waterfall: 'Chutes de Karnak',
    },
  },
  es: {
    dir: 'ltr',
    balls: 'Bolas',
    level: 'Nivel',
    tapTut: '¡Toca o arrastra para apuntar y disparar!',
    wellDone: '¡Bien hecho!',
    unlockProg: '¡Completa niveles para desbloquear!',
    cont: 'Continuar',
    home: 'Inicio',
    outOfBalls: '¡Sin bolas!',
    outOfBallsSub: '¡Obtén 5 bolas extra o reintenta!',
    rescueBalls: '+5 Bolas (150 Oro)',
    needGoldRescue: 'Necesitas 150 Oro para +5 Bolas',
    addedBalls: '¡+5 Bolas extra!',
    retry: 'Reintentar',
    noHeartsSub: '¡Sin corazones! Recarga o espera',
    refillHearts: 'Recargar Corazones (250 Oro)',
    needGoldHearts: 'Necesitas 250 Oro para corazones',
    heartsRefilled: '¡Corazones llenos 5/5!',
    heartsLabel: 'Corazones',
    preSub: 'Potenciadores disponibles:',
    play: 'Jugar',
    unlockHead: '¡Nuevo objeto<br/>desbloqueado!',
    tapContinue: 'Toca para continuar',
    settings: 'Ajustes',
    jumpLbl: 'Ir al nivel (1–1,000,000):',
    go: 'Ir',
    soundOn: 'Sonido: Sí',
    soundOff: 'Sonido: No',
    restart: 'Reiniciar',
    enterKingdom: 'Reino 3D',
    outOfBooster: '¡Sin potenciador! Recarga en la tienda',
    envs: {
      oasis: 'Oasis de Guiza',
      lagoon: 'Laguna del Nilo',
      beach: 'Playa de Alejandría',
      alpine: 'Ciudadela Alpina',
      waterfall: 'Cataratas de Karnak',
    },
  },
  de: {
    dir: 'ltr',
    balls: 'Kugeln',
    level: 'Level',
    tapTut: 'Tippen oder ziehen zum Zielen & Feuern!',
    wellDone: 'Gut gemacht!',
    unlockProg: 'Schließe Level ab zum Freischalten!',
    cont: 'Weiter',
    home: 'Start',
    outOfBalls: 'Keine Kugeln!',
    outOfBallsSub: 'Hol dir 5 Kugeln oder versuch es neu!',
    rescueBalls: '+5 Kugeln (150 Gold)',
    needGoldRescue: '150 Gold für +5 Kugeln nötig',
    addedBalls: '+5 Kugeln erhalten!',
    retry: 'Nochmal',
    noHeartsSub: 'Keine Herzen! Auffüllen oder warten',
    refillHearts: 'Herzen füllen (250 Gold)',
    needGoldHearts: '250 Gold zum Auffüllen nötig',
    heartsRefilled: 'Herzen voll 5/5!',
    heartsLabel: 'Herzen',
    preSub: 'Verfügbare Booster:',
    play: 'Spielen',
    unlockHead: 'Neues Objekt<br/>freigeschaltet!',
    tapContinue: 'Tippen zum Fortfahren',
    settings: 'Einstellungen',
    jumpLbl: 'Springe zu Level (1–1.000.000):',
    go: 'Los',
    soundOn: 'Ton: An',
    soundOff: 'Ton: Aus',
    restart: 'Neustart',
    enterKingdom: '3D-Königreich',
    outOfBooster: 'Booster leer! Im Shop auffüllen',
    envs: {
      oasis: 'Oase Gizeh',
      lagoon: 'Nillagune',
      beach: 'Strand Alexandria',
      alpine: 'Alpenfestung',
      waterfall: 'Karnak-Fälle',
    },
  },
  tr: {
    dir: 'ltr',
    balls: 'Toplar',
    level: 'Seviye',
    tapTut: 'Nişan almak ve ateş etmek için dokun veya sürükle!',
    wellDone: 'Harika!',
    unlockProg: 'Yeni öğe açmak için seviyeleri tamamla!',
    cont: 'Devam',
    home: 'Ana Sayfa',
    outOfBalls: 'Top Bitti!',
    outOfBallsSub: '5 ekstra top al veya tekrar dene!',
    rescueBalls: '+5 Top (150 Altın)',
    needGoldRescue: '+5 Top için 150 Altın gerekli',
    addedBalls: '+5 Ekstra Top!',
    retry: 'Tekrar',
    noHeartsSub: 'Can bitti! Doldur veya yenilenmesini bekle',
    refillHearts: 'Can Doldur (250 Altın)',
    needGoldHearts: 'Can doldurmak için 250 Altın gerekli',
    heartsRefilled: 'Canlar 5/5 doldu!',
    heartsLabel: 'Canlar',
    preSub: 'Savaş Güçlendiricileri:',
    play: 'Oyna',
    unlockHead: 'Yeni Öğe<br/>Açıldı!',
    tapContinue: 'Devam etmek için dokun',
    settings: 'Ayarlar',
    jumpLbl: 'Seviyeye Atla (1–1.000.000):',
    go: 'Git',
    soundOn: 'Ses: Açık',
    soundOff: 'Ses: Kapalı',
    restart: 'Yeniden',
    enterKingdom: '3D Krallık',
    outOfBooster: 'Güçlendirici bitti! Mağazadan al',
    envs: {
      oasis: 'Giza Vahası',
      lagoon: 'Nil Lagünü',
      beach: 'İskenderiye Sahili',
      alpine: 'Dağ Kalesi',
      waterfall: 'Karnak Şelalesi',
    },
  },
  pt: {
    dir: 'ltr',
    balls: 'Bolas',
    level: 'Nível',
    tapTut: 'Toque ou arraste para mirar e atirar!',
    wellDone: 'Muito bem!',
    unlockProg: 'Conclua níveis para desbloquear!',
    cont: 'Continuar',
    home: 'Início',
    outOfBalls: 'Sem bolas!',
    outOfBallsSub: 'Pegue 5 bolas extras ou tente novamente!',
    rescueBalls: '+5 Bolas (150 Ouro)',
    needGoldRescue: 'Precisa de 150 Ouro para +5 Bolas',
    addedBalls: '+5 Bolas extras!',
    retry: 'Tentar',
    noHeartsSub: 'Sem corações! Recarregue ou aguarde',
    refillHearts: 'Recarregar Corações (250 Ouro)',
    needGoldHearts: 'Precisa de 250 Ouro para corações',
    heartsRefilled: 'Corações cheios 5/5!',
    heartsLabel: 'Corações',
    preSub: 'Impulsionadores disponíveis:',
    play: 'Jogar',
    unlockHead: 'Novo item<br/>desbloqueado!',
    tapContinue: 'Toque para continuar',
    settings: 'Configurações',
    jumpLbl: 'Ir para o nível (1–1.000.000):',
    go: 'Ir',
    soundOn: 'Som: Ligado',
    soundOff: 'Som: Mudo',
    restart: 'Reiniciar',
    enterKingdom: 'Reino 3D',
    outOfBooster: 'Sem booster! Recarregue na Loja',
    envs: {
      oasis: 'Oásis de Gizé',
      lagoon: 'Lagoa do Nilo',
      beach: 'Praia de Alexandria',
      alpine: 'Cidadela Alpina',
      waterfall: 'Cataratas de Karnak',
    },
  },
};

export function getArcadeStrings(lang) {
  return ARCADE_I18N[lang] || ARCADE_I18N.en;
}

// ==================== AUTHORITATIVE ROLE CLASSIFICATION & TARGET REGISTRY ====================

const ARCADE_NON_TARGET_KINDS = new Set([
  'anchorPillar',
  'fulcrum',
  'shield',
  'table',
  'pillar',
  'pedestal',
  'platform',
]);

const ARCADE_TARGET_KINDS = new Set([
  'can',
  'coneCan',
  'colorBox',
  'colorBeam',
  'woodBox',
  'woodBeam',
  'waveBlock',
  'jamJar',
  'jarTall',
  'jarWide',
  'jarRound',
  'goldTarget',
]);

/**
 * Authoritatively classify every Arcade scene object so obstacles, decorations, and
 * TNT hazards can NEVER corrupt objective target counts or trigger false victories.
 */
export function classifyArcadePieceRole(pieceCfg) {
  if (!pieceCfg || typeof pieceCfg !== 'object') {
    return { role: 'obstacle', isTarget: false };
  }
  const kind = String(pieceCfg.kind || '');
  if (pieceCfg.isStatic || ARCADE_NON_TARGET_KINDS.has(kind)) {
    return { role: 'obstacle', isTarget: false };
  }
  if (pieceCfg.isDecorative === true || pieceCfg.isTarget === false || kind === 'decorative') {
    return { role: 'decorative', isTarget: false };
  }
  if (kind === 'tntBarrel') {
    return { role: 'hazard', isTarget: false };
  }
  if (ARCADE_TARGET_KINDS.has(kind) || pieceCfg.isTarget === true) {
    return { role: 'target', isTarget: true };
  }
  return { role: 'decorative', isTarget: false };
}

/**
 * Authoritative single-source-of-truth target registry for a level run.
 * Guarantees unique IDs, one-time counting, immunity from decorative/obstacle/TNT events,
 * and atomic one-shot victory/defeat transition latches.
 */
export class ArcadeTargetRegistry {
  constructor(levelId, runToken = '') {
    this.levelId = levelId;
    this.runToken = String(runToken || '');
    this.targets = new Map();
    this.nonTargets = new Map();
    this._remainingCount = 0;
    this.victoryEmitted = false;
    this.defeatEmitted = false;
  }

  register(piece) {
    const id = piece && piece.id != null ? String(piece.id) : '';
    if (!id) throw new Error('ArcadeTargetRegistry.register requires a non-empty unique id');
    if (this.targets.has(id) || this.nonTargets.has(id)) {
      throw new Error(`Duplicate Arcade entity id '${id}' on level ${this.levelId}`);
    }
    const { role, isTarget } = classifyArcadePieceRole(piece);
    const entry = {
      id,
      kind: String(piece.kind || ''),
      role,
      isTarget,
      destroyed: false,
      reason: null,
      destroyedAt: null,
    };
    if (isTarget) {
      this.targets.set(id, entry);
      this._remainingCount += 1;
    } else {
      this.nonTargets.set(id, entry);
    }
    return entry;
  }

  markDestroyed(id, reason = 'impact', timeSec = 0) {
    const key = id != null ? String(id) : '';
    if (this.nonTargets.has(key)) {
      const nt = this.nonTargets.get(key);
      const alreadyDestroyed = nt.destroyed;
      if (!alreadyDestroyed) {
        nt.destroyed = true;
        nt.reason = reason;
        nt.destroyedAt = timeSec;
      }
      return {
        counted: false,
        alreadyDestroyed,
        role: nt.role,
        remainingTargets: this._remainingCount,
      };
    }
    if (!this.targets.has(key)) {
      return {
        counted: false,
        alreadyDestroyed: false,
        role: 'unknown',
        remainingTargets: this._remainingCount,
      };
    }
    const t = this.targets.get(key);
    if (t.destroyed) {
      return {
        counted: false,
        alreadyDestroyed: true,
        role: 'target',
        remainingTargets: this._remainingCount,
      };
    }
    t.destroyed = true;
    t.reason = reason;
    t.destroyedAt = timeSec;
    this._remainingCount = Math.max(0, this._remainingCount - 1);
    return {
      counted: true,
      alreadyDestroyed: false,
      role: 'target',
      remainingTargets: this._remainingCount,
    };
  }

  get totalTargets() {
    return this.targets.size;
  }

  get remainingCount() {
    return this._remainingCount;
  }

  get destroyedCount() {
    return this.targets.size - this._remainingCount;
  }

  canTriggerVictory({ pendingEventsCount = 0, pendingChainBlasts = 0 } = {}) {
    if (this.victoryEmitted || this.defeatEmitted) return false;
    if (this.targets.size <= 0 || this._remainingCount !== 0) return false;
    if (pendingEventsCount > 0 || pendingChainBlasts > 0) return false;
    for (const entry of this.targets.values()) {
      if (!entry.destroyed) return false;
    }
    return true;
  }

  claimVictory() {
    if (this.victoryEmitted || this.defeatEmitted) return false;
    this.victoryEmitted = true;
    return true;
  }

  claimDefeat() {
    if (this.victoryEmitted || this.defeatEmitted) return false;
    this.defeatEmitted = true;
    return true;
  }

  getSnapshot() {
    let remainingVerified = 0;
    for (const t of this.targets.values()) {
      if (!t.destroyed) remainingVerified += 1;
    }
    return {
      levelId: this.levelId,
      runToken: this.runToken,
      totalTargets: this.targets.size,
      remainingTargets: remainingVerified,
      destroyedTargets: this.targets.size - remainingVerified,
      nonTargetCount: this.nonTargets.size,
      victoryEmitted: this.victoryEmitted,
      defeatEmitted: this.defeatEmitted,
    };
  }
}

// ==================== ANALYTICAL SWEPT-SPHERE CCD & BLAST OCCLUSION ====================

function rotateVecByQuat(v, qx, qy, qz, qw) {
  const tx = 2 * (qy * v.z - qz * v.y);
  const ty = 2 * (qz * v.x - qx * v.z);
  const tz = 2 * (qx * v.y - qy * v.x);
  return {
    x: v.x + qw * tx + (qy * tz - qz * ty),
    y: v.y + qw * ty + (qz * tx - qx * tz),
    z: v.z + qw * tz + (qx * ty - qy * tx),
  };
}

function clampVal(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function distSqToLocalBox(px, py, pz, hx, hy, hz) {
  const cx = clampVal(px, -hx, hx);
  const cy = clampVal(py, -hy, hy);
  const cz = clampVal(pz, -hz, hz);
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  return { dSq: dx * dx + dy * dy + dz * dz, cx, cy, cz, dx, dy, dz };
}

function slabIntersect(ox, oy, oz, dx, dy, dz, ex, ey, ez) {
  let tMin = 0;
  let tMax = 1;
  let hitAxis = 0;
  let hitSign = 1;
  const o = [ox, oy, oz];
  const d = [dx, dy, dz];
  const e = [ex, ey, ez];

  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-8) {
      if (o[i] < -e[i] || o[i] > e[i]) return null;
      continue;
    }
    const inv = 1 / d[i];
    let t1 = (-e[i] - o[i]) * inv;
    let t2 = (e[i] - o[i]) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      hitAxis = i;
      hitSign = sign;
    }
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return null;
  }
  return { tMin, tMax, hitAxis, hitSign };
}

/**
 * Exact swept-sphere vs moving/oriented box (OBB) continuous collision detection.
 * Handles high-speed projectiles crossing thin pillars, barriers, moving shields & tilted beams
 * with zero tunneling and zero phantom AABB corner collisions.
 */
export function sweepSphereVsObb(p0, p1, radius, obb) {
  const qx = obb.qx || 0;
  const qy = obb.qy || 0;
  const qz = obb.qz || 0;
  const qw = obb.qw === undefined ? 1 : obb.qw;
  const prevCx = obb.prevCx === undefined ? obb.cx : obb.prevCx;
  const prevCy = obb.prevCy === undefined ? obb.cy : obb.prevCy;
  const prevCz = obb.prevCz === undefined ? obb.cz : obb.prevCz;
  const hx = obb.hx;
  const hy = obb.hy;
  const hz = obb.hz;

  const rel0 = { x: p0.x - prevCx, y: p0.y - prevCy, z: p0.z - prevCz };
  const rel1 = { x: p1.x - obb.cx, y: p1.y - obb.cy, z: p1.z - obb.cz };

  // Transform relative start & end into OBB local frame (inverse unit quaternion = conjugate)
  const loc0 = rotateVecByQuat(rel0, -qx, -qy, -qz, qw);
  const loc1 = rotateVecByQuat(rel1, -qx, -qy, -qz, qw);
  const r2 = radius * radius;

  // 1. Check initial overlap at t = 0
  const startInfo = distSqToLocalBox(loc0.x, loc0.y, loc0.z, hx, hy, hz);
  if (startInfo.dSq <= r2) {
    let lnx = startInfo.dx;
    let lny = startInfo.dy;
    let lnz = startInfo.dz;
    let pen = 0;
    if (startInfo.dSq > 1e-10) {
      const dist = Math.sqrt(startInfo.dSq);
      lnx /= dist;
      lny /= dist;
      lnz /= dist;
      pen = radius - dist;
    } else {
      // Sphere center is inside box — push along nearest face normal
      const px = hx - Math.abs(loc0.x);
      const py = hy - Math.abs(loc0.y);
      const pz = hz - Math.abs(loc0.z);
      if (px <= py && px <= pz) {
        lnx = loc0.x >= 0 ? 1 : -1;
        lny = 0;
        lnz = 0;
        pen = px + radius;
      } else if (py <= pz) {
        lnx = 0;
        lny = loc0.y >= 0 ? 1 : -1;
        lnz = 0;
        pen = py + radius;
      } else {
        lnx = 0;
        lny = 0;
        lnz = loc0.z >= 0 ? 1 : -1;
        pen = pz + radius;
      }
    }
    const normal = rotateVecByQuat({ x: lnx, y: lny, z: lnz }, qx, qy, qz, qw);
    const contactLocal = { x: startInfo.cx, y: startInfo.cy, z: startInfo.cz };
    const contactRel = rotateVecByQuat(contactLocal, qx, qy, qz, qw);
    return {
      hit: true,
      toi: 0,
      penetration: pen,
      normal,
      contactPoint: { x: prevCx + contactRel.x, y: prevCy + contactRel.y, z: prevCz + contactRel.z },
      centerAtHit: { x: p0.x, y: p0.y, z: p0.z },
      obb,
    };
  }

  // 2. Slab broad test against Minkowski-expanded OBB
  const dx = loc1.x - loc0.x;
  const dy = loc1.y - loc0.y;
  const dz = loc1.z - loc0.z;
  const slab = slabIntersect(loc0.x, loc0.y, loc0.z, dx, dy, dz, hx + radius, hy + radius, hz + radius);
  if (!slab) return null;

  let hitT = slab.tMin;
  let lqx = loc0.x + dx * hitT;
  let lqy = loc0.y + dy * hitT;
  let lqz = loc0.z + dz * hitT;
  let info = distSqToLocalBox(lqx, lqy, lqz, hx, hy, hz);

  const outsideAxes =
    (Math.abs(lqx) > hx + 1e-5 ? 1 : 0) +
    (Math.abs(lqy) > hy + 1e-5 ? 1 : 0) +
    (Math.abs(lqz) > hz + 1e-5 ? 1 : 0);

  let lnx = 0;
  let lny = 0;
  let lnz = 0;

  if (outsideAxes >= 2 || info.dSq > r2 + 1e-7) {
    // 3. Exact rounded-box Voronoi edge/corner refinement (eliminates phantom AABB corner hits!)
    const tLoInit = slab.tMin;
    const tHiInit = Math.min(1, slab.tMax);
    let foundHi = -1;
    let prevT = tLoInit;
    const slices = 10;
    for (let s = 1; s <= slices; s++) {
      const t = tLoInit + ((tHiInit - tLoInit) * s) / slices;
      const sx = loc0.x + dx * t;
      const sy = loc0.y + dy * t;
      const sz = loc0.z + dz * t;
      const si = distSqToLocalBox(sx, sy, sz, hx, hy, hz);
      if (si.dSq <= r2) {
        foundHi = t;
        break;
      }
      prevT = t;
    }
    if (foundHi < 0) return null;

    let lo = prevT;
    let hi = foundHi;
    for (let it = 0; it < 10; it++) {
      const mid = (lo + hi) * 0.5;
      const mx = loc0.x + dx * mid;
      const my = loc0.y + dy * mid;
      const mz = loc0.z + dz * mid;
      if (distSqToLocalBox(mx, my, mz, hx, hy, hz).dSq <= r2) hi = mid;
      else lo = mid;
    }
    hitT = hi;
    lqx = loc0.x + dx * hitT;
    lqy = loc0.y + dy * hitT;
    lqz = loc0.z + dz * hitT;
    info = distSqToLocalBox(lqx, lqy, lqz, hx, hy, hz);
    const dist = Math.sqrt(Math.max(1e-10, info.dSq));
    lnx = info.dx / dist;
    lny = info.dy / dist;
    lnz = info.dz / dist;
  } else {
    // Clean face impact
    if (slab.hitAxis === 0) lnx = slab.hitSign;
    else if (slab.hitAxis === 1) lny = slab.hitSign;
    else lnz = slab.hitSign;
  }

  const normal = rotateVecByQuat({ x: lnx, y: lny, z: lnz }, qx, qy, qz, qw);
  const hitCx = prevCx + (obb.cx - prevCx) * hitT;
  const hitCy = prevCy + (obb.cy - prevCy) * hitT;
  const hitCz = prevCz + (obb.cz - prevCz) * hitT;
  const contactRel = rotateVecByQuat({ x: info.cx, y: info.cy, z: info.cz }, qx, qy, qz, qw);
  const centerAtHit = {
    x: p0.x + (p1.x - p0.x) * hitT,
    y: p0.y + (p1.y - p0.y) * hitT,
    z: p0.z + (p1.z - p0.z) * hitT,
  };
  return {
    hit: true,
    toi: hitT,
    penetration: Math.max(0, radius - Math.sqrt(Math.max(0, info.dSq))),
    normal,
    contactPoint: { x: hitCx + contactRel.x, y: hitCy + contactRel.y, z: hitCz + contactRel.z },
    centerAtHit,
    obb,
  };
}

/**
 * Scan all static, kinematic, and dynamic OBB colliders for the earliest swept-sphere impact.
 */
export function sweepSphereColliders(p0, p1, radius, colliders, ignoreIds = null) {
  let best = null;
  for (let i = 0; i < colliders.length; i++) {
    const obb = colliders[i];
    if (!obb || (ignoreIds && obb.id && ignoreIds.has(obb.id))) continue;
    const hit = sweepSphereVsObb(p0, p1, radius, obb);
    if (hit && (!best || hit.toi < best.toi)) {
      best = hit;
    }
  }
  return best;
}

/**
 * Exact segment-vs-OBB intersection test used for TNT explosion line-of-sight occlusion.
 */
export function segmentIntersectsObb(a, b, obb, pad = 0) {
  const qx = obb.qx || 0;
  const qy = obb.qy || 0;
  const qz = obb.qz || 0;
  const qw = obb.qw === undefined ? 1 : obb.qw;
  const locA = rotateVecByQuat({ x: a.x - obb.cx, y: a.y - obb.cy, z: a.z - obb.cz }, -qx, -qy, -qz, qw);
  const locB = rotateVecByQuat({ x: b.x - obb.cx, y: b.y - obb.cy, z: b.z - obb.cz }, -qx, -qy, -qz, qw);
  const ex = Math.max(0.01, obb.hx + pad);
  const ey = Math.max(0.01, obb.hy + pad);
  const ez = Math.max(0.01, obb.hz + pad);
  return slabIntersect(locA.x, locA.y, locA.z, locB.x - locA.x, locB.y - locA.y, locB.z - locA.z, ex, ey, ez) !== null;
}

/**
 * Physically valid Newtonian normal + Coulomb friction impulse response for a swept-sphere collision.
 * Supports static/kinematic obstacles (infinite mass) and dynamic rigid bodies (finite mass + inertia).
 */
export function resolveSweptCollisionImpulse({
  ballVel,
  ballAngVel = { x: 0, y: 0, z: 0 },
  ballRadius = ARCADE_BASE_BALL_RADIUS,
  ballMass = ARCADE_BALL_MASS,
  hit,
  targetBody = null,
  targetVel = null,
  restitution = 0.25,
  friction = 0.3,
}) {
  const n = hit.normal;
  const cp = hit.contactPoint;
  const isDynamic = Boolean(targetBody && targetBody.mass > 0);
  const tv = targetVel || (isDynamic ? targetBody.velocity : { x: 0, y: 0, z: 0 });
  const rxT = isDynamic ? cp.x - targetBody.position.x : 0;
  const ryT = isDynamic ? cp.y - targetBody.position.y : 0;
  const rzT = isDynamic ? cp.z - targetBody.position.z : 0;
  const tow = isDynamic && targetBody.angularVelocity ? targetBody.angularVelocity : { x: 0, y: 0, z: 0 };

  const tvx = tv.x + (tow.y * rzT - tow.z * ryT);
  const tvy = tv.y + (tow.z * rxT - tow.x * rzT);
  const tvz = tv.z + (tow.x * ryT - tow.y * rxT);

  const rvx = ballVel.x - tvx;
  const rvy = ballVel.y - tvy;
  const rvz = ballVel.z - tvz;
  const vn = rvx * n.x + rvy * n.y + rvz * n.z;
  const relImpactSpeed = Math.max(0, -vn);

  // Separate ball cleanly out to exact surface contact (small 2mm skin prevents sticking)
  const sep = 0.002 + (hit.penetration || 0);
  const nextPos = {
    x: hit.centerAtHit.x + n.x * sep,
    y: hit.centerAtHit.y + n.y * sep,
    z: hit.centerAtHit.z + n.z * sep,
  };

  if (vn >= 0) {
    return {
      nextPos,
      nextVel: { x: ballVel.x, y: ballVel.y, z: ballVel.z },
      nextAngVel: { x: ballAngVel.x, y: ballAngVel.y, z: ballAngVel.z },
      relImpactSpeed: 0,
      dynamicImpulse: null,
      dynamicRelPoint: null,
    };
  }

  let invMassSum = 1 / Math.max(0.05, ballMass);
  if (isDynamic) {
    invMassSum += 1 / targetBody.mass;
    const cx = ryT * n.z - rzT * n.y;
    const cy = rzT * n.x - rxT * n.z;
    const cz = rxT * n.y - ryT * n.x;
    if (targetBody.invInertiaWorld && typeof targetBody.invInertiaWorld.vmult === 'function') {
      const iv = targetBody.invInertiaWorld.vmult({ x: cx, y: cy, z: cz });
      const wx = iv.y * rzT - iv.z * ryT;
      const wy = iv.z * rxT - iv.x * rzT;
      const wz = iv.x * ryT - iv.y * rxT;
      invMassSum += Math.max(0, wx * n.x + wy * n.y + wz * n.z);
    } else {
      const rSq = rxT * rxT + ryT * ryT + rzT * rzT;
      invMassSum += (rSq * 1.5) / Math.max(0.1, targetBody.mass);
    }
  }

  const e = Math.max(0, Math.min(0.95, restitution));
  const jN = (-(1 + e) * vn) / invMassSum;

  let nvx = ballVel.x + (jN / ballMass) * n.x;
  let nvy = ballVel.y + (jN / ballMass) * n.y;
  let nvz = ballVel.z + (jN / ballMass) * n.z;

  // Tangential Coulomb friction impulse
  const txRaw = rvx - vn * n.x;
  const tyRaw = rvy - vn * n.y;
  const tzRaw = rvz - vn * n.z;
  const tLen = Math.hypot(txRaw, tyRaw, tzRaw);
  let jTx = 0;
  let jTy = 0;
  let jTz = 0;
  let nax = ballAngVel.x;
  let nay = ballAngVel.y;
  let naz = ballAngVel.z;

  if (tLen > 1e-5) {
    const tx = txRaw / tLen;
    const ty = tyRaw / tLen;
    const tz = tzRaw / tLen;
    const vt = tLen;
    const jTMax = Math.max(0, friction) * jN;
    const jTMag = clampVal(vt / invMassSum, 0, jTMax);
    jTx = -jTMag * tx;
    jTy = -jTMag * ty;
    jTz = -jTMag * tz;
    nvx += jTx / ballMass;
    nvy += jTy / ballMass;
    nvz += jTz / ballMass;

    // Spin kick on the ball proportional to tangential friction
    const invI = 2.5 / Math.max(0.01, ballMass * ballRadius * ballRadius);
    const rBx = -n.x * ballRadius;
    const rBy = -n.y * ballRadius;
    const rBz = -n.z * ballRadius;
    nax += (rBy * jTz - rBz * jTy) * invI * 0.35;
    nay += (rBz * jTx - rBx * jTz) * invI * 0.35;
    naz += (rBx * jTy - rBy * jTx) * invI * 0.35;
  }

  return {
    nextPos,
    nextVel: { x: nvx, y: nvy, z: nvz },
    nextAngVel: { x: nax, y: nay, z: naz },
    relImpactSpeed,
    dynamicImpulse: isDynamic
      ? { x: -(jN * n.x + jTx), y: -(jN * n.y + jTy), z: -(jN * n.z + jTz) }
      : null,
    dynamicRelPoint: isDynamic ? { x: rxT, y: ryT, z: rzT } : null,
  };
}

