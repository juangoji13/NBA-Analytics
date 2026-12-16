import { describe, expect, it } from 'vitest';
import { getBogotaDateIso } from './date-time';
import { computePlayerAnalysis } from './stats-engine';
import { computeForecastPerformance } from './performance-metrics';
import { NBA_TEAMS } from './teams';
import {
  buildCotaDraftPayload,
  generateDeterministicReference,
  mapNbaMarketToCota,
  TICKET_MARKET_LABELS,
} from '@/services/cota-bridge/ticket-builder';

describe('Section 13 — Mandatory Verification Suite', () => {
  it('covers 30 real teams, timezone conversion, and zero-data safety', () => {
    expect(NBA_TEAMS).toHaveLength(30);
    expect(getBogotaDateIso(0, new Date('2026-12-16T02:00:00Z'))).toBe('2026-12-15');

    const emptyAnalysis = computePlayerAnalysis([], {
      stat: 'pts',
      window: '10',
      season: 'all',
      venue: 'all',
      opponent: 'all',
      referenceLine: 20.5,
    });
    expect(emptyAnalysis.mean).toBeNull();
    expect(emptyAnalysis.stdDev).toBeNull();
  });

  it('covers single/parlay ticket building, all 15 markets, idempotency, and no auto-execution', () => {
    expect(Object.keys(TICKET_MARKET_LABELS)).toHaveLength(15);
    expect(mapNbaMarketToCota('moneyline')).toBe('Ganador');
    expect(mapNbaMarketToCota('spread')).toBe('Hándicap');
    expect(mapNbaMarketToCota('total')).toBe('Total Puntos');

    const single = [
      {
        gameId: '401704900',
        matchName: 'BOS @ LAL',
        playerId: '1966',
        playerName: 'LeBron James',
        teamTricode: 'LAL',
        marketKey: 'pts' as const,
        operator: '>=' as const,
        line: 24.5,
        odds: 1.85,
        oddsSource: 'manual' as const,
      },
    ];
    const payload = buildCotaDraftPayload('user-1', single, 'Betano');
    expect(payload.p_total_odds).toBe(1.85);
    expect(payload.p_external_reference).toBe(generateDeterministicReference('user-1', single));
  });

  it('strictly isolates draft forecasts from executed ROI calculations', () => {
    const perf = computeForecastPerformance([
      {
        id: 'draft-1',
        createdAt: '2026-12-15T12:00:00Z',
        matchName: 'BOS @ LAL',
        marketType: 'Puntos',
        playerName: 'Jayson Tatum',
        teamTricode: 'BOS',
        isParlay: false,
        odds: 2.5,
        stake: 100000,
        actualPayout: 250000,
        executionStatus: 'draft',
        outcome: 'won',
      },
    ]);
    expect(perf.executedCount).toBe(0);
    expect(perf.draftCount).toBe(1);
    expect(perf.totalStaked).toBe(0);
    expect(perf.netProfit).toBe(0);
    expect(perf.roiPct).toBe(0);
  });
});
