'use client';

import React, { use, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AiInsightsPanel,
  DepthChart,
  ErrorState,
  InjuryBadge,
  LoadingState,
  StatCard,
  StatTable,
} from '@/components';
import type { DepthPlayerSlot } from '@/components/domain/UpcomingModules';
import type { TeamDetailPayload, TeamRosterPlayer, TeamScheduleGame } from '@/types/nba';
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

    const sortedRoster = [...result.data.roster].sort((a, b) => {
      const aStart = a.isStarter ? 1 : 0;
      const bStart = b.isStarter ? 1 : 0;
      if (aStart !== bStart) return bStart - aStart;
      return (b.lastGameMin ?? -1) - (a.lastGameMin ?? -1);
    });

    for (const p of sortedRoster) {
      const raw = (p.position ?? '').toUpperCase();
      let bucket: 'PG' | 'SG' | 'SF' | 'PF' | 'C' = mapOfficialPos(p.position);
      if (raw === 'G') {
        bucket = empty.PG.length <= empty.SG.length ? 'PG' : 'SG';
      } else if (raw === 'F') {
        bucket = empty.SF.length <= empty.PF.length ? 'SF' : 'PF';
      }
      const order = (empty[bucket].length + 1) as 1 | 2 | 3;
      if (order <= 3) {
        empty[bucket].push({
          playerId: p.playerId,
          name: p.fullName,
          roleOrder: order,
          avgMinutes: p.lastGameMin ?? null,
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
      <div>
        <Link
          href="/teams"
          className="text-xs font-medium text-[var(--accent-primary-text)] hover:underline"
        >
          ← Todos los equipos
        </Link>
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
        <div className="space-y-8">
          {/* Estadísticas ofensivas y defensivas */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Puntos anotados (PPG)"
              value={team.ppg ?? '—'}
              sublabel={`Muestra: ${team.sampleSizeGames} partidos`}
            />
            <StatCard
              label="Puntos recibidos (OPP PPG)"
              value={team.oppPpg ?? '—'}
              sublabel={`Muestra: ${team.sampleSizeGames} partidos`}
            />
            <StatCard
              label="Diferencial neto"
              value={
                team.ppg !== null && team.oppPpg !== null
                  ? Number((team.ppg - team.oppPpg).toFixed(1))
                  : '—'
              }
              sublabel="Por partido en temporada actual"
            />
          </section>

          {/* Últimos y Próximos partidos */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Últimos partidos
              </h2>
              <StatTable<TeamScheduleGame>
                rows={team.recentGames}
                rowKey={(r) => r.gameId}
                emptyTitle="Datos no disponibles"
                columns={[
                  { key: 'date', header: 'Fecha', render: (r) => r.dateIso },
                  {
                    key: 'opp',
                    header: 'Rival',
                    render: (r) => (
                      <Link href={`/games/${r.gameId}`} className="text-[var(--accent-primary-text)] hover:underline">
                        {r.isHome ? 'vs' : '@'} {r.opponentTricode}
                      </Link>
                    ),
                  },
                  { key: 'res', header: 'Res', render: (r) => r.result ?? '—' },
                  {
                    key: 'score',
                    header: 'Marcador',
                    isNumeric: true,
                    render: (r) =>
                      r.teamScore !== null && r.oppScore !== null
                        ? `${r.teamScore}-${r.oppScore}`
                        : '—',
                  },
                ]}
              />
            </section>

            <section className="space-y-3">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Próximos partidos
              </h2>
              <StatTable<TeamScheduleGame>
                rows={team.upcomingGames}
                rowKey={(r) => r.gameId}
                emptyTitle="Datos no disponibles"
                columns={[
                  { key: 'date', header: 'Fecha', render: (r) => r.dateIso },
                  {
                    key: 'opp',
                    header: 'Rival',
                    render: (r) => (
                      <Link href={`/games/${r.gameId}`} className="text-[var(--accent-primary-text)] hover:underline">
                        {r.isHome ? 'vs' : '@'} {r.opponentTricode} · {r.opponentName}
                      </Link>
                    ),
                  },
                ]}
              />
            </section>
          </div>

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
        </div>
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
        </section>
      )}

      <AiInsightsPanel
        title="AI Team Insights"
        subtitle="Lectura bajo demanda sobre eficiencia ofensiva/defensiva, plantilla y tendencia reciente."
        buttonLabel="Analizar equipo con IA"
        payload={{ kind: 'team', teamId: id }}
      />
    </div>
  );
}
