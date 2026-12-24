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
