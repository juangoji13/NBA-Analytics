import { NextResponse } from 'next/server';
import { fetchDashboardData } from '@/services/nba-data/espn-adapter';

export async function GET() {
  const result = await fetchDashboardData();
  return NextResponse.json(result);
}
