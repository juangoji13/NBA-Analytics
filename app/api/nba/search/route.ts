import { NextRequest, NextResponse } from 'next/server';
import { searchNbaEntities } from '@/services/nba-data/espn-adapter';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q') ?? '';
  const result = await searchNbaEntities(q);
  return NextResponse.json(result);
}
