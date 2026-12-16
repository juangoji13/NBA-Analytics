import { NextResponse } from 'next/server';
import { fetchGameDetail } from '@/services/nba-data/espn-adapter';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const result = await fetchGameDetail(id);
  return NextResponse.json(result);
}
