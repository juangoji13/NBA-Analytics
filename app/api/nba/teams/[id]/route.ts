import { NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchTeamDetail } from '@/services/nba-data/espn-adapter';

const TeamParamSchema = z
  .string()
  .regex(/^[a-zA-Z0-9]{2,12}$/, 'Identificador de equipo inválido');

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsed = TeamParamSchema.safeParse(id);
  if (!parsed.success) {
    return NextResponse.json(
      {
        status: 'unavailable',
        label: 'Datos no disponibles',
        reason: parsed.error.issues[0]?.message ?? 'Equipo inválido',
        expectedSource: 'espn_nba_api',
        checkedAt: new Date().toISOString(),
      },
      { status: 400 }
    );
  }
  const result = await fetchTeamDetail(parsed.data);
  return NextResponse.json(result);
}
