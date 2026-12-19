// Deterministic Level Lifecycle & Settle-Before-Evaluate State Machine for EGYSMASH
// Verified Pipeline:
//   READY -> AIMING -> FIRING -> PROJECTILE_IN_FLIGHT -> SETTLING -> OBJECTIVES_EVALUATION -> READY / WON / LOST

export const LEVEL_STATES = Object.freeze({
  LOADING: 'LOADING',
  READY: 'READY',
  AIMING: 'AIMING',
  FIRING: 'FIRING',
  PROJECTILE_IN_FLIGHT: 'PROJECTILE_IN_FLIGHT',
  IN_FLIGHT: 'PROJECTILE_IN_FLIGHT', // Backward-compatible alias for Milestone 1 consumers
  SETTLING: 'SETTLING',
  OBJECTIVES_EVALUATION: 'OBJECTIVES_EVALUATION',
  EVALUATING: 'OBJECTIVES_EVALUATION', // Backward-compatible alias for Milestone 1 consumers
  WON: 'WON',
  LOST: 'LOST',
  PAUSED: 'PAUSED',
});

let globalRunSeq = 0;

export function computeStarRating(shotsUsed, totalInitialShots, thresholds = null) {
  const used = Math.max(1, Math.floor(shotsUsed || 1));
  const total = Math.max(1, Math.floor(totalInitialShots || 1));
  const threeMax =
    thresholds && Number.isFinite(thresholds.three)
      ? thresholds.three
      : Math.max(1, Math.ceil(total * 0.5));
  const twoMax =
    thresholds && Number.isFinite(thresholds.two)
      ? Math.max(threeMax, thresholds.two)
      : Math.max(threeMax + 1, Math.ceil(total * 0.75));

  if (used <= threeMax) return 3;
  if (used <= twoMax) return 2;
  return 1;
}

export class LevelStateMachine {
  constructor(options = {}) {
    this.settleHoldSec = options.settleHoldSec ?? 0.45;
    this.maxSettleSec = options.maxSettleSec ?? 4.2;
    this.minFlightSec = options.minFlightSec ?? 0.18;
    this.continuousFire = options.continuousFire !== undefined ? Boolean(options.continuousFire) : true;
    this.onStateChange = options.onStateChange || null;
    this.onWin = options.onWin || null;
    this.onLose = options.onLose || null;

    this.reset({
      levelId: 1,
      totalShots: 6,
      mandatoryTotal: 1,
      starThresholds: null,
    });
  }

  reset({ levelId = 1, totalShots = 6, mandatoryTotal = 1, starThresholds = null } = {}) {
    globalRunSeq += 1;
    this.runId = `egysmash_L${levelId}_R${globalRunSeq}_${Date.now().toString(36)}`;
    this.levelId = levelId;
    this.initialShots = Math.max(1, Math.floor(totalShots));
    this.shotsRemaining = this.initialShots;
    this.shotsUsed = 0;
    this.continueCount = 0;

    this.mandatoryTotal = Math.max(1, Math.floor(mandatoryTotal));
    this.mandatoryCleared = 0;
    this.optionalCleared = 0;
    this.starThresholds = starThresholds;

    this.pendingDetonations = 0;
    this.failReason = null;
    this.outcomeEmitted = false;
    this.starsEarned = 0;

    this.state = LEVEL_STATES.LOADING;
    this.resumeState = LEVEL_STATES.READY;
    this.firingElapsed = 0;
    this.flightElapsed = 0;
    this.settleQuietElapsed = 0;
    this.settleTotalElapsed = 0;
    this.transitionHistory = [LEVEL_STATES.LOADING];
  }

  markLoaded() {
    this._transition(LEVEL_STATES.READY);
  }

  _isTerminalOrInactive() {
    return (
      this.outcomeEmitted ||
      this.state === LEVEL_STATES.LOADING ||
      this.state === LEVEL_STATES.PAUSED ||
      this.state === LEVEL_STATES.WON ||
      this.state === LEVEL_STATES.LOST
    );
  }

  canAimOrShoot() {
    if (this._isTerminalOrInactive() || this.shotsRemaining <= 0) return false;
    if (this.continuousFire) return true;
    return this.state === LEVEL_STATES.READY || this.state === LEVEL_STATES.AIMING;
  }

  /**
   * With Continuous Fire enabled (default), cannon rotation is never locked by active projectile
   * flight, explosions, or physics settling. It locks only when paused, loading, or terminal.
   */
  canRotateCannon() {
    if (this._isTerminalOrInactive()) return false;
    if (this.continuousFire) return true;
    return this.state === LEVEL_STATES.READY || this.state === LEVEL_STATES.AIMING;
  }

  isResolvingShot() {
    return (
      this.state === LEVEL_STATES.FIRING ||
      this.state === LEVEL_STATES.PROJECTILE_IN_FLIGHT ||
      this.state === LEVEL_STATES.SETTLING ||
      this.state === LEVEL_STATES.OBJECTIVES_EVALUATION
    );
  }

  beginAiming() {
    if (!this.canAimOrShoot()) return false;
    if (!this.continuousFire || this.state === LEVEL_STATES.READY) {
      if (this.state !== LEVEL_STATES.AIMING) {
        this._transition(LEVEL_STATES.AIMING);
      }
    }
    return true;
  }

  cancelAiming() {
    if (this.state === LEVEL_STATES.AIMING) {
      this._transition(LEVEL_STATES.READY);
      return true;
    }
    return false;
  }

  /**
   * Phase 1 of shot execution: deducts ammunition safely (never negative) and enters FIRING.
   * Under Continuous Fire, allows firing again while previous projectiles are still active or settling.
   */
  beginFiring({ consumeAmmo = true } = {}) {
    if (this._isTerminalOrInactive()) return false;
    if (!this.continuousFire && this.isResolvingShot()) return false;
    if (consumeAmmo) {
      if (this.shotsRemaining <= 0) return false;
      this.shotsRemaining -= 1;
      this.shotsUsed += 1;
    } else if (this.shotsUsed === 0) {
      // Booster shots still count as at least 1 action taken so 0-shot victory is impossible
      this.shotsUsed += 1;
    }

    this.firingElapsed = 0;
    this.flightElapsed = 0;
    this.settleQuietElapsed = 0;
    this.settleTotalElapsed = 0;
    this._transition(LEVEL_STATES.FIRING);
    return true;
  }

  /**
   * Phase 2 of shot execution: FIRING -> PROJECTILE_IN_FLIGHT once projectile body enters physics world.
   */
  confirmProjectileLaunched() {
    if (this._isTerminalOrInactive()) return false;
    if (this.state !== LEVEL_STATES.PROJECTILE_IN_FLIGHT) {
      this.flightElapsed = 0;
      this._transition(LEVEL_STATES.PROJECTILE_IN_FLIGHT);
    }
    return true;
  }

  /**
   * Convenience atomic firing helper (executes FIRING -> PROJECTILE_IN_FLIGHT cleanly).
   */
  recordShotFired({ consumeAmmo = true } = {}) {
    if (!this.beginFiring({ consumeAmmo })) return false;
    return this.confirmProjectileLaunched();
  }

  registerObjectiveCleared({ isMandatory = true } = {}) {
    if (this.outcomeEmitted) return;
    if (isMandatory) {
      this.mandatoryCleared = Math.min(this.mandatoryTotal, this.mandatoryCleared + 1);
    } else {
      this.optionalCleared += 1;
    }
    // If an external hazard/collapse clears an objective while READY, wait for settle before evaluating
    if (this.state === LEVEL_STATES.READY && this.shotsUsed > 0) {
      this.settleQuietElapsed = 0;
      this.settleTotalElapsed = 0;
      this._transition(LEVEL_STATES.SETTLING);
    }
  }

  registerPendingDetonation(delta) {
    this.pendingDetonations = Math.max(0, this.pendingDetonations + delta);
    if (this.pendingDetonations > 0 && this.state === LEVEL_STATES.SETTLING) {
      this.settleQuietElapsed = 0;
    }
  }

  registerFailCondition(reason = 'relic') {
    if (this.outcomeEmitted || this.failReason) return;
    this.failReason = reason;
    if (this.state === LEVEL_STATES.READY || this.state === LEVEL_STATES.AIMING) {
      this._transition(LEVEL_STATES.SETTLING);
    }
  }

  setPaused(paused) {
    if (this.outcomeEmitted) return;
    if (paused && this.state !== LEVEL_STATES.PAUSED) {
      this.resumeState =
        this.state === LEVEL_STATES.AIMING
          ? LEVEL_STATES.READY
          : this.state === LEVEL_STATES.FIRING
          ? LEVEL_STATES.PROJECTILE_IN_FLIGHT
          : this.state;
      this._transition(LEVEL_STATES.PAUSED);
    } else if (!paused && this.state === LEVEL_STATES.PAUSED) {
      this._transition(this.resumeState || LEVEL_STATES.READY);
    }
  }

  grantContinueShots(extraShots = 3) {
    if (this.state !== LEVEL_STATES.LOST || this.failReason === 'relic') return false;
    const add = Math.max(1, Math.floor(extraShots));
    this.shotsRemaining += add;
    this.continueCount += 1;
    this.outcomeEmitted = false;
    this.failReason = null;
    this.settleQuietElapsed = 0;
    this.settleTotalElapsed = 0;
    this._transition(LEVEL_STATES.READY);
    return true;
  }

  getProjectedStars() {
    const effectiveShots = Math.max(
      1,
      this.shotsUsed + (this.state === LEVEL_STATES.READY || this.state === LEVEL_STATES.AIMING ? 1 : 0)
    );
    const stars = computeStarRating(effectiveShots, this.initialShots, this.starThresholds);
    return this.continueCount > 0 ? Math.min(2, stars) : stars;
  }

  /**
   * Step the deterministic state machine every simulation frame.
   */
  step(dt, { activeProjectiles = 0, anyBodyMoving = false, rapidFireActive = false } = {}) {
    if (
      dt <= 0 ||
      this.state === LEVEL_STATES.PAUSED ||
      this.state === LEVEL_STATES.LOADING ||
      this.state === LEVEL_STATES.WON ||
      this.state === LEVEL_STATES.LOST
    ) {
      return this.state;
    }

    // Watchdog guard so FIRING always transitions into PROJECTILE_IN_FLIGHT without deadlock
    if (this.state === LEVEL_STATES.FIRING) {
      this.firingElapsed += dt;
      if (activeProjectiles > 0 || this.firingElapsed >= 0.032) {
        this._transition(LEVEL_STATES.PROJECTILE_IN_FLIGHT);
      }
      return this.state;
    }

    if (this.state === LEVEL_STATES.PROJECTILE_IN_FLIGHT) {
      this.flightElapsed += dt;
      const projectilesDone = activeProjectiles === 0 && !rapidFireActive;
      if (this.flightElapsed >= this.minFlightSec && projectilesDone && this.pendingDetonations === 0) {
        this.settleQuietElapsed = 0;
        this.settleTotalElapsed = 0;
        this._transition(LEVEL_STATES.SETTLING);
      }
      return this.state;
    }

    if (this.state === LEVEL_STATES.SETTLING) {
      // If a delayed multi-shot or rapid-fire projectile launched during settle, return to PROJECTILE_IN_FLIGHT
      if (activeProjectiles > 0 || rapidFireActive) {
        this._transition(LEVEL_STATES.PROJECTILE_IN_FLIGHT);
        return this.state;
      }

      this.settleTotalElapsed += dt;

      if (!anyBodyMoving && this.pendingDetonations === 0) {
        this.settleQuietElapsed += dt;
      } else {
        this.settleQuietElapsed = 0;
      }

      const settledCleanly = this.settleQuietElapsed >= this.settleHoldSec;
      // Bounded anti-deadlock watchdog (also caps rogue pendingDetonations after 2x maxSettleSec so permanent waiting is impossible)
      const hitWatchdog =
        (this.settleTotalElapsed >= this.maxSettleSec && this.pendingDetonations === 0) ||
        this.settleTotalElapsed >= this.maxSettleSec * 1.5;

      if (settledCleanly || hitWatchdog) {
        this.pendingDetonations = 0;
        this._evaluateOutcome();
      }
    }

    return this.state;
  }

  _evaluateOutcome() {
    if (this.outcomeEmitted) return;
    this._transition(LEVEL_STATES.OBJECTIVES_EVALUATION);

    // 1. Fail conditions take highest priority (e.g. Sacred Relic dropped in Protect mode)
    if (this.failReason) {
      this.outcomeEmitted = true;
      this._transition(LEVEL_STATES.LOST);
      if (this.onLose) {
        this.onLose({
          runId: this.runId,
          levelId: this.levelId,
          reason: this.failReason,
          shotsUsed: this.shotsUsed,
          shotsRemaining: this.shotsRemaining,
          mandatoryCleared: this.mandatoryCleared,
          mandatoryTotal: this.mandatoryTotal,
          remaining: Math.max(0, this.mandatoryTotal - this.mandatoryCleared),
        });
      }
      return;
    }

    // 2. Victory requires at least 1 shot fired AND 100% of mandatory objectives completed after settle
    if (this.shotsUsed >= 1 && this.mandatoryCleared >= this.mandatoryTotal) {
      this.outcomeEmitted = true;
      const rawStars = computeStarRating(this.shotsUsed, this.initialShots, this.starThresholds);
      this.starsEarned = this.continueCount > 0 ? Math.min(2, rawStars) : rawStars;
      this._transition(LEVEL_STATES.WON);
      if (this.onWin) {
        this.onWin({
          runId: this.runId,
          levelId: this.levelId,
          stars: this.starsEarned,
          shotsUsed: this.shotsUsed,
          shotsRemaining: this.shotsRemaining,
          mandatoryCleared: this.mandatoryCleared,
          mandatoryTotal: this.mandatoryTotal,
          optionalCleared: this.optionalCleared,
          continueCount: this.continueCount,
        });
      }
      return;
    }

    // 3. Defeat if all shots exhausted and mandatory objectives remain incomplete
    if (this.shotsRemaining <= 0) {
      this.outcomeEmitted = true;
      this.failReason = 'orbs';
      this._transition(LEVEL_STATES.LOST);
      if (this.onLose) {
        this.onLose({
          runId: this.runId,
          levelId: this.levelId,
          reason: 'orbs',
          shotsUsed: this.shotsUsed,
          shotsRemaining: 0,
          mandatoryCleared: this.mandatoryCleared,
          mandatoryTotal: this.mandatoryTotal,
          remaining: Math.max(0, this.mandatoryTotal - this.mandatoryCleared),
        });
      }
      return;
    }

    // 4. Otherwise return cleanly to READY for the player's next shot
    this._transition(LEVEL_STATES.READY);
  }

  _transition(nextState) {
    if (this.state === nextState) return;
    const prev = this.state;
    this.state = nextState;
    this.transitionHistory.push(nextState);
    if (this.transitionHistory.length > 128) {
      this.transitionHistory.shift();
    }
    if (this.onStateChange) {
      this.onStateChange(nextState, prev);
    }
  }

  getTransitionHistory() {
    return [...this.transitionHistory];
  }
}
