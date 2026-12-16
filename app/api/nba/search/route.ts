import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { searchNbaEntities } from '@/services/nba-data/espn-adapter';

const SearchQuerySchema = z.object({
  q: z.string().max(80, 'Búsqueda demasiado larga').default(''),
});

export async function GET(req: NextRequest) {
  const parsed = SearchQuerySchema.safeParse({
    q: req.nextUrl.searchParams.get('q') ?? '',
  });
  if (!parsed.success) {
    return NextResponse.json(
      {
        status: 'unavailable',
        label: 'Datos no disponibles',
        reason: parsed.error.issues[0]?.message ?? 'Consulta inválida',
        expectedSource: 'espn_nba_api',
        checkedAt: new Date().toISOString(),
      },
      { status: 400 }
    );
  }
  const result = await searchNbaEntities(parsed.data.q);
  return NextResponse.json(result);
}
