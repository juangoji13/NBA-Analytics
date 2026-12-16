import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { buildCotaDraftPayload } from '@/services/cota-bridge/ticket-builder';

const SendTicketSchema = z.object({
  bookmakerName: z.string().max(40).nullable().default('Betano'),
  legs: z
    .array(
      z.object({
        gameId: z.string().min(1),
        matchName: z.string().min(1),
        playerId: z.string().min(1),
        playerName: z.string().min(1),
        teamTricode: z.string().min(2).max(5),
        marketKey: z.enum([
          'pts',
          'reb',
          'ast',
          'tpm',
          'pra',
          'pr',
          'pa',
          'ra',
          'stl',
          'blk',
          'tov',
          'moneyline',
          'spread',
          'total',
          'team_total',
        ]),
        operator: z.enum(['>=', '<=', '=']),
        line: z.number(),
        odds: z.number().min(1),
        oddsSource: z.enum(['manual', 'odds_provider']).default('manual'),
      })
    )
    .min(1)
    .max(20),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SendTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Payload de ticket inválido' },
        { status: 400 }
      );
    }

    const authHeader = req.headers.get('authorization') || '';
    const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
    const isSupabaseReady =
      Boolean(supabaseUrl && supabaseAnon) &&
      !String(supabaseUrl).includes('your-project.supabase.co') &&
      !String(supabaseAnon).includes('your-supabase-anon-key');

    if (!isSupabaseReady) {
      const previewPayload = buildCotaDraftPayload(
        'local-preview',
        parsed.data.legs,
        parsed.data.bookmakerName
      );
      return NextResponse.json({
        sent: false,
        status: 'pending_connection',
        message:
          'Pendiente de conexión con Supabase/Cota. El payload transaccional idempotente fue validado y generado sin modificar producción.',
        payload: previewPayload,
      });
    }

    if (!jwt) {
      return NextResponse.json(
        { error: 'Se requiere iniciar sesión para enviar pronósticos a Cota.' },
        { status: 401 }
      );
    }

    // Verify JWT and obtain real user.id from Supabase Auth (never slice raw JWT)
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: supabaseAnon!,
        Authorization: `Bearer ${jwt}`,
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!userRes.ok) {
      return NextResponse.json(
        { error: 'Sesión de usuario inválida o expirada' },
        { status: 401 }
      );
    }

    const userJson = (await userRes.json()) as { id?: string };
    if (!userJson.id) {
      return NextResponse.json(
        { error: 'No se pudo identificar al usuario autenticado' },
        { status: 401 }
      );
    }

    const payload = buildCotaDraftPayload(
      userJson.id,
      parsed.data.legs,
      parsed.data.bookmakerName
    );

    const rpcRes = await fetch(`${supabaseUrl}/rest/v1/rpc/create_prediction_draft`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseAnon!,
        Authorization: `Bearer ${jwt}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });

    if (!rpcRes.ok) {
      const errText = await rpcRes.text();
      return NextResponse.json(
        { error: `Error RPC Cota (${rpcRes.status}): ${errText}` },
        { status: rpcRes.status }
      );
    }

    const rpcData = await rpcRes.json();
    return NextResponse.json({
      sent: true,
      status: 'sent_to_cota',
      rpcResult: rpcData,
      payload,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error enviando ticket a Cota' },
      { status: 500 }
    );
  }
}
