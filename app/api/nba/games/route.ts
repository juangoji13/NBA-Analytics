import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getBogotaDateIso } from '@/lib/nba/date-time';
import { fetchGamesByDate } from '@/services/nba-data/espn-adapter';

const GamesQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (esperado YYYY-MM-DD)')
    .optional(),
});

export async function GET(req: NextRequest) {
  const rawDate = req.nextUrl.searchParams.get('date') ?? undefined;
  const parsed = GamesQuerySchema.safeParse({ date: rawDate });
  if (!parsed.success) {
    return NextResponse.json(
      {
        status: 'unavailable',
        label: 'Datos no disponibles',
        reason: parsed.error.issues[0]?.message ?? 'Parámetro de fecha inválido',
        expectedSource: 'espn_nba_api',
        checkedAt: new Date().toISOString(),
      },
      { status: 400 }
    );
  }

  const dateParam = parsed.data.date ?? getBogotaDateIso(0);
  const result = await fetchGamesByDate(dateParam);
  return NextResponse.json(result);
}
