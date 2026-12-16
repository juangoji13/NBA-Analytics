import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();

  const configured =
    Boolean(url && anonKey) &&
    !url.includes('your-project.supabase.co') &&
    !anonKey.includes('your-supabase-anon-key');

  return NextResponse.json({
    configured,
    url: configured ? url : null,
    anonKey: configured ? anonKey : null,
  });
}
