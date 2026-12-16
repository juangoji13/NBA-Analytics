import { NextRequest, NextResponse } from 'next/server';
import { fetchGamesByDate } from '@/services/nba-data/espn-adapter';

export async function GET(req: NextRequest) {
  const dateParam =
    req.nextUrl.searchParams.get('date') ?? new Date().toISOString().slice(0, 10);
  const result = await fetchGamesByDate(dateParam);
  return NextResponse.json(result);
}
