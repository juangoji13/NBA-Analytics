'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { EmptyState, LoadingState, PageHeader, StatTable } from '@/components';
import type { DashboardPayload, FeaturedPlayerCardData } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

export default function StatsExplorerPage() {
  const [result, setResult] = useState<DataResult<DashboardPayload> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/nba/dashboard')
      .then((r) => r.json())
      .then((json: DataResult<DashboardPayload>) => setResult(json))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Estadísticas de Jornada"
        subtitle="Líderes verificados de los encuentros recientes y acceso directo a su análisis individual."
      />

      {loading ? (
        <LoadingState variant="table" rows={6} />
      ) : result?.status !== 'available' ? (
        <EmptyState title="Datos no disponibles" description="No fue posible obtener los líderes estadísticos en este momento." />
      ) : (
        <StatTable<FeaturedPlayerCardData>
          rows={result.data.featuredPlayers}
          rowKey={(r) => r.playerId}
          emptyTitle="Datos no disponibles"
          columns={[
            {
              key: 'player',
              header: 'Jugador',
              render: (r) => (
                <Link href={`/players/${r.playerId}/analysis`} className="font-medium text-[var(--accent-primary-text)] hover:underline">
                  {r.fullName}
                </Link>
              ),
            },
            { key: 'team', header: 'Equipo', render: (r) => r.teamTricode },
            { key: 'game', header: 'Partido', render: (r) => r.gameLabel },
            { key: 'stat', header: 'Métrica', render: (r) => r.statLabel },
            { key: 'val', header: 'Valor', isNumeric: true, render: (r) => r.statValue },
          ]}
        />
      )}
    </div>
  );
}
