import { describe, expect, it } from 'vitest';
import type { PlayerGameLogEntry } from '@/types/nba';
import { computePlayerAnalysis } from './stats-engine';

const SAMPLE_LOGS: PlayerGameLogEntry[] = [
  {
    gameId: '1',
    dateIso: '2026-12-10',
    season: '2025-26',
    opponentTricode: 'BOS',
    opponentName: 'Boston Celtics',
    isHome: true,
    result: 'W',
    scoreLabel: '112-105',
    didNotPlay: false,
    isStarter: true,
    min: 36,
    pts: 30,
    reb: 6,
    ast: 8,
    tpm: 4,
    stl: 1,
    blk: 0,
    tov: 2,
    fgm: 11,
    fga: 20,
    tpmAtt: 9,
    ftm: 4,
    fta: 4,
    plusMinus: 9,
  },
  {
    gameId: '2',
    dateIso: '2026-12-08',
    season: '2025-26',
    opponentTricode: 'MIA',
    opponentName: 'Miami Heat',
    isHome: false,
    result: 'L',
    scoreLabel: '98-104',
    didNotPlay: true,
    isStarter: null,
    min: 0,
    pts: 0,
    reb: 0,
    ast: 0,
    tpm: 0,
    stl: 0,
    blk: 0,
    tov: 0,
    fgm: null,
    fga: null,
    tpmAtt: null,
    ftm: null,
    fta: null,
    plusMinus: null,
  },
  {
    gameId: '3',
    dateIso: '2026-12-06',
    season: '2025-26',
    opponentTricode: 'BOS',
    opponentName: 'Boston Celtics',
    isHome: false,
    result: 'W',
    scoreLabel: '108-100',
    didNotPlay: false,
    isStarter: true,
    min: 34,
    pts: 20,
    reb: 4,
    ast: 6,
    tpm: 2,
    stl: 2,
    blk: 1,
    tov: 3,
    fgm: 8,
    fga: 17,
    tpmAtt: 6,
    ftm: 2,
    fta: 2,
    plusMinus: 6,
  },
];

describe('stats-engine computePlayerAnalysis', () => {
  it('excludes DNP games from averages, computes exact mean/median/stdDev and hit rate', () => {
    const res = computePlayerAnalysis(SAMPLE_LOGS, {
      stat: 'pts',
      window: '10',
      season: 'all',
      venue: 'all',
      opponent: 'all',
      referenceLine: 24.5,
    });

    expect(res.totalGamesInFilter).toBe(3);
    expect(res.playedGames).toBe(2);
    expect(res.dnpGames).toBe(1);
    expect(res.mean).toBe(25);
    expect(res.median).toBe(25);
    expect(res.stdDev).toBe(7.07);
    expect(res.overCount).toBe(1);
    expect(res.underCount).toBe(1);
    expect(res.hitRatePct).toBe(50);
  });

  it('computes P+R+A combined stat and returns null stdDev when N < 2', () => {
    const res = computePlayerAnalysis(SAMPLE_LOGS, {
      stat: 'pra',
      window: '10',
      season: 'all',
      venue: 'home',
      opponent: 'BOS',
      referenceLine: 40.5,
    });

    expect(res.playedGames).toBe(1);
    expect(res.mean).toBe(44); // 30 + 6 + 8
    expect(res.stdDev).toBeNull();
    expect(res.hitRatePct).toBe(100);
    expect(res.opponentSummary?.games).toBe(2);
    expect(res.opponentSummary?.opponentAvg).toBe(37); // (44 + 30) / 2
  });

  it('handles empty filter results cleanly without NaN or fake values', () => {
    const res = computePlayerAnalysis(SAMPLE_LOGS, {
      stat: 'pts',
      window: '10',
      season: 'all',
      venue: 'all',
      opponent: 'DEN',
      referenceLine: 20.5,
    });

    expect(res.playedGames).toBe(0);
    expect(res.mean).toBeNull();
    expect(res.median).toBeNull();
    expect(res.stdDev).toBeNull();
    expect(res.hitRatePct).toBeNull();
    expect(res.series).toHaveLength(0);
    expect(res.histogram).toHaveLength(0);
  });
});
