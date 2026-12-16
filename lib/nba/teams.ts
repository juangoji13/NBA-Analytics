export type NbaConference = 'East' | 'West';
export type NbaDivision =
  | 'Atlantic'
  | 'Central'
  | 'Southeast'
  | 'Northwest'
  | 'Pacific'
  | 'Southwest';

export interface NbaTeamOfficial {
  nbaId: string;
  tricode: string;
  fullName: string;
  city: string;
  nickname: string;
  conference: NbaConference;
  division: NbaDivision;
  espnId: string;
}

export const NBA_TEAMS: readonly NbaTeamOfficial[] = [
  { nbaId: '1610612737', tricode: 'ATL', fullName: 'Atlanta Hawks', city: 'Atlanta', nickname: 'Hawks', conference: 'East', division: 'Southeast', espnId: '1' },
  { nbaId: '1610612738', tricode: 'BOS', fullName: 'Boston Celtics', city: 'Boston', nickname: 'Celtics', conference: 'East', division: 'Atlantic', espnId: '2' },
  { nbaId: '1610612751', tricode: 'BKN', fullName: 'Brooklyn Nets', city: 'Brooklyn', nickname: 'Nets', conference: 'East', division: 'Atlantic', espnId: '17' },
  { nbaId: '1610612766', tricode: 'CHA', fullName: 'Charlotte Hornets', city: 'Charlotte', nickname: 'Hornets', conference: 'East', division: 'Southeast', espnId: '30' },
  { nbaId: '1610612741', tricode: 'CHI', fullName: 'Chicago Bulls', city: 'Chicago', nickname: 'Bulls', conference: 'East', division: 'Central', espnId: '4' },
  { nbaId: '1610612739', tricode: 'CLE', fullName: 'Cleveland Cavaliers', city: 'Cleveland', nickname: 'Cavaliers', conference: 'East', division: 'Central', espnId: '5' },
  { nbaId: '1610612742', tricode: 'DAL', fullName: 'Dallas Mavericks', city: 'Dallas', nickname: 'Mavericks', conference: 'West', division: 'Southwest', espnId: '6' },
  { nbaId: '1610612743', tricode: 'DEN', fullName: 'Denver Nuggets', city: 'Denver', nickname: 'Nuggets', conference: 'West', division: 'Northwest', espnId: '7' },
  { nbaId: '1610612765', tricode: 'DET', fullName: 'Detroit Pistons', city: 'Detroit', nickname: 'Pistons', conference: 'East', division: 'Central', espnId: '8' },
  { nbaId: '1610612744', tricode: 'GSW', fullName: 'Golden State Warriors', city: 'Golden State', nickname: 'Warriors', conference: 'West', division: 'Pacific', espnId: '9' },
  { nbaId: '1610612745', tricode: 'HOU', fullName: 'Houston Rockets', city: 'Houston', nickname: 'Rockets', conference: 'West', division: 'Southwest', espnId: '10' },
  { nbaId: '1610612754', tricode: 'IND', fullName: 'Indiana Pacers', city: 'Indiana', nickname: 'Pacers', conference: 'East', division: 'Central', espnId: '11' },
  { nbaId: '1610612746', tricode: 'LAC', fullName: 'LA Clippers', city: 'Los Angeles', nickname: 'Clippers', conference: 'West', division: 'Pacific', espnId: '12' },
  { nbaId: '1610612747', tricode: 'LAL', fullName: 'Los Angeles Lakers', city: 'Los Angeles', nickname: 'Lakers', conference: 'West', division: 'Pacific', espnId: '13' },
  { nbaId: '1610612763', tricode: 'MEM', fullName: 'Memphis Grizzlies', city: 'Memphis', nickname: 'Grizzlies', conference: 'West', division: 'Southwest', espnId: '29' },
  { nbaId: '1610612748', tricode: 'MIA', fullName: 'Miami Heat', city: 'Miami', nickname: 'Heat', conference: 'East', division: 'Southeast', espnId: '14' },
  { nbaId: '1610612749', tricode: 'MIL', fullName: 'Milwaukee Bucks', city: 'Milwaukee', nickname: 'Bucks', conference: 'East', division: 'Central', espnId: '15' },
  { nbaId: '1610612750', tricode: 'MIN', fullName: 'Minnesota Timberwolves', city: 'Minnesota', nickname: 'Timberwolves', conference: 'West', division: 'Northwest', espnId: '16' },
  { nbaId: '1610612740', tricode: 'NOP', fullName: 'New Orleans Pelicans', city: 'New Orleans', nickname: 'Pelicans', conference: 'West', division: 'Southwest', espnId: '3' },
  { nbaId: '1610612752', tricode: 'NYK', fullName: 'New York Knicks', city: 'New York', nickname: 'Knicks', conference: 'East', division: 'Atlantic', espnId: '18' },
  { nbaId: '1610612760', tricode: 'OKC', fullName: 'Oklahoma City Thunder', city: 'Oklahoma City', nickname: 'Thunder', conference: 'West', division: 'Northwest', espnId: '25' },
  { nbaId: '1610612753', tricode: 'ORL', fullName: 'Orlando Magic', city: 'Orlando', nickname: 'Magic', conference: 'East', division: 'Southeast', espnId: '19' },
  { nbaId: '1610612755', tricode: 'PHI', fullName: 'Philadelphia 76ers', city: 'Philadelphia', nickname: '76ers', conference: 'East', division: 'Atlantic', espnId: '20' },
  { nbaId: '1610612756', tricode: 'PHX', fullName: 'Phoenix Suns', city: 'Phoenix', nickname: 'Suns', conference: 'West', division: 'Pacific', espnId: '21' },
  { nbaId: '1610612757', tricode: 'POR', fullName: 'Portland Trail Blazers', city: 'Portland', nickname: 'Trail Blazers', conference: 'West', division: 'Northwest', espnId: '22' },
  { nbaId: '1610612758', tricode: 'SAC', fullName: 'Sacramento Kings', city: 'Sacramento', nickname: 'Kings', conference: 'West', division: 'Pacific', espnId: '23' },
  { nbaId: '1610612759', tricode: 'SAS', fullName: 'San Antonio Spurs', city: 'San Antonio', nickname: 'Spurs', conference: 'West', division: 'Southwest', espnId: '24' },
  { nbaId: '1610612761', tricode: 'TOR', fullName: 'Toronto Raptors', city: 'Toronto', nickname: 'Raptors', conference: 'East', division: 'Atlantic', espnId: '28' },
  { nbaId: '1610612762', tricode: 'UTA', fullName: 'Utah Jazz', city: 'Utah', nickname: 'Jazz', conference: 'West', division: 'Northwest', espnId: '26' },
  { nbaId: '1610612764', tricode: 'WAS', fullName: 'Washington Wizards', city: 'Washington', nickname: 'Wizards', conference: 'East', division: 'Southeast', espnId: '27' },
] as const;

export function findTeamByTricode(tricode: string | null | undefined): NbaTeamOfficial | undefined {
  if (!tricode) return undefined;
  const upper = tricode.trim().toUpperCase();
  const normalized = upper === 'GS' ? 'GSW' : upper === 'NO' ? 'NOP' : upper === 'NY' ? 'NYK' : upper === 'SA' ? 'SAS' : upper === 'UTAH' ? 'UTA' : upper === 'WSH' ? 'WAS' : upper;
  return NBA_TEAMS.find((t) => t.tricode === normalized);
}

export function getOfficialTeamLogoUrl(nbaId: string | null | undefined): string | null {
  if (!nbaId) return null;
  return `https://cdn.nba.com/logos/nba/${nbaId}/primary/L/logo.svg`;
}
