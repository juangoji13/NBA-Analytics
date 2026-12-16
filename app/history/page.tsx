'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ErrorState, LoadingState, PageHeader, StatTable } from '@/components';
import { formatOddsDisplay, readOddsFormatPreference, type OddsFormat } from '@/lib/nba/odds-format';
import type { ForecastHistoryRecord } from '@/lib/nba/performance-metrics';
import { resolveRuntimeSupabaseClient } from '@/lib/supabase/client';

const HISTORY_STORAGE_KEY = 'nba-analytics:ticket-history:v1';

export default function HistoryPage() {
  const [records, setRecords] = useState<ForecastHistoryRecord[]>([]);
  const [oddsFormat, setOddsFormat] = useState<OddsFormat>('decimal');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'executed'>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | 'pending' | 'won' | 'lost' | 'void'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'single' | 'parlay'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    let local: ForecastHistoryRecord[] = [];
    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) local = JSON.parse(raw);
    } catch {
      // ignore
    }
    setRecords(local);

    try {
      const { client } = await resolveRuntimeSupabaseClient();
      if (!client) return;
      const { data } = await client.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return;
      const res = await fetch('/api/cota/history', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setErrorMsg('No fue posible cargar el historial sincronizado de Cota.');
        return;
      }
      const json = (await res.json()) as { records?: ForecastHistoryRecord[] };
      if (json.records && json.records.length > 0) {
        const seen = new Set(json.records.map((r) => r.id));
        setRecords([...json.records, ...local.filter((l) => !seen.has(l.id))]);
      }
    } catch {
      setErrorMsg('No fue posible obtener los datos del historial.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setOddsFormat(readOddsFormatPreference());
    loadHistory();
  }, [loadHistory]);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (statusFilter !== 'all' && r.executionStatus !== statusFilter) return false;
      if (outcomeFilter !== 'all' && r.outcome !== outcomeFilter) return false;
      if (typeFilter === 'single' && r.isParlay) return false;
      if (typeFilter === 'parlay' && !r.isParlay) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        return (
          r.playerName.toLowerCase().includes(q) ||
          r.matchName.toLowerCase().includes(q) ||
          r.marketType.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [records, statusFilter, outcomeFilter, typeFilter, searchTerm]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Historial de Pronósticos"
        subtitle="Diferencia estrictamente entre borradores y apuestas ejecutadas en Cota."
      />

      {errorMsg ? <ErrorState message={errorMsg} onRetry={loadHistory} compact /> : null}
      {loading && records.length === 0 ? <LoadingState variant="table" rows={4} /> : null}

      <section className="grid grid-cols-1 gap-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'draft' | 'executed')}
          className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
        >
          <option value="all">Todos los estados</option>
          <option value="draft">Solo borradores</option>
          <option value="executed">Solo ejecutadas</option>
        </select>

        <select
          value={outcomeFilter}
          onChange={(e) => setOutcomeFilter(e.target.value as 'all' | 'pending' | 'won' | 'lost' | 'void')}
          className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
        >
          <option value="all">Todos los resultados</option>
          <option value="pending">Pendientes</option>
          <option value="won">Ganadas</option>
          <option value="lost">Perdidas</option>
          <option value="void">Anuladas</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | 'single' | 'parlay')}
          className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
        >
          <option value="all">Sencillas y combinadas</option>
          <option value="single">Solo sencillas</option>
          <option value="parlay">Solo combinadas</option>
        </select>

        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Filtrar jugador, equipo o mercado..."
          className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
        />
      </section>

      <StatTable<ForecastHistoryRecord>
        rows={filtered}
        rowKey={(r) => r.id}
        emptyTitle="Sin pronósticos registrados"
        emptyDescription="Guarda o envía un pronóstico desde el Constructor de Tickets para verlo aquí."
        columns={[
          { key: 'date', header: 'Fecha', render: (r) => r.createdAt.slice(0, 10) },
          { key: 'match', header: 'Encuentro', render: (r) => r.matchName },
          { key: 'player', header: 'Selección', render: (r) => r.playerName },
          { key: 'market', header: 'Mercado', render: (r) => r.marketType },
          { key: 'odds', header: 'Cuota', isNumeric: true, render: (r) => formatOddsDisplay(r.odds, oddsFormat) },
          {
            key: 'exec',
            header: 'Estado',
            render: (r) => (r.executionStatus === 'executed' ? 'Ejecutada' : 'Borrador'),
          },
          {
            key: 'outcome',
            header: 'Resultado',
            render: (r) =>
              r.outcome === 'won'
                ? 'Ganada'
                : r.outcome === 'lost'
                  ? 'Perdida'
                  : r.outcome === 'void'
                    ? 'Anulada'
                    : 'Pendiente',
          },
        ]}
      />
    </div>
  );
}
