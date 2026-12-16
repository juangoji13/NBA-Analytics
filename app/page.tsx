'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Star, Users } from 'lucide-react';
import {
  DataSourceIndicator,
  DateMetaStrip,
  EmptyState,
  ErrorState,
  GameCard,
  InjuryBadge,
  LoadingState,
  PageHeader,
  TeamCard,
} from '@/components';
import { getBogotaDateIso } from '@/lib/nba/date-time';
import { NBA_TEAMS } from '@/lib/nba/teams';
import type { DashboardPayload } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

const FAVORITES_KEY = 'nba-analytics:favorite-teams:v1';

export default function DashboardPage() {
  const [result, setResult] = useState<DataResult<DashboardPayload> | null>(null);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showTeamPicker, setShowTeamPicker] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITES_KEY);
      if (raw) setFavorites(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/nba/dashboard');
      const json = (await res.json()) as DataResult<DashboardPayload>;
      setResult(json);
    } catch (err) {
      setResult({
        status: 'unavailable',
        label: 'Pendiente de conexión',
        reason: err instanceof Error ? err.message : 'Error de red consultando el servidor',
        expectedSource: 'espn_nba_api',
        checkedAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function toggleFavorite(tricode: string) {
    setFavorites((prev) => {
      const next = prev.includes(tricode)
        ? prev.filter((t) => t !== tricode)
        : [...prev, tricode];
      try {
        window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  const todayIso = getBogotaDateIso(0);
  const favoriteTeamObjects = NBA_TEAMS.filter((t) => favorites.includes(t.tricode));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard NBA"
        subtitle="Panorama de la jornada, resultados verificados y acceso directo al análisis estadístico."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <DateMetaStrip dateIso={result?.status === 'available' ? result.data.dateIso : todayIso} />
            <DataSourceIndicator
              source={{
                provider: 'ESPN NBA API',
                lastUpdatedIso:
                  result?.status === 'available'
                    ? result.provenance.fetchedAt
                    : result?.checkedAt ?? new Date().toISOString(),
                connected: result?.status === 'available',
                isLive:
                  result?.status === 'available' &&
                  result.data.scheduledGames.some((g) => g.status === 'live'),
              }}
              onRefresh={loadDashboard}
            />
          </div>
        }
      />

      {/* Accesos rápidos */}
      <section className="flex flex-wrap items-center gap-3">
        <Link
          href="/players"
          className="transition-functional inline-flex items-center gap-2 rounded-[8px] border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
        >
          <Users className="h-4 w-4" />
          Explorar jugadores
        </Link>
        <button
          type="button"
          onClick={() => setShowTeamPicker((v) => !v)}
          className="transition-functional inline-flex items-center gap-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
        >
          <Star className="h-4 w-4 text-[var(--accent-cta)]" />
          {showTeamPicker ? 'Ocultar selector de equipos' : 'Gestionar equipos favoritos'}
        </button>
      </section>

      {showTeamPicker ? (
        <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Franquicias oficiales de la NBA (30 equipos)
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Selecciona tus equipos favoritos para seguimiento rápido en el Dashboard.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {NBA_TEAMS.map((team) => (
              <TeamCard
                key={team.nbaId}
                team={team}
                isFavorite={favorites.includes(team.tricode)}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        </section>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <LoadingState />
          <LoadingState />
          <LoadingState />
        </div>
      ) : result?.status === 'unavailable' ? (
        <ErrorState
          title={result.label}
          message={`No fue posible obtener datos reales de la jornada (${result.reason}). Nunca se muestran partidos ni estadísticas ficticias.`}
          onRetry={loadDashboard}
        />
      ) : result?.status === 'available' ? (
        <>
          {/* Partidos programados / en vivo */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Partidos programados hoy
              </h2>
              <span className="tabular-nums text-xs text-[var(--text-muted)]">
                {result.data.scheduledGames.length} encuentros
              </span>
            </div>
            {result.data.scheduledGames.length === 0 ? (
              <EmptyState
                title="Sin partidos programados para hoy"
                description="La fuente oficial no reporta encuentros pendientes o en vivo para esta fecha."
                compact
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {result.data.scheduledGames.map((g) => (
                  <GameCard key={g.gameId} game={g} />
                ))}
              </div>
            )}
          </section>

          {/* Jugadores destacados reales */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Jugadores destacados (líderes de jornada)
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                Fuente: ESPN NBA API · Clic para abrir perfil y análisis
              </span>
            </div>
            {result.data.featuredPlayers.length === 0 ? (
              <EmptyState
                title="Datos no disponibles"
                description="Aún no hay líderes estadísticos publicados para los encuentros de la ventana actual."
                compact
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {result.data.featuredPlayers.map((p) => (
                  <Link
                    key={p.playerId}
                    href={`/players/${p.playerId}`}
                    className="transition-functional group flex items-center justify-between gap-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-sm)] hover:border-[var(--accent-primary)]"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                        {p.headshotUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.headshotUrl}
                            alt={p.fullName}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <span className="text-xs font-semibold text-[var(--accent-primary-text)]">
                            {p.teamTricode}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)]">
                          {p.fullName}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {p.teamTricode}
                          {p.position ? ` · ${p.position}` : ''} · {p.gameLabel}
                        </p>
                        <div className="mt-1.5">
                          <InjuryBadge statusLevel={p.injuryStatus} />
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="tabular-nums text-xl font-semibold text-[var(--text-primary)]">
                        {p.statValue}
                      </p>
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">
                        {p.statLabel}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Resultados recientes y Próximos encuentros */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Resultados recientes
              </h2>
              {result.data.recentResults.length === 0 ? (
                <EmptyState title="Datos no disponibles" description="Sin resultados recientes en la ventana consultada." compact />
              ) : (
                <div className="space-y-4">
                  {result.data.recentResults.slice(0, 4).map((g) => (
                    <GameCard key={g.gameId} game={g} />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Próximos encuentros (mañana)
              </h2>
              {result.data.upcomingGames.length === 0 ? (
                <EmptyState title="Datos no disponibles" description="Sin partidos publicados para la próxima jornada." compact />
              ) : (
                <div className="space-y-4">
                  {result.data.upcomingGames.slice(0, 4).map((g) => (
                    <GameCard key={g.gameId} game={g} />
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}

      {/* Equipos favoritos */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Equipos favoritos</h2>
          <button
            type="button"
            onClick={() => setShowTeamPicker(true)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary-text)] hover:underline"
          >
            Configurar favoritos <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        {favoriteTeamObjects.length === 0 ? (
          <EmptyState
            title="Aún no tienes equipos favoritos"
            description="Selecciona franquicias reales de la NBA para seguirlas desde aquí."
            actionLabel="Elegir equipos"
            onAction={() => setShowTeamPicker(true)}
            compact
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favoriteTeamObjects.map((team) => (
              <TeamCard
                key={team.nbaId}
                team={team}
                isFavorite
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
