'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageSquare, Send, Sparkles, X } from 'lucide-react';
import type { AssistantResponse } from '@/services/ai/groq-schemas';

const QUICK_PROMPTS = [
  'Resume los partidos de hoy',
  '¿Qué jugadores tienen mejor rendimiento reciente?',
  '¿Qué significa que un jugador tenga una desviación estándar alta?',
];

export function NbaAiAssistant() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reply, setReply] = useState<{
    data: AssistantResponse;
    model: string;
    analyzedAt: string;
  } | null>(null);

  async function askQuestion(text: string) {
    const clean = text.trim();
    if (clean.length < 3 || loading) return;
    setQuestion(clean);
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: clean, routeContext: pathname }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? 'El asistente IA no está disponible en este momento.');
        return;
      }
      setReply({
        data: json.data as AssistantResponse,
        model: json.model as string,
        analyzedAt: json.analyzedAt as string,
      });
    } catch {
      setErrorMsg('Error de conexión al consultar el asistente IA.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Abrir Asistente NBA IA"
        className="transition-functional fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-[var(--accent-primary-hover)]"
      >
        <MessageSquare className="h-4 w-4" />
        Asistente NBA IA
      </button>

      {open ? (
        <div className="fixed right-5 bottom-16 z-50 flex max-h-[78vh] w-[min(92vw,420px)] flex-col overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-xl">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">Asistente NBA IA</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Basado únicamente en datos verificados de la plataforma
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--bg-interactive-hover)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => askQuestion(q)}
                  className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-left text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]"
                >
                  {q}
                </button>
              ))}
            </div>

            {loading ? (
              <p className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-[var(--text-muted)]">
                Consultando datos verificados y generando interpretación...
              </p>
            ) : null}

            {errorMsg ? (
              <p className="rounded-[8px] border border-[var(--status-danger)]/35 bg-[var(--status-danger-soft)] p-3 text-[var(--text-primary)]">
                {errorMsg}
              </p>
            ) : null}

            {reply ? (
              <div className="space-y-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <p className="leading-relaxed text-[var(--text-primary)]">{reply.data.answer}</p>
                {reply.data.keyPoints.length > 0 ? (
                  <ul className="list-disc space-y-1 pl-4 text-[var(--text-secondary)]">
                    {reply.data.keyPoints.map((kp, i) => (
                      <li key={i}>{kp}</li>
                    ))}
                  </ul>
                ) : null}
                {reply.data.dataGaps.length > 0 ? (
                  <div className="border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                    <strong>Datos faltantes:</strong> {reply.data.dataGaps.join(' · ')}
                  </div>
                ) : null}
                <p className="text-[10px] text-[var(--text-muted)]">
                  {reply.data.disclaimer} · {reply.model}
                </p>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(question);
            }}
            className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Pregunta sobre partidos, líderes o métricas..."
              className="flex-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            <button
              type="submit"
              disabled={loading || question.trim().length < 3}
              className="rounded-[8px] bg-[var(--accent-primary)] p-2 text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}
