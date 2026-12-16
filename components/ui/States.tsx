'use client';

import React from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Database,
  Minus,
  RefreshCw,
} from 'lucide-react';
import type { InjuryStatusLevel } from '@/types/nba';
import type { DataSourceMeta } from '@/types/provenance';

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  compact = false,
  className = '',
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[8px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] text-center ${
        compact ? 'p-4' : 'p-8'
      } ${className}`}
    >
      <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
        {icon ?? <Database className="h-4 w-4" />}
      </div>
      <p className="text-sm font-medium text-[var(--text-primary)]">{title}</p>
      {description ? (
        <p className="mx-auto mt-1 max-w-md text-xs text-[var(--text-muted)]">{description}</p>
      ) : null}
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="transition-functional mt-4 inline-flex items-center gap-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-interactive-hover)]"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function LoadingState({
  variant = 'card',
  rows = 4,
  label = 'Cargando datos verificados...',
  className = '',
}: {
  variant?: 'card' | 'table' | 'chart' | 'detail' | 'inline';
  rows?: number;
  label?: string;
  className?: string;
}) {
  if (variant === 'inline') {
    return (
      <span className={`inline-flex items-center gap-2 text-xs text-[var(--text-muted)] ${className}`}>
        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
        {label}
      </span>
    );
  }

  if (variant === 'chart') {
    return (
      <div
        className={`rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 ${className}`}
      >
        <div className="h-4 w-40 animate-pulse rounded-[4px] bg-[var(--bg-surface)]" />
        <div className="mt-4 h-52 w-full animate-pulse rounded-[8px] bg-[var(--bg-surface)]" />
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div
        className={`rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 ${className}`}
      >
        <div className="space-y-2">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="h-9 w-full animate-pulse rounded-[4px] bg-[var(--bg-surface)]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 ${className}`}
    >
      <div className="h-3.5 w-24 animate-pulse rounded-[4px] bg-[var(--bg-surface)]" />
      <div className="mt-3 h-7 w-32 animate-pulse rounded-[4px] bg-[var(--bg-surface)]" />
      <div className="mt-4 h-3 w-full animate-pulse rounded-[4px] bg-[var(--bg-surface)]" />
    </div>
  );
}

export function ErrorState({
  title = 'Datos no disponibles',
  message,
  code,
  onRetry,
  retryLabel = 'Reintentar',
  compact = false,
  className = '',
}: {
  title?: string;
  message: string;
  code?: string | number;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[8px] border border-[var(--status-danger)]/35 bg-[var(--status-danger-soft)] ${
        compact ? 'p-4' : 'p-6'
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-danger)]" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
            {code !== undefined ? (
              <span className="tabular-nums rounded-[4px] border border-[var(--status-danger)]/30 px-1.5 py-0.5 text-[11px] font-medium text-[var(--status-danger)]">
                {code}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{message}</p>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="transition-functional mt-3 inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-interactive-hover)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {retryLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function DataSourceIndicator({
  source,
  onRefresh,
  className = '',
}: {
  source: DataSourceMeta;
  onRefresh?: () => void;
  className?: string;
}) {
  const connected = source.connected !== false;
  const formattedTime = (() => {
    try {
      return new Date(source.lastUpdatedIso).toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '—';
    }
  })();

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)] ${className}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          !connected
            ? 'bg-[var(--status-warning)]'
            : source.isLive
              ? 'bg-[var(--status-success)]'
              : 'bg-[var(--accent-primary)]'
        }`}
      />
      <span className="font-medium text-[var(--text-primary)]">{source.provider}</span>
      <span className="tabular-nums text-[var(--text-muted)]">· {formattedTime}</span>
      {onRefresh ? (
        <button
          type="button"
          onClick={onRefresh}
          title="Actualizar consulta"
          className="transition-functional ml-1 rounded-[4px] p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <RefreshCw className="h-3 w-3" />
        </button>
      ) : null}
    </div>
  );
}

const INJURY_STYLES: Record<InjuryStatusLevel, { label: string; cls: string }> = {
  AVAILABLE: {
    label: 'Disponible',
    cls: 'border-[var(--status-success)]/35 bg-[var(--status-success-soft)] text-[var(--status-success)]',
  },
  PROBABLE: {
    label: 'Probable',
    cls: 'border-[var(--accent-primary)]/35 bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]',
  },
  QUESTIONABLE: {
    label: 'Cuestionable',
    cls: 'border-[var(--status-warning)]/40 bg-[var(--status-warning-soft)] text-[var(--status-warning)]',
  },
  DOUBTFUL: {
    label: 'En duda',
    cls: 'border-[var(--status-danger)]/40 bg-[var(--status-danger-soft)] text-[var(--status-danger)]',
  },
  OUT: {
    label: 'Fuera',
    cls: 'border-[var(--status-danger)]/50 bg-[var(--status-danger-soft)] text-[var(--status-danger)]',
  },
  UNKNOWN: {
    label: 'Sin reporte oficial',
    cls: 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]',
  },
};

export function InjuryBadge({
  statusLevel,
  reason,
  updatedAtIso,
  className = '',
}: {
  statusLevel: InjuryStatusLevel;
  reason?: string | null;
  updatedAtIso?: string | null;
  className?: string;
}) {
  const cfg = INJURY_STYLES[statusLevel] ?? INJURY_STYLES.UNKNOWN;
  const titleParts = [cfg.label];
  if (reason) titleParts.push(reason);
  if (updatedAtIso) titleParts.push(`Act: ${updatedAtIso.slice(0, 10)}`);

  return (
    <span
      title={titleParts.join(' · ')}
      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-xs font-medium ${cfg.cls} ${className}`}
    >
      {cfg.label}
    </span>
  );
}

export function TrendIndicator({
  delta,
  unit = '',
  positiveIsGood = true,
  label,
  className = '',
}: {
  delta: number | null;
  unit?: string;
  positiveIsGood?: boolean;
  label?: string;
  className?: string;
}) {
  if (delta === null || !Number.isFinite(delta)) {
    return (
      <span
        className={`tabular-nums inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs font-medium text-[var(--text-muted)] ${className}`}
      >
        <Minus className="h-3 w-3" /> —
      </span>
    );
  }

  const isPositive = delta > 0;
  const isNeutral = delta === 0;
  const isGood = isNeutral ? null : positiveIsGood ? isPositive : !isPositive;

  const toneCls =
    isGood === null
      ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
      : isGood
        ? 'border-[var(--status-success)]/30 bg-[var(--status-success-soft)] text-[var(--status-success)]'
        : 'border-[var(--status-danger)]/30 bg-[var(--status-danger-soft)] text-[var(--status-danger)]';

  const Icon = isNeutral ? Minus : isPositive ? ArrowUpRight : ArrowDownRight;

  return (
    <span
      className={`tabular-nums inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-xs font-medium ${toneCls} ${className}`}
    >
      <Icon className="h-3 w-3" />
      {isPositive ? '+' : ''}
      {delta}
      {unit}
      {label ? <span className="ml-0.5 opacity-80">{label}</span> : null}
    </span>
  );
}

export function StatCard({
  label,
  value,
  unit,
  sublabel,
  trend,
  darkAnalysis = false,
  className = '',
}: {
  label: string;
  value: string | number | null | undefined;
  unit?: string;
  sublabel?: string;
  trend?: { delta: number | null; unit?: string; label?: string };
  darkAnalysis?: boolean;
  className?: string;
}) {
  const displayValue =
    value === null || value === undefined || value === '' ? '—' : value;

  return (
    <div
      className={`rounded-[8px] border p-5 ${
        darkAnalysis
          ? 'border-[var(--border-analysis)] bg-[var(--bg-analysis-surface)] text-[var(--text-analysis-primary)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-xs font-medium ${
            darkAnalysis ? 'text-[var(--text-analysis-secondary)]' : 'text-[var(--text-muted)]'
          }`}
        >
          {label}
        </span>
        {trend ? (
          <TrendIndicator delta={trend.delta} unit={trend.unit} label={trend.label} />
        ) : null}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="tabular-nums text-2xl font-semibold tracking-tight">
          {displayValue}
        </span>
        {unit && displayValue !== '—' ? (
          <span
            className={`text-xs font-medium ${
              darkAnalysis ? 'text-[var(--text-analysis-secondary)]' : 'text-[var(--text-muted)]'
            }`}
          >
            {unit}
          </span>
        ) : null}
      </div>
      {sublabel ? (
        <p
          className={`mt-1.5 text-xs ${
            darkAnalysis ? 'text-[var(--text-analysis-secondary)]' : 'text-[var(--text-muted)]'
          }`}
        >
          {sublabel}
        </p>
      ) : null}
    </div>
  );
}
