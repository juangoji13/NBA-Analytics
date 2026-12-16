'use client';

import React, { useMemo, useState } from 'react';
import { EmptyState, PageHeader, StatCard } from '@/components';
import { buildScenarioProjection } from '@/lib/nba/analysis-center';
import { NBA_TEAMS } from '@/lib/nba/teams';

export default function AnalysisCenterPage() {
  const [teamA, setTeamA] = useState('BOS');
  const [teamB, setTeamB] = useState('LAL');
  const [baselineMean, setBaselineMean] = useState('');
  const [sampleSize, setSampleSize] = useState('');
  const [missingUsage, setMissingUsage] = useState('');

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
              label="Enfrentamiento seleccionado"
              value={`${teamA} vs ${teamB}`}
              sublabel="Historial H2H y Pace avanzado: Pendiente de conexión Python"
            />
          </div>
        ) : null}
      </section>

      <EmptyState
        title="Motor estadístico Python (Pace, ORtg/DRtg, H2H histórico): Pendiente de conexión"
        description="Los enfrentamientos históricos automáticos y modelos predictivos de partido completo se conectarán cuando el servicio Python esté desplegado sobre el schema nba_analytics."
      />
    </div>
  );
}
