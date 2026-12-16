export type DataSourceId =
  | 'espn_nba_api'
  | 'nba_cdn_official'
  | 'nba_injury_report'
  | 'odds_provider'
  | 'cota_bridge_readonly'
  | 'internal_stat_engine';

export type StatPeriod =
  | 'season_avg'
  | 'last_5'
  | 'last_10'
  | 'last_15'
  | 'last_20'
  | 'single_game'
  | 'live_in_game'
  | 'career'
  | 'pre_game_snapshot';

export interface DataProvenance {
  source: DataSourceId;
  season: string;
  gameDate: string | null;
  fetchedAt: string;
  playerId: string | null;
  teamId: string | null;
  statPeriod: StatPeriod;
  isEstimate: boolean;
  modelVersion: string | null;
  sampleSize: number | null;
}

export type UnavailableStatus =
  | 'Datos no disponibles'
  | 'Pendiente de conexión'
  | 'No fue posible obtener los datos';

export type DataResult<T> =
  | {
      status: 'available';
      data: T;
      provenance: DataProvenance;
    }
  | {
      status: 'unavailable';
      label: UnavailableStatus;
      reason: string;
      expectedSource: DataSourceId;
      checkedAt: string;
    };

export interface DataSourceMeta {
  provider: string;
  lastUpdatedIso: string;
  latencyMs?: number;
  isLive?: boolean;
  isStale?: boolean;
  connected?: boolean;
}
