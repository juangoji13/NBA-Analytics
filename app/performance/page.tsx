'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AiInsightsPanel,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
  StatTable,
} from '@/components';
import {
  computeForecastPerformance,
  type ForecastHistoryRecord,
} from '@/lib/nba/performance-metrics';
import { resolveRuntimeSupabaseClient } from '@/lib/supabase/client';

const HISTORY_STORAGE_KEY = 'nba-analytics:ticket-history:v1';

export default function PerformancePage() {
  const [records, setRecords] = useState<ForecastHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadPerformance = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    let local: ForecastHistoryRecord[] = [];
    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) local = JSON.parse(raw);
    } catch {
      // ignore
    }
    setRecords(local);

    try {
      const { client } = await resolveRuntimeSupabaseClient();
      if (!client) return;
      const { data } = await client.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return;
      const res = await fetch('/api/cota/history', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setErrorMsg('No fue posible sincronizar las apuestas ejecutadas desde Cota.');
        return;
      }
      const json = (await res.json()) as { records?: ForecastHistoryRecord[] };
      if (json.records && json.records.length > 0) {
        const seen = new Set(json.records.map((r) => r.id));
        setRecords([...json.records, ...local.filter((l) => !seen.has(l.id))]);
      }
    } catch {
      setErrorMsg('No fue posible obtener los datos de rendimiento.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPerformance();
  }, [loadPerformance]);

  const summary = useMemo(() => computeForecastPerformance(records), [records]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Rendimiento"
        subtitle="Métricas financieras calculadas únicamente sobre apuestas realmente ejecutadas (excluye borradores)."
      />

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={loadPerformance} compact />
      ) : null}

      {loading && records.length === 0 ? (
        <LoadingState variant="table" rows={4} />
      ) : (
        <>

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

      <AiInsightsPanel
        title="AI Performance Analyst"
        subtitle="Interpretación bajo demanda de ROI, Hit Rate y diferencias entre sencillas y combinadas."
        buttonLabel="Analizar rendimiento con IA"
        disabled={records.length === 0}
        payload={{ kind: 'performance', records }}
      />
        </>
      )}
    </div>
  );
}
