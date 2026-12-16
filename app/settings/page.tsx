'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components';
import { resolveRuntimeSupabaseClient } from '@/lib/supabase/client';

const ODDS_FORMAT_KEY = 'nba-analytics:odds-format:v1';

export default function SettingsPage() {
  const [oddsFormat, setOddsFormat] = useState<'decimal' | 'american'>('decimal');
  const [displayName, setDisplayName] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ODDS_FORMAT_KEY);
      if (saved === 'american') setOddsFormat('american');
    } catch {
      // ignore
    }

    resolveRuntimeSupabaseClient().then(async ({ client }) => {
      if (!client) return;
      const { data: sessionRes } = await client.auth.getSession();
      const uid = sessionRes.session?.user?.id;
      if (uid) {
        setUserId(uid);
        const { data: prof } = await client
          .from('profiles')
          .select('display_name')
          .eq('id', uid)
          .maybeSingle();
        if (prof?.display_name) setDisplayName(prof.display_name);
        return;
      }
      const { data: userRes } = await client.auth.getUser();
      if (!userRes.user) return;
      setUserId(userRes.user.id);
      const { data: prof } = await client
        .from('profiles')
        .select('display_name')
        .eq('id', userRes.user.id)
        .maybeSingle();
      if (prof?.display_name) setDisplayName(prof.display_name);
    });
  }, []);

  function updateOddsFormat(fmt: 'decimal' | 'american') {
    setOddsFormat(fmt);
    try {
      window.localStorage.setItem(ODDS_FORMAT_KEY, fmt);
    } catch {
      // ignore
    }
  }

  async function handleSaveDisplayName(e: React.FormEvent) {
    e.preventDefault();
    const clean = displayName.trim();
    if (!clean || !userId) return;
    setSavingName(true);
    setNameFeedback(null);
    try {
      const { client } = await resolveRuntimeSupabaseClient();
      if (!client) throw new Error('Sesión no disponible');
      const { error } = await client
        .from('profiles')
        .update({ display_name: clean })
        .eq('id', userId);
      if (error) throw error;
      window.dispatchEvent(
        new CustomEvent('nba-analytics:profile-updated', { detail: { displayName: clean } })
      );
      setNameFeedback('Nombre actualizado en tiempo real.');
    } catch (err) {
      setNameFeedback(err instanceof Error ? err.message : 'No se pudo actualizar el nombre');
    } finally {
      setSavingName(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <PageHeader
        title="Configuración"
        subtitle="Preferencias de perfil, visualización y cuenta."
      />

      <section className="space-y-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Nombre de perfil</h2>
        {!userId ? (
          <div className="space-y-3">
            <p className="text-xs text-[var(--text-muted)]">
              Inicia sesión para personalizar tu nombre visible.
            </p>
            <Link
              href="/login"
              className="inline-block rounded-[8px] border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white"
            >
              Iniciar sesión
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSaveDisplayName} className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                required
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Tu nombre visible"
                className="flex-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <button
                type="submit"
                disabled={savingName}
                className="rounded-[8px] border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {savingName ? 'Guardando...' : 'Guardar nombre'}
              </button>
            </div>
            {nameFeedback ? (
              <p className="text-xs text-[var(--text-secondary)]">{nameFeedback}</p>
            ) : null}
          </form>
        )}
      </section>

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
    </div>
  );
}
