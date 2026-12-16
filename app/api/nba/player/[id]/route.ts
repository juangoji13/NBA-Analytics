import { NextResponse } from 'next/server';
import { fetchPlayerProfileData } from '@/services/nba-data/espn-adapter';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const result = await fetchPlayerProfileData(id);
  return NextResponse.json(result);
}
