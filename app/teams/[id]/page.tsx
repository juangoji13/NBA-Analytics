'use client';

import React, { use, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  DataSourceIndicator,
  DepthChart,
  EmptyState,
  ErrorState,
  InjuryBadge,
  LoadingState,
  StatTable,
} from '@/components';
import type { DepthPlayerSlot } from '@/components/domain/UpcomingModules';
import type { TeamDetailPayload, TeamRosterPlayer } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

function mapOfficialPos(pos: string | null): 'PG' | 'SG' | 'SF' | 'PF' | 'C' {
  const p = (pos ?? '').toUpperCase();
  if (p === 'PG') return 'PG';
  if (p === 'SG' || p === 'G') return 'SG';
  if (p === 'SF' || p === 'F') return 'SF';
  if (p === 'PF') return 'PF';
  if (p === 'C') return 'C';
  return 'SF';
}

export default function TeamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [result, setResult] = useState<DataResult<TeamDetailPayload> | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'roster' | 'court'>('roster');

  const loadTeam = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nba/teams/${encodeURIComponent(id)}`);
      setResult((await res.json()) as DataResult<TeamDetailPayload>);
    } catch (err) {
      setResult({
        status: 'unavailable',
        label: 'Pendiente de conexión',
        reason: err instanceof Error ? err.message : 'Error consultando franquicia',
        expectedSource: 'espn_nba_api',
        checkedAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  const depthPositions = useMemo(() => {
    const empty: Record<'PG' | 'SG' | 'SF' | 'PF' | 'C', DepthPlayerSlot[]> = {
      PG: [],
      SG: [],
      SF: [],
      PF: [],
      C: [],
    };
    if (result?.status !== 'available') return empty;

    for (const p of result.data.roster) {
      const bucket = mapOfficialPos(p.position);
      const order = (empty[bucket].length + 1) as 1 | 2 | 3;
      if (order <= 3) {
        empty[bucket].push({
          playerId: p.playerId,
          name: p.fullName,
          roleOrder: order,
          avgMinutes: null, // No se inventan minutos proyectados si no están conectados
        });
      }
    }
    return empty;
  }, [result]);

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingState />
        <LoadingState variant="table" rows={8} />
      </div>
    );
  }

  if (!result || result.status === 'unavailable') {
    return (
      <ErrorState
        title={result?.label ?? 'Datos no disponibles'}
        message={result?.reason ?? 'No se pudo cargar la información del equipo.'}
        onRetry={loadTeam}
      />
    );
  }

  const team = result.data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/teams"
          className="text-xs font-medium text-[var(--accent-primary-text)] hover:underline"
        >
          ← Todos los equipos
        </Link>
        <DataSourceIndicator
          source={{
            provider: 'ESPN NBA API',
            lastUpdatedIso: result.provenance.fetchedAt,
            connected: true,
          }}
          onRefresh={loadTeam}
        />
      </div>

      {/* Team Hero Header */}
      <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-sm)]">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-5">
            {team.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={team.logoUrl} alt={team.fullName} className="h-16 w-16 object-contain" />
            ) : null}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {team.fullName}
                </h1>
                <span className="rounded-[4px] border border-[var(--accent-primary)]/35 bg-[var(--accent-primary-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--accent-primary-text)]">
                  {team.tricode}
                </span>
              </div>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Conferencia {team.conference === 'East' ? 'Este' : 'Oeste'} · División {team.division}
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-[var(--text-muted)]">
                <span className="tabular-nums">
                  Récord: {team.recordSummary ?? 'Datos no disponibles'}
                </span>
                {team.standingSummary ? <span>{team.standingSummary}</span> : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('roster')}
              className={`transition-functional rounded-[8px] border px-4 py-2 text-sm font-medium ${
                viewMode === 'roster'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-interactive-hover)]'
              }`}
            >
              Vista plantilla
            </button>
            <button
              type="button"
              onClick={() => setViewMode('court')}
              className={`transition-functional rounded-[8px] border px-4 py-2 text-sm font-medium ${
                viewMode === 'court'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-interactive-hover)]'
              }`}
            >
              Vista cancha
            </button>
          </div>
        </div>
      </section>

      {viewMode === 'roster' ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Plantilla oficial ({team.roster.length} jugadores)
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              La posición oficial se mantiene separada del rol táctico observado.
            </span>
          </div>

          <StatTable<TeamRosterPlayer>
            rows={team.roster}
            rowKey={(r) => r.playerId}
            emptyTitle="Datos no disponibles"
            emptyDescription="La fuente oficial no devolvió jugadores activos para este equipo."
            columns={[
              {
                key: 'name',
                header: 'Jugador',
                stickyLeft: true,
                render: (r) => (
                  <Link
                    href={`/players/${r.playerId}`}
                    className="font-medium text-[var(--accent-primary-text)] hover:underline"
                  >
                    {r.fullName}
                  </Link>
                ),
              },
              {
                key: 'jersey',
                header: '#',
                isNumeric: true,
                render: (r) => r.jerseyNumber ?? '—',
              },
              {
                key: 'pos',
                header: 'Posición oficial',
                render: (r) => r.position ?? '—',
              },
              {
                key: 'status',
                header: 'Estado médico',
                render: (r) => (
                  <InjuryBadge statusLevel={r.injuryStatus} reason={r.injuryReason} />
                ),
              },
              {
                key: 'age',
                header: 'Edad',
                isNumeric: true,
                render: (r) => r.age ?? '—',
              },
              {
                key: 'height',
                header: 'Altura',
                render: (r) => r.height ?? '—',
              },
              {
                key: 'weight',
                header: 'Peso',
                render: (r) => r.weight ?? '—',
              },
              {
                key: 'exp',
                header: 'Experiencia',
                render: (r) => r.experience ?? '—',
              },
            ]}
          />
        </section>
      ) : (
        <section className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Vista cancha por posición oficial (PG · SG · SF · PF · C)
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Ordenado por posición oficial reportada en el roster (1.ª, 2.ª y 3.ª opción).
            </p>
          </div>

          <DepthChart positions={depthPositions} />

          <EmptyState
            title="Rotaciones observadas y minutos compartidos: Pendiente de conexión"
            description="El cálculo de minutos compartidos, quintetos más utilizados y cambios de rotación sin titulares requiere conexión con el motor estadístico Python (Etapa 7)."
            compact
          />
        </section>
      )}
    </div>
  );
}
