import type { PlayerGameLogEntry } from '@/types/nba';

export type AnalysisStatKey = 'pts' | 'reb' | 'ast' | 'tpm' | 'stl' | 'blk' | 'tov' | 'min' | 'pra';

export const ANALYSIS_STAT_META: Record<AnalysisStatKey, { label: string; short: string; unit: string }> = {
  pts: { label: 'Puntos', short: 'PTS', unit: 'puntos' },
  reb: { label: 'Rebotes', short: 'REB', unit: 'rebotes' },
  ast: { label: 'Asistencias', short: 'AST', unit: 'asistencias' },
  tpm: { label: 'Triples anotados', short: '3PM', unit: 'triples' },
  stl: { label: 'Robos', short: 'STL', unit: 'robos' },
  blk: { label: 'Tapones', short: 'BLK', unit: 'tapones' },
  tov: { label: 'Pérdidas', short: 'TOV', unit: 'pérdidas' },
  min: { label: 'Minutos', short: 'MIN', unit: 'minutos' },
  pra: { label: 'Puntos + Rebotes + Asistencias', short: 'P+R+A', unit: 'P+R+A' },
};

export interface PlayerAnalysisFilters {
  stat: AnalysisStatKey;
  window: '5' | '10' | '15' | '20' | 'all';
  season: string;
  venue: 'all' | 'home' | 'away';
  opponent: string;
  referenceLine: number | null;
}

export function extractStatValue(entry: PlayerGameLogEntry, stat: AnalysisStatKey): number | null {
  if (entry.didNotPlay) return null;
  if (stat === 'pra') {
    if (entry.pts === null || entry.reb === null || entry.ast === null) return null;
    return entry.pts + entry.reb + entry.ast;
  }
  return entry[stat];
}

export function filterPlayerGameLogs(
  logs: PlayerGameLogEntry[],
  filters: PlayerAnalysisFilters
): PlayerGameLogEntry[] {
  const filtered = logs.filter((log) => {
    if (filters.season !== 'all' && log.season !== filters.season) return false;
    if (filters.venue === 'home' && !log.isHome) return false;
    if (filters.venue === 'away' && log.isHome) return false;
    if (filters.opponent !== 'all' && log.opponentTricode !== filters.opponent) return false;
    return true;
  });

  if (filters.window === 'all') return filtered;
  const limit = Number(filters.window);
  return filtered.slice(0, limit);
}

export interface ComputedPlayerAnalysis {
  totalGamesInFilter: number;
  playedGames: number;
  dnpGames: number;
  values: number[];
  mean: number | null;
  median: number | null;
  stdDev: number | null;
  minVal: number | null;
  maxVal: number | null;
  cvPct: number | null;
  overCount: number;
  underCount: number;
  hitRatePct: number | null;
  avgMinutes: number | null;
  series: Array<{
    gameId: string;
    dateLabel: string;
    matchupLabel: string;
    value: number;
    min: number | null;
    isOver: boolean | null;
    isStarter: boolean | null;
  }>;
  histogram: Array<{
    range: string;
    count: number;
    containsLine: boolean;
  }>;
  opponentSummary: {
    opponent: string;
    games: number;
    opponentAvg: number | null;
    overallAvg: number | null;
    recentGames: Array<{
      dateIso: string;
      isHome: boolean;
      min: number | null;
      value: number;
    }>;
  } | null;
}

export function computePlayerAnalysis(
  allLogs: PlayerGameLogEntry[],
  filters: PlayerAnalysisFilters
): ComputedPlayerAnalysis {
  const scopedLogs = filterPlayerGameLogs(allLogs, filters);
  const dnpGames = scopedLogs.filter((l) => l.didNotPlay).length;
  const playedLogs = scopedLogs.filter((l) => !l.didNotPlay);

  const validPairs = playedLogs
    .map((log) => ({ log, val: extractStatValue(log, filters.stat) }))
    .filter((p): p is { log: PlayerGameLogEntry; val: number } => p.val !== null);

  const values = validPairs.map((p) => p.val);
  const n = values.length;

  const mean = n > 0 ? Number((values.reduce((a, b) => a + b, 0) / n).toFixed(2)) : null;

  let median: number | null = null;
  if (n > 0) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(n / 2);
    median = n % 2 !== 0 ? sorted[mid] : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
  }

  let stdDev: number | null = null;
  if (n >= 2 && mean !== null) {
    const variance = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1);
    stdDev = Number(Math.sqrt(variance).toFixed(2));
  }

  const minVal = n > 0 ? Math.min(...values) : null;
  const maxVal = n > 0 ? Math.max(...values) : null;
  const cvPct = mean && mean > 0 && stdDev !== null ? Number(((stdDev / mean) * 100).toFixed(1)) : null;

  let overCount = 0;
  let underCount = 0;
  if (filters.referenceLine !== null && n > 0) {
    for (const v of values) {
      if (v >= filters.referenceLine) overCount += 1;
      else underCount += 1;
    }
  }
  const hitRatePct =
    filters.referenceLine !== null && n > 0 ? Number(((overCount / n) * 100).toFixed(1)) : null;

  const mins = validPairs.map((p) => p.log.min).filter((m): m is number => m !== null);
  const avgMinutes =
    mins.length > 0 ? Number((mins.reduce((a, b) => a + b, 0) / mins.length).toFixed(1)) : null;

  // Chronological order (oldest -> newest) for time series
  const series = [...validPairs].reverse().map(({ log, val }) => ({
    gameId: log.gameId,
    dateLabel: log.dateIso.slice(5),
    matchupLabel: `${log.isHome ? 'vs' : '@'} ${log.opponentTricode}`,
    value: val,
    min: log.min,
    isOver: filters.referenceLine !== null ? val >= filters.referenceLine : null,
    isStarter: log.isStarter,
  }));

  // Histogram buckets
  const histogram: ComputedPlayerAnalysis['histogram'] = [];
  if (n > 0 && minVal !== null && maxVal !== null) {
    const step = maxVal - minVal <= 10 ? 2 : maxVal - minVal <= 25 ? 5 : 8;
    const start = Math.floor(minVal / step) * step;
    const end = Math.ceil((maxVal + 0.01) / step) * step;
    for (let low = start; low < end; low += step) {
      const high = low + step - 1;
      const count = values.filter((v) => v >= low && v <= high + 0.999).length;
      const containsLine =
        filters.referenceLine !== null &&
        filters.referenceLine >= low &&
        filters.referenceLine < low + step;
      histogram.push({
        range: `${low}-${high}`,
        count,
        containsLine,
      });
    }
  }

  // Opponent comparison
  let opponentSummary: ComputedPlayerAnalysis['opponentSummary'] = null;
  if (filters.opponent !== 'all') {
    const oppLogs = allLogs.filter(
      (l) =>
        !l.didNotPlay &&
        l.opponentTricode === filters.opponent &&
        (filters.season === 'all' || l.season === filters.season)
    );
    const oppPairs = oppLogs
      .map((l) => ({ log: l, val: extractStatValue(l, filters.stat) }))
      .filter((p): p is { log: PlayerGameLogEntry; val: number } => p.val !== null);

    const allSeasonPairs = allLogs
      .filter((l) => !l.didNotPlay && (filters.season === 'all' || l.season === filters.season))
      .map((l) => extractStatValue(l, filters.stat))
      .filter((v): v is number => v !== null);

    opponentSummary = {
      opponent: filters.opponent,
      games: oppPairs.length,
      opponentAvg:
        oppPairs.length > 0
          ? Number((oppPairs.reduce((a, b) => a + b.val, 0) / oppPairs.length).toFixed(2))
          : null,
      overallAvg:
        allSeasonPairs.length > 0
          ? Number((allSeasonPairs.reduce((a, b) => a + b, 0) / allSeasonPairs.length).toFixed(2))
          : null,
      recentGames: oppPairs.slice(0, 5).map(({ log, val }) => ({
        dateIso: log.dateIso,
        isHome: log.isHome,
        min: log.min,
        value: val,
      })),
    };
  }

  return {
    totalGamesInFilter: scopedLogs.length,
    playedGames: playedLogs.length,
    dnpGames,
    values,
    mean,
    median,
    stdDev,
    minVal,
    maxVal,
    cvPct,
    overCount,
    underCount,
    hitRatePct,
    avgMinutes,
    series,
    histogram,
    opponentSummary,
  };
}
