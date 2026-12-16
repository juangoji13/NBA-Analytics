import { describe, expect, it, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import {
  AssistantResponseSchema,
  InsightReportSchema,
  TicketAnalysisSchema,
} from '@/services/ai/groq-schemas';
import { checkGroqRateLimit } from '@/services/ai/groq-service';

describe('Groq schemas and rate limit', () => {
  it('validates structured schemas and enforces sliding-window rate limit', () => {
    expect(
      AssistantResponseSchema.safeParse({
        answer: 'Resumen verificado.',
        keyPoints: ['Dato 1'],
        dataGaps: [],
        disclaimer: 'Solo interpretación sobre datos reales.',
      }).success
    ).toBe(true);

    expect(
      InsightReportSchema.safeParse({
        headline: 'Tendencia reciente',
        summary: 'Media estable.',
        strengths: ['Consistencia'],
        risksOrWeaknesses: ['Muestra corta'],
        keyFactors: ['Minutos'],
        missingData: ['TS% no disponible'],
        followUpQuestions: ['¿Cuál es el promedio en casa?'],
      }).success
    ).toBe(true);

    expect(
      TicketAnalysisSchema.safeParse({
        overview: 'Ticket sencillo.',
        selectionBreakdown: [{ selection: 'Jokic >= 24.5 PTS', rationale: 'Línea sobre media.' }],
        correlationRisks: [],
        contradictions: [],
        missingData: ['Cuota automática no conectada'],
        strengthSummary: 'Muestra sólida.',
        cautionNote: 'No garantiza ganancias.',
      }).success
    ).toBe(true);

    const bucket = `test-bucket-${Date.now()}`;
    for (let i = 0; i < 15; i += 1) {
      expect(checkGroqRateLimit(bucket)).toBe(true);
    }
    expect(checkGroqRateLimit(bucket)).toBe(false);
  });
});

describe('Groq API endpoints', () => {
  const originalKey = process.env.GROQ_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GROQ_API_KEY;
    } else {
      process.env.GROQ_API_KEY = originalKey;
    }
  });

  it('returns 503 informative fallback when GROQ_API_KEY is absent', async () => {
    delete process.env.GROQ_API_KEY;
    const { POST } = await import('@/app/api/ai/insights/route');
    const req = new NextRequest('http://localhost:3001/api/ai/insights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'ticket',
        legs: [
          {
            matchName: 'DEN @ UTA',
            playerName: 'Nikola Jokic',
            teamTricode: 'DEN',
            marketKey: 'pts',
            operator: '>=',
            line: 24.5,
            odds: 1.85,
          },
        ],
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(503);
  });

  it('executes real Structured Output ticket analysis and caches repeat call when GROQ_API_KEY is set', async () => {
    if (!originalKey) return;
    process.env.GROQ_API_KEY = originalKey;

    const { POST } = await import('@/app/api/ai/insights/route');
    const payload = {
      kind: 'ticket',
      bookmakerName: 'Betano',
      legs: [
        {
          matchName: 'SAS @ CLE',
          playerName: 'Victor Wembanyama',
          teamTricode: 'SAS',
          marketKey: 'pts',
          operator: '>=',
          line: 22.5,
          odds: 1.85,
        },
        {
          matchName: 'SAS @ CLE',
          playerName: 'Victor Wembanyama',
          teamTricode: 'SAS',
          marketKey: 'reb',
          operator: '>=',
          line: 9.5,
          odds: 1.9,
        },
      ],
    };

    const req1 = new NextRequest('http://localhost:3001/api/ai/insights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': 'vitest-real-1' },
      body: JSON.stringify(payload),
    });
    const res1 = await POST(req1);
    expect(res1.status).toBe(200);
    const json1 = await res1.json();
    expect(json1.ok).toBe(true);
    expect(json1.cached).toBe(false);
    expect(TicketAnalysisSchema.safeParse(json1.data).success).toBe(true);

    const req2 = new NextRequest('http://localhost:3001/api/ai/insights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': 'vitest-real-1' },
      body: JSON.stringify(payload),
    });
    const res2 = await POST(req2);
    expect(res2.status).toBe(200);
    const json2 = await res2.json();
    expect(json2.cached).toBe(true);
  }, 25000);
});
