'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { getMatchState } from '@do4you/scoring-engine';
import type { CricketState, DeliveryEvent } from '@do4you/scoring-engine';
import { computeCricketOvers, deliveryLabel, deliveryTotalRuns, deriveTournamentStandings } from '@/lib/stats';
import type { MatchRecord, TournamentRecord } from '@/lib/types';
import { ScoreFlip } from './ScoreFlip';
import { EventBanner, type LiveEventBurst } from './EventBanner';
import { CricketAnimationStage, type CricketBurstKind } from './CricketAnimationStage';
import { StandingsTable } from './StandingsTable';
import { SPORT_PALETTES } from '@/lib/sportTheme';
import { Radio, Tv } from 'lucide-react';

type Tab = 'live' | 'scorecard' | 'overs' | 'standings';

export function CricketMatchView({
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
  const state = getMatchState(match.engine) as CricketState;
  const palette = SPORT_PALETTES.cricket;
  const [tab, setTab] = useState<Tab>('live');
  const [burst, setBurst] = useState<LiveEventBurst | null>(null);
  const [crAnim, setCrAnim] = useState<{ key: string; kind: CricketBurstKind }>({ key: '', kind: null });
  const prevCountRef = useRef<number | null>(null);

  const activeInnings = state.innings[state.currentInnings - 1] ?? state.innings[0];
  const oversList = useMemo(() => computeCricketOvers(state), [state]);
  const deliveries = useMemo(
    () => state.timeline.filter((e): e is DeliveryEvent => e.type === 'delivery'),
    [state.timeline]
  );

  useEffect(() => {
    if (prevCountRef.current === null) {
      prevCountRef.current = state.eventCount;
      return;
    }
    if (state.eventCount <= prevCountRef.current) {
      prevCountRef.current = state.eventCount;
      return;
    }
    prevCountRef.current = state.eventCount;

    if (state.result) {
      const winnerName =
        state.result.winnerSide === 'A'
          ? match.engine.teams.A
          : state.result.winnerSide === 'B'
          ? match.engine.teams.B
          : 'Match Tied';
      setBurst({
        id: `burst-${state.revision}`,
        label: state.result.outcome === 'tie' ? 'TIE' : 'MATCH WON',
        detail: winnerName,
        tone: 'won',
      });
    } else {
      const latest = deliveries.at(-1);
      if (latest?.wicketKind) {
        setCrAnim({ key: `sp-cr-${state.revision}`, kind: 'wicket' });
      } else if (latest?.runs === 6) {
        setCrAnim({ key: `sp-cr-${state.revision}`, kind: 'six' });
      } else if (latest?.runs === 4) {
        setCrAnim({ key: `sp-cr-${state.revision}`, kind: 'four' });
      }
    }
    const timer = setTimeout(() => {
      setBurst(null);
      setCrAnim({ key: '', kind: null });
    }, 2600);
    return () => clearTimeout(timer);
  }, [state.eventCount, state.revision, state.result, deliveries, match.engine.teams.A, match.engine.teams.B]);

  const currentTeamName = activeInnings?.battingSide === 'A' ? match.engine.teams.A : match.engine.teams.B;
  const bowlingTeamName = activeInnings?.battingSide === 'A' ? match.engine.teams.B : match.engine.teams.A;
  const crr =
    activeInnings && activeInnings.legalBalls > 0
      ? (activeInnings.runs / (activeInnings.legalBalls / 6)).toFixed(2)
      : '0.00';

  const standings = useMemo(() => deriveTournamentStandings(tournamentMatches), [tournamentMatches]);

  return (
    <div className="space-y-4">
      {/* Cricbuzz-inspired Emerald Turf cricket strip header */}
      <div className={`${palette.headerBg} text-white rounded-xl border border-emerald-900 overflow-hidden`}>
        <div className="px-4 py-3 border-b border-emerald-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-100">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">{tournament?.name ?? 'Cricket Match'}</span>
            <span>•</span>
            <span>{match.roundLabel}</span>
            <span>•</span>
            <span>{match.courtOrGround}</span>
          </div>
          <div className="flex items-center gap-2">
            {state.status === 'live' && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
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

        <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              {match.engine.teams.A} vs {match.engine.teams.B}
            </h1>
            <p className="text-xs text-slate-400 mt-1">{match.scheduledTime} • {currentTeamName} batting</p>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums flex items-baseline gap-2">
              <ScoreFlip value={`${activeInnings?.runs ?? 0}/${activeInnings?.wickets ?? 0}`} highlightClass="text-amber-300" />
              <span className="text-base font-medium text-slate-300">({activeInnings?.overs ?? '0.0'} ov)</span>
            </div>
            <div className="text-xs text-emerald-300 font-semibold mt-1 tabular-nums">
              CRR {crr}
              {state.target !== null && activeInnings
                ? ` • Target ${state.target} (Need ${Math.max(0, state.target - activeInnings.runs)})`
                : ''}
            </div>
          </div>
        </div>

        {/* Cricbuzz horizontal tab bar */}
        <div className="px-4 bg-slate-900/80 border-t border-slate-800 flex items-center gap-1 overflow-x-auto">
          {([
            ['live', 'Live'],
            ['scorecard', 'Scorecard'],
            ['overs', 'Overs'],
            ['standings', 'Standings'],
          ] as Array<[Tab, string]>).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                tab === key
                  ? 'border-[#10B981] text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <CricketAnimationStage burstKey={crAnim.key} kind={crAnim.kind} />
      <EventBanner burst={burst} />

      {state.result && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm font-semibold text-[#0F172A]">
          Result: {state.result.outcome === 'tie' ? 'Match tied' : `${state.result.winnerSide === 'A' ? match.engine.teams.A : match.engine.teams.B} won (${state.result.method ?? state.result.outcome})`}
        </div>
      )}

      {tab === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            {/* Compact Google Sports / Cricbuzz live summary */}
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Innings {state.currentInnings}</div>
                  <div className="text-lg font-bold text-[#0F172A]">{currentTeamName}</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold text-[#0F172A] tabular-nums">
                    {activeInnings?.runs ?? 0}/{activeInnings?.wickets ?? 0}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">{activeInnings?.overs ?? '0.0'} overs • CRR {crr}</div>
                </div>
              </div>

              <div className="pt-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Recent deliveries</div>
                <div className="flex flex-wrap gap-2">
                  {deliveries.length === 0 ? (
                    <span className="text-sm text-slate-500">No deliveries recorded yet.</span>
                  ) : (
                    deliveries.slice(-12).map((d) => {
                      const b = deliveryLabel(d);
                      const cls =
                        b.kind === 'four'
                          ? 'bg-[#0071E3] text-white border-[#0071E3]'
                          : b.kind === 'six'
                          ? 'bg-[#059669] text-white border-[#059669]'
                          : b.kind === 'wicket'
                          ? 'bg-[#DC2626] text-white border-[#DC2626]'
                          : b.kind === 'extra'
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : 'bg-slate-50 text-[#0F172A] border-slate-200';
                      return (
                        <span
                          key={d.id}
                          className={`min-w-8 h-8 px-2 rounded-full border text-xs font-bold inline-flex items-center justify-center tabular-nums ${cls}`}
                        >
                          {b.label}
                        </span>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Ball-by-ball commentary list derived from real deliveries */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0F172A]">Ball-by-ball commentary</h2>
                <span className="text-xs text-slate-500 tabular-nums">{deliveries.length} balls logged</span>
              </div>
              <div className="divide-y divide-slate-100">
                {deliveries.length === 0 ? (
                  <div className="p-4 text-sm text-slate-500">Waiting for first ball.</div>
                ) : (
                  [...deliveries].reverse().slice(0, 20).map((d, idx) => {
                    const b = deliveryLabel(d);
                    const total = deliveryTotalRuns(d);
                    const desc = d.wicketKind
                      ? `WICKET (${d.wicketKind.replace('_', ' ')}) — ${bowlingTeamName} strike.`
                      : d.extraType !== 'none'
                      ? `${d.extraType.replace(/_/g, ' ').toUpperCase()}, ${total} run${total === 1 ? '' : 's'} added.`
                      : d.runs === 4
                      ? 'FOUR runs.'
                      : d.runs === 6
                      ? 'SIX runs.'
                      : `${d.runs} run${d.runs === 1 ? '' : 's'}.`;
                    return (
                      <div key={d.id} className="px-4 py-3 flex items-start gap-3 text-sm">
                        <span
                          className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                            b.kind === 'wicket'
                              ? 'bg-[#DC2626] text-white'
                              : b.kind === 'six'
                              ? 'bg-[#059669] text-white'
                              : b.kind === 'four'
                              ? 'bg-[#0071E3] text-white'
                              : 'bg-slate-100 text-[#0F172A]'
                          }`}
                        >
                          {b.label}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-[#0F172A]">{desc}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Innings {d.inningsNumber} • Ball #{deliveries.length - idx}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h3 className="text-sm font-bold text-[#0F172A] mb-3">Innings Summary</h3>
              <div className="space-y-2.5 text-sm">
                {state.innings.map((inn) => (
                  <div key={inn.number} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-b-0">
                    <div>
                      <div className="font-semibold text-[#0F172A]">
                        {inn.battingSide === 'A' ? match.engine.teams.A : match.engine.teams.B}
                      </div>
                      <div className="text-xs text-slate-500">Innings {inn.number} • {inn.status.replace('_', ' ')}</div>
                    </div>
                    <div className="text-right font-bold tabular-nums text-[#0F172A]">
                      {inn.runs}/{inn.wickets} <span className="text-xs font-normal text-slate-500">({inn.overs})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <StandingsTable rows={standings} title="Tournament Table" />
          </div>
        </div>
      )}

      {tab === 'scorecard' && (
        <div className="space-y-4">
          {state.innings.map((inn) => {
            const teamName = inn.battingSide === 'A' ? match.engine.teams.A : match.engine.teams.B;
            const oppName = inn.battingSide === 'A' ? match.engine.teams.B : match.engine.teams.A;
            const innDeliveries = deliveries.filter((d) => d.inningsNumber === inn.number);
            const totalExtras = inn.extras.wide + inn.extras.noBall + inn.extras.bye + inn.extras.legBye;
            const foursCount = innDeliveries.filter((d) => d.runs === 4).length;
            const sixesCount = innDeliveries.filter((d) => d.runs === 6).length;
            const batterRuns = innDeliveries.reduce((sum, d) => sum + d.runs, 0);
            const strikeRate = innDeliveries.length > 0 ? ((batterRuns / innDeliveries.length) * 100).toFixed(2) : '0.00';
            const econ = inn.legalBalls > 0 ? (inn.runs / (inn.legalBalls / 6)).toFixed(2) : '0.00';

            return (
              <div key={inn.number} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-[#059669] text-white flex items-center justify-between">
                  <span className="font-bold text-sm">{teamName} Innings {inn.number}</span>
                  <span className="font-bold text-sm tabular-nums">
                    {inn.runs}-{inn.wickets} ({inn.overs} Ov)
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse min-w-[460px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2 px-4 text-left">Batting Summary</th>
                        <th className="py-2 px-2 text-right">R</th>
                        <th className="py-2 px-2 text-right">B</th>
                        <th className="py-2 px-2 text-right">4s</th>
                        <th className="py-2 px-2 text-right">6s</th>
                        <th className="py-2 px-4 text-right">SR</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-100">
                        <td className="py-2.5 px-4 font-medium text-[#0F172A]">
                          {teamName} Batters <span className="text-xs text-slate-500">(Team aggregate from engine log)</span>
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold tabular-nums">{batterRuns}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{innDeliveries.length}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{foursCount}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{sixesCount}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{strikeRate}</td>
                      </tr>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        <td className="py-2 px-4 text-slate-600">Extras</td>
                        <td colSpan={5} className="py-2 px-4 text-right text-slate-700 tabular-nums">
                          <strong>{totalExtras}</strong> (wd {inn.extras.wide}, nb {inn.extras.noBall}, b {inn.extras.bye}, lb {inn.extras.legBye})
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-bold text-[#0F172A]">Total</td>
                        <td colSpan={5} className="py-2.5 px-4 text-right font-bold text-[#0F172A] tabular-nums">
                          {inn.runs}/{inn.wickets} ({inn.overs} Overs)
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-slate-200 overflow-x-auto">
                  <table className="w-full text-sm border-collapse min-w-[420px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2 px-4 text-left">Bowling ({oppName})</th>
                        <th className="py-2 px-2 text-right">O</th>
                        <th className="py-2 px-2 text-right">R</th>
                        <th className="py-2 px-2 text-right">W</th>
                        <th className="py-2 px-2 text-right">NB</th>
                        <th className="py-2 px-2 text-right">WD</th>
                        <th className="py-2 px-4 text-right">ECO</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-[#0F172A]">{oppName} Attack</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{inn.overs}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{inn.runs}</td>
                        <td className="py-2.5 px-2 text-right font-bold tabular-nums">{inn.wickets}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{inn.extras.noBall}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{inn.extras.wide}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{econ}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'overs' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F172A]">Over-by-over breakdown</h2>
            <span className="text-xs text-slate-500">{oversList.length} overs</span>
          </div>
          {oversList.length === 0 ? (
            <div className="p-4 text-sm text-slate-500">No overs bowled yet.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {[...oversList].reverse().map((ov) => (
                <div key={`${ov.inningsNumber}-${ov.overNumber}`} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-16 text-xs font-bold text-slate-600 tabular-nums">
                      Inn {ov.inningsNumber} Ov {ov.overNumber}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {ov.balls.map((b, i) => (
                        <span
                          key={i}
                          className={`min-w-7 h-7 px-1.5 rounded-full text-xs font-bold inline-flex items-center justify-center tabular-nums border ${
                            b.kind === 'four'
                              ? 'bg-[#0071E3] text-white border-[#0071E3]'
                              : b.kind === 'six'
                              ? 'bg-[#059669] text-white border-[#059669]'
                              : b.kind === 'wicket'
                              ? 'bg-[#DC2626] text-white border-[#DC2626]'
                              : 'bg-slate-50 text-[#0F172A] border-slate-200'
                          }`}
                        >
                          {b.label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-[#0F172A] tabular-nums">{ov.totalRuns} runs</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'standings' && <StandingsTable rows={standings} title="Tournament Standings" />}
    </div>
  );
}
