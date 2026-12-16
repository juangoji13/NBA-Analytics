export type InjuryStatusLevel =
  | 'AVAILABLE'
  | 'PROBABLE'
  | 'QUESTIONABLE'
  | 'DOUBTFUL'
  | 'OUT'
  | 'UNKNOWN';

export interface TeamScoreSide {
  id: string;
  tricode: string;
  name: string;
  record: string | null;
  score: number | null;
  logoUrl: string | null;
  isWinner?: boolean;
}

export interface NbaGameSummary {
  gameId: string;
  status: 'scheduled' | 'live' | 'final';
  startTimeIso: string;
  clockDetail: string | null;
  venue: string | null;
  broadcast: string | null;
  homeTeam: TeamScoreSide;
  awayTeam: TeamScoreSide;
}

export interface FeaturedPlayerCardData {
  playerId: string;
  fullName: string;
  teamTricode: string;
  position: string | null;
  headshotUrl: string | null;
  statLabel: string;
  statValue: number;
  gameLabel: string;
  injuryStatus: InjuryStatusLevel;
}

export interface DashboardPayload {
  dateIso: string;
  scheduledGames: NbaGameSummary[];
  recentResults: NbaGameSummary[];
  upcomingGames: NbaGameSummary[];
  featuredPlayers: FeaturedPlayerCardData[];
}

export interface PlayerBio {
  playerId: string;
  nbaId: string | null;
  fullName: string;
  jerseyNumber: string | null;
  position: string | null;
  teamId: string | null;
  teamTricode: string | null;
  teamName: string | null;
  teamLogoUrl: string | null;
  headshotUrl: string | null;
  age: number | null;
  birthDate: string | null;
  height: string | null;
  weight: string | null;
  experience: string | null;
  college: string | null;
  draftInfo: string | null;
  injuryStatus: InjuryStatusLevel;
  injuryReason: string | null;
  injuryUpdatedAt: string | null;
}

export interface PlayerStatLine {
  season: string;
  teamTricode: string | null;
  gp: number | null;
  min: number | null;
  pts: number | null;
  reb: number | null;
  oreb: number | null;
  dreb: number | null;
  ast: number | null;
  tpm: number | null;
  stl: number | null;
  blk: number | null;
  tov: number | null;
  pf: number | null;
  fgPct: number | null;
  tpPct: number | null;
  ftPct: number | null;
}

export interface PlayerAdvancedStats {
  tsPct: number | null;
  efgPct: number | null;
  usgPct: number | null;
  per: number | null;
  ortg: number | null;
  drtg: number | null;
  netRtg: number | null;
  astToRatio: number | null;
  plusMinus: number | null;
}

export interface PlayerGameLogEntry {
  gameId: string;
  dateIso: string;
  season: string;
  opponentTricode: string;
  opponentName: string;
  isHome: boolean;
  result: 'W' | 'L' | null;
  scoreLabel: string | null;
  didNotPlay: boolean;
  isStarter: boolean | null;
  min: number | null;
  pts: number | null;
  reb: number | null;
  oreb?: number | null;
  dreb?: number | null;
  ast: number | null;
  tpm: number | null;
  stl: number | null;
  blk: number | null;
  tov: number | null;
  pf?: number | null;
  fgm: number | null;
  fga: number | null;
  tpmAtt: number | null;
  ftm: number | null;
  fta: number | null;
  plusMinus: number | null;
}

export interface PlayerProfilePayload {
  bio: PlayerBio;
  currentSeason: PlayerStatLine | null;
  advancedStats: PlayerAdvancedStats | null;
  seasonHistory: PlayerStatLine[];
  gameLogs: PlayerGameLogEntry[];
  availableSeasons: string[];
}

export interface SearchResultItem {
  kind: 'player' | 'team' | 'game';
  id: string;
  label: string;
  sublabel: string;
  href: string;
}

export interface GameTeamBoxStat {
  label: string;
  homeValue: string;
  awayValue: string;
}

export interface GamePlayerBoxRow {
  playerId: string;
  name: string;
  position: string | null;
  starter: boolean;
  didNotPlay: boolean;
  dnpReason: string | null;
  min: string | null;
  pts: string | null;
  reb: string | null;
  ast: string | null;
  fg: string | null;
  tp: string | null;
  ft: string | null;
  stl: string | null;
  blk: string | null;
  tov: string | null;
  plusMinus: string | null;
}

export interface GameInjuryEntry {
  playerId: string | null;
  playerName: string;
  teamTricode: string;
  status: InjuryStatusLevel;
  reason: string | null;
  updatedAt: string | null;
}

export interface GameRecentFormItem {
  dateIso: string;
  opponentTricode: string;
  isHome: boolean;
  score: string;
  result: 'W' | 'L' | null;
}

export interface GameDetailPayload {
  summary: NbaGameSummary;
  quarterScores: {
    headers: string[];
    away: number[];
    home: number[];
  } | null;
  teamStats: GameTeamBoxStat[];
  awayPlayers: GamePlayerBoxRow[];
  homePlayers: GamePlayerBoxRow[];
  injuries: GameInjuryEntry[];
  awayRecentGames: GameRecentFormItem[];
  homeRecentGames: GameRecentFormItem[];
}

export interface TeamRosterPlayer {
  playerId: string;
  fullName: string;
  jerseyNumber: string | null;
  position: string | null;
  headshotUrl: string | null;
  age: number | null;
  height: string | null;
  weight: string | null;
  experience: string | null;
  injuryStatus: InjuryStatusLevel;
  injuryReason: string | null;
  lastGameMin?: number | null;
  isStarter?: boolean | null;
}

export interface TeamScheduleGame {
  gameId: string;
  dateIso: string;
  opponentTricode: string;
  opponentName: string;
  isHome: boolean;
  status: 'scheduled' | 'live' | 'final';
  teamScore: number | null;
  oppScore: number | null;
  result: 'W' | 'L' | null;
}

export interface TeamDetailPayload {
  nbaId: string;
  espnId: string;
  tricode: string;
  fullName: string;
  conference: 'East' | 'West';
  division: string;
  logoUrl: string | null;
  recordSummary: string | null;
  standingSummary: string | null;
  ppg: number | null;
  oppPpg: number | null;
  sampleSizeGames: number;
  roster: TeamRosterPlayer[];
  recentGames: TeamScheduleGame[];
  upcomingGames: TeamScheduleGame[];
}
