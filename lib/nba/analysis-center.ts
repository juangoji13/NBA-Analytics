export interface TeamEfficiencyInput {
  tricode: string;
  ppg: number;
  oppPpg: number;
  pace: number;
  sampleSize: number;
}

export interface DeterministicMatchupComparison {
  teamA: string;
  teamB: string;
  expectedPointsTeamA: number;
  expectedPointsTeamB: number;
  expectedTotalPaceAdjusted: number;
  netEdgeTeamA: number;
  paceFactor: number;
  sampleSize: number;
  isEstimate: true;
  modelVersion: string;
}

export function compareTeamsDeterministic(
  a: TeamEfficiencyInput,
  b: TeamEfficiencyInput
): DeterministicMatchupComparison {
  const avgLeaguePace = 99.0;
  const combinedPace = (a.pace + b.pace) / 2;
  const paceFactor = Number((combinedPace / avgLeaguePace).toFixed(4));

  const expectedPointsTeamA = Number((((a.ppg + b.oppPpg) / 2) * paceFactor).toFixed(2));
  const expectedPointsTeamB = Number((((b.ppg + a.oppPpg) / 2) * paceFactor).toFixed(2));
  const expectedTotalPaceAdjusted = Number((expectedPointsTeamA + expectedPointsTeamB).toFixed(2));
  const netEdgeTeamA = Number((a.ppg - a.oppPpg - (b.ppg - b.oppPpg)).toFixed(2));

  return {
    teamA: a.tricode,
    teamB: b.tricode,
    expectedPointsTeamA,
    expectedPointsTeamB,
    expectedTotalPaceAdjusted,
    netEdgeTeamA,
    paceFactor,
    sampleSize: Math.min(a.sampleSize, b.sampleSize),
    isEstimate: true,
    modelVersion: 'v1.0.0-pace-matchup',
  };
}

export interface ScenarioProjectionInput {
  baselineMean: number;
  sampleSize: number;
  missingStarterUsagePct: number;
}

export interface ScenarioProjectionResult {
  baselineMean: number;
  adjustedMean: number;
  upliftPct: number;
  sampleSize: number;
  isEstimate: true;
  modelVersion: string;
}

export function buildScenarioProjection(
  input: ScenarioProjectionInput
): ScenarioProjectionResult {
  const clampedUsage = Math.max(0, Math.min(45, input.missingStarterUsagePct));
  // Conservative redistribution factor: ~35% of missing starter's usage transfers to primary active options
  const upliftPct = Number((clampedUsage * 0.35).toFixed(2));
  const adjustedMean = Number((input.baselineMean * (1 + upliftPct / 100)).toFixed(2));

  return {
    baselineMean: input.baselineMean,
    adjustedMean,
    upliftPct,
    sampleSize: input.sampleSize,
    isEstimate: true,
    modelVersion: 'v1.0.0-usage-redistribution',
  };
}
