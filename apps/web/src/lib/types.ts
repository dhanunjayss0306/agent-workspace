import type {
  ScoringMatch,
  Sport,
  Side,
} from '@do4you/scoring-engine';

export type UserRole = 'visitor' | 'main_admin' | 'volunteer_host' | 'player';

export type TournamentFormat = 'Knockout' | 'Round Robin' | 'League' | 'Group + Knockout';

export interface TournamentRecord {
  id: string;
  code: string;
  name: string;
  sport: Sport;
  format: TournamentFormat;
  location: string;
  venue: string;
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  maxTeams: number;
  teamSize: number;
  status: 'open' | 'live' | 'completed';
  organizerName: string;
}

export interface MatchRecord {
  id: string;
  tournamentId: string;
  roundLabel: string;
  courtOrGround: string;
  scheduledTime: string;
  assignedUmpire: string;
  engine: ScoringMatch;
}

export interface RegistrationRecord {
  id: string;
  tournamentId: string;
  teamName: string;
  captainName: string;
  players: string[];
  status: 'approved' | 'pending';
  createdAt: string;
}

export interface SessionState {
  role: UserRole;
  userId: string | null;
  email: string | null;
  name: string;
  assignedMatchIds: string[];
}

export interface PersistedStore {
  tournaments: TournamentRecord[];
  matches: MatchRecord[];
  registrations: RegistrationRecord[];
  session: SessionState;
}

export type BroadcastTheme = 'broadcast' | 'minimal' | 'dark-stadium';

export interface DerivedStandingsRow {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  diff: number;
  points: number;
  form: ('W' | 'D' | 'L')[];
}

export type { ScoringMatch, Sport, Side };
