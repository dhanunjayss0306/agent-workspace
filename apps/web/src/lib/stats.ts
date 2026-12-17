import { getMatchState } from '@do4you/scoring-engine';
import type {
  DeliveryEvent,
  MatchState,
} from '@do4you/scoring-engine';
import type { DerivedStandingsRow, MatchRecord } from './types';

export interface OverSummary {
  overNumber: number;
  inningsNumber: number;
  balls: Array<{ label: string; kind: 'four' | 'six' | 'wicket' | 'extra' | 'dot' | 'run' }>;
  totalRuns: number;
}

export function deliveryLabel(d: DeliveryEvent): { label: string; kind: 'four' | 'six' | 'wicket' | 'extra' | 'dot' | 'run' } {
  if (d.wicketKind) return { label: 'W', kind: 'wicket' };
  if (d.extraType === 'wide') return { label: d.extras ? `Wd+${d.extras}` : 'Wd', kind: 'extra' };
  if (d.extraType === 'no_ball' || d.extraType === 'no_ball_bye' || d.extraType === 'no_ball_leg_bye') {
    return { label: d.runs > 0 ? `Nb+${d.runs}` : 'Nb', kind: 'extra' };
  }
  if (d.extraType === 'bye') return { label: `B${d.extras ?? 0}`, kind: 'extra' };
  if (d.extraType === 'leg_bye') return { label: `Lb${d.extras ?? 0}`, kind: 'extra' };
  if (d.runs === 4) return { label: '4', kind: 'four' };
  if (d.runs === 6) return { label: '6', kind: 'six' };
  if (d.runs === 0) return { label: '0', kind: 'dot' };
  return { label: String(d.runs), kind: 'run' };
}

export function deliveryTotalRuns(d: DeliveryEvent): number {
  const penalty = d.extraType === 'wide' || d.extraType === 'no_ball' || d.extraType === 'no_ball_bye' || d.extraType === 'no_ball_leg_bye' ? 1 : 0;
  return d.runs + (d.extras ?? 0) + penalty;
}

export function computeCricketOvers(matchState: MatchState): OverSummary[] {
  if (matchState.sport !== 'cricket') return [];
  const deliveries = matchState.timeline.filter((e): e is DeliveryEvent => e.type === 'delivery');
  const overs: OverSummary[] = [];
  let legalCount = 0;
  let currentInnings = 1;
  let currentOver: OverSummary | null = null;

  for (const d of deliveries) {
    if (d.inningsNumber !== currentInnings) {
      currentInnings = d.inningsNumber;
      legalCount = 0;
      currentOver = null;
    }
    const overNumber = Math.floor(legalCount / 6) + 1;
    if (!currentOver || currentOver.overNumber !== overNumber || currentOver.inningsNumber !== currentInnings) {
      currentOver = { overNumber, inningsNumber: currentInnings, balls: [], totalRuns: 0 };
      overs.push(currentOver);
    }
    currentOver.balls.push(deliveryLabel(d));
    currentOver.totalRuns += deliveryTotalRuns(d);
    const isLegal = d.extraType !== 'wide' && d.extraType !== 'no_ball' && d.extraType !== 'no_ball_bye' && d.extraType !== 'no_ball_leg_bye';
    if (isLegal) legalCount++;
  }
  return overs;
}

export function deriveTournamentStandings(matches: MatchRecord[]): DerivedStandingsRow[] {
  const table = new Map<string, DerivedStandingsRow>();
  const ensure = (team: string) => {
    let row = table.get(team);
    if (!row) {
      row = { team, played: 0, won: 0, drawn: 0, lost: 0, diff: 0, points: 0, form: [] };
      table.set(team, row);
    }
    return row;
  };

  for (const m of matches) {
    const rowA = ensure(m.engine.teams.A);
    const rowB = ensure(m.engine.teams.B);
    const st = getMatchState(m.engine);
    if (st.status !== 'finished' || !st.result) continue;

    rowA.played++;
    rowB.played++;

    if (st.sport === 'football') {
      const gfA = st.score.A;
      const gfB = st.score.B;
      rowA.diff += gfA - gfB;
      rowB.diff += gfB - gfA;
      if (st.result.outcome === 'draw') {
        rowA.drawn++;
        rowB.drawn++;
        rowA.points += 1;
        rowB.points += 1;
        rowA.form.push('D');
        rowB.form.push('D');
      } else if (st.result.winnerSide === 'A') {
        rowA.won++;
        rowB.lost++;
        rowA.points += 3;
        rowA.form.push('W');
        rowB.form.push('L');
      } else if (st.result.winnerSide === 'B') {
        rowB.won++;
        rowA.lost++;
        rowB.points += 3;
        rowB.form.push('W');
        rowA.form.push('L');
      }
    } else if (st.sport === 'badminton') {
      rowA.diff += st.setsWon.A - st.setsWon.B;
      rowB.diff += st.setsWon.B - st.setsWon.A;
      if (st.result.winnerSide === 'A') {
        rowA.won++;
        rowB.lost++;
        rowA.points += 2;
        rowA.form.push('W');
        rowB.form.push('L');
      } else if (st.result.winnerSide === 'B') {
        rowB.won++;
        rowA.lost++;
        rowB.points += 2;
        rowB.form.push('W');
        rowA.form.push('L');
      }
    } else if (st.sport === 'cricket') {
      const runsA = st.innings[0]?.runs ?? 0;
      const runsB = st.innings[1]?.runs ?? 0;
      rowA.diff += runsA - runsB;
      rowB.diff += runsB - runsA;
      if (st.result.outcome === 'tie') {
        rowA.drawn++;
        rowB.drawn++;
        rowA.points += 1;
        rowB.points += 1;
        rowA.form.push('D');
        rowB.form.push('D');
      } else if (st.result.winnerSide === 'A') {
        rowA.won++;
        rowB.lost++;
        rowA.points += 2;
        rowA.form.push('W');
        rowB.form.push('L');
      } else if (st.result.winnerSide === 'B') {
        rowB.won++;
        rowA.lost++;
        rowB.points += 2;
        rowB.form.push('W');
        rowA.form.push('L');
      }
    }
  }

  return Array.from(table.values()).sort((x, y) => y.points - x.points || y.diff - x.diff || y.won - x.won);
}

export function formatMatchCompactScore(match: MatchRecord): string {
  const st = getMatchState(match.engine);
  if (st.sport === 'cricket') {
    const inn = st.innings[st.currentInnings - 1] ?? st.innings[0];
    return inn ? `${inn.runs}/${inn.wickets} (${inn.overs})` : '0/0 (0.0)';
  }
  if (st.sport === 'badminton') {
    if (st.status === 'upcoming') return '0 - 0';
    const ptsA = st.currentGame ? st.currentGame.A : st.games.at(-1)?.A ?? 0;
    const ptsB = st.currentGame ? st.currentGame.B : st.games.at(-1)?.B ?? 0;
    return `${st.setsWon.A} - ${st.setsWon.B} (${ptsA}-${ptsB})`;
  }
  return `${st.score.A} - ${st.score.B}`;
}
