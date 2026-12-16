'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components';

const ODDS_FORMAT_KEY = 'nba-analytics:odds-format:v1';

export default function SettingsPage() {
  const [oddsFormat, setOddsFormat] = useState<'decimal' | 'american'>('decimal');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ODDS_FORMAT_KEY);
      if (saved === 'american') setOddsFormat('american');
    } catch {
      // ignore
    }
  }, []);

  function updateOddsFormat(fmt: 'decimal' | 'american') {
    setOddsFormat(fmt);
    try {
      window.localStorage.setItem(ODDS_FORMAT_KEY, fmt);
    } catch {
      // ignore
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <PageHeader
        title="Configuración"
        subtitle="Preferencias de visualización y acceso de cuenta."
      />

      <section className="space-y-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Formato de cuotas</h2>
        <div className="flex gap-3">
          {(
            [
              { id: 'decimal', label: 'Decimal (1.85)' },
              { id: 'american', label: 'Americana (-118)' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => updateOddsFormat(opt.id)}
              className={`rounded-[8px] border px-4 py-2 text-sm font-medium ${
                oddsFormat === opt.id
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Cuenta sincronizada</h2>
        <p className="text-xs text-[var(--text-muted)]">
          Inicia sesión con tu cuenta de Cota para enviar borradores directamente desde el Constructor de Tickets.
        </p>
        <Link
          href="/login"
          className="inline-block rounded-[8px] border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white"
        >
          Ir a iniciar sesión
        </Link>
      </section>
    </div>
  );
}
