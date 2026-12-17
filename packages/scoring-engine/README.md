# Do4You scoring engine

Pure JavaScript domain logic for the Phase 1 sports: badminton, cricket, and football. It has no UI, Firebase, or Supabase dependency, so the future Next.js app and server actions can use the same reducer.

The package exports TypeScript declarations for the future TypeScript app.

## Event model

Create a match with `createMatch({ id, sport, sideA, sideB, rules })`. The new match is `upcoming` and has an empty event log. Match and event IDs come from the caller, so production code can use database UUIDs and tests can use deterministic IDs.

`startMatch`, `recordEvent`, `finishMatch`, `undoLastEvent`, and `correctEvent` return a new match value. They never mutate the input. Events are append-only: undo and correction add audit records that point back to the original event. `getMatchState(match)` replays the effective log to produce the score and match status. Rally game numbers and cricket innings numbers are captured when an event is recorded; corrections that would shift later actions into a different game or innings are rejected.

Supported scoring events:

- Badminton: `{ type: 'rally', side: 'A' | 'B' }`. Defaults are best of three to 21, win by two, cap 30. The returned state includes completed game scores, sets won, serving side, and service court.
- Cricket: `{ type: 'delivery', runs, extraType, extras, wicketKind }`. `runs` are batter runs; `extras` are additional runs, not including the automatic one-run penalty. `extraType` supports `wide`, `no_ball`, `bye`, `leg_bye`, `no_ball_bye`, and `no_ball_leg_bye`. Legal balls exclude wides and no-balls. A two-innings chase and win-by-runs/wickets/tie results are derived by replay.
- Football: `{ type: 'goal', side, minute }` and `{ type: 'own_goal', side, minute }`, where `side` on an own goal is the side that scored against itself.

`finishMatch` requires a reason. Football supports `full_time`, `abandoned`, and `forfeit`; badminton and cricket support `abandoned` and `forfeit`. A forfeit requires `winnerSide`.

This package checks scoring transitions and event integrity. The application/server still needs to enforce account roles, assigned-match permissions, database transactions or optimistic concurrency, and server-authoritative timestamps before persisting events.
