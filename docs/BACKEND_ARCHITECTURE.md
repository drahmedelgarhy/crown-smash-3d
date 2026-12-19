# EGYSMASH — Server-Validated Social & Competitive Backend Architecture (Milestone 10)

> **Current Status:** `offline_preview` — No paid backend infrastructure has been provisioned, and no local preview data is presented as live multiplayer. Provisioning and deploying the backend below requires explicit owner approval.

---

## 1. Core Architectural Principles
1. **Authoritative Server Validation:** Client-reported scores, level completions, currencies, and leaderboard ranks are never trusted directly. Every ranked run submits a deterministic shot log (`levelId`, `seed`, `shots[]`, `loadoutId`, `clientVersion`), re-simulated or verified via server-side `LevelValidator` (`cannon-es` headless check).
2. **Idempotent Economy Transactions:** All Gold, Gem, Achievement, and Tournament payouts use a server-side `transaction_id` / `run_id` unique constraint to eliminate duplicate claims and replay attacks.
3. **Graceful Offline-First Gameplay:** Core Smash Arena levels (1–20+) and local Kingdom City editing continue working offline via `localStorage`/IndexedDB and sync deltas once online.

---

## 2. Recommended Production Stack (Awaiting Owner Approval)
- **API & Auth Layer:** Cloud Run / Node.js 22 (ESM — shares `src/game/LevelValidator.js`, `src/city/CityGrid.js`, `src/state/EconomyEngine.js` directly with the client!)
- **Authentication:** Anonymous device ID + Sign in with Apple / Google Play Games / OAuth upgrade, issuing short-lived JWTs.
- **Primary Database:** PostgreSQL (Cloud SQL or Supabase) with Row-Level Security + Redis Sorted Sets (`ZADD` / `ZREVRANGE`) for real-time global, country, and weekly tournament leaderboards.
- **Kingdom Visiting CDN:** Sanitized read-only JSON snapshots (`SocialService.exportKingdomSnapshot`) cached in Cloud Storage / CDN by `player_id`.

---

## 3. Core Database Schema
- `players (id, display_name, country_code, lion_level, lion_cosmetic, team_id, coins, diamonds, season_xp, created_at)`
- `level_runs (run_id PK, player_id FK, level_id, shots_json, stars, server_verified, created_at)`
- `kingdom_snapshots (player_id PK, schema_version, layout_json, updated_at)`
- `friends (player_id, friend_id, status, created_at)`
- `clans (id, name, emblem, region, weekly_score, member_count)`
- `clan_members (clan_id, player_id, role, donated_lives, joined_at)`
- `tournament_entries (tournament_id, player_id, bracket_id, score, reward_claimed)`
- `economy_ledger (tx_id PK, player_id, source, delta_coins, delta_diamonds, balance_after_json, created_at)`

---

## 4. Client Integration Contract
`src/services/SocialService.js` isolates all social features behind one adapter (`getPlayerProfile`, `getLeaderboard`, `getTeamsDirectory`, `getWeeklyTournamentStatus`, `getSeasonalRankings`, `exportKingdomSnapshot`, `validateKingdomSnapshot`). Injecting an authenticated HTTP transport flips `serverValidated: true` automatically without changing UI or physics code.
