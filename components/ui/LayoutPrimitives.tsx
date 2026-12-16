'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, MapPin } from 'lucide-react';
import type { NbaGameSummary, PlayerBio } from '@/types/nba';
import type { NbaTeamOfficial } from '@/lib/nba/teams';
import { InjuryBadge } from './States';

export function PageHeader({
  title,
  subtitle,
  meta,
  actions,
  className = '',
}: {
  title: string;
  subtitle?: string;
  meta?: Array<{ label: string; value: string }>;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 md:flex-row md:items-end md:justify-between ${className}`}
    >
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
        ) : null}
        {meta && meta.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {meta.map((m) => (
              <span
                key={m.label}
                className="tabular-nums inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-secondary)]"
              >
                <span className="text-[var(--text-muted)]">{m.label}:</span>
                <span className="font-medium text-[var(--text-primary)]">{m.value}</span>
              </span>
            ))}
          </div>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function GameCard({
  game,
  className = '',
}: {
  game: NbaGameSummary;
  className?: string;
}) {
  const timeStr = (() => {
    try {
      return new Date(game.startTimeIso).toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '—';
    }
  })();

  const statusBadge =
    game.status === 'live'
      ? 'border-[var(--accent-cta)]/50 bg-[var(--accent-cta-soft)] text-[var(--accent-cta)]'
      : game.status === 'final'
        ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
        : 'border-[var(--accent-primary)]/35 bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]';

  const statusText =
    game.status === 'live'
      ? game.clockDetail || 'En vivo'
      : game.status === 'final'
        ? game.clockDetail || 'Final'
        : timeStr;

  return (
    <Link
      href={`/games/${game.gameId}`}
      className={`transition-functional block rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-sm)] hover:border-[var(--accent-primary)] ${className}`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <span className={`tabular-nums rounded-[4px] border px-2 py-0.5 text-xs font-medium ${statusBadge}`}>
          {statusText}
        </span>
        {game.broadcast ? (
          <span className="text-xs text-[var(--text-muted)]">{game.broadcast}</span>
        ) : null}
      </div>

      <div className="mt-4 space-y-3">
        {[game.awayTeam, game.homeTeam].map((team, idx) => (
          <div key={team.id || idx} className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {team.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={team.logoUrl}
                  alt={team.name}
                  className="h-7 w-7 shrink-0 object-contain"
                />
              ) : (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] font-semibold">
                  {team.tricode}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {team.name}
                </p>
                <p className="tabular-nums text-xs text-[var(--text-muted)]">
                  {idx === 0 ? 'Visitante' : 'Local'}
                  {team.record ? ` · ${team.record}` : ''}
                </p>
              </div>
            </div>
            <span
              className={`tabular-nums text-lg font-semibold ${
                team.isWinner ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              {team.score !== null ? team.score : '—'}
            </span>
          </div>
        ))}
      </div>

      {game.venue ? (
        <div className="mt-4 flex items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{game.venue}</span>
        </div>
      ) : null}
    </Link>
  );
}

export function TeamCard({
  team,
  isFavorite = false,
  onToggleFavorite,
  className = '',
}: {
  team: NbaTeamOfficial;
  isFavorite?: boolean;
  onToggleFavorite?: (tricode: string) => void;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 ${className}`}
    >
      <Link
        href={`/teams/${team.tricode.toLowerCase()}`}
        className="group flex min-w-0 items-center gap-3"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://cdn.nba.com/logos/nba/${team.nbaId}/primary/L/logo.svg`}
          alt={team.fullName}
          className="h-8 w-8 shrink-0 object-contain"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)]">
            {team.fullName}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {team.conference} · {team.division}
          </p>
        </div>
      </Link>
      {onToggleFavorite ? (
        <button
          type="button"
          onClick={() => onToggleFavorite(team.tricode)}
          className={`transition-functional rounded-[8px] border px-2.5 py-1 text-xs font-medium ${
            isFavorite
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-interactive-hover)]'
          }`}
        >
          {isFavorite ? 'Favorito' : 'Seguir'}
        </button>
      ) : null}
    </div>
  );
}

export function PlayerHeader({
  bio,
  activeTab,
  className = '',
}: {
  bio: PlayerBio;
  activeTab: 'profile' | 'analysis';
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const initials = bio.fullName
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      className={`rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-sm)] ${className}`}
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-5">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {bio.headshotUrl && !imgFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={bio.headshotUrl}
                alt={bio.fullName}
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <span className="tabular-nums text-xl font-semibold text-[var(--accent-primary-text)]">
                {initials}
              </span>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {bio.fullName}
              </h1>
              {bio.jerseyNumber ? (
                <span className="tabular-nums rounded-[4px] border border-[var(--accent-primary)]/35 bg-[var(--accent-primary-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--accent-primary-text)]">
                  #{bio.jerseyNumber}
                </span>
              ) : null}
              <InjuryBadge
                statusLevel={bio.injuryStatus}
                reason={bio.injuryReason}
                updatedAtIso={bio.injuryUpdatedAt}
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--text-primary)]">
                {bio.teamName ?? 'Equipo no disponible'}
              </span>
              <span>·</span>
              <span>Posición oficial: {bio.position ?? 'Datos no disponibles'}</span>
            </div>

            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--text-muted)]">
              <span className="tabular-nums">Edad: {bio.age ?? 'Datos no disponibles'}</span>
              <span className="tabular-nums">Altura: {bio.height ?? 'Datos no disponibles'}</span>
              <span className="tabular-nums">Peso: {bio.weight ?? 'Datos no disponibles'}</span>
              <span>Exp: {bio.experience ?? 'Datos no disponibles'}</span>
              {bio.draftInfo ? <span>Draft: {bio.draftInfo}</span> : null}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/players/${bio.playerId}`}
            className={`transition-functional rounded-[8px] border px-4 py-2 text-sm font-medium ${
              activeTab === 'profile'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-interactive-hover)]'
            }`}
          >
            Perfil
          </Link>
          <Link
            href={`/players/${bio.playerId}/analysis`}
            className={`transition-functional rounded-[8px] border px-4 py-2 text-sm font-medium ${
              activeTab === 'analysis'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-interactive-hover)]'
            }`}
          >
            Análisis de jugador
          </Link>
        </div>
      </div>
    </div>
  );
}

export function DateMetaStrip({ dateIso }: { dateIso: string }) {
  const formatted = (() => {
    try {
      return new Date(`${dateIso}T12:00:00`).toLocaleDateString('es-CO', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return dateIso;
    }
  })();

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
      <Calendar className="h-3.5 w-3.5 text-[var(--accent-primary-text)]" />
      <span className="capitalize">{formatted}</span>
      <Clock className="ml-2 h-3.5 w-3.5 text-[var(--text-muted)]" />
      <span className="tabular-nums text-[var(--text-muted)]">Hora local</span>
    </span>
  );
}
