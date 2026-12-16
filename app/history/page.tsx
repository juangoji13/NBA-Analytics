'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader, StatTable } from '@/components';
import type { ForecastHistoryRecord } from '@/lib/nba/performance-metrics';

const HISTORY_STORAGE_KEY = 'nba-analytics:ticket-history:v1';

export default function HistoryPage() {
  const [records, setRecords] = useState<ForecastHistoryRecord[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) setRecords(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Historial de Pronósticos"
        subtitle="Diferencia estrictamente entre pronósticos borrador y apuestas ejecutadas en Cota."
      />

      <StatTable<ForecastHistoryRecord>
        rows={records}
        rowKey={(r) => r.id}
        emptyTitle="Sin pronósticos registrados"
        emptyDescription="Guarda o envía un pronóstico desde el Constructor de Tickets para verlo aquí."
        columns={[
          { key: 'date', header: 'Fecha', render: (r) => r.createdAt.slice(0, 10) },
          { key: 'match', header: 'Encuentro', render: (r) => r.matchName },
          { key: 'player', header: 'Selección', render: (r) => r.playerName },
          { key: 'market', header: 'Mercado', render: (r) => r.marketType },
          { key: 'odds', header: 'Cuota', isNumeric: true, render: (r) => `@${r.odds.toFixed(2)}` },
          {
            key: 'exec',
            header: 'Ejecución',
            render: (r) => (r.executionStatus === 'executed' ? 'Ejecutada' : 'Borrador'),
          },
          { key: 'outcome', header: 'Resultado', render: (r) => r.outcome },
        ]}
      />
    </div>
  );
}
