# Tasks

## Tournament app (Do4You) rebuild
App location: projects/tournament-app (git submodule, repo dhanunjayss0306/tournament-app)
Live: GitHub Pages v5. Current app: static HTML/CSS/JS, localStorage, Firebase sync not configured, no tests, no package.json.

Status UPDATE 17 Dec evening: Rebuild decided — Next.js + Supabase, Phase 1 cricket/badminton/football end-to-end. Muse coordinator only, does not do frontend/backend. Antigravity DOWN, research later. Static app GitHub HEAD 26c1f70 (Codex: clean setup/account flows, logic tests 10/10, Google auth roles Main Admin/Volunteer Host/Player, Firebase rules/functions, volunteer Google Form Apps Script, SETUP.md) is legacy reference for the rebuild, not the future build. Local UI passes b2224d4 and 02b85f6 are UNPUSHED and REJECTED by user (palettes none of 6, elements placed without his say-so) — do not push, do not redo. Design pending his reference screenshots (Sofascore, Cricbuzz, Google Sports, SportsinU, Sportsbd, Festrops + animations, one line each `use this for ___ page`); no agent starts UI until he sends them and says where each goes. Scoring engine milestone is implemented in packages/scoring-engine; next: tournament creation/registration/fixtures, then live match centre, standings, and profiles. Out of scope until he verifies: tennis/basketball/volleyball/table tennis/kabaddi, payments, certificates, broadcast overlays, push notifications.

### Assignments
- Antigravity: DONE (Next.js UI in `apps/web` built strictly from `REFERENCES.md` + `MASTER-PLAN.md`, wired to `@do4you/scoring-engine`).
  - Routes implemented: `/` (Supahero hero + Sofascore live list), `/fixtures` (Sofascore match rows), `/match/[id]` (Cricbuzz Cricket Live/Scorecard/Overs, Google Sports Badminton Set table + server/court indicator, Sofascore/Google Football Match Center + Timeline), `/scorer/[matchId]` (mobile-first Umpire Pad wired to `startMatch`/`recordEvent`/`undoLastEvent`/`finishMatch`), `/match/[id]/overlay` (Sportsbd lower-third TV strip + theme switcher), `/tournaments` & `/join` & `/admin/tournaments/new` (SportinU directory, registration, 4-step wizard), `/tournaments/[id]` & `/profile` (Festrops tournament hub, bracket, standings, profile).
  - Event-driven animations & sport palettes: distinct per-sport themes (`Emerald Turf` cricket, `Court Blue` badminton, `Stadium Amber` football), live rectangular Badminton court with net & auto-moving stickmen (2 for Singles, 4 for Doubles) between scoring pad and Undo Last Event, and Google Sports-style `SIX!` / `FOUR!` / `WICKET!` trajectory stage (`CricketAnimationStage`) on both Volunteer (`/scorer/[matchId]`) and Spectator (`/match/[id]`) views.
  - Verification: `npm run typecheck` (`tsc --noEmit`) passed, `npm run build` (`next build`) passed across all 10 App Router routes, `packages/scoring-engine` `npm test` 15/15 passed.
  - Screenshot proof (`C:\Users\dhanu\.gemini\antigravity\brain\39e266f1-b03d-4cbf-896b-f34fa147b558\screenshots\nextjs\`): `home-desktop.png`, `home-mobile.png`, `fixtures-desktop.png`, `cricket-live-desktop.png`, `badminton-live-desktop.png`, `football-live-desktop.png`, `scorer-badminton-mobile.png`, `scorer-cricket-mobile.png` (zero console errors, zero horizontal overflow, interactive badminton court `11-9` -> `12-9` & `SERVE (RIGHT)` + cricket `SIX!` `32/1` -> `38/1` verified).
- Codex: backend/logic owner, not only checker. Next milestones: wire Supabase Auth, PostgreSQL schema, RLS policies, and Supabase Realtime into `apps/web` (replacing local `BroadcastChannel` + `localStorage` store in `apps/web/src/lib/store.tsx`). Do not redesign UI.
- OmniRoute: review Antigravity UI + Codex logic, fix small issues with auto/best-coding, fallback if Codex/Antigravity low quota.
- Copilot: small fixes and review comments only.
- Muse: coordinator. Check UI/UX screenshots and code, verify Codex tests, assign fixes, final close only with proof.

### Order
1. Pull latest. Codex tests + logic fixes first (Antigravity down).
2. Antigravity UI polish + screenshots when back.
3. OmniRoute/Copilot review.
4. Muse final check.

### Codex scoring engine status
- Implemented locally in `packages/scoring-engine` as a pure JavaScript domain package for the Next.js + Supabase rebuild; the legacy static submodule was not changed.
- `npm test` from that package passes 15/15. Coverage includes append-only events, undo/correction, badminton games and serve state, cricket innings/extras/results, football goals/own goals/full-time, and invalid transitions.
- Next milestones: Supabase persistence and authorization, realtime delivery, offline queue, and UI integration. Cricket edge cases, individual doubles server rotation, and football cards/periods remain outside this first pass.
