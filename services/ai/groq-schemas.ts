import { z } from 'zod';

export const AssistantResponseSchema = z.object({
  answer: z.string().min(1),
  keyPoints: z.array(z.string()),
  dataGaps: z.array(z.string()),
  disclaimer: z.string(),
});
export type AssistantResponse = z.infer<typeof AssistantResponseSchema>;

export const InsightReportSchema = z.object({
  headline: z.string().min(1),
  summary: z.string().min(1),
  strengths: z.array(z.string()),
  risksOrWeaknesses: z.array(z.string()),
  keyFactors: z.array(z.string()),
  missingData: z.array(z.string()),
  followUpQuestions: z.array(z.string()),
});
export type InsightReport = z.infer<typeof InsightReportSchema>;

export const TicketAnalysisSchema = z.object({
  overview: z.string().min(1),
  selectionBreakdown: z.array(
    z.object({
      selection: z.string(),
      rationale: z.string(),
    })
  ),
  correlationRisks: z.array(z.string()),
  contradictions: z.array(z.string()),
  missingData: z.array(z.string()),
  strengthSummary: z.string(),
  cautionNote: z.string(),
});
export type TicketAnalysis = z.infer<typeof TicketAnalysisSchema>;

export const ASSISTANT_JSON_SCHEMA = {
  name: 'nba_assistant_response',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      answer: { type: 'string' },
      keyPoints: { type: 'array', items: { type: 'string' } },
      dataGaps: { type: 'array', items: { type: 'string' } },
      disclaimer: { type: 'string' },
    },
    required: ['answer', 'keyPoints', 'dataGaps', 'disclaimer'],
    additionalProperties: false,
  },
} as const;

export const INSIGHT_REPORT_JSON_SCHEMA = {
  name: 'nba_insight_report',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      headline: { type: 'string' },
      summary: { type: 'string' },
      strengths: { type: 'array', items: { type: 'string' } },
      risksOrWeaknesses: { type: 'array', items: { type: 'string' } },
      keyFactors: { type: 'array', items: { type: 'string' } },
      missingData: { type: 'array', items: { type: 'string' } },
      followUpQuestions: { type: 'array', items: { type: 'string' } },
    },
    required: [
      'headline',
      'summary',
      'strengths',
      'risksOrWeaknesses',
      'keyFactors',
      'missingData',
      'followUpQuestions',
    ],
    additionalProperties: false,
  },
} as const;

export const TICKET_ANALYSIS_JSON_SCHEMA = {
  name: 'nba_ticket_analysis',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      overview: { type: 'string' },
      selectionBreakdown: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            selection: { type: 'string' },
            rationale: { type: 'string' },
          },
          required: ['selection', 'rationale'],
          additionalProperties: false,
        },
      },
      correlationRisks: { type: 'array', items: { type: 'string' } },
      contradictions: { type: 'array', items: { type: 'string' } },
      missingData: { type: 'array', items: { type: 'string' } },
      strengthSummary: { type: 'string' },
      cautionNote: { type: 'string' },
    },
    required: [
      'overview',
      'selectionBreakdown',
      'correlationRisks',
      'contradictions',
      'missingData',
      'strengthSummary',
      'cautionNote',
    ],
    additionalProperties: false,
  },
} as const;
