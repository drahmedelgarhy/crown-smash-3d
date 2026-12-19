// EGYSMASH Milestone 10 — Social & Competitive Repository Architecture
// Operates transparently in `offline_preview` mode until an owner-approved
// server-validated backend is provisioned (see docs/BACKEND_ARCHITECTURE.md).
// NEVER presents local data as live global multiplayer!

import { EGYPT_TEAMS } from '../state/Store.js';
import { getBuildingSpec, CITY_LAND_ZONES } from '../city/CitySchema.js';

export const SOCIAL_SERVICE_MODE = 'offline_preview';

export class SocialService {
  constructor(storeRef, transport = null) {
    this.store = storeRef;
    this.transport = transport; // Future HTTPS / WebSocket backend client
  }

  isServerConnected() {
    return Boolean(this.transport && this.transport.connected);
  }

  getServiceStatus() {
    return {
      mode: this.isServerConnected() ? 'online_validated' : SOCIAL_SERVICE_MODE,
      serverValidated: this.isServerConnected(),
      requiresBackendApproval: !this.isServerConnected(),
      noticeKey: 'socialOfflineNotice',
    };
  }

  getPlayerProfile(displayName = 'Pharaoh Hero') {
    const s = this.store.state;
    const totalStars = Object.values(s.levelStars || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
    return {
      mode: this.getServiceStatus().mode,
      serverValidated: this.isServerConnected(),
      displayName,
      level: s.currentLevel || 1,
      completedLevels: (s.completedLevels || []).length,
      totalStars,
      totalSmashed: s.totalSmashed || 0,
      bestStreak: s.bestStreak || 0,
      lionLevel: s.lionLevel || 1,
      lionCosmetic: s.equippedLionCosmetic || 'pharaoh_default',
      teamId: s.teamId || 'cairo',
      kingdomBuildingsCount: s.city && Array.isArray(s.city.buildings) ? s.city.buildings.length : 0,
    };
  }

  getLeaderboard(scope = 'GLOBAL', displayName = 'Pharaoh Hero') {
    const entries = this.store.getLeaderboard(scope, displayName);
    return {
      mode: this.getServiceStatus().mode,
      serverValidated: this.isServerConnected(),
      scope,
      entries,
    };
  }

  getTeamsDirectory() {
    return {
      mode: this.getServiceStatus().mode,
      serverValidated: this.isServerConnected(),
      currentTeamId: this.store.state.teamId,
      teams: EGYPT_TEAMS.map((tm) => ({ ...tm })),
    };
  }

  getWeeklyTournamentStatus() {
    return {
      mode: this.getServiceStatus().mode,
      serverValidated: this.isServerConnected(),
      tournamentId: 'weekly_pharaoh_cup',
      playerWins: this.store.state.boatRace ? this.store.state.boatRace.playerWins : 0,
      targetWins: this.store.state.boatRace ? this.store.state.boatRace.targetWins : 5,
    };
  }

  getSeasonalRankings() {
    return {
      mode: this.getServiceStatus().mode,
      serverValidated: this.isServerConnected(),
      seasonId: 's1_eye_of_horus',
      playerSeasonXp: this.store.state.seasonXp || 0,
    };
  }

  /**
   * Exports a read-only, sanitized Kingdom City snapshot suitable for
   * sharing or local read-only Kingdom Visiting (validated before rendering).
   */
  exportKingdomSnapshot(ownerName = 'Pharaoh Hero') {
    const city = this.store.getCityState();
    return {
      schemaVersion: 2,
      exportedAt: Date.now(),
      ownerName: String(ownerName).slice(0, 32),
      visualStyle: city.visualStyle || 'sandstone_classic',
      timeOfDay: city.timeOfDay || 'day',
      unlockedZones: [...(city.unlockedZones || ['core_plaza'])],
      buildings: (city.buildings || []).map((b) => ({
        id: b.id,
        type: b.type,
        x: Number(b.x),
        z: Number(b.z),
        rotation: Number(b.rotation) || 0,
        level: Number(b.level) || 1,
      })),
    };
  }

  /**
   * Validates any external or shared Kingdom snapshot before preview rendering.
   */
  validateKingdomSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return { ok: false, reason: 'invalid_payload' };
    if (!Array.isArray(snapshot.buildings) || snapshot.buildings.length === 0) {
      return { ok: false, reason: 'empty_buildings' };
    }
    const validZones = Array.isArray(snapshot.unlockedZones)
      ? snapshot.unlockedZones.filter((z) => CITY_LAND_ZONES.some((lz) => lz.id === z))
      : ['core_plaza'];
    const cleanBuildings = snapshot.buildings.filter(
      (b) => b && getBuildingSpec(b.type) && Number.isFinite(Number(b.x)) && Number.isFinite(Number(b.z))
    );
    if (cleanBuildings.length === 0) return { ok: false, reason: 'no_valid_buildings' };
    return {
      ok: true,
      readOnly: true,
      snapshot: {
        ownerName: String(snapshot.ownerName || 'Guest Kingdom').slice(0, 32),
        visualStyle: snapshot.visualStyle || 'sandstone_classic',
        timeOfDay: snapshot.timeOfDay || 'day',
        unlockedZones: validZones.length ? validZones : ['core_plaza'],
        buildings: cleanBuildings,
      },
    };
  }
}
