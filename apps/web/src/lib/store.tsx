'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createMatch,
  finishMatch,
  recordEvent,
  startMatch,
  undoLastEvent,
} from '@do4you/scoring-engine';
import type {
  BadmintonRules,
  CricketExtraType,
  CricketRules,
  CricketWicketKind,
  FinishReason,
  FootballRules,
  MatchEvent,
  ScoringMatch,
  Side,
  Sport,
} from '@do4you/scoring-engine';
import type { User } from '@supabase/supabase-js';
import { getSupabaseBrowserClient, isSupabaseConfigured } from './supabase/browser';
import type {
  MatchRecord,
  PersistedStore,
  RegistrationRecord,
  TournamentRecord,
  UserRole,
} from './types';

const EMPTY_STORE: PersistedStore = {
  tournaments: [],
  matches: [],
  registrations: [],
  session: { role: 'visitor', userId: null, email: null, name: 'Visitor', assignedMatchIds: [] },
};

interface Do4YouContextValue {
  store: PersistedStore;
  hydrated: boolean;
  supabaseReady: boolean;
  lastError: string | null;
  clearError: () => void;
  signInWithGoogle: (next?: string) => Promise<void>;
  signOut: () => Promise<void>;
  createTournament: (input: Omit<TournamentRecord, 'id' | 'code' | 'status'> & { sideNames: string[] }) => Promise<TournamentRecord>;
  assignVolunteerByEmail: (matchId: string, email: string) => Promise<void>;
  registerTeam: (input: Omit<RegistrationRecord, 'id' | 'status' | 'createdAt'>) => Promise<RegistrationRecord>;
  startMatchById: (matchId: string) => Promise<void>;
  recordBadmintonRally: (matchId: string, side: Side) => Promise<void>;
  recordCricketDelivery: (matchId: string, input: { runs: number; extraType: CricketExtraType; extras?: number; wicketKind?: CricketWicketKind | null }) => Promise<void>;
  recordFootballGoal: (matchId: string, type: 'goal' | 'own_goal', side: Side, minute?: number) => Promise<void>;
  undoMatchEvent: (matchId: string) => Promise<void>;
  finishMatchById: (matchId: string, reason: FinishReason, winnerSide?: Side) => Promise<void>;
}

const Do4YouContext = createContext<Do4YouContextValue | null>(null);

type ProfileRow = { role: Exclude<UserRole, 'visitor'>; display_name: string; email: string };
type TournamentRow = {
  id: string; code: string; name: string; sport: Sport; tournament_format: TournamentRecord['format'];
  location: string; venue: string; start_date: string | null; end_date: string | null;
  registration_deadline: string | null; max_teams: number; team_size: number;
  status: TournamentRecord['status']; organizer_name: string;
};
type MatchRow = {
  id: string; tournament_id: string; sport: Sport; side_a: string; side_b: string;
  rules: ScoringMatch['rules']; round_label: string; court_or_ground: string; scheduled_at: string | null;
};
type EventRow = { match_id: string; revision: number; event_data: MatchEvent };
type RegistrationRow = {
  id: string; tournament_id: string; team_name: string; captain_name: string;
  players: string[]; status: RegistrationRecord['status']; created_at: string;
};

function valueOrTbd(value: string | null): string {
  return value || 'TBD';
}

function mapTournament(row: TournamentRow): TournamentRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    sport: row.sport,
    format: row.tournament_format,
    location: row.location,
    venue: row.venue,
    startDate: valueOrTbd(row.start_date),
    endDate: valueOrTbd(row.end_date),
    registrationDeadline: valueOrTbd(row.registration_deadline),
    maxTeams: row.max_teams,
    teamSize: row.team_size,
    status: row.status,
    organizerName: row.organizer_name,
  };
}

function mapRegistration(row: RegistrationRow): RegistrationRecord {
  return {
    id: row.id,
    tournamentId: row.tournament_id,
    teamName: row.team_name,
    captainName: row.captain_name,
    players: row.players || [],
    status: row.status,
    createdAt: row.created_at,
  };
}

function displayScheduledTime(value: string | null): string {
  if (!value) return 'TBD';
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? value : parsed.toLocaleString();
}

async function loadStore(client: NonNullable<ReturnType<typeof getSupabaseBrowserClient>>, user: User | null): Promise<PersistedStore> {
  const [tournamentResult, matchResult, registrationResult, eventResult] = await Promise.all([
    client.from('tournaments').select('*').order('created_at', { ascending: false }),
    client.from('matches').select('*').order('created_at', { ascending: true }),
    client.from('registrations').select('*').order('created_at', { ascending: false }),
    client.from('match_events').select('match_id,revision,event_data').order('revision', { ascending: true }),
  ]);
  for (const result of [tournamentResult, matchResult, registrationResult, eventResult]) {
    if (result.error) throw result.error;
  }

  let profile: ProfileRow | null = null;
  if (user) {
    const { data, error } = await client.from('profiles')
      .select('role,display_name,email').eq('id', user.id).maybeSingle();
    if (error) throw error;
    profile = data as ProfileRow | null;
  }
  const role: UserRole = user ? (profile?.role || 'player') : 'visitor';
  const matchRows = (matchResult.data || []) as MatchRow[];
  const eventRows = (eventResult.data || []) as EventRow[];
  const eventsByMatch = new Map<string, EventRow[]>();
  for (const row of eventRows) {
    const events = eventsByMatch.get(row.match_id) || [];
    events.push(row);
    eventsByMatch.set(row.match_id, events);
  }
  const matches: MatchRecord[] = matchRows.map((row) => {
    const ledger = eventsByMatch.get(row.id) || [];
    const matchInput = { id: row.id, sideA: row.side_a, sideB: row.side_b };
    const initial = row.sport === 'badminton'
      ? createMatch({ ...matchInput, sport: 'badminton', rules: row.rules as Partial<BadmintonRules> })
      : row.sport === 'cricket'
        ? createMatch({ ...matchInput, sport: 'cricket', rules: row.rules as Partial<CricketRules> })
        : createMatch({ ...matchInput, sport: 'football', rules: row.rules as Partial<FootballRules> });
    const engine: ScoringMatch = {
      ...initial,
      events: ledger.map((event) => event.event_data),
      revision: ledger.at(-1)?.revision || 0,
    };
    return {
      id: row.id,
      tournamentId: row.tournament_id,
      roundLabel: row.round_label,
      courtOrGround: row.court_or_ground,
      scheduledTime: displayScheduledTime(row.scheduled_at),
      assignedUmpire: 'Not assigned',
      engine,
    };
  });

  let assignedMatchIds: string[] = [];
  if (user && role === 'main_admin') {
    assignedMatchIds = matches.map((match) => match.id);
  } else if (user && role === 'volunteer_host') {
    const { data, error } = await client.from('match_assignments').select('match_id').eq('user_id', user.id);
    if (error) throw error;
    assignedMatchIds = (data || []).map((row: { match_id: string }) => row.match_id);
  }

  return {
    tournaments: ((tournamentResult.data || []) as TournamentRow[]).map(mapTournament),
    matches,
    registrations: ((registrationResult.data || []) as RegistrationRow[]).map(mapRegistration),
    session: {
      role,
      userId: user?.id || null,
      email: user?.email || profile?.email || null,
      name: profile?.display_name || user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || 'Visitor',
      assignedMatchIds,
    },
  };
}

function nextEventId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`}`;
}

export function Do4YouProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<PersistedStore>(EMPTY_STORE);
  const [hydrated, setHydrated] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const currentUser = useRef<User | null>(null);
  const reloadRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      setHydrated(true);
      return;
    }

    let active = true;
    let refreshVersion = 0;
    const refresh = async (user = currentUser.current) => {
      const thisRefresh = ++refreshVersion;
      try {
        const next = await loadStore(client, user);
        if (active && thisRefresh === refreshVersion) {
          setStore(next);
          setLastError(null);
        }
      } catch (error) {
        if (active && thisRefresh === refreshVersion) {
          setLastError(error instanceof Error ? error.message : 'Unable to load Supabase data.');
        }
      } finally {
        if (active) setHydrated(true);
      }
    };
    reloadRef.current = refresh;

    void client.auth.getSession().then(({ data, error }) => {
      if (error) setLastError(error.message);
      currentUser.current = data.session?.user || null;
      void refresh(currentUser.current);
    });
    const { data: authListener } = client.auth.onAuthStateChange((_event, session) => {
      currentUser.current = session?.user || null;
      void refresh(currentUser.current);
    });

    const channel = client.channel('do4you-public-data')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournaments' }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_events' }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_assignments' }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => void refresh())
      .subscribe();

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
      void client.removeChannel(channel);
      reloadRef.current = null;
    };
  }, []);

  const clearError = useCallback(() => setLastError(null), []);

  const signInWithGoogle = useCallback(async (next = '/') => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      setLastError('Supabase is not configured. Add the project URL and publishable key to apps/web/.env.local.');
      return;
    }
    const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/';
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
    const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) setLastError(error.message);
  }, []);

  const signOut = useCallback(async () => {
    const client = getSupabaseBrowserClient();
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) setLastError(error.message);
  }, []);

  const createTournament = useCallback(async (
    input: Omit<TournamentRecord, 'id' | 'code' | 'status'> & { sideNames: string[] },
  ): Promise<TournamentRecord> => {
    const client = getSupabaseBrowserClient();
    if (!client || !store.session.userId) throw new Error('Sign in as the Main Admin to create a tournament.');
    const participants = input.sideNames.map((name) => name.trim()).filter(Boolean);
    if (participants.length !== 2) throw new Error('Enter exactly two participants. Each tournament starts with one upcoming match.');
    const scheduledAt = input.startDate && !Number.isNaN(Date.parse(input.startDate))
      ? new Date(`${input.startDate}T09:00:00`).toISOString()
      : null;
    const { data, error } = await client.rpc('create_tournament_with_match', {
      p_name: input.name.trim(),
      p_sport: input.sport,
      p_format: input.format,
      p_location: input.location.trim(),
      p_venue: input.venue.trim(),
      p_start_date: input.startDate === 'TBD' ? null : input.startDate || null,
      p_end_date: input.endDate === 'TBD' ? null : input.endDate || null,
      p_registration_deadline: input.registrationDeadline === 'TBD' ? null : input.registrationDeadline || null,
      p_max_teams: input.maxTeams,
      p_team_size: input.teamSize,
      p_organizer_name: input.organizerName.trim(),
      p_side_a: participants[0],
      p_side_b: participants[1],
      p_scheduled_at: scheduledAt,
    });
    if (error) {
      setLastError(error.message);
      throw error;
    }
    const created = Array.isArray(data) ? data[0] : data;
    if (!created) throw new Error('Tournament was saved but its generated ID could not be read.');
    await reloadRef.current?.();
    const record: TournamentRecord = {
      id: created.new_tournament_id,
      code: created.new_tournament_code,
      name: input.name.trim(),
      sport: input.sport,
      format: input.format,
      location: input.location,
      venue: input.venue,
      startDate: input.startDate || 'TBD',
      endDate: input.endDate || 'TBD',
      registrationDeadline: input.registrationDeadline || 'TBD',
      maxTeams: input.maxTeams,
      teamSize: input.teamSize,
      status: 'open',
      organizerName: input.organizerName,
    };
    return record;
  }, [store.session.userId]);

  const assignVolunteerByEmail = useCallback(async (matchId: string, email: string) => {
    const client = getSupabaseBrowserClient();
    if (!client || !store.session.userId) throw new Error('Sign in as the Main Admin to assign a Volunteer Host.');
    const normalizedEmail = email.trim().toLowerCase();
    const { data: profile, error: profileError } = await client.from('profiles')
      .select('id,role').eq('email', normalizedEmail).maybeSingle();
    if (profileError) throw profileError;
    if (!profile || profile.role !== 'volunteer_host') {
      throw new Error('This Google account is not an approved Volunteer Host yet.');
    }
    const { error } = await client.from('match_assignments').insert({
      match_id: matchId,
      user_id: profile.id,
      assigned_by: store.session.userId,
    });
    if (error) throw error;
    await reloadRef.current?.();
  }, [store.session.userId]);

  const registerTeam = useCallback(async (
    input: Omit<RegistrationRecord, 'id' | 'status' | 'createdAt'>,
  ): Promise<RegistrationRecord> => {
    const client = getSupabaseBrowserClient();
    if (!client || !store.session.userId) throw new Error('Sign in with Google as a Player before registering.');
    if (store.session.role !== 'player') throw new Error('Tournament registrations are for Player accounts.');
    const { data, error } = await client.from('registrations').insert({
      tournament_id: input.tournamentId,
      user_id: store.session.userId,
      team_name: input.teamName,
      captain_name: input.captainName,
      players: input.players,
    }).select('*').single();
    if (error) {
      setLastError(error.message);
      throw error;
    }
    await reloadRef.current?.();
    return mapRegistration(data as RegistrationRow);
  }, [store.session.role, store.session.userId]);

  const appendMatchEvent = useCallback(async (matchId: string, update: (match: MatchRecord, actorId: string) => ScoringMatch) => {
    const client = getSupabaseBrowserClient();
    const actorId = store.session.userId;
    if (!client || !actorId) {
      setLastError('Sign in as the Main Admin or the assigned Volunteer Host to record match events.');
      return;
    }
    const match = store.matches.find((item) => item.id === matchId);
    if (!match) {
      setLastError('This match is no longer available. Refresh and try again.');
      return;
    }
    setLastError(null);
    try {
      const next = update(match, actorId);
      const event = next.events.at(-1);
      if (!event) throw new Error('The scoring engine did not create a match event.');
      const { error } = await client.from('match_events').insert({
        match_id: match.id,
        revision: next.revision,
        event_id: event.id,
        event_type: event.type,
        event_data: event,
        actor_id: actorId,
      });
      if (error) throw error;
      await reloadRef.current?.();
    } catch (error) {
      setLastError(error instanceof Error ? error.message : 'Unable to record match action.');
      await reloadRef.current?.();
    }
  }, [store.matches, store.session.userId]);

  const startMatchById = useCallback((matchId: string) => appendMatchEvent(matchId, (match, actorId) =>
    startMatch(match.engine, { id: nextEventId('start'), actorId, occurredAt: new Date().toISOString() })), [appendMatchEvent]);
  const recordBadmintonRally = useCallback((matchId: string, side: Side) => appendMatchEvent(matchId, (match, actorId) =>
    recordEvent(match.engine, { id: nextEventId('rally'), actorId, occurredAt: new Date().toISOString(), type: 'rally', side })), [appendMatchEvent]);
  const recordCricketDelivery = useCallback((matchId: string, input: { runs: number; extraType: CricketExtraType; extras?: number; wicketKind?: CricketWicketKind | null }) => appendMatchEvent(matchId, (match, actorId) =>
    recordEvent(match.engine, {
      id: nextEventId('ball'), actorId, occurredAt: new Date().toISOString(), type: 'delivery',
      runs: input.runs, extraType: input.extraType, extras: input.extras ?? 0, wicketKind: input.wicketKind ?? null,
    })), [appendMatchEvent]);
  const recordFootballGoal = useCallback((matchId: string, type: 'goal' | 'own_goal', side: Side, minute?: number) => appendMatchEvent(matchId, (match, actorId) =>
    recordEvent(match.engine, { id: nextEventId('goal'), actorId, occurredAt: new Date().toISOString(), type, side, minute: minute ?? 1 })), [appendMatchEvent]);
  const undoMatchEvent = useCallback((matchId: string) => appendMatchEvent(matchId, (match, actorId) =>
    undoLastEvent(match.engine, { id: nextEventId('undo'), actorId, occurredAt: new Date().toISOString() })), [appendMatchEvent]);
  const finishMatchById = useCallback((matchId: string, reason: FinishReason, winnerSide?: Side) => appendMatchEvent(matchId, (match, actorId) =>
    finishMatch(match.engine, { id: nextEventId('fin'), actorId, occurredAt: new Date().toISOString(), reason, winnerSide })), [appendMatchEvent]);

  return (
    <Do4YouContext.Provider value={{
      store,
      hydrated,
      supabaseReady: isSupabaseConfigured(),
      lastError,
      clearError,
      signInWithGoogle,
      signOut,
      createTournament,
      assignVolunteerByEmail,
      registerTeam,
      startMatchById,
      recordBadmintonRally,
      recordCricketDelivery,
      recordFootballGoal,
      undoMatchEvent,
      finishMatchById,
    }}>
      {children}
    </Do4YouContext.Provider>
  );
}

export function useDo4You() {
  const ctx = useContext(Do4YouContext);
  if (!ctx) throw new Error('useDo4You must be used inside Do4YouProvider');
  return ctx;
}
