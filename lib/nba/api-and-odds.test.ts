import { describe, expect, it, vi, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { formatOddsDisplay, parseOddsToDecimal } from './odds-format';

describe('odds-format helper', () => {
  it('converts and formats decimal and american odds accurately', () => {
    expect(formatOddsDisplay(1.85, 'decimal')).toBe('@1.85');
    expect(formatOddsDisplay(2.5, 'american')).toBe('+150');
    expect(formatOddsDisplay(1.85, 'american')).toBe('-118');
    expect(parseOddsToDecimal('1.90', 'decimal')).toBe(1.9);
    expect(parseOddsToDecimal('0.90', 'decimal')).toBeNull();
    expect(parseOddsToDecimal('+150', 'american')).toBe(2.5);
    expect(parseOddsToDecimal('-118', 'american')).toBeCloseTo(1.8475, 3);
    expect(parseOddsToDecimal('50', 'american')).toBeNull();
  });
});

describe('API route guards', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('GET /api/nba/games rejects invalid date formats with 400', async () => {
    const { GET } = await import('@/app/api/nba/games/route');
    const req = new NextRequest('http://localhost:3001/api/nba/games?date=15-12-2026');
    const res = await GET(req);
    expect(res.status).toBe(400);
  });

  it('POST /api/cota/send-ticket rejects missing JWT with 401 when Supabase is configured', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example-real.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'real-anon-key-value';

    const { POST } = await import('@/app/api/cota/send-ticket/route');
    const req = new NextRequest('http://localhost:3001/api/cota/send-ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookmakerName: 'Betano',
        legs: [
          {
            gameId: '401910096',
            matchName: 'DEN @ UTA',
            playerId: '3112335',
            playerName: 'Nikola Jokic',
            teamTricode: 'DEN',
            marketKey: 'pts',
            operator: '>=',
            line: 24.5,
            odds: 1.85,
          },
        ],
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });
});
