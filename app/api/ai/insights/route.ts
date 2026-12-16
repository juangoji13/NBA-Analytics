import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { computePlayerAnalysis } from '@/lib/nba/stats-engine';
import {
  computeForecastPerformance,
  type ForecastHistoryRecord,
} from '@/lib/nba/performance-metrics';
import {
  fetchGameDetail,
  fetchPlayerProfileData,
  fetchTeamDetail,
} from '@/services/nba-data/espn-adapter';
import {
  INSIGHT_REPORT_JSON_SCHEMA,
  InsightReportSchema,
  TICKET_ANALYSIS_JSON_SCHEMA,
  TicketAnalysisSchema,
} from '@/services/ai/groq-schemas';
import { GroqUnavailableError, runGroqStructured } from '@/services/ai/groq-service';

const InsightsRequestSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('game'),
    gameId: z.string().regex(/^\d+$/),
  }),
  z.object({
    kind: z.literal('player'),
    playerId: z.string().regex(/^\d+$/),
    stat: z.enum(['pts', 'reb', 'ast', 'tpm', 'pra']).optional().default('pts'),
    windowSize: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(20)]).optional().default(10),
  }),
  z.object({
    kind: z.literal('team'),
    teamId: z.string().regex(/^[a-zA-Z0-9]{2,12}$/),
  }),
  z.object({
    kind: z.literal('ticket'),
    bookmakerName: z.string().max(40).optional(),
    legs: z
      .array(
        z.object({
          matchName: z.string(),
          playerName: z.string(),
          teamTricode: z.string(),
          marketKey: z.string(),
          operator: z.string(),
          line: z.number(),
          odds: z.number().min(1),
        })
      )
      .min(1)
      .max(20),
  }),
  z.object({
    kind: z.literal('performance'),
    records: z.array(z.custom<ForecastHistoryRecord>()).max(200),
  }),
]);

function getRequesterKey(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local-client'
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = InsightsRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Solicitud de análisis inválida.' },
        { status: 400 }
      );
    }

    const requesterKey = getRequesterKey(req);
    const payload = parsed.data;

    if (payload.kind === 'game') {
      const gameResult = await fetchGameDetail(payload.gameId);
      if (gameResult.status !== 'available') {
        return NextResponse.json(
          { error: 'Datos del partido no disponibles para analizar en este momento.' },
          { status: 422 }
        );
      }

      const g = gameResult.data;
      const context = {
        gameId: g.summary.gameId,
        status: g.summary.status,
        startTimeIso: g.summary.startTimeIso,
        awayTeam: g.summary.awayTeam,
        homeTeam: g.summary.homeTeam,
        quarterScores: g.quarterScores,
        teamStats: g.teamStats,
        injuries: g.injuries.slice(0, 14),
        topAwayPlayers: g.awayPlayers.slice(0, 6),
        topHomePlayers: g.homePlayers.slice(0, 6),
      };

      const res = await runGroqStructured({
        cacheScope: `game:${payload.gameId}:${g.summary.status}`,
        requesterKey,
        userPrompt:
          'Genera un análisis narrativo del partido cubriendo: contexto del enfrentamiento, rendimiento reciente, fortalezas y debilidades detectadas de ambos equipos, factores relevantes (incluyendo bajas si hay) y preguntas para investigación adicional.',
        contextPayload: context,
        jsonSchema: INSIGHT_REPORT_JSON_SCHEMA as unknown as {
          name: string;
          strict: boolean;
          schema: Record<string, unknown>;
        },
        zodSchema: InsightReportSchema,
      });

      return NextResponse.json({ ok: true, kind: 'game', ...res });
    }

    if (payload.kind === 'player') {
      const playerResult = await fetchPlayerProfileData(payload.playerId);
      if (playerResult.status !== 'available') {
        return NextResponse.json(
          { error: 'Datos del jugador no disponibles para analizar.' },
          { status: 422 }
        );
      }

      const p = playerResult.data;
      const deterministic = computePlayerAnalysis(p.gameLogs, {
        stat: payload.stat,
        window: String(payload.windowSize) as '5' | '10' | '15' | '20',
        season: 'all',
        venue: 'all',
        opponent: 'all',
        referenceLine: null,
      });

      const context = {
        player: {
          name: p.bio.fullName,
          team: p.bio.teamName,
          position: p.bio.position,
          injuryStatus: p.bio.injuryStatus,
        },
        currentSeasonAverages: p.currentSeason,
        advancedStatsAvailable: Boolean(p.advancedStats),
        deterministicAnalysis: {
          stat: payload.stat,
          windowSize: payload.windowSize,
          playedGames: deterministic.playedGames,
          mean: deterministic.mean,
          median: deterministic.median,
          stdDev: deterministic.stdDev,
          cvPct: deterministic.cvPct,
          avgMinutes: deterministic.avgMinutes,
        },
        recentLogs: p.gameLogs.slice(0, 10),
      };

      const res = await runGroqStructured({
        cacheScope: `player:${payload.playerId}:${payload.stat}:${payload.windowSize}`,
        requesterKey,
        userPrompt:
          'Interpreta el perfil estadístico del jugador: resumen de rendimiento, evolución reciente, consistencia estadística (media vs mediana y desviación estándar), comparación frente a su promedio de temporada y métricas faltantes.',
        contextPayload: context,
        jsonSchema: INSIGHT_REPORT_JSON_SCHEMA as unknown as {
          name: string;
          strict: boolean;
          schema: Record<string, unknown>;
        },
        zodSchema: InsightReportSchema,
      });

      return NextResponse.json({ ok: true, kind: 'player', ...res });
    }

    if (payload.kind === 'team') {
      const teamResult = await fetchTeamDetail(payload.teamId);
      if (teamResult.status !== 'available') {
        return NextResponse.json(
          { error: 'Datos de la franquicia no disponibles para analizar.' },
          { status: 422 }
        );
      }

      const t = teamResult.data;
      const context = {
        team: t.fullName,
        tricode: t.tricode,
        conference: t.conference,
        division: t.division,
        record: t.recordSummary,
        standing: t.standingSummary,
        ppg: t.ppg,
        oppPpg: t.oppPpg,
        sampleSizeGames: t.sampleSizeGames,
        recentGames: t.recentGames.slice(0, 8),
        upcomingGames: t.upcomingGames.slice(0, 5),
        rosterSummary: t.roster.slice(0, 14).map((r) => ({
          name: r.fullName,
          position: r.position,
          injuryStatus: r.injuryStatus,
          lastGameMin: r.lastGameMin,
          isStarter: r.isStarter,
        })),
      };

      const res = await runGroqStructured({
        cacheScope: `team:${t.tricode}`,
        requesterKey,
        userPrompt:
          'Genera un análisis de equipo basado en estos datos reales: eficiencia ofensiva (PPG) y defensiva (OPP PPG), tendencias recientes, producción de titulares/banca disponible y si falta el ritmo oficial (Pace) o métricas avanzadas indícalo en missingData.',
        contextPayload: context,
        jsonSchema: INSIGHT_REPORT_JSON_SCHEMA as unknown as {
          name: string;
          strict: boolean;
          schema: Record<string, unknown>;
        },
        zodSchema: InsightReportSchema,
      });

      return NextResponse.json({ ok: true, kind: 'team', ...res });
    }

    if (payload.kind === 'ticket') {
      const combinedOdds = Number(
        payload.legs.reduce((acc, l) => acc * l.odds, 1).toFixed(2)
      );
      const context = {
        bookmakerSuggested: payload.bookmakerName ?? 'Betano',
        legCount: payload.legs.length,
        isParlay: payload.legs.length > 1,
        systemCalculatedCombinedOdds: combinedOdds,
        legs: payload.legs,
      };

      const res = await runGroqStructured({
        cacheScope: `ticket:${payload.legs.length}`,
        requesterKey,
        userPrompt:
          'Analiza este ticket de pronóstico: explica cada selección, identifica posibles dependencias o correlaciones entre selecciones (por ejemplo del mismo partido o equipo), detecta contradicciones, señala qué información estadística falta y resume fortalezas/debilidades. Nunca afirmes que es seguro ni garantices ganancias.',
        contextPayload: context,
        jsonSchema: TICKET_ANALYSIS_JSON_SCHEMA as unknown as {
          name: string;
          strict: boolean;
          schema: Record<string, unknown>;
        },
        zodSchema: TicketAnalysisSchema,
      });

      return NextResponse.json({ ok: true, kind: 'ticket', ...res });
    }

    // payload.kind === 'performance'
    const summary = computeForecastPerformance(payload.records);
    const res = await runGroqStructured({
      cacheScope: `performance:${summary.settledExecutedCount}:${summary.draftCount}`,
      requesterKey,
      userPrompt:
        'Interpreta estos resultados de rendimiento financiero ya calculados (solo apuestas ejecutadas, excluyendo borradores): evolución general, mercados con mejor comportamiento, diferencias entre sencillas y combinadas, cambios en ROI y qué datos faltan si la muestra es pequeña.',
      contextPayload: summary,
      jsonSchema: INSIGHT_REPORT_JSON_SCHEMA as unknown as {
        name: string;
        strict: boolean;
        schema: Record<string, unknown>;
      },
      zodSchema: InsightReportSchema,
    });

    return NextResponse.json({ ok: true, kind: 'performance', ...res });
  } catch (err) {
    if (err instanceof GroqUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: 'Error inesperado al generar el análisis IA.' },
      { status: 500 }
    );
  }
}
