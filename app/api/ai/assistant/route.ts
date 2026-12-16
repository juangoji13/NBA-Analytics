import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchDashboardData } from '@/services/nba-data/espn-adapter';
import {
  ASSISTANT_JSON_SCHEMA,
  AssistantResponseSchema,
} from '@/services/ai/groq-schemas';
import { GroqUnavailableError, runGroqStructured } from '@/services/ai/groq-service';

const AssistantRequestSchema = z.object({
  question: z.string().trim().min(3, 'Escribe una pregunta de al menos 3 caracteres.').max(500),
  routeContext: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = AssistantRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Pregunta inválida.' },
        { status: 400 }
      );
    }

    const requesterKey =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'local-client';

    const dashboard = await fetchDashboardData();
    const context = {
      routeContext: parsed.data.routeContext ?? '/',
      dashboardStatus: dashboard.status,
      verifiedData:
        dashboard.status === 'available'
          ? {
              dateIso: dashboard.data.dateIso,
              scheduledGames: dashboard.data.scheduledGames.slice(0, 12),
              recentResults: dashboard.data.recentResults.slice(0, 8),
              upcomingGames: dashboard.data.upcomingGames.slice(0, 8),
              featuredPlayers: dashboard.data.featuredPlayers.slice(0, 18),
            }
          : { reason: dashboard.reason },
    };

    const res = await runGroqStructured({
      cacheScope: 'assistant',
      requesterKey,
      userPrompt: `Pregunta del usuario: "${parsed.data.question}". Responde únicamente con base en los datos verificados de la plataforma o conceptos estadísticos objetivos (como qué significa una desviación estándar alta). Si faltan datos específicos de un jugador o equipo que no estén en el contexto, indícalo en dataGaps.`,
      contextPayload: context,
      jsonSchema: ASSISTANT_JSON_SCHEMA as unknown as {
        name: string;
        strict: boolean;
        schema: Record<string, unknown>;
      },
      zodSchema: AssistantResponseSchema,
    });

    return NextResponse.json({ ok: true, ...res });
  } catch (err) {
    if (err instanceof GroqUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: 'Error inesperado al consultar el asistente NBA IA.' },
      { status: 500 }
    );
  }
}
