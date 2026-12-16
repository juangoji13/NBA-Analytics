'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  DataSourceIndicator,
  EmptyState,
  ErrorState,
  GameCard,
  LoadingState,
  PageHeader,
} from '@/components';
import type { NbaGameSummary } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

function offsetDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function GamesPage() {
  const [dateIso, setDateIso] = useState<string>(() => offsetDate(0));
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'scheduled' | 'final'>('all');
  const [result, setResult] = useState<DataResult<{ dateIso: string; games: NbaGameSummary[] }> | null>(null);
  const [loading, setLoading] = useState(true);

  const loadGames = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nba/games?date=${encodeURIComponent(dateIso)}`);
      setResult((await res.json()) as DataResult<{ dateIso: string; games: NbaGameSummary[] }>);
    } catch (err) {
      setResult({
        status: 'unavailable',
        label: 'Pendiente de conexión',
        reason: err instanceof Error ? err.message : 'Error consultando cartelera',
        expectedSource: 'espn_nba_api',
        checkedAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  }, [dateIso]);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const games =
    result?.status === 'available'
      ? result.data.games.filter((g) => (statusFilter === 'all' ? true : g.status === statusFilter))
      : [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Partidos NBA"
        subtitle="Cartelera oficial por fecha, marcadores en vivo y acceso al box score completo."
        actions={
          <DataSourceIndicator
            source={{
              provider: 'ESPN NBA API',
              lastUpdatedIso:
                result?.status === 'available'
                  ? result.provenance.fetchedAt
                  : result?.checkedAt ?? new Date().toISOString(),
              connected: result?.status === 'available',
            }}
            onRefresh={loadGames}
          />
        }
      />

      {/* Controles de fecha y estado */}
      <section className="flex flex-col gap-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: 'Ayer', val: offsetDate(-1) },
            { label: 'Hoy', val: offsetDate(0) },
            { label: 'Mañana', val: offsetDate(1) },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setDateIso(preset.val)}
              className={`transition-functional rounded-[8px] border px-3 py-1.5 text-xs font-medium ${
                dateIso === preset.val
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-interactive-hover)]'
              }`}
            >
              {preset.label}
            </button>
          ))}
          <input
            type="date"
            value={dateIso}
            onChange={(e) => e.target.value && setDateIso(e.target.value)}
            className="tabular-nums rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'live', label: 'En vivo' },
              { id: 'scheduled', label: 'Programados' },
              { id: 'final', label: 'Finalizados' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`transition-functional rounded-[8px] border px-3 py-1.5 text-xs font-medium ${
                statusFilter === f.id
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-interactive-hover)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <LoadingState />
          <LoadingState />
          <LoadingState />
        </div>
      ) : result?.status === 'unavailable' ? (
        <ErrorState title={result.label} message={result.reason} onRetry={loadGames} />
      ) : games.length === 0 ? (
        <EmptyState
          title="Sin partidos registrados"
          description={`No hay encuentros que coincidan con la fecha ${dateIso} y el filtro seleccionado.`}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {games.map((g) => (
            <GameCard key={g.gameId} game={g} />
          ))}
        </div>
      )}
    </div>
  );
}
