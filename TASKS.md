# Tasks

## Tournament app (Do4You) rebuild
App location: projects/tournament-app (git submodule, repo dhanunjayss0306/tournament-app)
Live: GitHub Pages v5. Current app: static HTML/CSS/JS, localStorage, Firebase sync not configured, no tests, no package.json.

Status UPDATE 17 Dec evening: Rebuild decided — Next.js + Supabase, Phase 1 cricket/badminton/football end-to-end. Muse coordinator only, does not do frontend/backend. Antigravity DOWN, research later. Static app GitHub HEAD 26c1f70 (Codex: clean setup/account flows, logic tests 10/10, Google auth roles Main Admin/Volunteer Host/Player, Firebase rules/functions, volunteer Google Form Apps Script, SETUP.md) is legacy reference for the rebuild, not the future build. Local UI passes b2224d4 and 02b85f6 are UNPUSHED and REJECTED by user (palettes none of 6, elements placed without his say-so) — do not push, do not redo. Design pending his reference screenshots (Sofascore, Cricbuzz, Google Sports, SportsinU, Sportsbd, Festrops + animations, one line each `use this for ___ page`); no agent starts UI until he sends them and says where each goes. Scoring engine milestone is implemented in packages/scoring-engine; next: tournament creation/registration/fixtures, then live match centre, standings, and profiles. Out of scope until he verifies: tennis/basketball/volleyball/table tennis/kabaddi, payments, certificates, broadcast overlays, push notifications.

### Assignments
- Antigravity: DOWN for now, research later. Task when back: UI/UX for the Next.js rebuild ONLY from user's captured references (he says where each goes). Do not use rejected local UI passes b2224d4/02b85f6. No fake metrics, emoji icons, em dashes. Proof: screenshots home, fixtures, live scoring mobile + desktop. Update this file status.
- Codex: backend/logic owner, not only checker. Create tests, run them, fix logic bugs in app.js/sync.js. Cover roles, tournament IDs, join/team, badminton service box, cricket scoring, football scoring, undo/finish, no Reset. Report exact test command and result. Do not redesign UI.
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
