'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, Tv } from 'lucide-react';
import {
  DataSourceIndicator,
  EmptyState,
  ErrorState,
  InjuryBadge,
  LoadingState,
  MarketSelector,
  StatTable,
} from '@/components';
import type { GameDetailPayload, GamePlayerBoxRow, GameRecentFormItem } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

type GameTab = 'resumen' | 'equipos' | 'jugadores' | 'lesiones' | 'mercados' | 'predicciones';

const TABS: Array<{ id: GameTab; label: string }> = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'equipos', label: 'Equipos' },
  { id: 'jugadores', label: 'Jugadores' },
  { id: 'lesiones', label: 'Lesiones' },
  { id: 'mercados', label: 'Mercados' },
  { id: 'predicciones', label: 'Predicciones' },
];

export default function GameDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [result, setResult] = useState<DataResult<GameDetailPayload> | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<GameTab>('resumen');

  const loadGame = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nba/games/${id}`);
      setResult((await res.json()) as DataResult<GameDetailPayload>);
    } catch (err) {
      setResult({
        status: 'unavailable',
        label: 'Pendiente de conexión',
        reason: err instanceof Error ? err.message : 'Error consultando partido',
        expectedSource: 'espn_nba_api',
        checkedAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadGame();
  }, [loadGame]);

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingState />
        <LoadingState variant="table" rows={6} />
      </div>
    );
  }

  if (!result || result.status === 'unavailable') {
    return (
      <ErrorState
        title={result?.label ?? 'Datos no disponibles'}
        message={result?.reason ?? 'No se pudo cargar la ficha del partido.'}
        onRetry={loadGame}
      />
    );
  }

  const {
    summary,
    quarterScores,
    teamStats,
    awayPlayers,
    homePlayers,
    injuries,
    awayRecentGames,
    homeRecentGames,
  } = result.data;

  const boxColumns = [
    {
      key: 'name',
      header: 'Jugador',
      stickyLeft: true,
      render: (r: GamePlayerBoxRow) => (
        <Link
          href={`/players/${r.playerId}`}
          className="font-medium text-[var(--accent-primary-text)] hover:underline"
        >
          {r.name}
          {r.position ? ` · ${r.position}` : ''}
        </Link>
      ),
    },
    {
      key: 'min',
      header: 'MIN',
      isNumeric: true,
      render: (r: GamePlayerBoxRow) => (r.didNotPlay ? 'DNP' : r.min ?? '—'),
    },
    { key: 'pts', header: 'PTS', isNumeric: true, render: (r: GamePlayerBoxRow) => r.pts ?? '—' },
    { key: 'reb', header: 'REB', isNumeric: true, render: (r: GamePlayerBoxRow) => r.reb ?? '—' },
    { key: 'ast', header: 'AST', isNumeric: true, render: (r: GamePlayerBoxRow) => r.ast ?? '—' },
    { key: 'fg', header: 'FG', isNumeric: true, render: (r: GamePlayerBoxRow) => r.fg ?? '—' },
    { key: 'tp', header: '3PT', isNumeric: true, render: (r: GamePlayerBoxRow) => r.tp ?? '—' },
    { key: 'ft', header: 'FT', isNumeric: true, render: (r: GamePlayerBoxRow) => r.ft ?? '—' },
    { key: 'stl', header: 'STL', isNumeric: true, render: (r: GamePlayerBoxRow) => r.stl ?? '—' },
    { key: 'blk', header: 'BLK', isNumeric: true, render: (r: GamePlayerBoxRow) => r.blk ?? '—' },
    { key: 'tov', header: 'TOV', isNumeric: true, render: (r: GamePlayerBoxRow) => r.tov ?? '—' },
    { key: 'pm', header: '+/-', isNumeric: true, render: (r: GamePlayerBoxRow) => r.plusMinus ?? '—' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/games"
          className="text-xs font-medium text-[var(--accent-primary-text)] hover:underline"
        >
          ← Volver a cartelera
        </Link>
        <DataSourceIndicator
          source={{
            provider: 'ESPN NBA API',
            lastUpdatedIso: result.provenance.fetchedAt,
            connected: true,
            isLive: summary.status === 'live',
          }}
          onRefresh={loadGame}
        />
      </div>

      {/* Matchup Hero Header */}
      <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-sm)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4 text-xs text-[var(--text-muted)]">
          <span className="tabular-nums font-semibold text-[var(--text-primary)]">
            {summary.clockDetail ?? summary.startTimeIso.slice(0, 10)}
          </span>
          <div className="flex flex-wrap items-center gap-4">
            {summary.venue ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {summary.venue}
              </span>
            ) : null}
            {summary.broadcast ? (
              <span className="inline-flex items-center gap-1">
                <Tv className="h-3.5 w-3.5" />
                {summary.broadcast}
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3 md:items-center">
          {/* Visitante */}
          <div className="flex items-center gap-4">
            {summary.awayTeam.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={summary.awayTeam.logoUrl} alt={summary.awayTeam.name} className="h-14 w-14 object-contain" />
            ) : null}
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">Visitante</p>
              <h1 className="text-lg font-semibold text-[var(--text-primary)]">{summary.awayTeam.name}</h1>
              <p className="tabular-nums text-xs text-[var(--text-muted)]">
                Récord: {summary.awayTeam.record ?? '—'}
              </p>
            </div>
          </div>

          {/* Marcador */}
          <div className="flex items-center justify-center gap-6 text-center">
            <span className="tabular-nums text-3xl font-semibold text-[var(--text-primary)]">
              {summary.awayTeam.score !== null ? summary.awayTeam.score : '—'}
            </span>
            <span className="text-sm font-medium text-[var(--text-muted)]">@</span>
            <span className="tabular-nums text-3xl font-semibold text-[var(--text-primary)]">
              {summary.homeTeam.score !== null ? summary.homeTeam.score : '—'}
            </span>
          </div>

          {/* Local */}
          <div className="flex items-center gap-4 md:flex-row-reverse md:text-right">
            {summary.homeTeam.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={summary.homeTeam.logoUrl} alt={summary.homeTeam.name} className="h-14 w-14 object-contain" />
            ) : null}
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">Local</p>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">{summary.homeTeam.name}</h2>
              <p className="tabular-nums text-xs text-[var(--text-muted)]">
                Récord: {summary.homeTeam.record ?? '—'}
              </p>
            </div>
          </div>
        </div>

        {/* 6 Pestañas */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`transition-functional rounded-[8px] border px-3.5 py-1.5 text-sm font-medium ${
                activeTab === tab.id
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-interactive-hover)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Contenido de cada pestaña */}
      {activeTab === 'resumen' ? (
        <div className="space-y-6">
          <section className="space-y-3">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Marcador por períodos
            </h3>
            {!quarterScores ? (
              <EmptyState
                title="Datos no disponibles"
                description="Los parciales por cuarto estarán disponibles cuando comience el encuentro."
                compact
              />
            ) : (
              <div className="overflow-x-auto rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-muted)]">
                      <th className="px-4 py-3 text-left font-medium">Equipo</th>
                      {quarterScores.headers.map((h) => (
                        <th key={h} className="px-4 py-3 text-right font-medium">
                          {h}
                        </th>
                      ))}
                      <th className="px-4 py-3 text-right font-semibold text-[var(--text-primary)]">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { team: summary.awayTeam, quarters: quarterScores.away },
                      { team: summary.homeTeam, quarters: quarterScores.home },
                    ].map((row) => (
                      <tr key={row.team.tricode} className="border-b border-[var(--border-subtle)] last:border-b-0">
                        <td className="px-4 py-3 font-semibold">{row.team.tricode}</td>
                        {row.quarters.map((q, i) => (
                          <td key={i} className="tabular-nums px-4 py-3 text-right">
                            {q}
                          </td>
                        ))}
                        <td className="tabular-nums px-4 py-3 text-right font-semibold">
                          {row.team.score ?? '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Comparación rápida del partido
            </h3>
            {teamStats.length === 0 ? (
              <EmptyState
                title="Datos no disponibles"
                description="Las estadísticas colectivas se publican durante y después del partido."
                compact
              />
            ) : (
              <StatTable
                rows={teamStats.slice(0, 10)}
                rowKey={(r) => r.label}
                columns={[
                  { key: 'away', header: summary.awayTeam.tricode, isNumeric: true, render: (r) => r.awayValue },
                  { key: 'stat', header: 'Métrica', align: 'center', render: (r) => r.label },
                  { key: 'home', header: summary.homeTeam.tricode, isNumeric: true, render: (r) => r.homeValue },
                ]}
              />
            )}
          </section>
        </div>
      ) : null}

      {activeTab === 'equipos' ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {[
            { team: summary.awayTeam, games: awayRecentGames },
            { team: summary.homeTeam, games: homeRecentGames },
          ].map((side) => (
            <section key={side.team.tricode} className="space-y-4">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Últimos partidos — {side.team.name}
              </h3>
              <StatTable<GameRecentFormItem>
                rows={side.games}
                rowKey={(r, i) => `${side.team.tricode}-${r.dateIso}-${i}`}
                emptyTitle="Datos no disponibles"
                emptyDescription="ESPN no publicó historial reciente en el resumen de este encuentro."
                columns={[
                  { key: 'date', header: 'Fecha', render: (r) => r.dateIso },
                  { key: 'opp', header: 'Rival', render: (r) => `${r.isHome ? 'vs' : '@'} ${r.opponentTricode}` },
                  { key: 'res', header: 'Res', render: (r) => r.result ?? '—' },
                  { key: 'score', header: 'Marcador', isNumeric: true, render: (r) => r.score },
                ]}
              />
            </section>
          ))}
        </div>
      ) : null}

      {activeTab === 'jugadores' ? (
        <div className="space-y-8">
          {[
            { team: summary.awayTeam, players: awayPlayers },
            { team: summary.homeTeam, players: homePlayers },
          ].map((side) => (
            <section key={side.team.tricode} className="space-y-4">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Box Score — {side.team.name}
              </h3>
              <StatTable<GamePlayerBoxRow>
                rows={side.players}
                rowKey={(r) => r.playerId}
                emptyTitle="Datos no disponibles"
                emptyDescription="El box score individual estará disponible al iniciar el partido."
                columns={boxColumns}
              />
            </section>
          ))}
        </div>
      ) : null}

      {activeTab === 'lesiones' ? (
        <section className="space-y-4">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            Reporte oficial de lesiones y disponibilidad
          </h3>
          {injuries.length === 0 ? (
            <EmptyState
              title="Sin bajas reportadas o reporte pendiente"
              description="La fuente oficial no registra jugadores lesionados para este encuentro."
              compact
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {injuries.map((inj, i) => (
                <div
                  key={`${inj.playerName}-${i}`}
                  className="flex items-start justify-between gap-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {inj.playerId ? (
                        <Link href={`/players/${inj.playerId}`} className="hover:text-[var(--accent-primary-text)] hover:underline">
                          {inj.playerName}
                        </Link>
                      ) : (
                        inj.playerName
                      )}{' '}
                      <span className="text-xs font-normal text-[var(--text-muted)]">· {inj.teamTricode}</span>
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {inj.reason ?? 'Sin detalle médico publicado'}
                    </p>
                    {inj.updatedAt ? (
                      <p className="tabular-nums mt-1 text-[11px] text-[var(--text-muted)]">
                        Actualizado: {inj.updatedAt.slice(0, 10)}
                      </p>
                    ) : null}
                  </div>
                  <InjuryBadge statusLevel={inj.status} reason={inj.reason} updatedAtIso={inj.updatedAt} />
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {activeTab === 'mercados' ? <MarketSelector /> : null}

      {activeTab === 'predicciones' ? (
        <EmptyState
          title="Pendiente de conexión"
          description="Los modelos estadísticos por partido y escenarios de disponibilidad se habilitarán en la Etapa 7 (Centro de Análisis)."
        />
      ) : null}
    </div>
  );
}
