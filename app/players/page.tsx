'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '@/components';
import type { SearchResultItem } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

export default function PlayersDirectoryPage() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<DataResult<SearchResultItem[]> | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResult(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/nba/search?q=${encodeURIComponent(q)}`);
        setResult((await res.json()) as DataResult<SearchResultItem[]>);
      } catch (err) {
        setResult({
          status: 'unavailable',
          label: 'Pendiente de conexión',
          reason: err instanceof Error ? err.message : 'Error consultando jugadores',
          expectedSource: 'espn_nba_api',
          checkedAt: new Date().toISOString(),
        });
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const players =
    result?.status === 'available'
      ? result.data.filter((item) => item.kind === 'player')
      : [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Jugadores NBA"
        subtitle="Búsqueda verificada contra el registro oficial de jugadores activos e históricos."
      />

      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Escribe al menos 2 caracteres (ej. Jokic, Curry, Tatum, Wemby)..."
          className="w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]"
        />
      </div>

      {loading ? (
        <LoadingState variant="table" rows={5} />
      ) : result?.status === 'unavailable' ? (
        <ErrorState title={result.label} message={result.reason} />
      ) : query.trim().length < 2 ? (
        <EmptyState
          title="Busca un jugador oficial de la NBA"
          description="Ingresa el nombre o apellido de cualquier jugador para abrir su perfil estadístico y análisis de rendimiento."
        />
      ) : players.length === 0 ? (
        <EmptyState
          title="Datos no disponibles"
          description={`No se encontraron jugadores oficiales para "${query}".`}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {players.map((p) => (
            <Link
              key={p.id}
              href={p.href}
              className="transition-functional flex items-center justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 hover:border-[var(--accent-primary)]"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">{p.label}</p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">{p.sublabel}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-[var(--accent-primary-text)]" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
