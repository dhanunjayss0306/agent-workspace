'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  createMatch,
  startMatch,
  recordEvent,
  undoLastEvent,
  finishMatch,
  ScoringError,
} from '@do4you/scoring-engine';
import type { CricketExtraType, CricketWicketKind, FinishReason, Side } from '@do4you/scoring-engine';
import { createInitialStore } from './seed';
import type {
  MatchRecord,
  PersistedStore,
  RegistrationRecord,
  TournamentRecord,
  UserRole,
} from './types';

const STORAGE_KEY = 'do4you_next_store_v1';
const CHANNEL_NAME = 'do4you-realtime-v1';

interface Do4YouContextValue {
  store: PersistedStore;
  hydrated: boolean;
  lastError: string | null;
  clearError: () => void;
  setRole: (role: UserRole, name?: string) => void;
  createTournament: (input: Omit<TournamentRecord, 'id' | 'code' | 'status'> & { sideNames?: string[] }) => TournamentRecord;
  registerTeam: (input: Omit<RegistrationRecord, 'id' | 'status' | 'createdAt'>) => RegistrationRecord;
  startMatchById: (matchId: string) => void;
  recordBadmintonRally: (matchId: string, side: Side) => void;
  recordCricketDelivery: (matchId: string, input: { runs: number; extraType: CricketExtraType; extras?: number; wicketKind?: CricketWicketKind | null }) => void;
  recordFootballGoal: (matchId: string, type: 'goal' | 'own_goal', side: Side, minute?: number) => void;
  undoMatchEvent: (matchId: string) => void;
  finishMatchById: (matchId: string, reason: FinishReason, winnerSide?: Side) => void;
  resetDemoStore: () => void;
}

const Do4YouContext = createContext<Do4YouContextValue | null>(null);

function nextEventId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function Do4YouProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<PersistedStore>(() => createInitialStore());
  const [hydrated, setHydrated] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedStore;
        if (parsed && Array.isArray(parsed.tournaments) && Array.isArray(parsed.matches)) {
          setStore(parsed);
        }
      }
    } catch {
      // Fallback to initial seeded store
    }
    setHydrated(true);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (ev) => {
        if (ev.data && typeof ev.data === 'object') {
          setStore(ev.data as PersistedStore);
        }
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setStore(JSON.parse(e.newValue) as PersistedStore);
        } catch {
          // ignore malformed external event
        }
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener('storage', onStorage);
      if (bc) bc.close();
    };
  }, []);

  const commitStore = useCallback((updater: (prev: PersistedStore) => PersistedStore) => {
    setStore((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel(CHANNEL_NAME);
          bc.postMessage(next);
          bc.close();
        }
      } catch {
        // storage unavailable
      }
      return next;
    });
  }, []);

  const clearError = useCallback(() => setLastError(null), []);

  const setRole = useCallback((role: UserRole, name?: string) => {
    const defaultNames: Record<UserRole, string> = {
      spectator: 'Guest Viewer',
      organizer: 'Main Organizer',
      umpire: 'Court Umpire',
      player: 'Arjun Varma',
    };
    commitStore((prev) => ({
      ...prev,
      session: {
        ...prev.session,
        role,
        name: name?.trim() || defaultNames[role],
        assignedMatchIds: prev.matches.map((m) => m.id),
      },
    }));
  }, [commitStore]);

  const mutateMatch = useCallback((matchId: string, fn: (m: MatchRecord) => MatchRecord['engine']) => {
    setLastError(null);
    try {
      commitStore((prev) => {
        const idx = prev.matches.findIndex((m) => m.id === matchId);
        if (idx === -1) return prev;
        const updatedEngine = fn(prev.matches[idx]);
        const nextMatches = prev.matches.slice();
        nextMatches[idx] = { ...prev.matches[idx], engine: updatedEngine };
        return { ...prev, matches: nextMatches };
      });
    } catch (err) {
      if (err instanceof ScoringError || err instanceof Error) {
        setLastError(err.message);
      } else {
        setLastError('Unable to record match action.');
      }
    }
  }, [commitStore]);

  const createTournament = useCallback(
    (input: Omit<TournamentRecord, 'id' | 'code' | 'status'> & { sideNames?: string[] }) => {
      const sportPrefix = input.sport === 'badminton' ? 'BDM' : input.sport === 'cricket' ? 'CRI' : 'FTB';
      const seq = store.tournaments.filter((t) => t.sport === input.sport).length + 1;
      const tId = `t-${Date.now()}`;
      const code = `D4Y-${sportPrefix}-${String(seq).padStart(2, '0')}`;
      const record: TournamentRecord = {
        id: tId,
        code,
        name: input.name,
        sport: input.sport,
        format: input.format,
        location: input.location,
        venue: input.venue,
        startDate: input.startDate,
        endDate: input.endDate,
        registrationDeadline: input.registrationDeadline,
        maxTeams: input.maxTeams,
        teamSize: input.teamSize,
        status: 'open',
        organizerName: input.organizerName,
      };

      const teams = input.sideNames && input.sideNames.length >= 2
        ? input.sideNames
        : ['Team 1', 'Team 2', 'Team 3', 'Team 4'];
      const newMatches: MatchRecord[] = [];
      for (let i = 0; i + 1 < teams.length; i += 2) {
        const mId = `m-${Date.now()}-${i}`;
        const sideA = teams[i];
        const sideB = teams[i + 1];
        const engine =
          input.sport === 'badminton'
            ? createMatch({ id: mId, sport: 'badminton', sideA, sideB, rules: { bestOf: 3, pointsToWin: 21, winBy: 2, maxPoints: 30, initialServer: 'A' } })
            : input.sport === 'cricket'
            ? createMatch({ id: mId, sport: 'cricket', sideA, sideB, rules: { oversPerInnings: 10, wicketsPerInnings: 10 } })
            : createMatch({ id: mId, sport: 'football', sideA, sideB, rules: { durationMinutes: 90 } });
        newMatches.push({
          id: mId,
          tournamentId: tId,
          roundLabel: input.format === 'Knockout' ? `Round 1, Match ${i / 2 + 1}` : `Match ${i / 2 + 1}`,
          courtOrGround: input.sport === 'badminton' ? `Court ${i / 2 + 1}` : input.venue,
          scheduledTime: input.startDate || 'TBD',
          assignedUmpire: 'Assigned Scorer',
          engine,
        });
      }

      commitStore((prev) => ({
        ...prev,
        tournaments: [record, ...prev.tournaments],
        matches: [...newMatches, ...prev.matches],
        session: {
          ...prev.session,
          assignedMatchIds: [...newMatches.map((m) => m.id), ...prev.session.assignedMatchIds],
        },
      }));
      return record;
    },
    [commitStore, store.tournaments]
  );

  const registerTeam = useCallback(
    (input: Omit<RegistrationRecord, 'id' | 'status' | 'createdAt'>) => {
      const reg: RegistrationRecord = {
        ...input,
        id: `reg-${Date.now()}`,
        status: 'approved',
        createdAt: new Date().toISOString(),
      };
      commitStore((prev) => ({
        ...prev,
        registrations: [reg, ...prev.registrations],
      }));
      return reg;
    },
    [commitStore]
  );

  const startMatchById = useCallback(
    (matchId: string) => {
      mutateMatch(matchId, (m) => startMatch(m.engine, { id: nextEventId('start'), actorId: store.session.name }));
    },
    [mutateMatch, store.session.name]
  );

  const recordBadmintonRally = useCallback(
    (matchId: string, side: Side) => {
      mutateMatch(matchId, (m) => recordEvent(m.engine, { id: nextEventId('rally'), actorId: store.session.name, type: 'rally', side }));
    },
    [mutateMatch, store.session.name]
  );

  const recordCricketDelivery = useCallback(
    (matchId: string, input: { runs: number; extraType: CricketExtraType; extras?: number; wicketKind?: CricketWicketKind | null }) => {
      mutateMatch(matchId, (m) =>
        recordEvent(m.engine, {
          id: nextEventId('ball'),
          actorId: store.session.name,
          type: 'delivery',
          runs: input.runs,
          extraType: input.extraType,
          extras: input.extras ?? 0,
          wicketKind: input.wicketKind ?? null,
        })
      );
    },
    [mutateMatch, store.session.name]
  );

  const recordFootballGoal = useCallback(
    (matchId: string, type: 'goal' | 'own_goal', side: Side, minute?: number) => {
      mutateMatch(matchId, (m) =>
        recordEvent(m.engine, {
          id: nextEventId('goal'),
          actorId: store.session.name,
          type,
          side,
          minute: minute ?? 1,
        })
      );
    },
    [mutateMatch, store.session.name]
  );

  const undoMatchEvent = useCallback(
    (matchId: string) => {
      mutateMatch(matchId, (m) => undoLastEvent(m.engine, { id: nextEventId('undo'), actorId: store.session.name }));
    },
    [mutateMatch, store.session.name]
  );

  const finishMatchById = useCallback(
    (matchId: string, reason: FinishReason, winnerSide?: Side) => {
      mutateMatch(matchId, (m) => finishMatch(m.engine, { id: nextEventId('fin'), actorId: store.session.name, reason, winnerSide }));
    },
    [mutateMatch, store.session.name]
  );

  const resetDemoStore = useCallback(() => {
    const fresh = createInitialStore();
    commitStore(() => fresh);
  }, [commitStore]);

  return (
    <Do4YouContext.Provider
      value={{
        store,
        hydrated,
        lastError,
        clearError,
        setRole,
        createTournament,
        registerTeam,
        startMatchById,
        recordBadmintonRally,
        recordCricketDelivery,
        recordFootballGoal,
        undoMatchEvent,
        finishMatchById,
        resetDemoStore,
      }}
    >
      {children}
    </Do4YouContext.Provider>
  );
}

export function useDo4You() {
  const ctx = useContext(Do4YouContext);
  if (!ctx) throw new Error('useDo4You must be used inside Do4YouProvider');
  return ctx;
}
