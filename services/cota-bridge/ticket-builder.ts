import type { AnalysisStatKey } from '@/lib/nba/stats-engine';

export type TicketMarketKey =
  | Extract<AnalysisStatKey, 'pts' | 'reb' | 'ast' | 'tpm' | 'stl' | 'blk' | 'tov' | 'pra'>
  | 'pr'
  | 'pa'
  | 'ra'
  | 'moneyline'
  | 'spread'
  | 'total'
  | 'team_total';

export const TICKET_MARKET_LABELS: Record<TicketMarketKey, string> = {
  pts: 'Puntos (PTS)',
  reb: 'Rebotes (REB)',
  ast: 'Asistencias (AST)',
  tpm: 'Triples (3PM)',
  pra: 'P+R+A',
  pr: 'Puntos + Rebotes (PR)',
  pa: 'Puntos + Asistencias (PA)',
  ra: 'Rebotes + Asistencias (RA)',
  stl: 'Robos (STL)',
  blk: 'Tapones (BLK)',
  tov: 'Pérdidas (TOV)',
  moneyline: 'Ganador (Moneyline)',
  spread: 'Hándicap (Spread)',
  total: 'Total del partido',
  team_total: 'Total de equipo',
};

export interface TicketSelectionInput {
  gameId: string;
  matchName: string;
  playerId: string;
  playerName: string;
  teamTricode: string;
  marketKey: TicketMarketKey;
  operator: '>=' | '<=' | '=';
  line: number;
  odds: number;
  oddsSource: 'manual' | 'odds_provider';
  oddsTimestamp?: string;
}

export interface CotaDraftLegPayload {
  sport: 'nba';
  league: 'NBA';
  match_external_id: string;
  match_name: string;
  player_name: string;
  market_type: string;
  operator: '>=' | '<=' | '=';
  target_value: number;
  leg_odds: number;
  selection_label: string;
  player_id: string;
  team_id: string;
  odds_source: string;
  odds_timestamp: string;
}

export interface CotaDraftRpcPayload {
  p_external_reference: string;
  p_bookmaker_name: string | null;
  p_total_odds: number;
  p_legs: CotaDraftLegPayload[];
  p_groups: [];
  p_snapshot: {
    analysis_reference: string;
    prediction_model_version: string;
    legs_count: number;
    generated_at: string;
  };
}

const MARKET_TO_COTA_MAP: Record<TicketMarketKey, string> = {
  pts: 'Puntos',
  reb: 'Rebotes',
  ast: 'Asistencias',
  tpm: 'Triples',
  pra: 'P+R+A',
  pr: 'Puntos + Rebotes',
  pa: 'Puntos + Asistencias',
  ra: 'Rebotes + Asistencias',
  stl: 'Robos',
  blk: 'Tapones',
  tov: 'Pérdidas',
  moneyline: 'Ganador',
  spread: 'Hándicap',
  total: 'Total Puntos',
  team_total: 'Total Equipo',
};

export function mapNbaMarketToCota(key: TicketMarketKey): string {
  return MARKET_TO_COTA_MAP[key] ?? 'Puntos';
}

export function generateDeterministicReference(
  userScope: string,
  legs: TicketSelectionInput[]
): string {
  const canonical = legs
    .map(
      (l) =>
        `${l.gameId}:${l.playerId}:${l.marketKey}:${l.operator}:${l.line.toFixed(1)}`
    )
    .sort()
    .join('|');
  let hash = 0x811c9dc5;
  const input = `${userScope}|${canonical}`;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  return `nba-an:${hex}:${legs.length}`;
}

export function buildCotaDraftPayload(
  userScope: string,
  legs: TicketSelectionInput[],
  bookmakerName: string | null
): CotaDraftRpcPayload {
  const nowIso = new Date().toISOString();
  const totalOdds = Number(
    legs.reduce((acc, l) => acc * Math.max(1, l.odds), 1).toFixed(4)
  );
  const externalRef = generateDeterministicReference(userScope, legs);

  return {
    p_external_reference: externalRef,
    p_bookmaker_name: bookmakerName,
    p_total_odds: totalOdds,
    p_legs: legs.map((l) => {
      const marketType = mapNbaMarketToCota(l.marketKey);
      return {
        sport: 'nba',
        league: 'NBA',
        match_external_id: l.gameId,
        match_name: l.matchName,
        player_name: l.playerName,
        market_type: marketType,
        operator: l.operator,
        target_value: l.line,
        leg_odds: Math.max(1, l.odds),
        selection_label: `${l.playerName} ${l.operator} ${l.line} ${marketType}`,
        player_id: l.playerId,
        team_id: l.teamTricode,
        odds_source: l.oddsSource,
        odds_timestamp: l.oddsTimestamp ?? nowIso,
      };
    }),
    p_groups: [],
    p_snapshot: {
      analysis_reference: externalRef,
      prediction_model_version: 'nba-analytics-v1.0',
      legs_count: legs.length,
      generated_at: nowIso,
    },
  };
}
