export type Sport = 'badminton' | 'cricket' | 'football';
export type Side = 'A' | 'B';
export type MatchStatus = 'upcoming' | 'live' | 'finished';
export type EventMeta = { id: string; actorId?: string; occurredAt?: string };

export interface BadmintonRules {
  bestOf: 1 | 3 | 5;
  pointsToWin: number;
  winBy: number;
  maxPoints: number;
  initialServer: Side;
}

export interface CricketRules {
  oversPerInnings: number;
  wicketsPerInnings: number;
}

export interface FootballRules {
  durationMinutes: number;
}

export type MatchRules = BadmintonRules | CricketRules | FootballRules;
export type CricketExtraType = 'none' | 'wide' | 'no_ball' | 'bye' | 'leg_bye' | 'no_ball_bye' | 'no_ball_leg_bye';
export type CricketWicketKind = 'bowled' | 'caught' | 'lbw' | 'stumped' | 'hit_wicket' | 'run_out' | 'obstructing_field' | 'hit_ball_twice' | 'retired_out';

export interface RallyEvent extends EventMeta {
  type: 'rally';
  side: Side;
  gameNumber: number;
  corrected?: boolean;
  correctionId?: string;
}

export interface DeliveryEvent extends EventMeta {
  type: 'delivery';
  runs: number;
  extraType: CricketExtraType;
  extras?: number;
  wicketKind?: CricketWicketKind | null;
  inningsNumber: number;
  corrected?: boolean;
  correctionId?: string;
}

export interface GoalEvent extends EventMeta {
  type: 'goal' | 'own_goal';
  side: Side;
  minute?: number;
  corrected?: boolean;
  correctionId?: string;
}

export interface StartEvent extends EventMeta { type: 'start' }
export type FinishReason = 'full_time' | 'abandoned' | 'forfeit';
export interface FinishEvent extends EventMeta { type: 'finish'; reason: FinishReason; winnerSide?: Side }
export interface UndoEvent extends EventMeta { type: 'undo'; targetEventId: string }
export interface CorrectionEvent extends EventMeta {
  type: 'correction';
  targetEventId: string;
  replacement: Omit<RallyEvent, keyof EventMeta | 'gameNumber' | 'corrected' | 'correctionId'> & { gameNumber?: number }
    | Omit<DeliveryEvent, keyof EventMeta | 'inningsNumber' | 'corrected' | 'correctionId'> & { inningsNumber?: number }
    | Omit<GoalEvent, keyof EventMeta | 'corrected' | 'correctionId'>;
}

export type MatchEvent = RallyEvent | DeliveryEvent | GoalEvent | StartEvent | FinishEvent | UndoEvent | CorrectionEvent;
export interface ScoringMatch extends EventMeta {
  sport: Sport;
  teams: { A: string; B: string };
  rules: MatchRules;
  events: MatchEvent[];
  revision: number;
}

export interface SharedState {
  status: MatchStatus;
  eventCount: number;
  revision: number;
  timeline: MatchEvent[];
}

export interface BadmintonState extends SharedState {
  sport: 'badminton';
  setsWon: Record<Side, number>;
  games: Array<Record<Side, number>>;
  currentGame: ({ number: number } & Record<Side, number>) | null;
  currentGameIndex: number;
  serverSide: Side;
  serviceCourt: 'left' | 'right';
  score: Record<Side, number>;
  result: { outcome: 'win' | 'abandoned' | 'forfeit'; winnerSide: Side | null; method?: string; gamesWon?: Record<Side, number> } | null;
}

export interface CricketInnings {
  number: number;
  battingSide: Side;
  runs: number;
  wickets: number;
  legalBalls: number;
  extras: { wide: number; noBall: number; bye: number; legBye: number };
  overs: string;
  status: 'in_progress' | 'complete';
}

export interface CricketState extends SharedState {
  sport: 'cricket';
  innings: CricketInnings[];
  currentInnings: number;
  target: number | null;
  result: { outcome: 'win' | 'tie' | 'abandoned' | 'forfeit'; winnerSide: Side | null; method?: string; margin?: number } | null;
}

export interface FootballState extends SharedState {
  sport: 'football';
  score: Record<Side, number>;
  minute: number;
  result: { outcome: 'win' | 'draw' | 'abandoned' | 'forfeit'; winnerSide: Side | null; method?: string; score?: Record<Side, number> } | null;
}

export type MatchState = BadmintonState | CricketState | FootballState;
export class ScoringError extends Error { constructor(code: string, message: string); code: string }
export const SPORTS_SUPPORTED: Readonly<{ BADMINTON: 'badminton'; CRICKET: 'cricket'; FOOTBALL: 'football' }>;

export function createMatch(input: {
  id: string; sport: 'badminton'; sideA: string; sideB: string; rules?: Partial<BadmintonRules>
}): ScoringMatch;
export function createMatch(input: {
  id: string; sport: 'cricket'; sideA: string; sideB: string; rules?: Partial<CricketRules>
}): ScoringMatch;
export function createMatch(input: {
  id: string; sport: 'football'; sideA: string; sideB: string; rules?: Partial<FootballRules>
}): ScoringMatch;
export function getMatchState(match: ScoringMatch): MatchState;
export function startMatch(match: ScoringMatch, input: EventMeta): ScoringMatch;
export function recordEvent(match: ScoringMatch, input: EventMeta & (
  | { type: 'rally'; side: Side }
  | { type: 'delivery'; runs: number; extraType: CricketExtraType; extras?: number; wicketKind?: CricketWicketKind | null }
  | { type: 'goal' | 'own_goal'; side: Side; minute?: number }
)): ScoringMatch;
export function finishMatch(match: ScoringMatch, input: EventMeta & { reason: FinishReason; winnerSide?: Side }): ScoringMatch;
export function undoLastEvent(match: ScoringMatch, input: EventMeta): ScoringMatch;
export function correctEvent(match: ScoringMatch, input: EventMeta & {
  targetEventId: string;
  replacement: CorrectionEvent['replacement'];
}): ScoringMatch;
