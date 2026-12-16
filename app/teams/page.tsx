'use client';

import React, { useState } from 'react';
import { EmptyState, PageHeader, TeamCard } from '@/components';
import { NBA_TEAMS } from '@/lib/nba/teams';

export default function TeamsDirectoryPage() {
  const [conference, setConference] = useState<'all' | 'East' | 'West'>('all');
  const [query, setQuery] = useState('');

  const filtered = NBA_TEAMS.filter((t) => {
    if (conference !== 'all' && t.conference !== conference) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        t.fullName.toLowerCase().includes(q) ||
        t.tricode.toLowerCase().includes(q) ||
        t.division.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const east = filtered.filter((t) => t.conference === 'East');
  const west = filtered.filter((t) => t.conference === 'West');

  return (
    <div className="space-y-8">
      <PageHeader
        title="Equipos NBA"
        subtitle="Catálogo oficial de las 30 franquicias de la NBA. Haz clic en cualquier equipo para ver su plantilla y vista cancha."
        meta={[{ label: 'Franquicias oficiales', value: '30' }]}
      />

      <section className="flex flex-col gap-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'Todas (30)' },
              { id: 'East', label: 'Conferencia Este (15)' },
              { id: 'West', label: 'Conferencia Oeste (15)' },
            ] as const
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setConference(c.id)}
              className={`transition-functional rounded-[8px] border px-3 py-1.5 text-xs font-medium ${
                conference === c.id
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-interactive-hover)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filtrar por nombre, sigla o división..."
          className="w-full max-w-xs rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
      </section>

      {east.length === 0 && west.length === 0 ? (
        <EmptyState
          title="Sin franquicias coincidentes"
          description="Prueba con otro nombre, sigla o división."
          compact
        />
      ) : null}

      {east.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Conferencia Este
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {east.map((t) => (
              <TeamCard key={t.nbaId} team={t} />
            ))}
          </div>
        </section>
      ) : null}

      {west.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Conferencia Oeste
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {west.map((t) => (
              <TeamCard key={t.nbaId} team={t} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
