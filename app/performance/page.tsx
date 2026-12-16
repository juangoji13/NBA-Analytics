'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { EmptyState, PageHeader, StatCard, StatTable } from '@/components';
import {
  computeForecastPerformance,
  type ForecastHistoryRecord,
} from '@/lib/nba/performance-metrics';

const HISTORY_STORAGE_KEY = 'nba-analytics:ticket-history:v1';

export default function PerformancePage() {
  const [records, setRecords] = useState<ForecastHistoryRecord[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) setRecords(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const summary = useMemo(() => computeForecastPerformance(records), [records]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Rendimiento"
        subtitle="Métricas financieras calculadas únicamente sobre apuestas realmente ejecutadas (excluye borradores)."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Porcentaje de aciertos"
          value={summary.settledExecutedCount > 0 ? `${summary.hitRatePct}%` : '—'}
          sublabel={`${summary.wonCount} ganadas · ${summary.lostCount} perdidas`}
        />
        <StatCard
          label="ROI (solo ejecutadas)"
          value={summary.totalStaked > 0 ? `${summary.roiPct}%` : '—'}
          sublabel={`Apostado: $${summary.totalStaked.toLocaleString('es-CO')}`}
        />
        <StatCard
          label="Ganancia / Pérdida neta"
          value={summary.totalStaked > 0 ? `$${summary.netProfit.toLocaleString('es-CO')}` : '—'}
          sublabel={`Sencillas: ${summary.singlesCount} · Combinadas: ${summary.parlaysCount}`}
        />
        <StatCard
          label="Borradores excluidos"
          value={summary.draftCount}
          sublabel="No contaminan el ROI financiero"
        />
      </div>

      {summary.byMarket.length === 0 ? (
        <EmptyState
          title="Datos no disponibles"
          description="Cuando existan apuestas ejecutadas y liquidadas en Cota, verás el rendimiento por mercado, jugador y equipo."
          compact
        />
      ) : (
        <StatTable
          rows={summary.byMarket}
          rowKey={(r) => r.market}
          columns={[
            { key: 'market', header: 'Mercado', render: (r) => r.market },
            { key: 'total', header: 'Total', isNumeric: true, render: (r) => r.total },
            { key: 'won', header: 'Aciertos', isNumeric: true, render: (r) => r.won },
            { key: 'hit', header: 'Hit Rate', isNumeric: true, render: (r) => `${r.hitRatePct}%` },
          ]}
        />
      )}
    </div>
  );
}
