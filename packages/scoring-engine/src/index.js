const SPORTS = Object.freeze({
  BADMINTON: 'badminton',
  CRICKET: 'cricket',
  FOOTBALL: 'football'
});

const ACTION_TYPES = new Set(['start', 'finish', 'rally', 'delivery', 'goal', 'own_goal']);
const SCORING_TYPES = new Set(['rally', 'delivery', 'goal', 'own_goal']);
const SIDES = new Set(['A', 'B']);
const EXTRA_TYPES = new Set(['none', 'wide', 'no_ball', 'bye', 'leg_bye', 'no_ball_bye', 'no_ball_leg_bye']);
const WICKET_KINDS = new Set(['bowled', 'caught', 'lbw', 'stumped', 'hit_wicket', 'run_out', 'obstructing_field', 'hit_ball_twice', 'retired_out']);

export class ScoringError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ScoringError';
    this.code = code;
  }
}

function fail(code, message) {
  throw new ScoringError(code, message);
}

function requireText(value, field) {
  if (typeof value !== 'string' || !value.trim()) fail('invalid_input', `${field} is required.`);
  return value.trim();
}

function requireInteger(value, field, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    fail('invalid_input', `${field} must be an integer from ${min} to ${max}.`);
  }
  return value;
}

function requireSide(value, field = 'side') {
  if (!SIDES.has(value)) fail('invalid_input', `${field} must be 'A' or 'B'.`);
  return value;
}

function normalizeRules(sport, rules = {}) {
  if (!rules || typeof rules !== 'object' || Array.isArray(rules)) fail('invalid_input', 'Rules must be an object.');
  if (sport === SPORTS.BADMINTON) {
    const bestOf = rules.bestOf ?? 3;
    const pointsToWin = rules.pointsToWin ?? 21;
    const winBy = rules.winBy ?? 2;
    const maxPoints = rules.maxPoints ?? 30;
    const initialServer = rules.initialServer ?? 'A';
    if (![1, 3, 5].includes(bestOf)) fail('invalid_input', 'Badminton bestOf must be 1, 3, or 5.');
    requireInteger(pointsToWin, 'pointsToWin', 1, 100);
    requireInteger(winBy, 'winBy', 1, 10);
    requireInteger(maxPoints, 'maxPoints', pointsToWin, 150);
    requireSide(initialServer, 'initialServer');
    return { bestOf, pointsToWin, winBy, maxPoints, initialServer };
  }
  if (sport === SPORTS.CRICKET) {
    const oversPerInnings = rules.oversPerInnings ?? 20;
    const wicketsPerInnings = rules.wicketsPerInnings ?? 10;
    requireInteger(oversPerInnings, 'oversPerInnings', 1, 100);
    requireInteger(wicketsPerInnings, 'wicketsPerInnings', 1, 10);
    return { oversPerInnings, wicketsPerInnings };
  }
  const durationMinutes = rules.durationMinutes ?? 90;
  requireInteger(durationMinutes, 'durationMinutes', 1, 120);
  return { durationMinutes };
}

export function createMatch({ id, sport, sideA, sideB, rules } = {}) {
  id = requireText(id, 'Match id');
  if (!Object.values(SPORTS).includes(sport)) fail('invalid_input', 'Sport must be badminton, cricket, or football.');
  sideA = requireText(sideA, 'Side A name');
  sideB = requireText(sideB, 'Side B name');
  if (sideA.toLocaleLowerCase() === sideB.toLocaleLowerCase()) fail('invalid_input', 'Side names must be different.');
  return {
    id,
    sport,
    teams: { A: sideA, B: sideB },
    rules: normalizeRules(sport, rules),
    events: [],
    revision: 0
  };
}

function assertMatch(match) {
  if (!match || typeof match !== 'object' || !Array.isArray(match.events) || !match.rules || !match.teams) {
    fail('invalid_match', 'A valid scoring match is required.');
  }
}

function cloneEvent(event) {
  return event.type === 'correction'
    ? { ...event, replacement: { ...event.replacement } }
    : { ...event };
}

function makeEvent(input, type) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('invalid_input', 'Event input must be an object.');
  const id = requireText(input.id, 'Event id');
  const event = { ...input, id, type };
  if (event.actorId !== undefined) event.actorId = requireText(event.actorId, 'Actor id');
  if (event.occurredAt !== undefined) event.occurredAt = requireText(event.occurredAt, 'Occurred-at timestamp');
  return event;
}

function append(match, event) {
  assertMatch(match);
  if (match.events.some((existing) => existing.id === event.id)) fail('duplicate_event', `Event id '${event.id}' already exists.`);
  const next = { ...match, events: [...match.events.map(cloneEvent), cloneEvent(event)], revision: (match.revision || 0) + 1 };
  getMatchState(next);
  return next;
}

function effectiveActions(match) {
  const actions = new Map();
  const eventIds = new Set();
  const voided = new Set();
  const corrections = new Map();

  for (const event of match.events) {
    if (!event || typeof event.id !== 'string' || !event.id) fail('invalid_ledger', 'Every event in the ledger needs an id.');
    if (eventIds.has(event.id)) fail('invalid_ledger', `Duplicate event id '${event.id}'.`);
    eventIds.add(event.id);
    if (ACTION_TYPES.has(event.type)) {
      actions.set(event.id, event);
      continue;
    }
    if (event.type === 'undo') {
      if (!actions.has(event.targetEventId) || voided.has(event.targetEventId)) fail('invalid_ledger', 'Undo must target an earlier active event.');
      voided.add(event.targetEventId);
      continue;
    }
    if (event.type === 'correction') {
      const target = actions.get(event.targetEventId);
      if (!target || voided.has(event.targetEventId) || !SCORING_TYPES.has(target.type)) {
        fail('invalid_ledger', 'Correction must target an earlier active scoring event.');
      }
      if (!event.replacement || event.replacement.type !== target.type) fail('invalid_ledger', 'A correction must retain the original event type.');
      corrections.set(event.targetEventId, { replacement: event.replacement, correctionId: event.id });
      continue;
    }
    fail('invalid_ledger', `Unsupported event type '${event.type}'.`);
  }

  return [...actions.values()]
    .filter((event) => !voided.has(event.id))
    .map((event) => {
      const correction = corrections.get(event.id);
      if (!correction) return { ...event, corrected: false };
      const corrected = { ...event, ...correction.replacement, id: event.id };
      if (event.inningsNumber !== undefined) corrected.inningsNumber = event.inningsNumber;
      if (event.gameNumber !== undefined) corrected.gameNumber = event.gameNumber;
      return { ...corrected, corrected: true, correctionId: correction.correctionId };
    });
}

function emptyCricketInnings(number, battingSide) {
  return {
    number,
    battingSide,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: { wide: 0, noBall: 0, bye: 0, legBye: 0 },
    status: 'in_progress'
  };
}

function formatOvers(legalBalls) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function badmintonWinner(points, rules) {
  const high = Math.max(points.A, points.B);
  const low = Math.min(points.A, points.B);
  if (high < rules.pointsToWin) return null;
  if (high < rules.maxPoints && high - low < rules.winBy) return null;
  return points.A > points.B ? 'A' : 'B';
}

function freshState(match) {
  if (match.sport === SPORTS.BADMINTON) {
    return {
      status: 'upcoming',
      setsWon: { A: 0, B: 0 },
      games: [],
      currentGame: { number: 1, A: 0, B: 0 },
      serverSide: match.rules.initialServer,
      serviceCourt: 'right',
      result: null
    };
  }
  if (match.sport === SPORTS.CRICKET) {
    return {
      status: 'upcoming',
      innings: [emptyCricketInnings(1, 'A')],
      target: null,
      result: null
    };
  }
  return { status: 'upcoming', score: { A: 0, B: 0 }, minute: 0, result: null };
}

function applyRally(state, event, rules) {
  if (event.gameNumber !== undefined && event.gameNumber !== state.currentGame.number) {
    fail('invalid_transition', 'This rally belongs to a different badminton game.');
  }
  requireSide(event.side, 'Rally winner');
  state.currentGame[event.side] += 1;
  state.serverSide = event.side;
  state.serviceCourt = state.currentGame[event.side] % 2 === 0 ? 'right' : 'left';
  state.status = 'live';
  const winner = badmintonWinner(state.currentGame, rules);
  if (!winner) return;

  const completedGame = { A: state.currentGame.A, B: state.currentGame.B };
  state.games.push(completedGame);
  state.setsWon[winner] += 1;
  if (state.setsWon[winner] >= Math.ceil(rules.bestOf / 2)) {
    state.status = 'finished';
    state.currentGame = null;
    state.result = { outcome: 'win', winnerSide: winner, method: 'games', gamesWon: { ...state.setsWon } };
    return;
  }
  state.currentGame = { number: state.games.length + 1, A: 0, B: 0 };
  state.serverSide = winner;
  state.serviceCourt = 'right';
}

function validateDelivery(event) {
  requireInteger(event.runs, 'Batter runs', 0, 100);
  const extras = event.extras ?? 0;
  requireInteger(extras, 'Additional extras', 0, 100);
  if (!EXTRA_TYPES.has(event.extraType)) fail('invalid_event', 'Unknown cricket extra type.');
  if (event.extraType === 'none' && extras !== 0) fail('invalid_event', 'A delivery with no extra type cannot add extras.');
  if (['wide', 'bye', 'leg_bye', 'no_ball_bye', 'no_ball_leg_bye'].includes(event.extraType) && event.runs !== 0) {
    fail('invalid_event', 'Batter runs cannot be added to a wide, bye, or leg-bye delivery.');
  }
  if (['bye', 'leg_bye', 'no_ball_bye', 'no_ball_leg_bye'].includes(event.extraType) && extras === 0) {
    fail('invalid_event', 'A bye or leg-bye must add at least one extra run.');
  }
  if (event.extraType === 'no_ball' && extras !== 0) fail('invalid_event', 'Classify no-ball byes or leg-byes with their combined extra type.');
  const wicketKind = event.wicketKind ?? null;
  if (wicketKind !== null && !WICKET_KINDS.has(wicketKind)) fail('invalid_event', 'Unknown wicket kind.');
  if (event.extraType === 'wide' && wicketKind && !['hit_wicket', 'run_out', 'stumped', 'obstructing_field'].includes(wicketKind)) {
    fail('invalid_event', 'A wide can only record a hit-wicket, obstruction, run-out, or stumping wicket.');
  }
  if (['no_ball', 'no_ball_bye', 'no_ball_leg_bye'].includes(event.extraType) && wicketKind && !['run_out', 'obstructing_field', 'hit_ball_twice'].includes(wicketKind)) {
    fail('invalid_event', 'A no-ball can only record a hit-the-ball-twice, obstruction, or run-out wicket.');
  }
  return { runs: event.runs, extras, wicketKind, extraType: event.extraType };
}

function closeCricketInnings(state, match) {
  const current = state.innings.at(-1);
  current.status = 'complete';
  if (current.number === 1) {
    state.target = current.runs + 1;
    state.innings.push(emptyCricketInnings(2, 'B'));
    return;
  }

  const firstRuns = state.innings[0].runs;
  if (current.runs === firstRuns) {
    state.result = { outcome: 'tie', winnerSide: null, method: 'innings' };
  } else {
    const winnerSide = current.runs > firstRuns ? 'B' : 'A';
    state.result = {
      outcome: 'win',
      winnerSide,
      method: winnerSide === 'B' ? 'wickets' : 'runs',
      margin: winnerSide === 'B' ? match.rules.wicketsPerInnings - current.wickets : firstRuns - current.runs
    };
  }
  state.status = 'finished';
}

function applyDelivery(state, event, match) {
  const delivery = validateDelivery(event);
  const inning = state.innings.at(-1);
  if (inning.status !== 'in_progress') fail('invalid_transition', 'The current innings is already complete.');
  if (event.inningsNumber !== undefined && event.inningsNumber !== inning.number) {
    fail('invalid_transition', 'This delivery belongs to a different cricket innings.');
  }
  const wide = delivery.extraType === 'wide';
  const noBall = ['no_ball', 'no_ball_bye', 'no_ball_leg_bye'].includes(delivery.extraType);
  const penalty = wide || noBall ? 1 : 0;
  inning.runs += delivery.runs + delivery.extras + penalty;
  inning.legalBalls += wide || noBall ? 0 : 1;
  if (wide) inning.extras.wide += 1 + delivery.extras;
  if (noBall) inning.extras.noBall += 1;
  if (delivery.extraType === 'bye' || delivery.extraType === 'no_ball_bye') inning.extras.bye += delivery.extras;
  if (delivery.extraType === 'leg_bye' || delivery.extraType === 'no_ball_leg_bye') inning.extras.legBye += delivery.extras;
  if (delivery.wicketKind) inning.wickets += 1;
  state.status = 'live';

  if (inning.number === 2 && inning.runs >= state.target) {
    inning.status = 'complete';
    state.status = 'finished';
    state.result = { outcome: 'win', winnerSide: 'B', method: 'wickets', margin: match.rules.wicketsPerInnings - inning.wickets };
    return;
  }
  const inningsOver = inning.wickets >= match.rules.wicketsPerInnings
    || inning.legalBalls >= match.rules.oversPerInnings * 6;
  if (!inningsOver) return;
  closeCricketInnings(state, match);
}

function applyGoal(state, event, ownGoal = false) {
  const side = requireSide(event.side, ownGoal ? 'Own-goal side' : 'Goal side');
  const minute = event.minute ?? 0;
  requireInteger(minute, 'Goal minute', 0, 150);
  state.score[ownGoal ? (side === 'A' ? 'B' : 'A') : side] += 1;
  state.minute = Math.max(state.minute, minute);
  state.status = 'live';
}

function finishResult(match, state, event) {
  const { reason, winnerSide } = event;
  const allowedReasons = match.sport === SPORTS.FOOTBALL
    ? new Set(['full_time', 'abandoned', 'forfeit'])
    : new Set(['abandoned', 'forfeit']);
  if (!allowedReasons.has(reason)) fail('invalid_event', `Finish reason '${reason}' is not allowed for ${match.sport}.`);
  if (reason === 'forfeit') requireSide(winnerSide, 'Forfeit winner');
  if (reason === 'full_time') {
    const score = state.score;
    const winner = score.A === score.B ? null : score.A > score.B ? 'A' : 'B';
    return { outcome: winner ? 'win' : 'draw', winnerSide: winner, method: 'full_time', score: { ...score } };
  }
  return { outcome: reason, winnerSide: reason === 'forfeit' ? winnerSide : null };
}

function applyAction(state, event, match) {
  if (state.status === 'finished') fail('match_finished', 'This match is finished and cannot accept another event.');
  if (event.type === 'start') {
    if (state.status !== 'upcoming') fail('invalid_transition', 'The match has already started.');
    state.status = 'live';
    return;
  }
  if (event.type === 'finish') {
    if (state.status !== 'live') fail('invalid_transition', 'Start the match before finishing it.');
    state.result = finishResult(match, state, event);
    state.status = 'finished';
    return;
  }
  if (event.type === 'rally') {
    if (match.sport !== SPORTS.BADMINTON) fail('invalid_event', 'Rallies are badminton events.');
    applyRally(state, event, match.rules);
    return;
  }
  if (event.type === 'delivery') {
    if (match.sport !== SPORTS.CRICKET) fail('invalid_event', 'Deliveries are cricket events.');
    applyDelivery(state, event, match);
    return;
  }
  if (event.type === 'goal' || event.type === 'own_goal') {
    if (match.sport !== SPORTS.FOOTBALL) fail('invalid_event', 'Goals are football events.');
    applyGoal(state, event, event.type === 'own_goal');
    return;
  }
  fail('invalid_event', `Unsupported scoring event '${event.type}'.`);
}

function stateFrom(match, actions) {
  const state = freshState(match);
  state.sport = match.sport;
  for (const event of actions) applyAction(state, event, match);
  if (match.sport === SPORTS.BADMINTON) {
    state.score = { ...state.setsWon };
    state.currentGameIndex = state.currentGame?.number ?? state.games.length;
  }
  if (match.sport === SPORTS.CRICKET) {
    state.currentInnings = state.innings.at(-1).number;
    state.innings = state.innings.map((inning) => ({ ...inning, extras: { ...inning.extras }, overs: formatOvers(inning.legalBalls) }));
  }
  state.eventCount = actions.filter((event) => SCORING_TYPES.has(event.type)).length;
  state.revision = match.revision || 0;
  state.timeline = actions.map((event) => ({ ...event }));
  return state;
}

export function getMatchState(match) {
  assertMatch(match);
  return stateFrom(match, effectiveActions(match));
}

export function startMatch(match, input) {
  assertMatch(match);
  if (getMatchState(match).status !== 'upcoming') fail('invalid_transition', 'Only an upcoming match can be started.');
  return append(match, makeEvent(input, 'start'));
}

export function recordEvent(match, input) {
  assertMatch(match);
  const state = getMatchState(match);
  if (state.status === 'finished') fail('match_finished', 'This match is finished and cannot accept another event.');
  if (!input || !SCORING_TYPES.has(input.type)) fail('invalid_event', 'Record a rally, delivery, goal, or own goal event.');
  const expectedType = match.sport === SPORTS.BADMINTON ? 'rally' : match.sport === SPORTS.CRICKET ? 'delivery' : 'goal';
  if (input.type !== expectedType && !(match.sport === SPORTS.FOOTBALL && input.type === 'own_goal')) {
    fail('invalid_event', `Event '${input.type}' is not supported for ${match.sport}.`);
  }
  const eventInput = { ...input };
  if (input.type === 'rally') eventInput.gameNumber = state.currentGame.number;
  if (input.type === 'delivery') eventInput.inningsNumber = state.currentInnings;
  return append(match, makeEvent(eventInput, input.type));
}

export function finishMatch(match, input) {
  assertMatch(match);
  if (getMatchState(match).status !== 'live') fail('invalid_transition', 'Start the match before finishing it.');
  return append(match, makeEvent(input, 'finish'));
}

export function undoLastEvent(match, input) {
  assertMatch(match);
  const actions = effectiveActions(match);
  const target = actions.at(-1);
  if (!target) fail('nothing_to_undo', 'There are no active match events to undo.');
  const event = makeEvent(input, 'undo');
  event.targetEventId = target.id;
  return append(match, event);
}

export function correctEvent(match, { id, targetEventId, replacement, actorId, occurredAt } = {}) {
  assertMatch(match);
  const target = effectiveActions(match).find((event) => event.id === targetEventId);
  if (!target || !SCORING_TYPES.has(target.type)) fail('invalid_correction', 'Choose an active scoring event to correct.');
  if (!replacement || replacement.type !== target.type) fail('invalid_correction', 'A correction must use the original event type.');
  const event = makeEvent({ id, actorId, occurredAt, targetEventId, replacement: { ...replacement } }, 'correction');
  return append(match, event);
}

export const SPORTS_SUPPORTED = SPORTS;
