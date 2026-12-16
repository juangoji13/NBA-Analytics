'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { EmptyState, ErrorState, LoadingState, PageHeader, StatTable } from '@/components';
import type { DashboardPayload, FeaturedPlayerCardData } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

export default function StatsExplorerPage() {
  const [result, setResult] = useState<DataResult<DashboardPayload> | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [category, setCategory] = useState<'ALL' | 'PTS' | 'REB' | 'AST'>('ALL');

  const loadStats = useCallback(() => {
    setLoading(true);
    setErrorMsg(null);
    fetch('/api/nba/dashboard')
      .then((r) => {
        if (!r.ok) throw new Error('HTTP error');
        return r.json() as Promise<DataResult<DashboardPayload>>;
      })
      .then((json) => setResult(json))
      .catch(() => setErrorMsg('No fue posible obtener los datos estadísticos.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const rows = useMemo(() => {
    if (result?.status !== 'available') return [];
    const list = result.data.featuredPlayers;
    if (category === 'ALL') return list;
    return list.filter((p) => p.statLabel === category);
  }, [result, category]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Estadísticas de Jornada"
        subtitle="Líderes verificados de los encuentros recientes y acceso directo a su análisis individual."
      />

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'ALL', label: 'Todos' },
            { id: 'PTS', label: 'Puntos (PTS)' },
            { id: 'REB', label: 'Rebotes (REB)' },
            { id: 'AST', label: 'Asistencias (AST)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`transition-functional rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${
              category === tab.id
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-interactive-hover)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState variant="table" rows={6} />
      ) : errorMsg ? (
        <ErrorState message={errorMsg} onRetry={loadStats} />
      ) : result?.status !== 'available' ? (
        <EmptyState title="Datos no disponibles" description="No fue posible obtener los líderes estadísticos en este momento." />
      ) : (
        <StatTable<FeaturedPlayerCardData>
          rows={rows}
          rowKey={(r) => `${r.playerId}-${r.statLabel}`}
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
