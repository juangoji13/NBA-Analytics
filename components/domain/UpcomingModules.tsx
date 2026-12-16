'use client';

import React from 'react';
import { EmptyState } from '../ui/States';

export interface DepthPlayerSlot {
  playerId: string;
  name: string;
  roleOrder: 1 | 2 | 3;
  avgMinutes: number | null;
}

export function DepthChart({
  positions,
}: {
  positions?: Record<'PG' | 'SG' | 'SF' | 'PF' | 'C', DepthPlayerSlot[]>;
}) {
  if (!positions) {
    return (
      <EmptyState
        title="Pendiente de conexión"
        description="El módulo de rotaciones y vista cancha se habilitará en la Etapa 6."
      />
    );
  }
  return (
    <div className="grid grid-cols-1 gap-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 md:grid-cols-5">
      {(['PG', 'SG', 'SF', 'PF', 'C'] as const).map((pos) => (
        <div key={pos} className="space-y-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <p className="text-xs font-semibold text-[var(--accent-primary-text)]">{pos}</p>
          {(positions[pos] ?? []).map((slot) => (
            <div key={slot.playerId} className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-xs">
              <p className="font-medium text-[var(--text-primary)]">{slot.name}</p>
              <p className="tabular-nums text-[var(--text-muted)]">
                {slot.avgMinutes !== null ? `${slot.avgMinutes} MIN` : '—'}
              </p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function MarketSelector() {
  return (
    <EmptyState
      title="Pendiente de conexión"
      description="El selector de mercados y cuotas (Betano / entrada manual) se habilitará en la Etapa 8."
    />
  );
}

export function TicketBuilder() {
  return (
    <EmptyState
      title="Constructor de tickets en preparación"
      description="Permitirá construir selecciones y enviarlas como pronóstico borrador a Cota en la Etapa 8."
    />
  );
}
