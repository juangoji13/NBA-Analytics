import { describe, expect, it } from 'vitest';
import { formatBogotaDateLabel, formatBogotaTime, getBogotaDateIso } from './date-time';
import { generateDeterministicReference } from '@/services/cota-bridge/ticket-builder';

describe('Phase 1 — America/Bogota timezone & security hardening', () => {
  it('computes America/Bogota date correctly across UTC midnight boundary', () => {
    // 2026-12-16 01:05:00 UTC is 2026-12-15 20:05:00 in America/Bogota (UTC-5)
    const utcAfterMidnight = new Date('2026-12-16T01:05:00.000Z');
    expect(getBogotaDateIso(0, utcAfterMidnight)).toBe('2026-12-15');
    expect(getBogotaDateIso(-1, utcAfterMidnight)).toBe('2026-12-14');
    expect(getBogotaDateIso(1, utcAfterMidnight)).toBe('2026-12-16');
  });

  it('formats date labels and times in America/Bogota cleanly', () => {
    const label = formatBogotaDateLabel('2026-12-15');
    expect(label.toLowerCase()).toContain('diciembre');
    expect(label).not.toContain(' De ');

    const time = formatBogotaTime('2026-12-16T00:00:00.000Z');
    expect(time).toMatch(/7:00|19:00/);
  });

  it('isolates deterministic external_reference per user ID', () => {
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
    ];

    const refA = generateDeterministicReference('user-uuid-a', legs);
    const refB = generateDeterministicReference('user-uuid-b', legs);
    expect(refA).not.toBe(refB);
  });
});
