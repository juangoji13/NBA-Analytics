'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { EmptyState, ErrorState, InjuryBadge, LoadingState, PageHeader, StatCard } from '@/components';
import { buildScenarioProjection, compareTeamsDeterministic } from '@/lib/nba/analysis-center';
import { NBA_TEAMS } from '@/lib/nba/teams';
import type { TeamDetailPayload } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

export default function AnalysisCenterPage() {
  const [teamA, setTeamA] = useState('BOS');
  const [teamB, setTeamB] = useState('LAL');
  const [dataA, setDataA] = useState<TeamDetailPayload | null>(null);
  const [dataB, setDataB] = useState<TeamDetailPayload | null>(null);
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [teamsError, setTeamsError] = useState<string | null>(null);
  const [baselineMean, setBaselineMean] = useState('');
  const [sampleSize, setSampleSize] = useState('');
  const [missingUsage, setMissingUsage] = useState('');

  const loadTeams = useCallback(() => {
    setLoadingTeams(true);
    setTeamsError(null);
    Promise.all([
      fetch(`/api/nba/teams/${teamA}`).then((r) => {
        if (!r.ok) throw new Error('HTTP error');
        return r.json() as Promise<DataResult<TeamDetailPayload>>;
      }),
      fetch(`/api/nba/teams/${teamB}`).then((r) => {
        if (!r.ok) throw new Error('HTTP error');
        return r.json() as Promise<DataResult<TeamDetailPayload>>;
      }),
    ])
      .then(([resA, resB]) => {
        setDataA(resA.status === 'available' ? resA.data : null);
        setDataB(resB.status === 'available' ? resB.data : null);
      })
      .catch(() => setTeamsError('No fue posible cargar el contexto real de los equipos.'))
      .finally(() => setLoadingTeams(false));
  }, [teamA, teamB]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  const matchupComparison = useMemo(() => {
    if (!dataA?.ppg || !dataA?.oppPpg || !dataB?.ppg || !dataB?.oppPpg) return null;
    return compareTeamsDeterministic(
      {
        tricode: dataA.tricode,
        ppg: dataA.ppg,
        oppPpg: dataA.oppPpg,
        pace: 99,
        sampleSize: dataA.sampleSizeGames,
      },
      {
        tricode: dataB.tricode,
        ppg: dataB.ppg,
        oppPpg: dataB.oppPpg,
        pace: 99,
        sampleSize: dataB.sampleSizeGames,
      }
    );
  }, [dataA, dataB]);

  const injuriesA = useMemo(
    () =>
      (dataA?.roster ?? []).filter(
        (p) => p.injuryStatus !== 'AVAILABLE' && p.injuryStatus !== 'UNKNOWN'
      ),
    [dataA]
  );
  const injuriesB = useMemo(
    () =>
      (dataB?.roster ?? []).filter(
        (p) => p.injuryStatus !== 'AVAILABLE' && p.injuryStatus !== 'UNKNOWN'
      ),
    [dataB]
  );

  const scenario = useMemo(() => {
    const mean = Number(baselineMean);
    const n = Number(sampleSize);
    const usage = Number(missingUsage);
    if (!Number.isFinite(mean) || mean <= 0 || !Number.isFinite(n) || n < 1) {
      return null;
    }
    return buildScenarioProjection({
      baselineMean: mean,
      sampleSize: n,
      missingStarterUsagePct: Number.isFinite(usage) ? usage : 0,
    });
  }, [baselineMean, sampleSize, missingUsage]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Centro de Análisis"
        subtitle="Espacio oscuro de análisis avanzado, escenarios de disponibilidad y comparación determinista."
      />

      <section className="space-y-6 rounded-[12px] border border-[var(--border-analysis)] bg-[var(--bg-analysis-dark)] p-6 text-[var(--text-analysis-primary)] lg:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Simulador de escenarios de disponibilidad</h2>
            <p className="mt-1 text-xs text-[var(--text-analysis-secondary)]">
              Estima el impacto de redistribución de uso cuando falta un titular. Siempre etiquetado como estimación determinista.
            </p>
          </div>
          <span className="rounded-[4px] border border-[var(--border-analysis)] bg-[var(--bg-analysis-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-analysis-secondary)]">
            Modelo: v1.0.0-usage-redistribution
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-xs text-[var(--text-analysis-secondary)]">Equipo A</label>
            <select
              value={teamA}
              onChange={(e) => setTeamA(e.target.value)}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-analysis)] bg-[var(--bg-analysis-surface)] px-3 py-2 text-sm text-white"
            >
              {NBA_TEAMS.map((t) => (
                <option key={t.nbaId} value={t.tricode}>
                  {t.tricode} · {t.nickname}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-analysis-secondary)]">Equipo B</label>
            <select
              value={teamB}
              onChange={(e) => setTeamB(e.target.value)}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-analysis)] bg-[var(--bg-analysis-surface)] px-3 py-2 text-sm text-white"
            >
              {NBA_TEAMS.map((t) => (
                <option key={t.nbaId} value={t.tricode}>
                  {t.tricode} · {t.nickname}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-analysis-secondary)]">
              Media base del jugador
            </label>
            <input
              type="number"
              step="0.5"
              value={baselineMean}
              onChange={(e) => setBaselineMean(e.target.value)}
              placeholder="Ej. 24.5"
              className="tabular-nums mt-1.5 w-full rounded-[8px] border border-[var(--border-analysis)] bg-[var(--bg-analysis-surface)] px-3 py-2 text-sm text-white placeholder:text-[var(--text-analysis-secondary)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-analysis-secondary)]">
              Muestra (partidos)
            </label>
            <input
              type="number"
              min="1"
              value={sampleSize}
              onChange={(e) => setSampleSize(e.target.value)}
              placeholder="Ej. 15"
              className="tabular-nums mt-1.5 w-full rounded-[8px] border border-[var(--border-analysis)] bg-[var(--bg-analysis-surface)] px-3 py-2 text-sm text-white placeholder:text-[var(--text-analysis-secondary)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-analysis-secondary)]">
              Uso % del titular ausente
            </label>
            <input
              type="number"
              min="0"
              max="45"
              value={missingUsage}
              onChange={(e) => setMissingUsage(e.target.value)}
              placeholder="Ej. 25"
              className="tabular-nums mt-1.5 w-full rounded-[8px] border border-[var(--border-analysis)] bg-[var(--bg-analysis-surface)] px-3 py-2 text-sm text-white placeholder:text-[var(--text-analysis-secondary)]"
            />
          </div>
        </div>

        {scenario ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <StatCard
              darkAnalysis
              label="Media base observada"
              value={scenario.baselineMean}
              sublabel={`Muestra declarada: ${scenario.sampleSize} partidos`}
            />
            <StatCard
              darkAnalysis
              label="Proyección ajustada (Estimación)"
              value={scenario.adjustedMean}
              sublabel={`Uplift estimado: +${scenario.upliftPct}% · ${scenario.modelVersion}`}
            />
            <StatCard
              darkAnalysis
              label="Total proyectado del cruce (Estimación)"
              value={matchupComparison ? matchupComparison.expectedTotalPaceAdjusted : '—'}
              unit={matchupComparison ? 'PTS' : undefined}
              sublabel={
                matchupComparison
                  ? `${teamA} (${matchupComparison.expectedPointsTeamA}) vs ${teamB} (${matchupComparison.expectedPointsTeamB})`
                  : `${teamA} vs ${teamB} · Esperando datos de equipos`
              }
            />
          </div>
        ) : null}

        {loadingTeams ? (
          <LoadingState />
        ) : teamsError ? (
          <ErrorState message={teamsError} onRetry={loadTeams} compact />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              { code: teamA, data: dataA, injuries: injuriesA },
              { code: teamB, data: dataB, injuries: injuriesB },
            ].map(({ code, data, injuries }) => (
              <div
                key={code}
                className="rounded-[8px] border border-[var(--border-analysis)] bg-[var(--bg-analysis-surface)] p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-white">
                    {data?.fullName ?? code} ({data?.recordSummary ?? '—'})
                  </p>
                  <span className="tabular-nums text-xs text-[var(--text-analysis-secondary)]">
                    PPG {data?.ppg ?? '—'} · OPP {data?.oppPpg ?? '—'}
                  </span>
                </div>
                <p className="mt-2 text-xs font-medium text-[var(--text-analysis-secondary)]">
                  Bajas / dudas reportadas ({injuries.length})
                </p>
                {injuries.length === 0 ? (
                  <p className="mt-1 text-xs text-[var(--text-analysis-secondary)]">
                    Sin bajas reportadas en la plantilla actual.
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {injuries.slice(0, 6).map((p) => (
                      <div key={p.playerId} className="flex items-center gap-1.5 text-xs text-white">
                        <span>{p.fullName}</span>
                        <InjuryBadge statusLevel={p.injuryStatus} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <EmptyState
        title="Análisis histórico avanzado: Pendiente de conexión"
        description="Los enfrentamientos históricos, ritmo de juego (Pace) y métricas ofensivas/defensivas se mostrarán al habilitar el módulo de análisis avanzado."
      />
    </div>
  );
}
