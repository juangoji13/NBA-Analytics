import { NextRequest, NextResponse } from 'next/server';
import type { ForecastHistoryRecord } from '@/lib/nba/performance-metrics';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();
  const authHeader = req.headers.get('authorization') || '';
  const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

  if (
    !url ||
    !anonKey ||
    url.includes('your-project.supabase.co') ||
    !jwt
  ) {
    return NextResponse.json({ configured: false, records: [] });
  }

  try {
    const res = await fetch(
      `${url}/rest/v1/bets?select=id,status,execution_status,stake,total_odds,actual_payout,placed_at,bet_legs(match_name,market_type,player_name,team_id)&source=eq.nba_analytics&order=placed_at.desc&limit=200`,
      {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${jwt}`,
        },
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ configured: true, records: [] });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = (await res.json()) as any[];
    const records: ForecastHistoryRecord[] = rows.map((row) => {
      const legs = row.bet_legs ?? [];
      const first = legs[0] ?? {};
      const status = String(row.status ?? 'draft');
      const outcome: ForecastHistoryRecord['outcome'] =
        status === 'won'
          ? 'won'
          : status === 'lost'
            ? 'lost'
            : status === 'void'
              ? 'void'
              : 'pending';

      return {
        id: String(row.id),
        createdAt: String(row.placed_at ?? new Date().toISOString()),
        matchName: legs.length > 1 ? `Combinada (${legs.length} sel.)` : String(first.match_name ?? 'NBA'),
        marketType: String(first.market_type ?? 'Puntos'),
        playerName: legs.map((l: { player_name?: string }) => l.player_name).filter(Boolean).join(', ') || 'Equipo',
        teamTricode: String(first.team_id ?? 'NBA'),
        isParlay: legs.length > 1,
        odds: Number(row.total_odds ?? 1),
        stake: Number(row.stake ?? 0),
        actualPayout: Number(row.actual_payout ?? 0),
        executionStatus: row.execution_status === 'executed' ? 'executed' : 'draft',
        outcome,
      };
    });

    return NextResponse.json({ configured: true, records });
  } catch {
    return NextResponse.json({ configured: true, records: [] });
  }
}
