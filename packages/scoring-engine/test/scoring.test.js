import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPORTS_SUPPORTED,
  ScoringError,
  correctEvent,
  createMatch,
  finishMatch,
  getMatchState,
  recordEvent,
  startMatch,
  undoLastEvent
} from '../src/index.js';

function newMatch(sport, rules) {
  return createMatch({ id: 'match-1', sport, sideA: 'North', sideB: 'South', rules });
}

function expectCode(code, operation) {
  assert.throws(operation, (error) => error instanceof ScoringError && error.code === code);
}

function rally(match, id, side) {
  return recordEvent(match, { id, type: 'rally', side });
}

function delivery(match, id, options = {}) {
  return recordEvent(match, { id, type: 'delivery', runs: 0, extraType: 'none', extras: 0, ...options });
}

test('all three sports create empty upcoming matches without invented scores', () => {
  assert.deepEqual(Object.values(SPORTS_SUPPORTED), ['badminton', 'cricket', 'football']);
  for (const sport of Object.values(SPORTS_SUPPORTED)) {
    const match = newMatch(sport);
    assert.equal(match.events.length, 0);
    assert.equal(getMatchState(match).status, 'upcoming');
    assert.equal(match.revision, 0);
  }
});

test('badminton deuce continues to the 30 point cap and records the game winner', () => {
  let match = newMatch('badminton', { bestOf: 1 });
  let eventNumber = 1;
  for (let point = 0; point < 29; point += 1) {
    match = rally(match, `r${eventNumber++}`, 'A');
    match = rally(match, `r${eventNumber++}`, 'B');
  }
  assert.deepEqual(getMatchState(match).currentGame, { number: 1, A: 29, B: 29 });
  match = rally(match, `r${eventNumber}`, 'A');
  const state = getMatchState(match);
  assert.equal(state.status, 'finished');
  assert.deepEqual(state.games, [{ A: 30, B: 29 }]);
  assert.equal(state.result.winnerSide, 'A');
  assert.equal(state.serverSide, 'A');
});

test('badminton serve side and service court follow rally outcomes and point parity', () => {
  let match = newMatch('badminton', { bestOf: 3, pointsToWin: 2, winBy: 2, maxPoints: 4 });
  let state = getMatchState(match);
  assert.equal(state.serverSide, 'A');
  assert.equal(state.serviceCourt, 'right');
  match = rally(match, 'r1', 'A');
  state = getMatchState(match);
  assert.equal(state.serverSide, 'A');
  assert.equal(state.serviceCourt, 'left');
  match = rally(match, 'r2', 'B');
  state = getMatchState(match);
  assert.equal(state.serverSide, 'B');
  assert.equal(state.serviceCourt, 'left');
});

test('badminton completes a best-of-three match after two games are won', () => {
  let match = newMatch('badminton', { bestOf: 3, pointsToWin: 1, winBy: 1, maxPoints: 1 });
  match = rally(match, 'r1', 'A');
  let state = getMatchState(match);
  assert.equal(state.status, 'live');
  assert.deepEqual(state.setsWon, { A: 1, B: 0 });
  assert.equal(state.currentGame.number, 2);
  match = rally(match, 'r2', 'A');
  state = getMatchState(match);
  assert.equal(state.status, 'finished');
  assert.deepEqual(state.setsWon, { A: 2, B: 0 });
  assert.equal(state.result.winnerSide, 'A');
});

test('undo and correction append audit events and replay badminton score immutably', () => {
  const original = newMatch('badminton', { bestOf: 1, pointsToWin: 3, maxPoints: 4 });
  let match = rally(original, 'r1', 'A');
  match = rally(match, 'r2', 'A');
  match = rally(match, 'r3', 'B');
  match = correctEvent(match, {
    id: 'c1',
    targetEventId: 'r2',
    replacement: { type: 'rally', side: 'B' }
  });
  assert.deepEqual(getMatchState(match).currentGame, { number: 1, A: 1, B: 2 });
  match = undoLastEvent(match, { id: 'u1' });
  assert.deepEqual(getMatchState(match).currentGame, { number: 1, A: 1, B: 1 });
  assert.equal(match.events.length, 5);
  assert.equal(original.events.length, 0);
  assert.equal(match.events[1].type, 'rally');
  assert.equal(match.events[3].type, 'correction');
  assert.equal(match.events[4].type, 'undo');
});

test('cricket extras are scored correctly while wides and no-balls do not use legal balls', () => {
  let match = newMatch('cricket', { oversPerInnings: 1, wicketsPerInnings: 2 });
  match = delivery(match, 'b1', { runs: 4 });
  match = delivery(match, 'b2', { extraType: 'wide', extras: 1 });
  match = delivery(match, 'b3', { extraType: 'no_ball_bye', extras: 1 });
  match = delivery(match, 'b4', { extraType: 'bye', extras: 1 });
  match = delivery(match, 'b5', { extraType: 'leg_bye', extras: 1 });
  match = delivery(match, 'b6');
  match = delivery(match, 'b7');
  match = delivery(match, 'b8');

  const state = getMatchState(match);
  assert.equal(state.status, 'live');
  assert.equal(state.target, 11);
  assert.equal(state.currentInnings, 2);
  assert.equal(state.innings[0].runs, 10);
  assert.equal(state.innings[0].legalBalls, 6);
  assert.equal(state.innings[0].overs, '1.0');
  assert.deepEqual(state.innings[0].extras, { wide: 2, noBall: 1, bye: 2, legBye: 1 });

  match = delivery(match, 'b9', { runs: 6 });
  match = delivery(match, 'b10', { runs: 5 });
  const chased = getMatchState(match);
  assert.equal(chased.status, 'finished');
  assert.equal(chased.innings[1].runs, 11);
  assert.deepEqual(chased.result, { outcome: 'win', winnerSide: 'B', method: 'wickets', margin: 2 });
});

test('cricket corrections and undo recalculate the innings without rewriting history', () => {
  let match = newMatch('cricket', { oversPerInnings: 2 });
  match = delivery(match, 'b1', { runs: 3 });
  match = correctEvent(match, {
    id: 'c1',
    targetEventId: 'b1',
    replacement: { type: 'delivery', runs: 4, extraType: 'none', extras: 0 }
  });
  assert.equal(getMatchState(match).innings[0].runs, 4);
  match = undoLastEvent(match, { id: 'u1' });
  assert.equal(getMatchState(match).status, 'upcoming');
  assert.equal(getMatchState(match).innings[0].runs, 0);
  assert.deepEqual(match.events.map((event) => event.type), ['delivery', 'correction', 'undo']);
});

test('cricket closes overs and awards a win by runs', () => {
  let match = newMatch('cricket', { oversPerInnings: 1, wicketsPerInnings: 10 });
  match = delivery(match, 'a1', { runs: 6 });
  for (let ball = 2; ball <= 6; ball += 1) match = delivery(match, `a${ball}`);
  assert.equal(getMatchState(match).currentInnings, 2);
  for (let ball = 1; ball <= 6; ball += 1) match = delivery(match, `b${ball}`);
  const state = getMatchState(match);
  assert.equal(state.status, 'finished');
  assert.deepEqual(state.result, { outcome: 'win', winnerSide: 'A', method: 'runs', margin: 6 });
});

test('cricket records a tie after both innings end level', () => {
  let match = newMatch('cricket', { oversPerInnings: 1 });
  for (let ball = 1; ball <= 6; ball += 1) match = delivery(match, `a${ball}`);
  for (let ball = 1; ball <= 6; ball += 1) match = delivery(match, `b${ball}`);
  assert.equal(getMatchState(match).status, 'finished');
  assert.deepEqual(getMatchState(match).result, { outcome: 'tie', winnerSide: null, method: 'innings' });
});

test('cricket correction cannot silently move recorded deliveries into another innings', () => {
  let match = newMatch('cricket', { oversPerInnings: 1 });
  for (let ball = 1; ball <= 6; ball += 1) match = delivery(match, `a${ball}`);
  match = delivery(match, 'b1');
  assert.equal(getMatchState(match).currentInnings, 2);
  expectCode('invalid_transition', () => correctEvent(match, {
    id: 'c1',
    targetEventId: 'a6',
    replacement: { type: 'delivery', runs: 0, extraType: 'wide', extras: 0 }
  }));
  assert.equal(getMatchState(match).currentInnings, 2);
  assert.equal(getMatchState(match).innings[0].legalBalls, 6);
});

test('cricket wide and no-ball dismissals follow the allowed dismissal exceptions', () => {
  let match = newMatch('cricket');
  match = delivery(match, 'w1', { extraType: 'wide', wicketKind: 'hit_wicket' });
  assert.equal(getMatchState(match).innings[0].wickets, 1);
  assert.equal(getMatchState(match).innings[0].legalBalls, 0);
  let noBallMatch = delivery(newMatch('cricket'), 'n1', { extraType: 'no_ball', wicketKind: 'hit_ball_twice' });
  assert.equal(getMatchState(noBallMatch).innings[0].wickets, 1);
  expectCode('invalid_event', () => delivery(newMatch('cricket'), 'w2', { extraType: 'wide', wicketKind: 'caught' }));
  expectCode('invalid_event', () => delivery(newMatch('cricket'), 'n2', { extraType: 'no_ball', wicketKind: 'bowled' }));
});

test('cricket no-ball penalty is separate from batter runs', () => {
  const match = delivery(newMatch('cricket'), 'n1', { runs: 2, extraType: 'no_ball' });
  const inning = getMatchState(match).innings[0];
  assert.equal(inning.runs, 3);
  assert.equal(inning.extras.noBall, 1);
  assert.equal(inning.legalBalls, 0);
});

test('football goals, own goals, correction, full-time result, and undo are replayable', () => {
  let match = newMatch('football');
  expectCode('invalid_transition', () => finishMatch(match, { id: 'f0', reason: 'full_time' }));
  match = startMatch(match, { id: 's1' });
  match = recordEvent(match, { id: 'g1', type: 'goal', side: 'A', minute: 12 });
  match = recordEvent(match, { id: 'g2', type: 'own_goal', side: 'B', minute: 40 });
  assert.deepEqual(getMatchState(match).score, { A: 2, B: 0 });
  match = correctEvent(match, {
    id: 'c1',
    targetEventId: 'g1',
    replacement: { type: 'goal', side: 'B', minute: 12 }
  });
  assert.deepEqual(getMatchState(match).score, { A: 1, B: 1 });
  match = finishMatch(match, { id: 'f1', reason: 'full_time' });
  assert.deepEqual(getMatchState(match).result, {
    outcome: 'draw', winnerSide: null, method: 'full_time', score: { A: 1, B: 1 }
  });
  expectCode('match_finished', () => recordEvent(match, { id: 'g3', type: 'goal', side: 'A' }));
  match = undoLastEvent(match, { id: 'u1' });
  assert.equal(getMatchState(match).status, 'live');
  assert.deepEqual(getMatchState(match).score, { A: 1, B: 1 });
});

test('manual abandonment and forfeit finishes are events that can be undone', () => {
  let cricketMatch = startMatch(newMatch('cricket'), { id: 'cs1' });
  cricketMatch = finishMatch(cricketMatch, { id: 'cf1', reason: 'abandoned' });
  assert.deepEqual(getMatchState(cricketMatch).result, { outcome: 'abandoned', winnerSide: null });
  cricketMatch = undoLastEvent(cricketMatch, { id: 'cu1' });
  assert.equal(getMatchState(cricketMatch).status, 'live');

  let badmintonMatch = startMatch(newMatch('badminton'), { id: 'bs1' });
  badmintonMatch = finishMatch(badmintonMatch, { id: 'bf1', reason: 'forfeit', winnerSide: 'B' });
  assert.deepEqual(getMatchState(badmintonMatch).result, { outcome: 'forfeit', winnerSide: 'B' });
  expectCode('invalid_input', () => finishMatch(startMatch(newMatch('badminton'), { id: 'bs2' }), { id: 'bf2', reason: 'forfeit' }));
});

test('event validation rejects duplicate ids, malformed extras, and sport mismatches', () => {
  let match = newMatch('cricket');
  match = delivery(match, 'b1', { runs: 4 });
  expectCode('duplicate_event', () => delivery(match, 'b1', { runs: 1 }));
  expectCode('invalid_event', () => delivery(match, 'b2', { extraType: 'bye', extras: 0 }));
  expectCode('invalid_event', () => recordEvent(newMatch('football'), { id: 'x1', type: 'rally', side: 'A' }));
  expectCode('invalid_input', () => createMatch({ id: 'same', sport: 'badminton', sideA: 'Team', sideB: 'team' }));
  expectCode('invalid_ledger', () => getMatchState({ ...match, events: [...match.events, { id: 'b1', type: 'undo', targetEventId: 'b1' }] }));
});
