'use client';

import React, { useEffect, useState } from 'react';
import { EmptyState, LoadingState, PageHeader, StatCard } from '@/components';
import { compareTeamsDeterministic } from '@/lib/nba/analysis-center';
import { NBA_TEAMS } from '@/lib/nba/teams';
import type { TeamDetailPayload } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

export default function MatchupsPage() {
  const [teamA, setTeamA] = useState('BOS');
  const [teamB, setTeamB] = useState('LAL');
  const [dataA, setDataA] = useState<TeamDetailPayload | null>(null);
  const [dataB, setDataB] = useState<TeamDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`/api/nba/teams/${teamA}`).then((r) => r.json() as Promise<DataResult<TeamDetailPayload>>),
      fetch(`/api/nba/teams/${teamB}`).then((r) => r.json() as Promise<DataResult<TeamDetailPayload>>),
    ])
      .then(([resA, resB]) => {
        setDataA(resA.status === 'available' ? resA.data : null);
        setDataB(resB.status === 'available' ? resB.data : null);
      })
      .finally(() => setLoading(false));
  }, [teamA, teamB]);

  const comparison =
    dataA?.ppg && dataA?.oppPpg && dataB?.ppg && dataB?.oppPpg
      ? compareTeamsDeterministic(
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
        )
      : null;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Matchups"
        subtitle="Comparación directa entre franquicias basada en promedios reales de la temporada actual."
      />

      <div className="grid grid-cols-1 gap-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-[var(--text-muted)]">Equipo A</label>
          <select
            value={teamA}
            onChange={(e) => setTeamA(e.target.value)}
            className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          >
            {NBA_TEAMS.map((t) => (
              <option key={t.nbaId} value={t.tricode}>
                {t.fullName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[var(--text-muted)]">Equipo B</label>
          <select
            value={teamB}
            onChange={(e) => setTeamB(e.target.value)}
            className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          >
            {NBA_TEAMS.map((t) => (
              <option key={t.nbaId} value={t.tricode}>
                {t.fullName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : !dataA || !dataB ? (
        <EmptyState title="Datos no disponibles" description="No fue posible cargar la información oficial de ambos equipos." />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <StatCard
              label={`${dataA.tricode} · Anotación / Defensa`}
              value={dataA.ppg ?? '—'}
              unit="PPG"
              sublabel={`Recibe: ${dataA.oppPpg ?? '—'} · Récord: ${dataA.recordSummary ?? '—'}`}
            />
            <StatCard
              label={`${dataB.tricode} · Anotación / Defensa`}
              value={dataB.ppg ?? '—'}
              unit="PPG"
              sublabel={`Recibe: ${dataB.oppPpg ?? '—'} · Récord: ${dataB.recordSummary ?? '—'}`}
            />
            <StatCard
              label="Total estimado (ritmo base)"
              value={comparison ? comparison.expectedTotalPaceAdjusted : '—'}
              unit="PTS"
              sublabel={
                comparison
                  ? `Muestra: ${comparison.sampleSize} partidos · Modelo ${comparison.modelVersion}`
                  : 'Datos insuficientes'
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
