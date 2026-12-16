'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import {
  AiInsightsPanel,
  EmptyState,
  ErrorState,
  LoadingState,
  PlayerHeader,
  StatCard,
  StatTable,
} from '@/components';
import type { PlayerGameLogEntry, PlayerProfilePayload, PlayerStatLine } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

function fmtStat(val: number | null | undefined, suffix = ''): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return `${val}${suffix}`;
}

export default function PlayerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [result, setResult] = useState<DataResult<PlayerProfilePayload> | null>(null);
  const [loading, setLoading] = useState(true);

  const loadPlayer = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nba/player/${id}`);
      setResult((await res.json()) as DataResult<PlayerProfilePayload>);
    } catch (err) {
      setResult({
        status: 'unavailable',
        label: 'Pendiente de conexión',
        reason: err instanceof Error ? err.message : 'Error de red consultando perfil',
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

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingState />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <LoadingState />
          <LoadingState />
          <LoadingState />
          <LoadingState />
        </div>
        <LoadingState variant="table" rows={6} />
      </div>
    );
  }

  if (!result || result.status === 'unavailable') {
    return (
      <ErrorState
        title={result?.label ?? 'Datos no disponibles'}
        message={result?.reason ?? 'No se pudo cargar el perfil oficial del jugador.'}
        onRetry={loadPlayer}
      />
    );
  }

  const { bio, currentSeason, advancedStats, seasonHistory, gameLogs } = result.data;
  const prevSeason = seasonHistory.length >= 2 ? seasonHistory[1] : null;
  const delta = (curr: number | null | undefined, prev: number | null | undefined) => {
    if (curr === null || curr === undefined || prev === null || prev === undefined) return null;
    return Number((curr - prev).toFixed(1));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[var(--text-muted)]">
          Temporada activa: <strong className="text-[var(--text-primary)]">{result.provenance.season}</strong>
        </span>
      </div>

      <PlayerHeader bio={bio} activeTab="profile" />

      {/* Promedios de temporada */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Estadísticas de temporada {currentSeason?.season ?? result.provenance.season}
        </h2>
        {!currentSeason ? (
          <EmptyState
            title="Datos no disponibles"
            description="La fuente oficial no reporta promedios de temporada actual para este jugador."
            compact
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard
              label="Puntos (PTS)"
              value={fmtStat(currentSeason.pts)}
              trend={{ delta: delta(currentSeason.pts, prevSeason?.pts), label: 'vs ant' }}
            />
            <StatCard
              label="Rebotes (REB)"
              value={fmtStat(currentSeason.reb)}
              trend={{ delta: delta(currentSeason.reb, prevSeason?.reb), label: 'vs ant' }}
            />
            <StatCard
              label="Asistencias (AST)"
              value={fmtStat(currentSeason.ast)}
              trend={{ delta: delta(currentSeason.ast, prevSeason?.ast), label: 'vs ant' }}
            />
            <StatCard label="Triples (3PM)" value={fmtStat(currentSeason.tpm)} />
            <StatCard label="Reb. Ofensivos (OREB)" value={fmtStat(currentSeason.oreb)} />
            <StatCard label="Reb. Defensivos (DREB)" value={fmtStat(currentSeason.dreb)} />
            <StatCard label="Robos (STL)" value={fmtStat(currentSeason.stl)} />
            <StatCard label="Tapones (BLK)" value={fmtStat(currentSeason.blk)} />
            <StatCard label="Pérdidas (TOV)" value={fmtStat(currentSeason.tov)} />
            <StatCard label="Faltas (PF)" value={fmtStat(currentSeason.pf)} />
            <StatCard label="Minutos (MIN)" value={fmtStat(currentSeason.min)} />
            <StatCard label="Tiros Campo (FG%)" value={fmtStat(currentSeason.fgPct, '%')} />
            <StatCard label="Triples (3P%)" value={fmtStat(currentSeason.tpPct, '%')} />
            <StatCard label="Tiros Libres (FT%)" value={fmtStat(currentSeason.ftPct, '%')} />
            <StatCard label="Partidos (GP)" value={fmtStat(currentSeason.gp)} />
          </div>
        )}
      </section>

      {/* Estadísticas avanzadas */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Estadísticas avanzadas
        </h2>
        {!advancedStats ? (
          <EmptyState
            title="Datos no disponibles"
            description="Las métricas avanzadas (TS%, USG%, PER, ORtg/DRtg) no están disponibles para este perfil en este momento."
            compact
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <StatCard label="TS%" value={advancedStats.tsPct ?? '—'} unit="%" />
            <StatCard label="USG%" value={advancedStats.usgPct ?? '—'} unit="%" />
            <StatCard label="PER" value={advancedStats.per ?? '—'} />
            <StatCard label="ORtg" value={advancedStats.ortg ?? '—'} />
            <StatCard label="DRtg" value={advancedStats.drtg ?? '—'} />
          </div>
        )}
      </section>

      {/* Comparaciones por temporada */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Comparación por temporada
        </h2>
        <StatTable<PlayerStatLine>
          rows={seasonHistory}
          rowKey={(r, i) => `${r.season}-${i}`}
          emptyTitle="Datos no disponibles"
          emptyDescription="No hay historial de temporadas publicado en la fuente oficial."
          columns={[
            { key: 'season', header: 'Temporada', stickyLeft: true, render: (r) => r.season || '—' },
            { key: 'team', header: 'Equipo', render: (r) => r.teamTricode ?? '—' },
            { key: 'gp', header: 'GP', isNumeric: true, render: (r) => fmtStat(r.gp) },
            { key: 'min', header: 'MIN', isNumeric: true, render: (r) => fmtStat(r.min) },
            { key: 'pts', header: 'PTS', isNumeric: true, render: (r) => fmtStat(r.pts) },
            { key: 'reb', header: 'REB', isNumeric: true, render: (r) => fmtStat(r.reb) },
            { key: 'oreb', header: 'OREB', isNumeric: true, render: (r) => fmtStat(r.oreb) },
            { key: 'dreb', header: 'DREB', isNumeric: true, render: (r) => fmtStat(r.dreb) },
            { key: 'ast', header: 'AST', isNumeric: true, render: (r) => fmtStat(r.ast) },
            { key: 'tpm', header: '3PM', isNumeric: true, render: (r) => fmtStat(r.tpm) },
            { key: 'stl', header: 'STL', isNumeric: true, render: (r) => fmtStat(r.stl) },
            { key: 'blk', header: 'BLK', isNumeric: true, render: (r) => fmtStat(r.blk) },
            { key: 'tov', header: 'TOV', isNumeric: true, render: (r) => fmtStat(r.tov) },
            { key: 'pf', header: 'PF', isNumeric: true, render: (r) => fmtStat(r.pf) },
            { key: 'fgPct', header: 'FG%', isNumeric: true, render: (r) => fmtStat(r.fgPct, '%') },
            { key: 'tpPct', header: '3P%', isNumeric: true, render: (r) => fmtStat(r.tpPct, '%') },
            { key: 'ftPct', header: 'FT%', isNumeric: true, render: (r) => fmtStat(r.ftPct, '%') },
          ]}
        />
      </section>

      {/* Historial de partidos */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Historial de partidos recientes
        </h2>
        <StatTable<PlayerGameLogEntry>
          rows={gameLogs.slice(0, 20)}
          rowKey={(r) => r.gameId}
          emptyTitle="Datos no disponibles"
          emptyDescription="Sin registros de partidos recientes en la fuente oficial."
          columns={[
            { key: 'date', header: 'Fecha', stickyLeft: true, render: (r) => r.dateIso },
            {
              key: 'matchup',
              header: 'Rival',
              render: (r) => `${r.isHome ? 'vs' : '@'} ${r.opponentTricode}`,
            },
            {
              key: 'res',
              header: 'Resultado',
              render: (r) =>
                r.result ? `${r.result} ${r.scoreLabel ?? ''}` : '—',
            },
            { key: 'min', header: 'MIN', isNumeric: true, render: (r) => fmtStat(r.min) },
            { key: 'pts', header: 'PTS', isNumeric: true, render: (r) => fmtStat(r.pts) },
            { key: 'reb', header: 'REB', isNumeric: true, render: (r) => fmtStat(r.reb) },
            { key: 'oreb', header: 'OREB', isNumeric: true, render: (r) => fmtStat(r.oreb) },
            { key: 'dreb', header: 'DREB', isNumeric: true, render: (r) => fmtStat(r.dreb) },
            { key: 'ast', header: 'AST', isNumeric: true, render: (r) => fmtStat(r.ast) },
            { key: 'tpm', header: '3PM', isNumeric: true, render: (r) => fmtStat(r.tpm) },
            { key: 'stl', header: 'STL', isNumeric: true, render: (r) => fmtStat(r.stl) },
            { key: 'blk', header: 'BLK', isNumeric: true, render: (r) => fmtStat(r.blk) },
            { key: 'tov', header: 'TOV', isNumeric: true, render: (r) => fmtStat(r.tov) },
            { key: 'pf', header: 'PF', isNumeric: true, render: (r) => fmtStat(r.pf) },
            { key: 'pm', header: '+/-', isNumeric: true, render: (r) => fmtStat(r.plusMinus) },
          ]}
        />
      </section>

      <AiInsightsPanel
        title="AI Player Insights"
        subtitle="Interpretación bajo demanda de consistencia, media vs mediana y rendimiento reciente."
        buttonLabel="Analizar jugador con IA"
        payload={{ kind: 'player', playerId: id, stat: 'pts', windowSize: 10 }}
      />
    </div>
  );
}
