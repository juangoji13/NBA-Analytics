export type OddsFormat = 'decimal' | 'american';

export const ODDS_FORMAT_STORAGE_KEY = 'nba-analytics:odds-format:v1';

export function readOddsFormatPreference(): OddsFormat {
  if (typeof window === 'undefined') return 'decimal';
  const saved = window.localStorage.getItem(ODDS_FORMAT_STORAGE_KEY);
  return saved === 'american' ? 'american' : 'decimal';
}

export function formatOddsDisplay(decimalOdds: number | null | undefined, format: OddsFormat): string {
  if (decimalOdds === null || decimalOdds === undefined || !Number.isFinite(decimalOdds) || decimalOdds < 1) {
    return '—';
  }
  if (format === 'decimal') {
    return `@${decimalOdds.toFixed(2)}`;
  }
  if (decimalOdds === 1) return '-10000';
  if (decimalOdds >= 2) {
    return `+${Math.round((decimalOdds - 1) * 100)}`;
  }
  return `-${Math.round(100 / (decimalOdds - 1))}`;
}

export function parseOddsToDecimal(raw: string, format: OddsFormat): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const val = Number(trimmed);
  if (!Number.isFinite(val)) return null;

  if (format === 'decimal') {
    return val >= 1 ? Number(val.toFixed(4)) : null;
  }

  if (val >= 100) {
    return Number((1 + val / 100).toFixed(4));
  }
  if (val <= -100) {
    return Number((1 + 100 / Math.abs(val)).toFixed(4));
  }
  return null;
}
