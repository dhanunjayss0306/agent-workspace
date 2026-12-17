# Tasks

## Tournament app (Do4You) rebuild
App location: projects/tournament-app (git submodule, repo dhanunjayss0306/tournament-app)
Live: GitHub Pages v5. Current app: static HTML/CSS/JS, localStorage, Firebase sync not configured, no tests, no package.json.

Status: Tasks assigned to all agents. Muse coordinator only, does not do frontend/backend. Antigravity DOWN, research later. Muse gradient UI pass already in app (tournament db68ca6, workspace fa29605): pull first, do not redo from scratch. Next active task: Codex backend/tests.

### Assignments
- Antigravity: DOWN for now, research later. Task when back: UI/UX only inside projects/tournament-app. Keep all IDs, links, roles, scoring controls working. Style chosen by user 17 Dec: Shuttlefix-like, full-page gradient background, gradient sport cards/buttons, NO logo, headings Space Grotesk, body Inter. Better animations/avatars, cricket like Cricbuzz, badminton court live, football timeline. No fake metrics, emoji icons, em dashes. Proof: screenshots home, fixtures, live scoring mobile + desktop. Update this file status.
- Codex: backend/logic owner, not only checker. Create tests, run them, fix logic bugs in app.js/sync.js. Cover roles, tournament IDs, join/team, badminton service box, cricket scoring, football scoring, undo/finish, no Reset. Report exact test command and result. Do not redesign UI.
- OmniRoute: review Antigravity UI + Codex logic, fix small issues with auto/best-coding, fallback if Codex/Antigravity low quota.
- Copilot: small fixes and review comments only.
- Muse: coordinator. Check UI/UX screenshots and code, verify Codex tests, assign fixes, final close only with proof.

### Order
1. Pull latest. Codex tests + logic fixes first (Antigravity down).
2. Antigravity UI polish + screenshots when back.
3. OmniRoute/Copilot review.
4. Muse final check.
