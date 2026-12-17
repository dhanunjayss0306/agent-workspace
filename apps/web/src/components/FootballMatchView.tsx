'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { getMatchState } from '@do4you/scoring-engine';
import type { FootballState, GoalEvent } from '@do4you/scoring-engine';
import { deriveTournamentStandings } from '@/lib/stats';
import type { MatchRecord, RegistrationRecord, TournamentRecord } from '@/lib/types';
import { ScoreFlip } from './ScoreFlip';
import { EventBanner, type LiveEventBurst } from './EventBanner';
import { StandingsTable } from './StandingsTable';
import { SPORT_PALETTES } from '@/lib/sportTheme';
import { Radio, Tv } from 'lucide-react';

type Tab = 'timeline' | 'lineups' | 'standings';

export function FootballMatchView({
  match,
  tournament,
  tournamentMatches,
  registrations,
  canScore,
}: {
  match: MatchRecord;
  tournament?: TournamentRecord;
  tournamentMatches: MatchRecord[];
  registrations: RegistrationRecord[];
  canScore: boolean;
}) {
  const state = getMatchState(match.engine) as FootballState;
  const palette = SPORT_PALETTES.football;
  const [tab, setTab] = useState<Tab>('timeline');
  const [burst, setBurst] = useState<LiveEventBurst | null>(null);
  const prevScoreRef = useRef<{ a: number; b: number; status: string } | null>(null);

  const goals = useMemo(
    () => state.timeline.filter((e): e is GoalEvent => e.type === 'goal' || e.type === 'own_goal'),
    [state.timeline]
  );
  const standings = useMemo(() => deriveTournamentStandings(tournamentMatches), [tournamentMatches]);

  useEffect(() => {
    if (prevScoreRef.current === null) {
      prevScoreRef.current = { a: state.score.A, b: state.score.B, status: state.status };
      return;
    }
    if (state.status === 'finished' && prevScoreRef.current.status !== 'finished' && state.result) {
      setBurst({
        id: `fb-ft-${state.revision}`,
        label: 'FULL TIME',
        detail: `${match.engine.teams.A} ${state.score.A} - ${state.score.B} ${match.engine.teams.B}`,
        tone: 'won',
      });
    } else if (state.score.A > prevScoreRef.current.a || state.score.B > prevScoreRef.current.b) {
      const scoringTeam = state.score.A > prevScoreRef.current.a ? match.engine.teams.A : match.engine.teams.B;
      setBurst({
        id: `fb-goal-${state.revision}`,
        label: 'GOAL',
        detail: `${scoringTeam} (${state.minute}')`,
        tone: 'goal',
      });
    }
    prevScoreRef.current = { a: state.score.A, b: state.score.B, status: state.status };
  }, [state.score.A, state.score.B, state.status, state.minute, state.revision, state.result, match.engine.teams.A, match.engine.teams.B]);

  const teamARoster = registrations.find((r) => r.teamName === match.engine.teams.A);
  const teamBRoster = registrations.find((r) => r.teamName === match.engine.teams.B);

  return (
    <div className="space-y-4">
      {/* Sofascore-inspired Match Center Header & Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className={`px-4 py-3 ${palette.headerBg} text-white flex flex-wrap items-center justify-between gap-2 text-xs`}>
          <div className="flex items-center gap-2 text-slate-300">
            <span className="font-semibold text-white">{tournament?.name ?? 'Football'}</span>
            <span>•</span>
            <span>{match.roundLabel}</span>
            <span>•</span>
            <span>{match.courtOrGround}</span>
          </div>
          <div className="flex items-center gap-2">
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

        <div className="p-5 sm:p-6">
          <div className="grid grid-cols-3 items-center gap-3 text-center">
            <div>
              <div className="w-12 h-12 rounded-full bg-[#0F172A] text-white font-bold text-sm flex items-center justify-center mx-auto mb-2">
                {match.engine.teams.A.slice(0, 2).toUpperCase()}
              </div>
              <h1 className="text-base sm:text-lg font-bold text-[#0F172A]">{match.engine.teams.A}</h1>
            </div>

            <div>
              <div className="text-4xl sm:text-5xl font-extrabold text-[#0F172A] tabular-nums flex items-center justify-center gap-2">
                <ScoreFlip value={state.score.A} />
                <span className="text-slate-400">-</span>
                <ScoreFlip value={state.score.B} />
              </div>
              <div className="mt-2">
                {state.status === 'live' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#059669] text-xs font-bold tabular-nums">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#059669] animate-pulse" />
                    {state.minute}&apos;
                  </span>
                ) : state.status === 'finished' ? (
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                    Full Time
                  </span>
                ) : (
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0071E3] text-xs font-bold">
                    {match.scheduledTime}
                  </span>
                )}
              </div>
            </div>

            <div>
              <div className="w-12 h-12 rounded-full bg-[#EA580C] text-white font-bold text-sm flex items-center justify-center mx-auto mb-2">
                {match.engine.teams.B.slice(0, 2).toUpperCase()}
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">{match.engine.teams.B}</h2>
            </div>
          </div>
        </div>

        {/* Sofascore-style Match Center Tabs */}
        <div className="px-4 border-t border-slate-200 bg-slate-50 flex items-center gap-1 overflow-x-auto">
          {([
            ['timeline', 'Timeline'],
            ['lineups', 'Lineups'],
            ['standings', 'Standings'],
          ] as Array<[Tab, string]>).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                tab === key
                  ? `${palette.tabBorder} ${palette.accentText}`
                  : 'border-transparent text-slate-500 hover:text-[#0F172A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <EventBanner burst={burst} />

      {tab === 'timeline' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Google Sports vertical match timeline */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A]">Match Timeline</h3>
              <span className="text-xs text-slate-500 tabular-nums">{goals.length} events</span>
            </div>
            {goals.length === 0 ? (
              <div className="p-5 text-sm text-slate-500">No goals recorded yet.</div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {[...goals].reverse().map((g) => {
                  const isOwnGoal = g.type === 'own_goal';
                  const creditedTeam =
                    isOwnGoal
                      ? g.side === 'A'
                        ? match.engine.teams.B
                        : match.engine.teams.A
                      : g.side === 'A'
                      ? match.engine.teams.A
                      : match.engine.teams.B;
                  return (
                    <li key={g.id} className="px-4 py-3 flex items-center gap-3 text-sm">
                      <span className="w-10 text-xs font-extrabold text-[#0071E3] tabular-nums">{g.minute ?? 0}&apos;</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                          isOwnGoal ? 'bg-orange-100 text-[#EA580C]' : 'bg-emerald-50 text-[#059669]'
                        }`}
                      >
                        {isOwnGoal ? 'OG' : 'Goal'}
                      </span>
                      <span className="font-semibold text-[#0F172A]">{creditedTeam}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <StandingsTable rows={standings} title="League Table" />
        </div>
      )}

      {tab === 'lineups' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { name: match.engine.teams.A, roster: teamARoster },
            { name: match.engine.teams.B, roster: teamBRoster },
          ].map((side) => (
            <div key={side.name} className="bg-white border border-slate-200 rounded-xl p-4">
              <h3 className="text-sm font-bold text-[#0F172A] mb-3">{side.name} Squad</h3>
              {side.roster ? (
                <ul className="space-y-2 text-sm">
                  {side.roster.players.map((p, idx) => (
                    <li key={p} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-b-0">
                      <span className="font-medium text-[#0F172A]">{p}</span>
                      <span className="text-xs text-slate-500">{idx === 0 ? 'Captain' : 'Player'}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">No squad registered yet for {side.name}.</p>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'standings' && <StandingsTable rows={standings} title="League Standings" />}
    </div>
  );
}
