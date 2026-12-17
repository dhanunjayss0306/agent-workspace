'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getMatchState } from '@do4you/scoring-engine';
import type { BadmintonState, CricketState, CricketWicketKind, DeliveryEvent, FootballState } from '@do4you/scoring-engine';
import { useDo4You } from '@/lib/store';
import { SPORT_PALETTES } from '@/lib/sportTheme';
import { deliveryLabel } from '@/lib/stats';
import { BadmintonCourtDiagram } from '@/components/BadmintonCourtDiagram';
import { CricketAnimationStage, type CricketBurstKind } from '@/components/CricketAnimationStage';
import { ScoreFlip } from '@/components/ScoreFlip';
import { ArrowLeft, Play, RotateCcw, Tv, Flag, AlertCircle } from 'lucide-react';

const WICKET_KINDS: CricketWicketKind[] = ['bowled', 'caught', 'lbw', 'run_out', 'stumped', 'hit_wicket'];

export default function ScorerConsolePage() {
  const params = useParams<{ matchId: string }>();
  const {
    store,
    lastError,
    clearError,
    setRole,
    startMatchById,
    recordBadmintonRally,
    recordCricketDelivery,
    recordFootballGoal,
    undoMatchEvent,
    finishMatchById,
  } = useDo4You();

  const match = store.matches.find((m) => m.id === params.matchId);
  const [fbMinute, setFbMinute] = useState<number>(65);
  const [wicketKind, setWicketKind] = useState<CricketWicketKind>('caught');
  const [extraRuns, setExtraRuns] = useState<number>(1);
  const [courtModeOverride, setCourtModeOverride] = useState<'auto' | 'singles' | 'doubles'>('auto');

  const [crBurst, setCrBurst] = useState<{ key: string; kind: CricketBurstKind }>({ key: '', kind: null });
  const prevEventsRef = useRef<number | null>(null);

  const st = match ? getMatchState(match.engine) : null;
  const deliveries = useMemo(() => {
    if (!st || st.sport !== 'cricket') return [];
    return st.timeline.filter((e): e is DeliveryEvent => e.type === 'delivery');
  }, [st]);

  useEffect(() => {
    if (!st || st.sport !== 'cricket') return;
    if (prevEventsRef.current === null) {
      prevEventsRef.current = st.eventCount;
      return;
    }
    if (st.eventCount > prevEventsRef.current) {
      const latest = deliveries.at(-1);
      if (latest?.wicketKind) {
        setCrBurst({ key: `sc-cr-${st.revision}`, kind: 'wicket' });
      } else if (latest?.runs === 6) {
        setCrBurst({ key: `sc-cr-${st.revision}`, kind: 'six' });
      } else if (latest?.runs === 4) {
        setCrBurst({ key: `sc-cr-${st.revision}`, kind: 'four' });
      }
      const timer = setTimeout(() => setCrBurst({ key: '', kind: null }), 2200);
      prevEventsRef.current = st.eventCount;
      return () => clearTimeout(timer);
    }
    prevEventsRef.current = st.eventCount;
  }, [st, deliveries]);

  if (!match || !st) {
    return (
      <main className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <h1 className="text-lg font-bold">Match not found</h1>
          <Link href="/fixtures" className="inline-block px-4 py-2 rounded-lg bg-[#0071E3] text-white text-sm font-semibold">
            Back to Fixtures
          </Link>
        </div>
      </main>
    );
  }

  const palette = SPORT_PALETTES[match.engine.sport];
  const isAuthorized =
    store.session.role === 'organizer' ||
    (store.session.role === 'umpire' && store.session.assignedMatchIds.includes(match.id));

  if (!isAuthorized) {
    return (
      <main className="max-w-xl mx-auto px-4 py-8 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h1 className="text-xl font-bold text-[#0F172A]">Umpire / Scorer Access Required</h1>
          <p className="text-sm text-slate-600">
            Only an assigned Umpire / Volunteer or the Tournament Organizer can score this match. Switch to the Umpire preview role below or return to the spectator view.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRole('umpire', 'Assigned Umpire')}
              className={`px-4 py-2.5 rounded-lg text-white text-sm font-semibold ${palette.accentBg} ${palette.accentHover}`}
            >
              Switch to Umpire Role
            </button>
            <Link
              href={`/match/${match.id}`}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#0F172A]"
            >
              Open Spectator View
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const autoIsDoubles = match.engine.teams.A.includes('/') || match.engine.teams.B.includes('/');
  const isDoubles = courtModeOverride === 'auto' ? autoIsDoubles : courtModeOverride === 'doubles';

  return (
    <main className="max-w-2xl mx-auto px-4 py-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link href={`/match/${match.id}`} className={`inline-flex items-center gap-1.5 text-sm font-semibold hover:underline ${palette.accentText}`}>
          <ArrowLeft className="w-4 h-4" />
          Spectator Match Center
        </Link>
        <Link
          href={`/match/${match.id}/overlay`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
        >
          <Tv className="w-3.5 h-3.5" />
          TV Overlay
        </Link>
      </div>

      {lastError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center justify-between gap-3 text-sm text-[#DC2626]">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{lastError}</span>
          </div>
          <button type="button" onClick={clearError} className="text-xs font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Sport-colored Live Scoreboard Card */}
      <div className={`${palette.headerBg} text-white rounded-xl p-4 sm:p-5 space-y-3`}>
        <div className="flex items-center justify-between text-xs text-white/80">
          <span className="uppercase font-bold tracking-wider">{match.engine.sport} • {match.courtOrGround}</span>
          <span className="px-2 py-0.5 rounded bg-black/25 text-white font-semibold uppercase">{st.status}</span>
        </div>

        <div className="text-base font-bold">
          {match.engine.teams.A} vs {match.engine.teams.B}
        </div>

        {st.sport === 'badminton' && (() => {
          const b = st as BadmintonState;
          const ptsA = b.currentGame ? b.currentGame.A : b.games.at(-1)?.A ?? 0;
          const ptsB = b.currentGame ? b.currentGame.B : b.games.at(-1)?.B ?? 0;
          return (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className={`p-3 rounded-lg border ${b.serverSide === 'A' ? 'border-sky-300 bg-black/25' : 'border-white/15 bg-black/15'}`}>
                <div className="text-xs text-white/80 truncate">{match.engine.teams.A}</div>
                <div className="text-4xl font-extrabold tabular-nums mt-1">
                  <ScoreFlip value={ptsA} highlightClass="text-sky-300" />
                </div>
                <div className="text-xs text-white/75 mt-1">
                  Sets: {b.setsWon.A} {b.serverSide === 'A' ? `• SERVE (${b.serviceCourt.toUpperCase()})` : ''}
                </div>
              </div>
              <div className={`p-3 rounded-lg border ${b.serverSide === 'B' ? 'border-sky-300 bg-black/25' : 'border-white/15 bg-black/15'}`}>
                <div className="text-xs text-white/80 truncate">{match.engine.teams.B}</div>
                <div className="text-4xl font-extrabold tabular-nums mt-1">
                  <ScoreFlip value={ptsB} highlightClass="text-sky-300" />
                </div>
                <div className="text-xs text-white/75 mt-1">
                  Sets: {b.setsWon.B} {b.serverSide === 'B' ? `• SERVE (${b.serviceCourt.toUpperCase()})` : ''}
                </div>
              </div>
            </div>
          );
        })()}

        {st.sport === 'cricket' && (() => {
          const c = st as CricketState;
          const inn = c.innings[c.currentInnings - 1] ?? c.innings[0];
          const crr = inn && inn.legalBalls > 0 ? (inn.runs / (inn.legalBalls / 6)).toFixed(2) : '0.00';
          return (
            <div className="space-y-3 pt-1">
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-xs text-white/80">
                    Innings {c.currentInnings}: {inn?.battingSide === 'A' ? match.engine.teams.A : match.engine.teams.B}
                  </div>
                  <div className="text-4xl font-extrabold tabular-nums mt-1 flex items-baseline gap-2">
                    <ScoreFlip value={`${inn?.runs ?? 0}/${inn?.wickets ?? 0}`} highlightClass="text-amber-300" />
                    <span className="text-base font-normal text-white/80">({inn?.overs ?? '0.0'} ov)</span>
                  </div>
                </div>
                <div className="text-right text-xs text-emerald-200 font-semibold tabular-nums">
                  <div>CRR {crr}</div>
                  {c.target !== null && <div>Target {c.target}</div>}
                </div>
              </div>

              {/* Volunteer live balls strip */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/15">
                <span className="text-[11px] font-semibold text-white/70 mr-1">Recent:</span>
                {deliveries.slice(-8).map((d) => {
                  const b = deliveryLabel(d);
                  return (
                    <span
                      key={d.id}
                      className={`min-w-7 h-7 px-1.5 rounded-full text-xs font-bold inline-flex items-center justify-center tabular-nums ${
                        b.kind === 'six'
                          ? 'bg-emerald-400 text-[#064E3B]'
                          : b.kind === 'four'
                          ? 'bg-sky-400 text-[#0F172A]'
                          : b.kind === 'wicket'
                          ? 'bg-red-500 text-white'
                          : 'bg-white/15 text-white'
                      }`}
                    >
                      {b.label}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {st.sport === 'football' && (() => {
          const f = st as FootballState;
          return (
            <div className="flex items-center justify-between pt-1">
              <div className="text-3xl font-extrabold tabular-nums flex items-center gap-2">
                <ScoreFlip value={f.score.A} highlightClass="text-amber-300" />
                <span>-</span>
                <ScoreFlip value={f.score.B} highlightClass="text-amber-300" />
              </div>
              <div className="text-xs font-bold px-2.5 py-1 rounded bg-black/25 text-amber-200 tabular-nums">
                Last event: {f.minute}&apos;
              </div>
            </div>
          );
        })()}
      </div>

      {/* Google Sports-style SIX / FOUR / WICKET Animation Stage on Volunteer View */}
      {st.sport === 'cricket' && <CricketAnimationStage burstKey={crBurst.key} kind={crBurst.kind} />}

      {/* Start Match Gate */}
      {st.status === 'upcoming' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 text-center space-y-3">
          <p className="text-sm text-slate-600">This match has not started yet. Start it to unlock courtside scoring.</p>
          <button
            type="button"
            onClick={() => startMatchById(match.id)}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-white font-bold text-sm ${palette.accentBg} ${palette.accentHover}`}
          >
            <Play className="w-4 h-4" />
            Start Match
          </button>
        </div>
      )}

      {/* Sport-specific Umpire / Volunteer Scoring Pads */}
      {st.status === 'live' && st.sport === 'badminton' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Badminton Umpire Pad</span>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
              <button
                type="button"
                onClick={() => setCourtModeOverride('singles')}
                className={`px-2.5 py-1 rounded-md font-semibold ${!isDoubles ? 'bg-[#0071E3] text-white' : 'text-slate-600'}`}
              >
                Singles (2)
              </button>
              <button
                type="button"
                onClick={() => setCourtModeOverride('doubles')}
                className={`px-2.5 py-1 rounded-md font-semibold ${isDoubles ? 'bg-[#0071E3] text-white' : 'text-slate-600'}`}
              >
                Doubles (4)
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => recordBadmintonRally(match.id, 'A')}
              className="py-5 px-3 rounded-xl bg-[#0071E3] text-white font-bold text-base hover:bg-[#005BB5] active:scale-[0.99]"
            >
              +1 {match.engine.teams.A}
            </button>
            <button
              type="button"
              onClick={() => recordBadmintonRally(match.id, 'B')}
              className="py-5 px-3 rounded-xl bg-[#0C4A6E] text-white font-bold text-base hover:bg-sky-950 active:scale-[0.99]"
            >
              +1 {match.engine.teams.B}
            </button>
          </div>
        </div>
      )}

      {/* Badminton Rectangular Pitch with Net & Auto-Moving Stickmen placed exactly between Scoring Pad and Undo Last Event */}
      {st.sport === 'badminton' && (() => {
        const b = st as BadmintonState;
        return (
          <BadmintonCourtDiagram
            serverSide={b.serverSide}
            serviceCourt={b.serviceCourt}
            sideAName={match.engine.teams.A}
            sideBName={match.engine.teams.B}
            isDoubles={isDoubles}
          />
        );
      })()}

      {st.status === 'live' && st.sport === 'cricket' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Volunteer Ball-by-Ball Pad</span>
            <span className="text-xs font-semibold text-[#059669]">Tap run or extra</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[0, 1, 2, 3, 4, 6].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => recordCricketDelivery(match.id, { runs: r, extraType: 'none' })}
                className={`py-4 rounded-xl font-extrabold text-lg border transition-colors ${
                  r === 4
                    ? 'bg-[#0071E3] text-white border-[#0071E3] hover:bg-[#005BB5]'
                    : r === 6
                    ? 'bg-[#059669] text-white border-[#059669] hover:bg-[#047857]'
                    : 'bg-slate-50 text-[#0F172A] border-slate-200 hover:bg-slate-100'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-semibold">Extras (additional runs for bye/leg-bye/wide)</span>
              <div className="inline-flex items-center gap-1">
                {[0, 1, 2, 3, 4].map((er) => (
                  <button
                    key={er}
                    type="button"
                    onClick={() => setExtraRuns(er)}
                    className={`w-7 h-7 rounded-md font-bold text-xs border ${
                      extraRuns === er ? 'bg-[#064E3B] text-white border-[#064E3B]' : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {er}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => recordCricketDelivery(match.id, { runs: 0, extraType: 'wide', extras: extraRuns })}
                className="py-2.5 px-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold"
              >
                Wide (+1{extraRuns > 0 ? `+${extraRuns}` : ''})
              </button>
              <button
                type="button"
                onClick={() => recordCricketDelivery(match.id, { runs: 0, extraType: 'no_ball' })}
                className="py-2.5 px-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold"
              >
                No Ball (+1)
              </button>
              <button
                type="button"
                onClick={() => recordCricketDelivery(match.id, { runs: 0, extraType: 'bye', extras: Math.max(1, extraRuns) })}
                className="py-2.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-[#0F172A] text-xs font-bold"
              >
                +{Math.max(1, extraRuns)} Bye
              </button>
              <button
                type="button"
                onClick={() => recordCricketDelivery(match.id, { runs: 0, extraType: 'leg_bye', extras: Math.max(1, extraRuns) })}
                className="py-2.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-[#0F172A] text-xs font-bold"
              >
                +{Math.max(1, extraRuns)} Leg Bye
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <select
              value={wicketKind}
              onChange={(e) => setWicketKind(e.target.value as CricketWicketKind)}
              className="border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white text-[#0F172A]"
            >
              {WICKET_KINDS.map((wk) => (
                <option key={wk} value={wk}>
                  {wk.replace('_', ' ')}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => recordCricketDelivery(match.id, { runs: 0, extraType: 'none', wicketKind })}
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#DC2626] text-white font-bold text-sm hover:bg-red-700"
            >
              Record Wicket
            </button>
          </div>
        </div>
      )}

      {st.status === 'live' && st.sport === 'football' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Football Scorer Console</span>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
              Minute
              <input
                type="number"
                min={1}
                max={120}
                value={fbMinute}
                onChange={(e) => setFbMinute(Number(e.target.value) || 1)}
                className="w-16 border border-slate-300 rounded-md px-2 py-1 text-sm tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => recordFootballGoal(match.id, 'goal', 'A', fbMinute)}
              className="py-4 px-3 rounded-xl bg-[#EA580C] text-white font-bold text-sm hover:bg-[#C2410C]"
            >
              + Goal {match.engine.teams.A}
            </button>
            <button
              type="button"
              onClick={() => recordFootballGoal(match.id, 'goal', 'B', fbMinute)}
              className="py-4 px-3 rounded-xl bg-[#7C2D12] text-white font-bold text-sm hover:bg-orange-950"
            >
              + Goal {match.engine.teams.B}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => recordFootballGoal(match.id, 'own_goal', 'A', fbMinute)}
              className="py-2 px-3 rounded-lg border border-orange-300 bg-orange-50 text-[#EA580C] text-xs font-bold"
            >
              Own Goal ({match.engine.teams.A})
            </button>
            <button
              type="button"
              onClick={() => recordFootballGoal(match.id, 'own_goal', 'B', fbMinute)}
              className="py-2 px-3 rounded-lg border border-orange-300 bg-orange-50 text-[#EA580C] text-xs font-bold"
            >
              Own Goal ({match.engine.teams.B})
            </button>
          </div>
        </div>
      )}

      {/* Audit Undo & Finish Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => undoMatchEvent(match.id)}
          disabled={st.eventCount === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-40"
        >
          <RotateCcw className="w-4 h-4" />
          Undo Last Event
        </button>

        {st.status === 'live' && (
          <div className="flex flex-wrap gap-2">
            {st.sport === 'football' && (
              <button
                type="button"
                onClick={() => finishMatchById(match.id, 'full_time')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#059669] text-white text-sm font-semibold hover:bg-emerald-700"
              >
                <Flag className="w-4 h-4" />
                Full Time
              </button>
            )}
            <button
              type="button"
              onClick={() => finishMatchById(match.id, 'forfeit', 'A')}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Forfeit (Win A)
            </button>
            <button
              type="button"
              onClick={() => finishMatchById(match.id, 'abandoned')}
              className="px-3 py-2 rounded-lg border border-red-200 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
            >
              Abandon
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
