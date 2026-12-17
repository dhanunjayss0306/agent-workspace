import {
  createMatch,
  startMatch,
  recordEvent,
} from '@do4you/scoring-engine';
import type { PersistedStore, ScoringMatch } from './types';

function seedCricketMatch(): ScoringMatch {
  let m = createMatch({
    id: 'm-cri-1',
    sport: 'cricket',
    sideA: 'AU Warriors',
    sideB: 'Beach Road Blasters',
    rules: { oversPerInnings: 10, wicketsPerInnings: 10 },
  });
  m = startMatch(m, { id: 'e-cr-start', actorId: 'umpire-1', occurredAt: '2026-12-17T09:00:00Z' });
  const deliveries: Array<{ runs: number; extraType: 'none' | 'wide' | 'no_ball' | 'bye' | 'leg_bye'; wicketKind?: 'caught' | 'bowled' | null }> = [
    { runs: 4, extraType: 'none' },
    { runs: 1, extraType: 'none' },
    { runs: 6, extraType: 'none' },
    { runs: 0, extraType: 'none' },
    { runs: 2, extraType: 'none' },
    { runs: 1, extraType: 'none' },
    { runs: 4, extraType: 'none' },
    { runs: 0, extraType: 'none', wicketKind: 'caught' },
    { runs: 6, extraType: 'none' },
    { runs: 0, extraType: 'wide' },
    { runs: 2, extraType: 'none' },
    { runs: 4, extraType: 'none' },
    { runs: 1, extraType: 'none' },
  ];
  deliveries.forEach((d, idx) => {
    m = recordEvent(m, {
      id: `e-cr-${idx + 1}`,
      actorId: 'umpire-1',
      occurredAt: `2026-12-17T09:0${Math.min(idx + 1, 9)}:00Z`,
      type: 'delivery',
      runs: d.runs,
      extraType: d.extraType,
      wicketKind: d.wicketKind ?? null,
    });
  });
  return m;
}

function seedBadmintonMatch(): ScoringMatch {
  let m = createMatch({
    id: 'm-bdm-1',
    sport: 'badminton',
    sideA: 'Arjun Varma',
    sideB: 'Rohit Kumar',
    rules: { bestOf: 3, pointsToWin: 21, winBy: 2, maxPoints: 30, initialServer: 'A' },
  });
  m = startMatch(m, { id: 'e-bd-start', actorId: 'umpire-2', occurredAt: '2026-12-17T10:00:00Z' });
  // Set 1: A wins 21-18
  for (let i = 0; i < 18; i++) {
    m = recordEvent(m, { id: `e-bd-s1-a${i}`, type: 'rally', side: 'A', actorId: 'umpire-2' });
    m = recordEvent(m, { id: `e-bd-s1-b${i}`, type: 'rally', side: 'B', actorId: 'umpire-2' });
  }
  for (let i = 0; i < 3; i++) {
    m = recordEvent(m, { id: `e-bd-s1-end${i}`, type: 'rally', side: 'A', actorId: 'umpire-2' });
  }
  // Set 2 in progress: 11-9
  for (let i = 0; i < 9; i++) {
    m = recordEvent(m, { id: `e-bd-s2-a${i}`, type: 'rally', side: 'A', actorId: 'umpire-2' });
    m = recordEvent(m, { id: `e-bd-s2-b${i}`, type: 'rally', side: 'B', actorId: 'umpire-2' });
  }
  m = recordEvent(m, { id: 'e-bd-s2-a9', type: 'rally', side: 'A', actorId: 'umpire-2' });
  m = recordEvent(m, { id: 'e-bd-s2-a10', type: 'rally', side: 'A', actorId: 'umpire-2' });
  return m;
}

function seedFootballMatch(): ScoringMatch {
  let m = createMatch({
    id: 'm-ftb-1',
    sport: 'football',
    sideA: 'AU United',
    sideB: 'Vizag City FC',
    rules: { durationMinutes: 90 },
  });
  m = startMatch(m, { id: 'e-fb-start', actorId: 'umpire-3', occurredAt: '2026-12-17T11:00:00Z' });
  m = recordEvent(m, { id: 'e-fb-1', type: 'goal', side: 'A', minute: 18, actorId: 'umpire-3' });
  m = recordEvent(m, { id: 'e-fb-2', type: 'goal', side: 'B', minute: 44, actorId: 'umpire-3' });
  m = recordEvent(m, { id: 'e-fb-3', type: 'goal', side: 'A', minute: 61, actorId: 'umpire-3' });
  return m;
}

function seedUpcomingFootballMatch(): ScoringMatch {
  return createMatch({
    id: 'm-ftb-2',
    sport: 'football',
    sideA: 'Waltair FC',
    sideB: 'Rushikonda Rovers',
    rules: { durationMinutes: 90 },
  });
}

function seedUpcomingBadmintonMatch(): ScoringMatch {
  return createMatch({
    id: 'm-bdm-2',
    sport: 'badminton',
    sideA: 'Sai Teja / Karthik N.',
    sideB: 'Imran S. / Vikram R.',
    rules: { bestOf: 3, pointsToWin: 21, winBy: 2, maxPoints: 30, initialServer: 'A' },
  });
}

export function createInitialStore(): PersistedStore {
  return {
    tournaments: [
      {
        id: 't-bdm-2026',
        code: 'AU26-BDM-01',
        name: 'AU Open Badminton 2026 (Demo)',
        sport: 'badminton',
        format: 'Knockout',
        location: 'Visakhapatnam, India',
        venue: 'Andhra University Indoor Stadium',
        startDate: '2026-12-18',
        endDate: '2026-12-20',
        registrationDeadline: '2026-12-17',
        maxTeams: 16,
        teamSize: 2,
        status: 'live',
        organizerName: 'AU Sports Council',
        isDemo: true,
      },
      {
        id: 't-cri-2026',
        code: 'AU26-CRI-01',
        name: 'Vizag T10 Cup 2026 (Demo)',
        sport: 'cricket',
        format: 'Group + Knockout',
        location: 'Visakhapatnam, India',
        venue: 'Andhra University Cricket Ground',
        startDate: '2026-12-17',
        endDate: '2026-12-22',
        registrationDeadline: '2026-12-16',
        maxTeams: 8,
        teamSize: 11,
        status: 'live',
        organizerName: 'Vizag District Cricket',
        isDemo: true,
      },
      {
        id: 't-ftb-2026',
        code: 'AU26-FTB-01',
        name: 'Vizag Super League 2026 (Demo)',
        sport: 'football',
        format: 'League',
        location: 'Visakhapatnam, India',
        venue: 'AU Football Arena',
        startDate: '2026-12-17',
        endDate: '2026-12-24',
        registrationDeadline: '2026-12-16',
        maxTeams: 8,
        teamSize: 11,
        status: 'open',
        organizerName: 'Visakhapatnam FA',
        isDemo: true,
      },
    ],
    matches: [
      {
        id: 'm-cri-1',
        tournamentId: 't-cri-2026',
        roundLabel: 'Group A, Match 1',
        courtOrGround: 'Pitch 1, AU Ground',
        scheduledTime: '17 Dec, 09:00',
        assignedUmpire: 'Umpire Ravi',
        isDemo: true,
        engine: seedCricketMatch(),
      },
      {
        id: 'm-bdm-1',
        tournamentId: 't-bdm-2026',
        roundLabel: 'Semi-final 1 (Singles)',
        courtOrGround: 'Court 1',
        scheduledTime: '17 Dec, 10:00',
        assignedUmpire: 'Umpire Priya',
        isDemo: true,
        engine: seedBadmintonMatch(),
      },
      {
        id: 'm-bdm-2',
        tournamentId: 't-bdm-2026',
        roundLabel: 'Semi-final 2 (Doubles)',
        courtOrGround: 'Court 2',
        scheduledTime: '17 Dec, 16:30',
        assignedUmpire: 'Umpire Priya',
        isDemo: true,
        engine: seedUpcomingBadmintonMatch(),
      },
      {
        id: 'm-ftb-1',
        tournamentId: 't-ftb-2026',
        roundLabel: 'Matchday 3',
        courtOrGround: 'AU Main Turf',
        scheduledTime: '17 Dec, 11:00',
        assignedUmpire: 'Umpire Kiran',
        isDemo: true,
        engine: seedFootballMatch(),
      },
      {
        id: 'm-ftb-2',
        tournamentId: 't-ftb-2026',
        roundLabel: 'Matchday 3',
        courtOrGround: 'AU Main Turf',
        scheduledTime: '17 Dec, 18:00',
        assignedUmpire: 'Umpire Kiran',
        isDemo: true,
        engine: seedUpcomingFootballMatch(),
      },
    ],
    registrations: [
      {
        id: 'reg-1',
        tournamentId: 't-ftb-2026',
        teamName: 'AU United',
        captainName: 'Karthik N.',
        players: ['Karthik N.', 'Arjun Varma', 'Sai Teja', 'Rohit K.', 'Imran S.'],
        status: 'approved',
        createdAt: '2026-12-16T08:30:00Z',
      },
      {
        id: 'reg-2',
        tournamentId: 't-cri-2026',
        teamName: 'AU Warriors',
        captainName: 'Nikhil Reddy',
        players: ['Nikhil Reddy', 'Surya Prakash', 'Deepak Yadav', 'Rohit Kumar'],
        status: 'approved',
        createdAt: '2026-12-16T09:15:00Z',
      },
    ],
    session: {
      role: 'spectator',
      name: 'Guest Viewer',
      assignedMatchIds: ['m-cri-1', 'm-bdm-1', 'm-bdm-2', 'm-ftb-1', 'm-ftb-2'],
    },
  };
}
