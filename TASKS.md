# Tasks

## Tournament app (Do4You) rebuild
App location: projects/tournament-app (git submodule, repo dhanunjayss0306/tournament-app)
Live: GitHub Pages v5. Current app: static HTML/CSS/JS, localStorage, Firebase sync not configured, no tests, no package.json.

Current status 17 Dec: Codex wired Supabase Auth, PostgreSQL schema/RLS, volunteer form approvals, and Realtime into `apps/web`; role-gated header screenshots are in `proof/supabase/`. Verification: web typecheck passed, web build passed, scoring tests 15/15. Supabase project values and form URL still need owner setup.

### Assignments
- Antigravity: DONE (Next.js UI in `apps/web` built strictly from `REFERENCES.md` + `MASTER-PLAN.md`, wired to `@do4you/scoring-engine`).
  - Routes implemented: `/` (Supahero hero + Sofascore live list), `/fixtures` (Sofascore match rows), `/match/[id]` (Cricbuzz Cricket Live/Scorecard/Overs, Google Sports Badminton Set table + server/court indicator, Sofascore/Google Football Match Center + Timeline), `/scorer/[matchId]` (mobile-first Umpire Pad wired to `startMatch`/`recordEvent`/`undoLastEvent`/`finishMatch`), `/match/[id]/overlay` (Sportsbd lower-third TV strip + theme switcher), `/tournaments` & `/join` & `/admin/tournaments/new` (SportinU directory, registration, 4-step wizard), `/tournaments/[id]` & `/profile` (Festrops tournament hub, bracket, standings, profile).
  - Event-driven animations & sport palettes: distinct per-sport themes (`Emerald Turf` cricket, `Court Blue` badminton, `Stadium Amber` football), live rectangular Badminton court with net & auto-moving stickmen (2 for Singles, 4 for Doubles) between scoring pad and Undo Last Event, and Google Sports-style `SIX!` / `FOUR!` / `WICKET!` trajectory stage (`CricketAnimationStage`) on both Volunteer (`/scorer/[matchId]`) and Spectator (`/match/[id]`) views.
  - Verification: `npm run typecheck` (`tsc --noEmit`) passed, `npm run build` (`next build`) passed across all 10 App Router routes, `packages/scoring-engine` `npm test` 15/15 passed.
  - Screenshot proof (`C:\Users\dhanu\.gemini\antigravity\brain\39e266f1-b03d-4cbf-896b-f34fa147b558\screenshots\nextjs\`): `home-desktop.png`, `home-mobile.png`, `fixtures-desktop.png`, `cricket-live-desktop.png`, `badminton-live-desktop.png`, `football-live-desktop.png`, `scorer-badminton-mobile.png`, `scorer-cricket-mobile.png` (zero console errors, zero horizontal overflow, interactive badminton court `11-9` -> `12-9` & `SERVE (RIGHT)` + cricket `SIX!` `32/1` -> `38/1` verified).
- Codex: DONE on the assigned backend milestone. `apps/web` now uses Supabase Auth profiles, a PostgreSQL schema with RLS, append-only scoring events, a trusted Volunteer Host approval Edge Function, and Postgres Changes Realtime. The localStorage + BroadcastChannel store is removed. No UI redesign; current role rules are enforced in the header and by database policies.
- OmniRoute: review complete in commit 24aaad4. `apps/web` typecheck passed, `apps/web` build passed, scoring engine tests 15/15.
- Copilot: small fixes and review comments only.
- Muse: coordinator. Check UI/UX screenshots and code, verify Codex tests, assign fixes, final close only with proof.

### Order
1. DONE: Pull latest and Codex scoring engine tests.
2. DONE: Antigravity Next.js UI and screenshot proof.
3. OmniRoute/Copilot review.
4. Muse final check.

### Codex scoring engine status
- Implemented locally in `packages/scoring-engine` as a pure JavaScript domain package for the Next.js + Supabase rebuild; the legacy static submodule was not changed.
- `npm test` from that package passes 15/15. Coverage includes append-only events, undo/correction, badminton games and serve state, cricket innings/extras/results, football goals/own goals/full-time, and invalid transitions.
- Supabase persistence, authorization, and realtime delivery are wired in `apps/web`. Remaining infrastructure setup: create/configure the project, apply the migration, provision the owner's Main Admin profile, deploy the Volunteer Host Edge Function, and set the existing form URL and webhook secret. Offline queue, cricket edge cases, individual doubles server rotation, and football cards/periods remain outside this first pass.
