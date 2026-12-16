import type { z } from 'zod';

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b';
const MAX_CONTEXT_CHARS = 18000;
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 15;

export class GroqUnavailableError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 503) {
    super(message);
    this.name = 'GroqUnavailableError';
    this.statusCode = statusCode;
  }
}

interface CacheEntry<T> {
  data: T;
  model: string;
  usageTokens: number;
  analyzedAt: string;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry<unknown>>();
const rateBuckets = new Map<string, number[]>();

function hashString(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function checkGroqRateLimit(requesterKey: string): boolean {
  const now = Date.now();
  const prev = rateBuckets.get(requesterKey) ?? [];
  const active = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (active.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(requesterKey, active);
    return false;
  }
  active.push(now);
  rateBuckets.set(requesterKey, active);
  return true;
}

export function getGroqConfig() {
  const apiKey = process.env.GROQ_API_KEY?.trim() || '';
  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
  return {
    configured: Boolean(apiKey),
    apiKey,
    model,
  };
}

export const STRICT_GROUNDING_SYSTEM_PROMPT = `Eres el analista estadístico IA de NBA Analytics V2.
REGLAS ESTRICTAS DE INTEGRIDAD:
1. Responde siempre en español claro, profesional y objetivo.
2. Usa ÚNICAMENTE los datos, métricas, fechas y resultados reales entregados en el contexto JSON.
3. PROHIBIDO inventar estadísticas, probabilidades, lesiones, cuotas, minutos o resultados que no estén en el contexto.
4. Si un dato no aparece o es null/vacío (por ejemplo Pace oficial, TS%, USG%, PER, cuotas automáticas), indícalo explícitamente en el campo correspondiente de datos faltantes.
5. Nunca garantices ganancias ni afirmes que un ticket es seguro. Nunca recomiendes ejecutar apuestas automáticamente.
6. Todos los cálculos numéricos ya vienen calculados por el sistema determinista; tu rol es interpretarlos y explicar su significado práctico.`;

export interface GroqStructuredResult<T> {
  data: T;
  model: string;
  cached: boolean;
  usageTokens: number;
  analyzedAt: string;
}

export async function runGroqStructured<T>(params: {
  cacheScope: string;
  requesterKey: string;
  userPrompt: string;
  contextPayload: unknown;
  jsonSchema: { name: string; strict: boolean; schema: Record<string, unknown> };
  zodSchema: z.ZodType<T>;
  bypassCache?: boolean;
}): Promise<GroqStructuredResult<T>> {
  const { configured, apiKey, model } = getGroqConfig();
  if (!configured) {
    throw new GroqUnavailableError(
      'El servicio de análisis IA (Groq) aún no está configurado en este entorno.',
      503
    );
  }

  if (!checkGroqRateLimit(params.requesterKey)) {
    throw new GroqUnavailableError(
      'Se alcanzó el límite temporal de consultas IA. Espera un minuto antes de volver a intentar.',
      429
    );
  }

  let serializedContext = JSON.stringify(params.contextPayload);
  if (serializedContext.length > MAX_CONTEXT_CHARS) {
    serializedContext = serializedContext.slice(0, MAX_CONTEXT_CHARS) + '...[TRUNCATED]';
  }

  const cacheKey = `${params.cacheScope}:${model}:${hashString(params.userPrompt + serializedContext)}`;
  const now = Date.now();
  if (!params.bypassCache) {
    const hit = responseCache.get(cacheKey);
    if (hit && hit.expiresAt > now) {
      return {
        data: hit.data as T,
        model: hit.model,
        cached: true,
        usageTokens: hit.usageTokens,
        analyzedAt: hit.analyzedAt,
      };
    }
  }

  const messages = [
    { role: 'system', content: STRICT_GROUNDING_SYSTEM_PROMPT },
    {
      role: 'user',
      content: `${params.userPrompt}\n\nCONTEXTO VERIFICADO (JSON):\n${serializedContext}`,
    },
  ];

  const startedAt = Date.now();
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) {
      await new Promise((r) => setTimeout(r, attempt === 1 ? 600 : 1400));
    }

    try {
      const res = await fetch(GROQ_CHAT_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 1400,
          messages,
          response_format: {
            type: 'json_schema',
            json_schema: params.jsonSchema,
          },
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (res.status === 429 || res.status >= 500) {
        lastError = new GroqUnavailableError(
          `Groq respondió temporalmente con estado ${res.status}.`,
          res.status === 429 ? 429 : 503
        );
        continue;
      }

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new GroqUnavailableError(
          `No fue posible generar el análisis IA (HTTP ${res.status}). ${errText.slice(0, 120)}`,
          502
        );
      }

      const json = (await res.json()) as {
        model?: string;
        usage?: { total_tokens?: number };
        choices?: Array<{ message?: { content?: string } }>;
      };

      const rawContent = json.choices?.[0]?.message?.content;
      if (!rawContent) {
        throw new GroqUnavailableError('La respuesta del modelo IA llegó vacía.', 502);
      }

      const parsedJson = JSON.parse(rawContent);
      const validated = params.zodSchema.safeParse(parsedJson);
      if (!validated.success) {
        throw new GroqUnavailableError(
          'La respuesta IA no cumplió con el esquema estructurado requerido.',
          502
        );
      }

      const analyzedAt = new Date().toISOString();
      const usageTokens = json.usage?.total_tokens ?? 0;
      const modelUsed = json.model ?? model;

      if (responseCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = responseCache.keys().next().value;
        if (oldestKey) responseCache.delete(oldestKey);
      }
      responseCache.set(cacheKey, {
        data: validated.data,
        model: modelUsed,
        usageTokens,
        analyzedAt,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });

      console.info(
        JSON.stringify({
          event: 'groq_structured_completion',
          scope: params.cacheScope,
          model: modelUsed,
          usageTokens,
          latencyMs: Date.now() - startedAt,
        })
      );

      return {
        data: validated.data,
        model: modelUsed,
        cached: false,
        usageTokens,
        analyzedAt,
      };
    } catch (err) {
      if (err instanceof GroqUnavailableError && err.statusCode < 500 && err.statusCode !== 429) {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error('Error de red con Groq');
    }
  }

  throw (
    lastError ??
    new GroqUnavailableError('No fue posible completar el análisis IA en este momento.', 503)
  );
}
