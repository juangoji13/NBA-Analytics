export const BOGOTA_TIMEZONE = 'America/Bogota';

/**
 * Returns YYYY-MM-DD in America/Bogota regardless of server or browser UTC offset.
 */
export function getBogotaDateIso(offsetDays = 0, now = new Date()): string {
  const shifted = new Date(now.getTime() + offsetDays * 24 * 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BOGOTA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(shifted);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function formatBogotaDateLabel(dateIso: string): string {
  try {
    const raw = new Date(`${dateIso}T12:00:00-05:00`).toLocaleDateString('es-CO', {
      timeZone: BOGOTA_TIMEZONE,
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  } catch {
    return dateIso;
  }
}

export function formatBogotaTime(isoString: string): string {
  try {
    return new Date(isoString).toLocaleTimeString('es-CO', {
      timeZone: BOGOTA_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}
