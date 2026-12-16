import { describe, expect, it } from 'vitest';
import { buildScenarioProjection, compareTeamsDeterministic } from './analysis-center';
import { computeForecastPerformance, type ForecastHistoryRecord } from './performance-metrics';
import {
  buildCotaDraftPayload,
  generateDeterministicReference,
  mapNbaMarketToCota,
} from '@/services/cota-bridge/ticket-builder';

describe('Stage 7 — Analysis Center deterministic engine', () => {
  it('computes deterministic team comparison and injury scenario with provenance metadata', () => {
    const cmp = compareTeamsDeterministic(
      { tricode: 'BOS', ppg: 118.4, oppPpg: 109.2, pace: 98.5, sampleSize: 20 },
      { tricode: 'LAL', ppg: 114.0, oppPpg: 113.8, pace: 100.1, sampleSize: 20 }
    );
    expect(cmp.expectedTotalPaceAdjusted).toBeGreaterThan(220);
    expect(cmp.netEdgeTeamA).toBeCloseTo(9.0, 1);

    const scenario = buildScenarioProjection({
      baselineMean: 25.0,
      sampleSize: 15,
      missingStarterUsagePct: 28,
    });
    expect(scenario.isEstimate).toBe(true);
    expect(scenario.modelVersion).toBe('v1.0.0-usage-redistribution');
    expect(scenario.adjustedMean).toBeGreaterThan(25.0);
  });
});

describe('Stage 8 — Ticket Builder & Cota Bridge', () => {
  it('generates deterministic external_reference and maps NBA markets to Cota live-engine', () => {
    expect(mapNbaMarketToCota('pts')).toBe('Puntos');
    expect(mapNbaMarketToCota('reb')).toBe('Rebotes');
    expect(mapNbaMarketToCota('ast')).toBe('Asistencias');
    expect(mapNbaMarketToCota('tpm')).toBe('Triples');
    expect(mapNbaMarketToCota('pra')).toBe('P+R+A');

    const legs = [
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
      {
        gameId: '401704901',
        matchName: 'DEN @ PHX',
        playerId: '3112335',
        playerName: 'Nikola Jokic',
        teamTricode: 'DEN',
        marketKey: 'reb' as const,
        operator: '>=' as const,
        line: 11.5,
        odds: 1.9,
        oddsSource: 'manual' as const,
      },
    ];

    const ref1 = generateDeterministicReference('user-1', legs);
    const ref2 = generateDeterministicReference('user-1', legs);
    expect(ref1).toBe(ref2);
    expect(ref1.startsWith('nba-an:')).toBe(true);

    const payload = buildCotaDraftPayload('user-1', legs, 'Betano');
    expect(payload.p_bookmaker_name).toBe('Betano');
    expect(payload.p_total_odds).toBeCloseTo(3.515, 3);
    expect(payload.p_legs).toHaveLength(2);
    expect(payload.p_legs[0].market_type).toBe('Puntos');
  });
});

describe('Stage 9 — Forecast vs Executed Performance Metrics', () => {
  it('excludes non-executed drafts from financial ROI and profit while tracking forecast accuracy', () => {
    const records: ForecastHistoryRecord[] = [
      {
        id: '1',
        createdAt: '2026-12-10T12:00:00Z',
        matchName: 'BOS @ LAL',
        marketType: 'Puntos',
        playerName: 'Jayson Tatum',
        teamTricode: 'BOS',
        isParlay: false,
        odds: 2.0,
        stake: 10000,
        actualPayout: 20000,
        executionStatus: 'executed',
        outcome: 'won',
      },
      {
        id: '2',
        createdAt: '2026-12-11T12:00:00Z',
        matchName: 'DEN @ PHX',
        marketType: 'Rebotes',
        playerName: 'Nikola Jokic',
        teamTricode: 'DEN',
        isParlay: false,
        odds: 3.0,
        stake: 50000,
        actualPayout: 150000,
        executionStatus: 'draft', // NOT executed -> must NOT affect ROI/profit!
        outcome: 'won',
      },
    ];

    const summary = computeForecastPerformance(records);
    expect(summary.executedCount).toBe(1);
    expect(summary.draftCount).toBe(1);
    expect(summary.totalStaked).toBe(10000);
    expect(summary.netProfit).toBe(10000);
    expect(summary.roiPct).toBe(100);
    expect(summary.hitRatePct).toBe(100);
  });
});
