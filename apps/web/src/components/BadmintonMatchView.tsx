'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { getMatchState } from '@do4you/scoring-engine';
import type { BadmintonState, RallyEvent } from '@do4you/scoring-engine';
import { deriveTournamentStandings } from '@/lib/stats';
import type { MatchRecord, TournamentRecord } from '@/lib/types';
import { ScoreFlip } from './ScoreFlip';
import { EventBanner, type LiveEventBurst } from './EventBanner';
import { BadmintonCourtDiagram } from './BadmintonCourtDiagram';
import { StandingsTable } from './StandingsTable';
import { SPORT_PALETTES } from '@/lib/sportTheme';
import { Radio, Tv } from 'lucide-react';

export function BadmintonMatchView({
  match,
  tournament,
  tournamentMatches,
  canScore,
}: {
  match: MatchRecord;
  tournament?: TournamentRecord;
  tournamentMatches: MatchRecord[];
  canScore: boolean;
}) {
  const state = getMatchState(match.engine) as BadmintonState;
  const palette = SPORT_PALETTES.badminton;
  const isDoubles = match.engine.teams.A.includes('/') || match.engine.teams.B.includes('/');
  const [burst, setBurst] = useState<LiveEventBurst | null>(null);
  const prevSetsRef = useRef<number | null>(null);
  const prevStatusRef = useRef<string | null>(null);

  useEffect(() => {
    const totalSets = state.setsWon.A + state.setsWon.B;
    if (prevSetsRef.current === null) {
      prevSetsRef.current = totalSets;
      prevStatusRef.current = state.status;
      return;
    }
    if (state.status === 'finished' && prevStatusRef.current !== 'finished' && state.result) {
      const winnerName =
        state.result.winnerSide === 'A'
          ? match.engine.teams.A
          : state.result.winnerSide === 'B'
          ? match.engine.teams.B
          : 'Match Complete';
      setBurst({
        id: `bd-win-${state.revision}`,
        label: 'MATCH WON',
        detail: `${winnerName} (${state.setsWon.A}-${state.setsWon.B})`,
        tone: 'won',
      });
    } else if (totalSets > prevSetsRef.current) {
      setBurst({
        id: `bd-game-${state.revision}`,
        label: 'GAME WON',
        detail: `Sets: ${state.setsWon.A} - ${state.setsWon.B}`,
        tone: 'goal',
      });
    }
    prevSetsRef.current = totalSets;
    prevStatusRef.current = state.status;
  }, [state.setsWon.A, state.setsWon.B, state.status, state.revision, state.result, match.engine.teams.A, match.engine.teams.B]);

  const rallies = useMemo(
    () => state.timeline.filter((e): e is RallyEvent => e.type === 'rally'),
    [state.timeline]
  );
  const standings = useMemo(() => deriveTournamentStandings(tournamentMatches), [tournamentMatches]);
  const totalSlots = Math.max(3, state.games.length);

  return (
    <div className="space-y-4">
      {/* Google Sports inspired clean badminton scoreboard */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className={`px-4 py-3 ${palette.headerBg} text-white flex flex-wrap items-center justify-between gap-2 text-xs`}>
          <div className="flex items-center gap-2 text-slate-300">
            <span className="font-semibold text-white">{tournament?.name ?? 'Badminton'}</span>
            <span>•</span>
            <span>{match.roundLabel}</span>
            <span>•</span>
            <span>{match.courtOrGround}</span>
          </div>
          <div className="flex items-center gap-2">
            {state.status === 'live' && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                SET {state.currentGame?.number ?? 1} LIVE
              </span>
            )}
            <Link
              href={`/match/${match.id}/overlay`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
            >
              <Tv className="w-3.5 h-3.5" />
              TV Overlay
            </Link>
            {canScore && (
              <Link
                href={`/scorer/${match.id}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0071E3] hover:bg-[#005BB5] text-white font-semibold"
              >
                <Radio className="w-3.5 h-3.5" />
                Umpire Console
              </Link>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[380px]">
              <thead>
                <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="py-2 text-left">Player / Pair</th>
                  {Array.from({ length: totalSlots }).map((_, idx) => (
                    <th key={idx} className="py-2 px-3 text-center w-14 tabular-nums">
                      Set {idx + 1}
                    </th>
                  ))}
                  <th className="py-2 pl-3 text-right w-16">Sets</th>
                </tr>
              </thead>
              <tbody>
                {(['A', 'B'] as const).map((side) => {
                  const isServing = state.status === 'live' && state.serverSide === side;
                  const name = side === 'A' ? match.engine.teams.A : match.engine.teams.B;
                  const sets = state.setsWon[side];
                  return (
                    <tr key={side} className="border-b border-slate-100 last:border-b-0">
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              isServing ? 'bg-[#059669]' : 'bg-slate-200'
                            }`}
                            title={isServing ? 'Serving' : 'Receiving'}
                          />
                          <span className="font-bold text-base text-[#0F172A]">{name}</span>
                          {isServing && (
                            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-50 text-[#059669] border border-emerald-200">
                              Serve ({state.serviceCourt})
                            </span>
                          )}
                        </div>
                      </td>
                      {Array.from({ length: totalSlots }).map((_, idx) => {
                        const isCurrent = state.status === 'live' && state.currentGame && idx === state.games.length;
                        const g = isCurrent ? state.currentGame : state.games[idx];
                        return (
                          <td
                            key={idx}
                            className={`py-3.5 px-3 text-center text-lg font-bold tabular-nums ${
                              isCurrent ? 'bg-blue-50/70 text-[#0071E3] rounded-md' : 'text-[#0F172A]'
                            }`}
                          >
                            {g ? isCurrent ? <ScoreFlip value={g[side]} /> : g[side] : '-'}
                          </td>
                        );
                      })}
                      <td className="py-3.5 pl-3 text-right text-xl font-extrabold text-[#0F172A] tabular-nums">
                        <ScoreFlip value={sets} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div>
              {state.status === 'live' ? (
                <span>
                  Current server: <strong className="text-[#0F172A]">{state.serverSide === 'A' ? match.engine.teams.A : match.engine.teams.B}</strong> from{' '}
                  <strong className="text-[#0071E3] uppercase">{state.serviceCourt}</strong> service box
                </span>
              ) : state.result ? (
                <span className="font-semibold text-[#059669]">
                  Match completed — Winner: {state.result.winnerSide === 'A' ? match.engine.teams.A : match.engine.teams.B}
                </span>
              ) : (
                <span>Match upcoming — {match.scheduledTime}</span>
              )}
            </div>
            <span className="text-slate-400">BWF 21-point rally scoring, cap 30</span>
          </div>
        </div>
      </div>

      <EventBanner burst={burst} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <BadmintonCourtDiagram
          serverSide={state.serverSide}
          serviceCourt={state.serviceCourt}
          sideAName={match.engine.teams.A}
          sideBName={match.engine.teams.B}
          isDoubles={isDoubles}
        />

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F172A]">Rally timeline</h2>
            <span className="text-xs text-slate-500 tabular-nums">{rallies.length} rallies</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {rallies.length === 0 ? (
              <div className="p-4 text-sm text-slate-500">No rallies recorded yet.</div>
            ) : (
              [...rallies].reverse().slice(0, 24).map((r, idx) => (
                <div key={r.id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-bold text-slate-400 tabular-nums">#{rallies.length - idx}</span>
                    <span className="font-medium text-[#0F172A]">
                      Point: {r.side === 'A' ? match.engine.teams.A : match.engine.teams.B}
                    </span>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded bg-sky-50 text-[#0071E3] font-semibold">
                    Set {r.gameNumber}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <StandingsTable rows={standings} title="Tournament Table" />
      </div>
    </div>
  );
}
