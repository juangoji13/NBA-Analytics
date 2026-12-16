'use client';

import React, { useEffect, useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { AiInsightsPanel, EmptyState, PageHeader } from '@/components';
import {
  formatOddsDisplay,
  parseOddsToDecimal,
  readOddsFormatPreference,
  type OddsFormat,
} from '@/lib/nba/odds-format';
import { resolveRuntimeSupabaseClient } from '@/lib/supabase/client';
import type { ForecastHistoryRecord } from '@/lib/nba/performance-metrics';
import {
  mapNbaMarketToCota,
  TICKET_MARKET_LABELS,
  type TicketMarketKey,
  type TicketSelectionInput,
} from '@/services/cota-bridge/ticket-builder';
import type { NbaGameSummary, SearchResultItem, TeamDetailPayload } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

interface PlayerSuggestion {
  playerId: string;
  fullName: string;
  teamTricode: string;
  sublabel: string;
}

const HISTORY_STORAGE_KEY = 'nba-analytics:ticket-history:v1';

export default function TicketBuilderPage() {
  const [games, setGames] = useState<NbaGameSummary[]>([]);
  const [selectedGameId, setSelectedGameId] = useState('');
  const [matchRoster, setMatchRoster] = useState<PlayerSuggestion[]>([]);
  const [remoteSuggestions, setRemoteSuggestions] = useState<PlayerSuggestion[]>([]);
  const [playerDropdownOpen, setPlayerDropdownOpen] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [teamTricode, setTeamTricode] = useState('NBA');
  const [marketKey, setMarketKey] = useState<TicketMarketKey>('pts');
  const [operator, setOperator] = useState<'>=' | '<='>('>=');
  const [line, setLine] = useState('');
  const [odds, setOdds] = useState('');
  const [bookmakerName, setBookmakerName] = useState('Betano');
  const [suggestedStake, setSuggestedStake] = useState('');
  const [legs, setLegs] = useState<TicketSelectionInput[]>([]);
  const [oddsFormat, setOddsFormat] = useState<OddsFormat>('decimal');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setOddsFormat(readOddsFormatPreference());
  }, []);

  useEffect(() => {
    fetch('/api/nba/games')
      .then((r) => r.json())
      .then((res: DataResult<{ games: NbaGameSummary[] }>) => {
        if (res.status === 'available' && res.data.games.length > 0) {
          setGames(res.data.games);
          setSelectedGameId(res.data.games[0].gameId);
          setTeamTricode(res.data.games[0].homeTeam.tricode);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const game = games.find((g) => g.gameId === selectedGameId);
    if (!game) {
      setMatchRoster([]);
      return;
    }
    let active = true;
    Promise.all([
      fetch(`/api/nba/teams/${game.awayTeam.tricode}`).then((r) => r.json() as Promise<DataResult<TeamDetailPayload>>),
      fetch(`/api/nba/teams/${game.homeTeam.tricode}`).then((r) => r.json() as Promise<DataResult<TeamDetailPayload>>),
    ])
      .then(([awayRes, homeRes]) => {
        if (!active) return;
        const list: PlayerSuggestion[] = [];
        for (const [res, tricode] of [
          [awayRes, game.awayTeam.tricode],
          [homeRes, game.homeTeam.tricode],
        ] as const) {
          if (res.status === 'available') {
            for (const p of res.data.roster) {
              list.push({
                playerId: p.playerId,
                fullName: p.fullName,
                teamTricode: tricode,
                sublabel: `${tricode}${p.position ? ` · ${p.position}` : ''}`,
              });
            }
          }
        }
        setMatchRoster(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [games, selectedGameId]);

  useEffect(() => {
    const q = playerName.trim();
    if (q.length < 2) {
      setRemoteSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/nba/search?q=${encodeURIComponent(q)}`);
        const json = (await res.json()) as DataResult<SearchResultItem[]>;
        if (json.status === 'available') {
          setRemoteSuggestions(
            json.data
              .filter((x) => x.kind === 'player')
              .map((x) => ({
                playerId: x.id,
                fullName: x.label,
                teamTricode: x.sublabel.slice(0, 3).toUpperCase() || 'NBA',
                sublabel: x.sublabel,
              }))
          );
        }
      } catch {
        // ignore
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [playerName]);

  function addSelection(e: React.FormEvent) {
    e.preventDefault();
    const game = games.find((g) => g.gameId === selectedGameId);
    const numLine = Number(line);
    const numOdds = parseOddsToDecimal(odds, oddsFormat);
    if (!playerName.trim() || !Number.isFinite(numLine) || numOdds === null) {
      setFeedback(
        oddsFormat === 'american'
          ? 'Completa jugador, línea válida y cuota americana válida (ej. -118 o +150).'
          : 'Completa jugador, línea válida y cuota >= 1.00.'
      );
      return;
    }
    const matchName = game
      ? `${game.awayTeam.tricode} @ ${game.homeTeam.tricode}`
      : 'Partido NBA';

    setLegs((prev) => [
      ...prev,
      {
        gameId: selectedGameId || 'manual-game',
        matchName,
        playerId: playerId.trim() || playerName.trim().toLowerCase().replace(/\s+/g, '-'),
        playerName: playerName.trim(),
        teamTricode: teamTricode.trim().toUpperCase() || 'NBA',
        marketKey,
        operator,
        line: numLine,
        odds: numOdds,
        oddsSource: 'manual',
      },
    ]);
    setPlayerName('');
    setPlayerId('');
    setFeedback(null);
  }

  const combinedOdds =
    legs.length > 0 ? Number(legs.reduce((a, l) => a * l.odds, 1).toFixed(2)) : 0;
  const parsedStake = Number(suggestedStake);
  const numericStake = Number.isFinite(parsedStake) && parsedStake > 0 ? parsedStake : 0;
  const potentialReturn = legs.length > 0 ? Math.round(numericStake * combinedOdds) : 0;
  const potentialProfit = legs.length > 0 && numericStake > 0 ? Math.max(0, potentialReturn - numericStake) : 0;

  function saveDraftLocally(statusLabel: 'draft' | 'executed' = 'draft') {
    if (legs.length === 0) return;
    try {
      const existing: ForecastHistoryRecord[] = JSON.parse(
        window.localStorage.getItem(HISTORY_STORAGE_KEY) ?? '[]'
      );
      const first = legs[0];
      const newRecord: ForecastHistoryRecord = {
        id: `fc-${Date.now()}`,
        createdAt: new Date().toISOString(),
        matchName: legs.length > 1 ? `Combinada (${legs.length} sel.)` : first.matchName,
        marketType: mapNbaMarketToCota(first.marketKey),
        playerName: legs.map((l) => l.playerName).join(', '),
        teamTricode: first.teamTricode,
        isParlay: legs.length > 1,
        odds: combinedOdds,
        stake: numericStake,
        actualPayout: 0,
        executionStatus: statusLabel,
        outcome: 'pending',
      };
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify([newRecord, ...existing]));
      setFeedback('Pronóstico guardado localmente en Historial (no ejecutado).');
    } catch {
      setFeedback('No se pudo guardar localmente.');
    }
  }

  async function handleSendToCota() {
    if (legs.length === 0) return;
    setSending(true);
    setFeedback(null);
    try {
      const { client: sb } = await resolveRuntimeSupabaseClient();
      const sessionData = sb ? await sb.auth.getSession() : null;
      const accessToken = sessionData?.data.session?.access_token;

      const res = await fetch('/api/cota/send-ticket', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ bookmakerName, legs }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Error enviando a Cota');
      }
      saveDraftLocally('draft');
      setFeedback(
        json.sent
          ? `Pronóstico enviado a Cota como borrador (ID: ${json.rpcResult?.bet_id ?? 'OK'}).`
          : json.message
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Error enviando ticket');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Constructor de Tickets"
        subtitle="Construye pronósticos con cuotas manuales o de proveedor y envíalos como borrador a Cota sin ejecutar apuestas automáticamente."
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Área principal */}
        <section className="space-y-6 lg:col-span-7">
          <form
            onSubmit={addSelection}
            className="space-y-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6"
          >
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Agregar selección al pronóstico
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)]">Partido</label>
                <select
                  value={selectedGameId}
                  onChange={(e) => setSelectedGameId(e.target.value)}
                  className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                >
                  {games.length === 0 ? (
                    <option value="manual-game">Partido manual (sin cartelera cargada)</option>
                  ) : (
                    games.map((g) => (
                      <option key={g.gameId} value={g.gameId}>
                        {g.awayTeam.tricode} @ {g.homeTeam.tricode}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="relative">
                <label className="block text-xs font-medium text-[var(--text-muted)]">Jugador</label>
                <input
                  type="text"
                  value={playerName}
                  onFocus={() => setPlayerDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setPlayerDropdownOpen(false), 180)}
                  onChange={(e) => {
                    setPlayerName(e.target.value);
                    setPlayerId('');
                    setPlayerDropdownOpen(true);
                  }}
                  placeholder="Buscar jugador del partido o NBA..."
                  className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                />
                {playerDropdownOpen &&
                (matchRoster.length > 0 || remoteSuggestions.length > 0) ? (
                  <ul className="absolute top-full left-0 z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 shadow-md">
                    {(() => {
                      const q = playerName.trim().toLowerCase();
                      const localMatches = q
                        ? matchRoster.filter((p) => p.fullName.toLowerCase().includes(q))
                        : matchRoster.slice(0, 12);
                      const combined =
                        localMatches.length > 0 ? localMatches : remoteSuggestions;
                      if (combined.length === 0) {
                        return (
                          <li className="px-3 py-2 text-xs text-[var(--text-muted)]">
                            Sin coincidencias
                          </li>
                        );
                      }
                      return combined.slice(0, 12).map((p) => (
                        <li key={`${p.playerId}-${p.teamTricode}`}>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setPlayerName(p.fullName);
                              setPlayerId(p.playerId);
                              setTeamTricode(p.teamTricode);
                              setPlayerDropdownOpen(false);
                            }}
                            className="flex w-full items-center justify-between rounded-[6px] px-3 py-1.5 text-left text-xs hover:bg-[var(--bg-surface)]"
                          >
                            <span className="font-medium text-[var(--text-primary)]">
                              {p.fullName}
                            </span>
                            <span className="text-[var(--text-muted)]">{p.sublabel}</span>
                          </button>
                        </li>
                      ));
                    })()}
                  </ul>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)]">Mercado</label>
                <select
                  value={marketKey}
                  onChange={(e) => setMarketKey(e.target.value as TicketMarketKey)}
                  className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                >
                  {Object.entries(TICKET_MARKET_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)]">Dirección</label>
                  <select
                    value={operator}
                    onChange={(e) => setOperator(e.target.value as '>=' | '<=')}
                    className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                  >
                    <option value=">=">Más de (≥)</option>
                    <option value="<=">Menos de (≤)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)]">Línea</label>
                  <input
                    type="number"
                    step="0.5"
                    value={line}
                    onChange={(e) => setLine(e.target.value)}
                    className="tabular-nums mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  {oddsFormat === 'american' ? 'Cuota manual (americana)' : 'Cuota manual (decimal)'}
                </label>
                <input
                  type="number"
                  step={oddsFormat === 'american' ? '1' : '0.01'}
                  value={odds}
                  onChange={(e) => setOdds(e.target.value)}
                  placeholder={oddsFormat === 'american' ? 'Ej. -118 o +150' : 'Ej. 1.85'}
                  className="tabular-nums mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Casa sugerida
                </label>
                <select
                  value={bookmakerName}
                  onChange={(e) => setBookmakerName(e.target.value)}
                  className="mt-1.5 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                >
                  <option value="Betano">Betano</option>
                  <option value="BetPlay">BetPlay</option>
                  <option value="RushBet">RushBet</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="transition-functional rounded-[8px] border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
            >
              Añadir selección
            </button>
          </form>

          <EmptyState
            title="Cuotas automáticas: Pendiente de conexión"
            description="Puedes construir tickets con cuotas manuales desde ya. La carga automática se habilitará al conectar un proveedor de mercados."
            compact
          />
        </section>

        {/* Panel lateral del ticket */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-sm)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Pronóstico ({legs.length})
              </h2>
              <span className="rounded-[4px] border border-[var(--status-warning)]/40 bg-[var(--status-warning-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-warning)]">
                Borrador no ejecutado
              </span>
            </div>

            {legs.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                Añade una o más selecciones para construir el ticket.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {legs.map((l, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between gap-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {l.playerName} {l.operator} {l.line} {mapNbaMarketToCota(l.marketKey)}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">{l.matchName}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums font-semibold text-[var(--accent-primary-text)]">
                        {formatOddsDisplay(l.odds, oddsFormat)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setLegs((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-[4px] p-1 text-[var(--text-muted)] hover:text-[var(--status-danger)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 space-y-3 border-t border-[var(--border-subtle)] pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Cuota combinada</span>
                <span className="tabular-nums font-semibold">
                  {legs.length > 0 ? formatOddsDisplay(combinedOdds, oddsFormat) : '—'}
                </span>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)]">Importe a simular (opcional)</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={suggestedStake}
                  onChange={(e) => setSuggestedStake(e.target.value)}
                  placeholder="Ingresa un importe"
                  className="tabular-nums mt-1 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm placeholder:text-[var(--text-muted)]"
                />
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Retorno potencial</span>
                <span className="tabular-nums font-semibold">
                  {legs.length > 0 && numericStake > 0
                    ? `$${potentialReturn.toLocaleString('es-CO')}`
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Ganancia potencial</span>
                <span className="tabular-nums font-semibold text-[var(--status-success)]">
                  {legs.length > 0 && numericStake > 0
                    ? `$${potentialProfit.toLocaleString('es-CO')}`
                    : '—'}
                </span>
              </div>
            </div>

            {feedback ? (
              <p className="mt-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-secondary)]">
                {feedback}
              </p>
            ) : null}

            <div className="mt-4">
              <AiInsightsPanel
                title="AI Ticket Analyst"
                subtitle="Evalúa dependencias, correlaciones y datos faltantes sin ejecutar apuestas."
                buttonLabel="Analizar ticket con IA"
                disabled={legs.length === 0}
                payload={{
                  kind: 'ticket',
                  bookmakerName,
                  legs: legs.map((l) => ({
                    matchName: l.matchName,
                    playerName: l.playerName,
                    teamTricode: l.teamTricode,
                    marketKey: l.marketKey,
                    operator: l.operator,
                    line: l.line,
                    odds: l.odds,
                  })),
                }}
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={legs.length === 0}
                onClick={() => saveDraftLocally('draft')}
                className="transition-functional rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-interactive-hover)] disabled:opacity-50"
              >
                Guardar borrador
              </button>
              <button
                type="button"
                disabled={legs.length === 0 || sending}
                onClick={handleSendToCota}
                className="transition-functional inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--accent-cta)] bg-[var(--accent-cta)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-cta-hover)] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {sending ? 'Enviando...' : 'Enviar a Cota'}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
