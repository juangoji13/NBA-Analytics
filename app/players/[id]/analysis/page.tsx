'use client';

import React, { use, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DataSourceIndicator,
  EmptyState,
  ErrorState,
  LoadingState,
  PerformanceChart,
  PlayerHeader,
  StatCard,
  StatTable,
} from '@/components';
import {
  ANALYSIS_STAT_META,
  computePlayerAnalysis,
  type AnalysisStatKey,
  type PlayerAnalysisFilters,
} from '@/lib/nba/stats-engine';
import { NBA_TEAMS } from '@/lib/nba/teams';
import type { PlayerProfilePayload } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

export default function PlayerAnalysisPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [result, setResult] = useState<DataResult<PlayerProfilePayload> | null>(null);
  const [loading, setLoading] = useState(true);

  const [stat, setStat] = useState<AnalysisStatKey>('pts');
  const [windowSize, setWindowSize] = useState<PlayerAnalysisFilters['window']>('10');
  const [season, setSeason] = useState<string>('all');
  const [venue, setVenue] = useState<PlayerAnalysisFilters['venue']>('all');
  const [opponent, setOpponent] = useState<string>('all');
  const [lineInput, setLineInput] = useState<string>('');

  const loadPlayer = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nba/player/${id}`);
      setResult((await res.json()) as DataResult<PlayerProfilePayload>);
    } catch (err) {
      setResult({
        status: 'unavailable',
        label: 'Pendiente de conexión',
        reason: err instanceof Error ? err.message : 'Error de red consultando análisis',
        expectedSource: 'espn_nba_api',
        checkedAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPlayer();
  }, [loadPlayer]);

  const referenceLine = useMemo(() => {
    const trimmed = lineInput.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }, [lineInput]);

  const filters: PlayerAnalysisFilters = useMemo(
    () => ({ stat, window: windowSize, season, venue, opponent, referenceLine }),
    [stat, windowSize, season, venue, opponent, referenceLine]
  );

  const analysis = useMemo(() => {
    if (result?.status !== 'available') return null;
    return computePlayerAnalysis(result.data.gameLogs, filters);
  }, [result, filters]);

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingState />
        <LoadingState variant="chart" />
      </div>
    );
  }

  if (!result || result.status === 'unavailable' || !analysis) {
    return (
      <ErrorState
        title={result?.status === 'unavailable' ? result.label : 'Datos no disponibles'}
        message={
          result?.status === 'unavailable'
            ? result.reason
            : 'No hay registros reales suficientes para analizar al jugador.'
        }
        onRetry={loadPlayer}
      />
    );
  }

  const statMeta = ANALYSIS_STAT_META[stat];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="tabular-nums text-xs text-[var(--text-muted)]">
          Muestra filtrada:{' '}
          <strong className="text-[var(--text-primary)]">{analysis.playedGames}</strong> partidos
          jugados ({analysis.dnpGames} DNP)
        </span>
        <DataSourceIndicator
          source={{
            provider: 'ESPN NBA API',
            lastUpdatedIso: result.provenance.fetchedAt,
            connected: true,
          }}
          onRefresh={loadPlayer}
        />
      </div>

      <PlayerHeader bio={result.data.bio} activeTab="analysis" />

      {/* Barra de 6 Filtros */}
      <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">
              Estadística
            </label>
            <select
              value={stat}
              onChange={(e) => setStat(e.target.value as AnalysisStatKey)}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              {Object.entries(ANALYSIS_STAT_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.short} — {v.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">
              Ventana
            </label>
            <select
              value={windowSize}
              onChange={(e) => setWindowSize(e.target.value as PlayerAnalysisFilters['window'])}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="5">Últimos 5</option>
              <option value="10">Últimos 10</option>
              <option value="15">Últimos 15</option>
              <option value="20">Últimos 20</option>
              <option value="all">Todos los disponibles</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">
              Temporada
            </label>
            <select
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="all">Todas</option>
              {result.data.availableSeasons.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">
              Condición
            </label>
            <select
              value={venue}
              onChange={(e) => setVenue(e.target.value as PlayerAnalysisFilters['venue'])}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="all">Local y Visitante</option>
              <option value="home">Solo Local</option>
              <option value="away">Solo Visitante</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">
              Rival
            </label>
            <select
              value={opponent}
              onChange={(e) => setOpponent(e.target.value)}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="all">Todos los rivales</option>
              {NBA_TEAMS.map((t) => (
                <option key={t.nbaId} value={t.tricode}>
                  {t.tricode} · {t.nickname}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">
              Línea de referencia ({statMeta.short})
            </label>
            <input
              type="number"
              step="0.5"
              value={lineInput}
              onChange={(e) => setLineInput(e.target.value)}
              placeholder="Ej. 24.5"
              className="tabular-nums mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
        </div>
      </section>

      {/* Bloque Oscuro de Análisis Estadístico (Centro de Análisis) */}
      <section className="space-y-6 rounded-[12px] border border-[var(--border-analysis)] bg-[var(--bg-analysis-dark)] p-6 text-[var(--text-analysis-primary)] lg:p-8">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Panel de Análisis Estadístico — {statMeta.label} ({statMeta.short})
          </h2>
          <p className="mt-1 text-xs text-[var(--text-analysis-secondary)]">
            Cálculos deterministas sobre partidos reales jugados. Las métricas históricas no representan probabilidades futuras garantizadas.
          </p>
        </div>

        {/* Visualizaciones 3, 4 y 5: Hit Rate, Media/Mediana y Desviación Estándar */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard
            darkAnalysis
            label="3. Cumplimiento de línea (Hit Rate)"
            value={
              referenceLine === null
                ? '—'
                : analysis.hitRatePct !== null
                  ? `${analysis.hitRatePct}%`
                  : '—'
            }
            sublabel={
              referenceLine === null
                ? 'Ingresa una línea de referencia arriba para medir Over/Under.'
                : `${analysis.overCount} de ${analysis.playedGames} partidos ≥ ${referenceLine} ${statMeta.unit}`
            }
          />
          <StatCard
            darkAnalysis
            label="4. Media y Mediana"
            value={analysis.mean !== null ? `${analysis.mean}` : '—'}
            unit={statMeta.unit}
            sublabel={
              analysis.median !== null
                ? `Mediana (P50): ${analysis.median} ${statMeta.unit} · Comparar ambas evita sesgo por partidos atípicos.`
                : 'Datos no disponibles'
            }
          />
          <StatCard
            darkAnalysis
            label="5. Desviación estándar (σ)"
            value={analysis.stdDev !== null ? `${analysis.stdDev}` : '—'}
            unit={statMeta.unit}
            sublabel={
              analysis.playedGames < 2
                ? 'Se requieren al menos 2 partidos para calcular dispersión.'
                : `Rango observado: ${analysis.minVal}–${analysis.maxVal} ${statMeta.unit} · CV: ${analysis.cvPct ?? '—'}%`
            }
          />
        </div>
      </section>

      {/* Visualización 1: Evolución partido a partido */}
      <PerformanceChart
        title={`1. Evolución partido a partido (${statMeta.short})`}
        subtitle="Muestra la tendencia reciente, rachas y volatilidad cronológica frente a la línea."
        unit={statMeta.unit}
        referenceLine={referenceLine}
        data={analysis.series.map((s) => ({
          label: s.dateLabel,
          sublabel: s.matchupLabel,
          value: s.value,
          isOver: s.isOver,
        }))}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Visualización 2: Distribución por rangos */}
        <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-sm)]">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                2. Distribución de resultados ({statMeta.short})
              </h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Frecuencia de partidos por intervalo de {statMeta.unit}.
              </p>
            </div>
            <span className="text-xs text-[var(--text-muted)]">Unidad: partidos</span>
          </div>

          {analysis.histogram.length === 0 ? (
            <EmptyState title="Datos no disponibles para generar distribución" compact />
          ) : (
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.histogram}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                  <XAxis dataKey="range" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(v: number) => [`${v} partidos`, 'Frecuencia']}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={42}>
                    {analysis.histogram.map((b, i) => (
                      <Cell key={i} fill={b.containsLine ? '#F47735' : '#1464A5'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Visualización 7: Minutos y participación */}
        <PerformanceChart
          title="7. Minutos y participación"
          subtitle={`Promedio: ${analysis.avgMinutes ?? '—'} min · Jugados: ${analysis.playedGames} · DNP: ${analysis.dnpGames}`}
          unit="minutos"
          data={analysis.series.map((s) => ({
            label: s.dateLabel,
            sublabel: s.matchupLabel,
            value: s.min ?? 0,
          }))}
          height={220}
        />
      </div>

      {/* Visualización 6: Comparación contra el rival */}
      <section className="space-y-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            6. Comparación contra el rival
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Evalúa el rendimiento específico frente a un oponente respecto al promedio general del jugador.
          </p>
        </div>

        {opponent === 'all' ? (
          <EmptyState
            title="Selecciona un rival en los filtros"
            description="Elige una franquicia específica en el filtro 'Rival' para comparar el promedio directo contra su media general."
            compact
          />
        ) : !analysis.opponentSummary || analysis.opponentSummary.games === 0 ? (
          <EmptyState
            title="Sin enfrentamientos registrados bajo los filtros actuales"
            description={`No existen partidos jugados contra ${opponent} en la temporada seleccionada.`}
            compact
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label={`Promedio vs ${analysis.opponentSummary.opponent}`}
                value={analysis.opponentSummary.opponentAvg}
                unit={statMeta.unit}
                sublabel={`Muestra: ${analysis.opponentSummary.games} partidos`}
              />
              <StatCard
                label="Promedio general (temporada)"
                value={analysis.opponentSummary.overallAvg}
                unit={statMeta.unit}
              />
              <StatCard
                label="Diferencial vs rival"
                value={
                  analysis.opponentSummary.opponentAvg !== null &&
                  analysis.opponentSummary.overallAvg !== null
                    ? Number(
                        (
                          analysis.opponentSummary.opponentAvg -
                          analysis.opponentSummary.overallAvg
                        ).toFixed(2)
                      )
                    : null
                }
                unit={statMeta.unit}
              />
            </div>

            <StatTable
              rows={analysis.opponentSummary.recentGames}
              rowKey={(r, i) => `${r.dateIso}-${i}`}
              columns={[
                { key: 'date', header: 'Fecha', render: (r) => r.dateIso },
                { key: 'venue', header: 'Condición', render: (r) => (r.isHome ? 'Local' : 'Visitante') },
                { key: 'min', header: 'MIN', isNumeric: true, render: (r) => r.min ?? '—' },
                { key: 'val', header: statMeta.short, isNumeric: true, render: (r) => r.value },
              ]}
            />
          </div>
        )}
      </section>
    </div>
  );
}
