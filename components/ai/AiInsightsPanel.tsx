'use client';

import React, { useState } from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import type { InsightReport, TicketAnalysis } from '@/services/ai/groq-schemas';

type InsightsPayload =
  | { kind: 'game'; gameId: string }
  | {
      kind: 'player';
      playerId: string;
      stat?: 'pts' | 'reb' | 'ast' | 'tpm' | 'pra';
      windowSize?: 5 | 10 | 15 | 20;
    }
  | { kind: 'team'; teamId: string }
  | {
      kind: 'ticket';
      bookmakerName?: string;
      legs: Array<{
        matchName: string;
        playerName: string;
        teamTricode: string;
        marketKey: string;
        operator: string;
        line: number;
        odds: number;
      }>;
    }
  | { kind: 'performance'; records: unknown[] };

interface ApiSuccess {
  ok: true;
  kind: InsightsPayload['kind'];
  data: InsightReport | TicketAnalysis;
  model: string;
  cached: boolean;
  analyzedAt: string;
}

export function AiInsightsPanel({
  title = 'AI Insights',
  subtitle = 'Interpretación generada bajo demanda sobre datos verificados del sistema.',
  buttonLabel = 'AI Analysis',
  payload,
  disabled = false,
}: {
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  payload: InsightsPayload;
  disabled?: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ApiSuccess | null>(null);

  async function handleGenerate() {
    if (disabled || loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? 'No fue posible generar el análisis IA en este momento.');
        return;
      }
      setResult(json as ApiSuccess);
    } catch {
      setErrorMsg('Error de red al consultar el motor de análisis IA.');
    } finally {
      setLoading(false);
    }
  }

  const isTicket = result?.kind === 'ticket';
  const insight = !isTicket ? (result?.data as InsightReport | undefined) : undefined;
  const ticket = isTicket ? (result?.data as TicketAnalysis | undefined) : undefined;

  return (
    <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-sm)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={disabled || loading}
          className="transition-functional inline-flex items-center gap-2 rounded-[8px] border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              Analizando...
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              {result ? 'Actualizar análisis' : buttonLabel}
            </>
          )}
        </button>
      </div>

      {errorMsg ? (
        <div className="mt-4 rounded-[8px] border border-[var(--status-danger)]/35 bg-[var(--status-danger-soft)] p-3 text-xs text-[var(--text-primary)]">
          {errorMsg}
        </div>
      ) : null}

      {insight ? (
        <div className="mt-4 space-y-4 border-t border-[var(--border-subtle)] pt-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-[var(--text-primary)]">{insight.headline}</p>
            <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
              {result?.model} · {new Date(result!.analyzedAt).toLocaleTimeString('es-CO')}
              {result?.cached ? ' · caché' : ''}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{insight.summary}</p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {insight.strengths.length > 0 ? (
              <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <p className="text-xs font-semibold text-[var(--status-success)]">Fortalezas y señales positivas</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                  {insight.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {insight.risksOrWeaknesses.length > 0 ? (
              <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <p className="text-xs font-semibold text-[var(--status-warning)]">Riesgos y debilidades</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                  {insight.risksOrWeaknesses.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          {insight.keyFactors.length > 0 ? (
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">Factores clave</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                {insight.keyFactors.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {insight.missingData.length > 0 ? (
            <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <p className="text-xs font-semibold text-[var(--text-muted)]">Datos no disponibles / limitaciones</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-[var(--text-muted)]">
                {insight.missingData.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {ticket ? (
        <div className="mt-4 space-y-4 border-t border-[var(--border-subtle)] pt-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-[var(--text-primary)]">Lectura técnica del ticket</p>
            <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
              {result?.model} · {new Date(result!.analyzedAt).toLocaleTimeString('es-CO')}
              {result?.cached ? ' · caché' : ''}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{ticket.overview}</p>

          {ticket.selectionBreakdown.length > 0 ? (
            <div className="space-y-2">
              {ticket.selectionBreakdown.map((item, i) => (
                <div
                  key={i}
                  className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                >
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{item.selection}</p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.rationale}</p>
                </div>
              ))}
            </div>
          ) : null}

          {ticket.correlationRisks.length > 0 || ticket.contradictions.length > 0 ? (
            <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <p className="text-xs font-semibold text-[var(--status-warning)]">
                Riesgos de correlación y dependencias
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                {[...ticket.correlationRisks, ...ticket.contradictions].map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="text-xs text-[var(--text-secondary)]">
            <strong>Balance:</strong> {ticket.strengthSummary}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">{ticket.cautionNote}</p>
        </div>
      ) : null}
    </section>
  );
}
