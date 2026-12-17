# Tasks

## Tournament app (Do4You) rebuild
App location: projects/tournament-app (git submodule, repo dhanunjayss0306/tournament-app)
Live: GitHub Pages v5. App remains static HTML/CSS/JS. Firebase project values are intentionally not present in the public repository.

Status: App changes are published to the tournament-app `main` branch at `26c1f70`. The parent repo records this submodule revision. Proof: `node smoke.test.js .` passed; `node --test tests/logic.test.js` passed 10/10; syntax checks and `git diff --check` passed. Firebase values/form/deployment remain owner setup.

### Assignments
- Antigravity: DOWN for now, research later. Muse did UI/UX pass. Original task: UI/UX redesign only inside projects/tournament-app. Keep all IDs, links, roles, scoring controls working. Flat white #FFFFFF, ink #1D1D1F, blue #0071E3, Inter. No purple, gradients, glow, fake metrics, emoji icons, em dashes. Proof: screenshots home, fixtures, live scoring mobile + desktop. Update this file status.
- Codex: backend/logic owner, not only checker. Create tests, run them, fix logic bugs in app.js/sync.js. Cover roles, tournament IDs, join/team, badminton service box, cricket scoring, football scoring, undo/finish, no Reset. Report exact test command and result. Do not redesign UI.
- OmniRoute: review Antigravity UI + Codex logic, fix small issues with auto/best-coding, fallback if Codex/Antigravity low quota.
- Copilot: small fixes and review comments only.
- Muse: coordinator. Check UI/UX screenshots and code, verify Codex tests, assign fixes, final close only with proof.

### Order
1. Antigravity UI + screenshots.
2. Codex tests + logic fixes in parallel, different files where possible.
3. OmniRoute/Copilot review.
4. Muse final check.
