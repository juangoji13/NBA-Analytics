import { NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchGameDetail } from '@/services/nba-data/espn-adapter';

const NumericIdSchema = z.string().regex(/^\d+$/, 'Identificador numérico inválido');

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsed = NumericIdSchema.safeParse(id);
  if (!parsed.success) {
    return NextResponse.json(
      {
        status: 'unavailable',
        label: 'Datos no disponibles',
        reason: parsed.error.issues[0]?.message ?? 'Identificador de partido inválido',
        expectedSource: 'espn_nba_api',
        checkedAt: new Date().toISOString(),
      },
      { status: 400 }
    );
  }
  const result = await fetchGameDetail(parsed.data);
  return NextResponse.json(result);
}
