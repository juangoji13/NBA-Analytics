export interface ForecastHistoryRecord {
  id: string;
  createdAt: string;
  matchName: string;
  marketType: string;
  playerName: string;
  teamTricode: string;
  isParlay: boolean;
  odds: number;
  stake: number;
  actualPayout: number;
  executionStatus: 'draft' | 'executed';
  outcome: 'pending' | 'won' | 'lost' | 'void';
}

export interface ForecastPerformanceSummary {
  executedCount: number;
  draftCount: number;
  settledExecutedCount: number;
  wonCount: number;
  lostCount: number;
  hitRatePct: number;
  totalStaked: number;
  totalPayout: number;
  netProfit: number;
  roiPct: number;
  singlesCount: number;
  parlaysCount: number;
  byMarket: Array<{ market: string; total: number; won: number; hitRatePct: number }>;
  byTeam: Array<{ team: string; total: number; won: number; hitRatePct: number }>;
}

export function computeForecastPerformance(
  records: ForecastHistoryRecord[]
): ForecastPerformanceSummary {
  const executed = records.filter((r) => r.executionStatus === 'executed');
  const drafts = records.filter((r) => r.executionStatus === 'draft');

  const settled = executed.filter((r) => r.outcome === 'won' || r.outcome === 'lost' || r.outcome === 'void');
  const won = settled.filter((r) => r.outcome === 'won');
  const lost = settled.filter((r) => r.outcome === 'lost');

  const totalStaked = settled.reduce((s, r) => s + r.stake, 0);
  const totalPayout = settled.reduce((s, r) => s + r.actualPayout, 0);
  const netProfit = totalPayout - totalStaked;
  const roiPct = totalStaked > 0 ? Number(((netProfit / totalStaked) * 100).toFixed(2)) : 0;

  const decidedCount = won.length + lost.length;
  const hitRatePct = decidedCount > 0 ? Number(((won.length / decidedCount) * 100).toFixed(1)) : 0;

  const marketMap = new Map<string, { total: number; won: number }>();
  const teamMap = new Map<string, { total: number; won: number }>();
  for (const r of settled) {
    if (r.outcome !== 'won' && r.outcome !== 'lost') continue;
    const m = marketMap.get(r.marketType) ?? { total: 0, won: 0 };
    m.total += 1;
    if (r.outcome === 'won') m.won += 1;
    marketMap.set(r.marketType, m);

    const t = teamMap.get(r.teamTricode) ?? { total: 0, won: 0 };
    t.total += 1;
    if (r.outcome === 'won') t.won += 1;
    teamMap.set(r.teamTricode, t);
  }

  return {
    executedCount: executed.length,
    draftCount: drafts.length,
    settledExecutedCount: settled.length,
    wonCount: won.length,
    lostCount: lost.length,
    hitRatePct,
    totalStaked,
    totalPayout,
    netProfit,
    roiPct,
    singlesCount: executed.filter((r) => !r.isParlay).length,
    parlaysCount: executed.filter((r) => r.isParlay).length,
    byMarket: Array.from(marketMap.entries()).map(([market, v]) => ({
      market,
      total: v.total,
      won: v.won,
      hitRatePct: Number(((v.won / v.total) * 100).toFixed(1)),
    })),
    byTeam: Array.from(teamMap.entries()).map(([team, v]) => ({
      team,
      total: v.total,
      won: v.won,
      hitRatePct: Number(((v.won / v.total) * 100).toFixed(1)),
    })),
  };
}
