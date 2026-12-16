import { getBogotaDateIso } from '@/lib/nba/date-time';
import { findTeamByTricode, getOfficialTeamLogoUrl, NBA_TEAMS } from '@/lib/nba/teams';
import type {
  DashboardPayload,
  FeaturedPlayerCardData,
  GameDetailPayload,
  GameInjuryEntry,
  GamePlayerBoxRow,
  GameRecentFormItem,
  GameTeamBoxStat,
  InjuryStatusLevel,
  NbaGameSummary,
  PlayerBio,
  PlayerGameLogEntry,
  PlayerProfilePayload,
  PlayerStatLine,
  SearchResultItem,
  TeamDetailPayload,
  TeamRosterPlayer,
  TeamScheduleGame,
} from '@/types/nba';
import type { DataProvenance, DataResult } from '@/types/provenance';

const ESPN_BASE = 'https://site.web.api.espn.com/apis/site/v2/sports/basketball/nba';
const ESPN_CORE_V3 = 'https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba';

function getCurrentSeasonLabel(now = new Date()): string {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const startYear = month >= 10 ? year : year - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

function buildProvenance(
  overrides: Partial<DataProvenance> = {}
): DataProvenance {
  return {
    source: 'espn_nba_api',
    season: getCurrentSeasonLabel(),
    gameDate: null,
    fetchedAt: new Date().toISOString(),
    playerId: null,
    teamId: null,
    statPeriod: 'season_avg',
    isEstimate: false,
    modelVersion: null,
    sampleSize: null,
    ...overrides,
  };
}

function formatEspnDateParam(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function mapInjuryStatus(raw?: string | null): InjuryStatusLevel {
  if (!raw) return 'UNKNOWN';
  const norm = raw.trim().toUpperCase();
  if (norm.includes('OUT')) return 'OUT';
  if (norm.includes('DOUBT')) return 'DOUBTFUL';
  if (norm.includes('QUEST') || norm.includes('DAY-TO-DAY') || norm === 'GTD') return 'QUESTIONABLE';
  if (norm.includes('PROB')) return 'PROBABLE';
  if (norm.includes('ACTIVE') || norm.includes('AVAIL')) return 'AVAILABLE';
  return 'UNKNOWN';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseScoreboardGames(events: any[]): {
  games: NbaGameSummary[];
  featured: FeaturedPlayerCardData[];
} {
  const games: NbaGameSummary[] = [];
  const featured: FeaturedPlayerCardData[] = [];

  for (const ev of events ?? []) {
    const comp = ev?.competitions?.[0];
    if (!comp) continue;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const homeRaw = comp.competitors?.find((c: any) => c.homeAway === 'home');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const awayRaw = comp.competitors?.find((c: any) => c.homeAway === 'away');
    if (!homeRaw || !awayRaw) continue;

    const state = comp.status?.type?.state;
    const status: NbaGameSummary['status'] =
      state === 'in' ? 'live' : state === 'post' ? 'final' : 'scheduled';

    const homeOfficial = findTeamByTricode(homeRaw.team?.abbreviation);
    const awayOfficial = findTeamByTricode(awayRaw.team?.abbreviation);

    const homeScore =
      status === 'scheduled' ? null : Number.isFinite(Number(homeRaw.score)) ? Number(homeRaw.score) : null;
    const awayScore =
      status === 'scheduled' ? null : Number.isFinite(Number(awayRaw.score)) ? Number(awayRaw.score) : null;

    games.push({
      gameId: String(ev.id),
      status,
      startTimeIso: String(ev.date ?? comp.date ?? new Date().toISOString()),
      clockDetail: comp.status?.type?.shortDetail ? String(comp.status.type.shortDetail) : null,
      venue: comp.venue?.fullName ? String(comp.venue.fullName) : null,
      broadcast: comp.broadcasts?.[0]?.names?.[0] ? String(comp.broadcasts[0].names[0]) : null,
      homeTeam: {
        id: homeOfficial?.nbaId ?? String(homeRaw.team?.id ?? ''),
        tricode: homeOfficial?.tricode ?? String(homeRaw.team?.abbreviation ?? ''),
        name: homeOfficial?.fullName ?? String(homeRaw.team?.displayName ?? ''),
        record: homeRaw.records?.[0]?.summary ? String(homeRaw.records[0].records?.[0]?.summary ?? homeRaw.records[0].summary) : null,
        score: homeScore,
        logoUrl: getOfficialTeamLogoUrl(homeOfficial?.nbaId) ?? (homeRaw.team?.logo ? String(homeRaw.team.logo) : null),
        isWinner: Boolean(homeRaw.winner),
      },
      awayTeam: {
        id: awayOfficial?.nbaId ?? String(awayRaw.team?.id ?? ''),
        tricode: awayOfficial?.tricode ?? String(awayRaw.team?.abbreviation ?? ''),
        name: awayOfficial?.fullName ?? String(awayRaw.team?.displayName ?? ''),
        record: awayRaw.records?.[0]?.summary ? String(awayRaw.records[0].summary) : null,
        score: awayScore,
        logoUrl: getOfficialTeamLogoUrl(awayOfficial?.nbaId) ?? (awayRaw.team?.logo ? String(awayRaw.team.logo) : null),
        isWinner: Boolean(awayRaw.winner),
      },
    });

    // Extract real game leaders (PTS, REB, AST) if available
    for (const side of [homeRaw, awayRaw]) {
      const teamOff = findTeamByTricode(side.team?.abbreviation);
      const gameLabel = `${awayOfficial?.tricode ?? awayRaw.team?.abbreviation} @ ${homeOfficial?.tricode ?? homeRaw.team?.abbreviation}`;
      for (const [espnName, shortLabel] of [
        ['points', 'PTS'],
        ['rebounds', 'REB'],
        ['assists', 'AST'],
      ] as const) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const leader = side.leaders?.find((l: any) => l.name === espnName)?.leaders?.[0];
        const athlete = leader?.athlete;
        if (athlete?.id && athlete?.displayName && Number.isFinite(Number(leader?.value))) {
          featured.push({
            playerId: String(athlete.id),
            fullName: String(athlete.displayName),
            teamTricode: teamOff?.tricode ?? String(side.team?.abbreviation ?? ''),
            position: athlete.position?.abbreviation ? String(athlete.position.abbreviation) : null,
            headshotUrl: athlete.headshot ? String(athlete.headshot) : null,
            statLabel: shortLabel,
            statValue: Number(leader.value),
            gameLabel,
            injuryStatus: 'AVAILABLE',
          });
        }
      }
    }
  }

  return { games, featured };
}

export async function fetchDashboardData(): Promise<DataResult<DashboardPayload>> {
  const checkedAt = new Date().toISOString();
  const todayIso = getBogotaDateIso(0);
  const yesterdayIso = getBogotaDateIso(-1);
  const tomorrowIso = getBogotaDateIso(1);

  try {
    const [todaySettled, yestSettled, tomSettled] = await Promise.allSettled([
      fetch(`${ESPN_BASE}/scoreboard?dates=${todayIso.replace(/-/g, '')}`, {
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`${ESPN_BASE}/scoreboard?dates=${yesterdayIso.replace(/-/g, '')}`, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`${ESPN_BASE}/scoreboard?dates=${tomorrowIso.replace(/-/g, '')}`, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(8000),
      }),
    ]);

    if (todaySettled.status !== 'fulfilled' || !todaySettled.value.ok) {
      const code = todaySettled.status === 'fulfilled' ? todaySettled.value.status : 'TIMEOUT';
      throw new Error(`ESPN scoreboard HTTP ${code}`);
    }

    const todayJson = await todaySettled.value.json();
    const yestJson =
      yestSettled.status === 'fulfilled' && yestSettled.value.ok
        ? await yestSettled.value.json()
        : { events: [] };
    const tomJson =
      tomSettled.status === 'fulfilled' && tomSettled.value.ok
        ? await tomSettled.value.json()
        : { events: [] };

    const todayParsed = parseScoreboardGames(todayJson.events ?? []);
    const yestParsed = parseScoreboardGames(yestJson.events ?? []);
    const tomParsed = parseScoreboardGames(tomJson.events ?? []);

    const scheduledGames = todayParsed.games.filter((g) => g.status !== 'final');
    const recentResults = [
      ...todayParsed.games.filter((g) => g.status === 'final'),
      ...yestParsed.games.filter((g) => g.status === 'final'),
    ].slice(0, 8);
    const upcomingGames = tomParsed.games.slice(0, 8);

    const dedupFeaturedMap = new Map<string, FeaturedPlayerCardData>();
    for (const p of [...todayParsed.featured, ...yestParsed.featured]) {
      const key = `${p.playerId}:${p.statLabel}`;
      if (!dedupFeaturedMap.has(key)) {
        dedupFeaturedMap.set(key, p);
      }
    }
    const featuredPlayers = [...dedupFeaturedMap.values()]
      .sort((a, b) => b.statValue - a.statValue)
      .slice(0, 18);

    return {
      status: 'available',
      data: {
        dateIso: todayIso,
        scheduledGames,
        recentResults,
        upcomingGames,
        featuredPlayers,
      },
      provenance: buildProvenance({
        source: 'espn_nba_api',
        gameDate: todayIso,
        fetchedAt: checkedAt,
        statPeriod: 'single_game',
      }),
    };
  } catch (err) {
    return {
      status: 'unavailable',
      label: 'No fue posible obtener los datos',
      reason: err instanceof Error ? err.message : 'No fue posible conectar con ESPN NBA API',
      expectedSource: 'espn_nba_api',
      checkedAt,
    };
  }
}

export async function searchNbaEntities(query: string): Promise<DataResult<SearchResultItem[]>> {
  const checkedAt = new Date().toISOString();
  const q = query.trim();
  if (q.length < 2) {
    return {
      status: 'available',
      data: [],
      provenance: buildProvenance({ fetchedAt: checkedAt }),
    };
  }

  const results: SearchResultItem[] = [];
  const lower = q.toLowerCase();

  for (const team of NBA_TEAMS) {
    if (
      team.fullName.toLowerCase().includes(lower) ||
      team.tricode.toLowerCase().includes(lower)
    ) {
      results.push({
        kind: 'team',
        id: team.nbaId,
        label: team.fullName,
        sublabel: `${team.conference} · ${team.division}`,
        href: `/teams/${team.tricode.toLowerCase()}`,
      });
    }
  }

  try {
    const searchUrl = `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(q)}&limit=8&type=player&sport=basketball&league=nba`;
    const res = await fetch(searchUrl, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const json = await res.json();
      for (const item of json.items ?? []) {
        if (item.id && item.displayName) {
          results.push({
            kind: 'player',
            id: String(item.id),
            label: String(item.displayName),
            sublabel: item.teamRelationships?.[0]?.core?.displayName ?? 'NBA',
            href: `/players/${item.id}`,
          });
        }
      }
    }
    return {
      status: 'available',
      data: results.slice(0, 12),
      provenance: buildProvenance({ fetchedAt: checkedAt }),
    };
  } catch (err) {
    if (results.length > 0) {
      return {
        status: 'available',
        data: results.slice(0, 12),
        provenance: buildProvenance({ fetchedAt: checkedAt }),
      };
    }
    return {
      status: 'unavailable',
      label: 'Datos no disponibles',
      reason: err instanceof Error ? err.message : 'Error consultando buscador NBA',
      expectedSource: 'espn_nba_api',
      checkedAt,
    };
  }
}

export async function fetchPlayerProfileData(
  playerId: string
): Promise<DataResult<PlayerProfilePayload>> {
  const checkedAt = new Date().toISOString();
  if (!/^\d+$/.test(playerId)) {
    return {
      status: 'unavailable',
      label: 'Datos no disponibles',
      reason: 'Identificador de jugador inválido',
      expectedSource: 'espn_nba_api',
      checkedAt,
    };
  }

  try {
    const [athleteRes, gamelogRes, statsRes] = await Promise.all([
      fetch(`${ESPN_CORE_V3}/athletes/${playerId}`, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`${ESPN_CORE_V3}/athletes/${playerId}/gamelog`, {
        next: { revalidate: 120 },
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`${ESPN_CORE_V3}/athletes/${playerId}/stats`, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(8000),
      }),
    ]);

    if (!athleteRes.ok) {
      return {
        status: 'unavailable',
        label: athleteRes.status === 404 ? 'Datos no disponibles' : 'Pendiente de conexión',
        reason: `ESPN athlete HTTP ${athleteRes.status}`,
        expectedSource: 'espn_nba_api',
        checkedAt,
      };
    }

    const athleteJson = await athleteRes.json();
    const athlete = athleteJson.athlete ?? athleteJson;
    if (!athlete?.displayName) {
      return {
        status: 'unavailable',
        label: 'Datos no disponibles',
        reason: 'Perfil no encontrado en fuente oficial',
        expectedSource: 'espn_nba_api',
        checkedAt,
      };
    }

    const teamOfficial = findTeamByTricode(athlete.team?.abbreviation);
    const injuryObj = athlete.injuries?.[0];

    const bio: PlayerBio = {
      playerId,
      nbaId: null,
      fullName: String(athlete.displayName),
      jerseyNumber: athlete.jersey ? String(athlete.jersey) : null,
      position: athlete.position?.abbreviation ? String(athlete.position.abbreviation) : null,
      teamId: teamOfficial?.nbaId ?? (athlete.team?.id ? String(athlete.team.id) : null),
      teamTricode: teamOfficial?.tricode ?? (athlete.team?.abbreviation ? String(athlete.team.abbreviation) : null),
      teamName: teamOfficial?.fullName ?? (athlete.team?.displayName ? String(athlete.team.displayName) : null),
      teamLogoUrl: getOfficialTeamLogoUrl(teamOfficial?.nbaId) ?? (athlete.team?.logos?.[0]?.href ? String(athlete.team.logos[0].href) : null),
      headshotUrl: athlete.headshot?.href ? String(athlete.headshot.href) : null,
      age: Number.isFinite(Number(athlete.age)) ? Number(athlete.age) : null,
      birthDate: athlete.dateOfBirth ? String(athlete.dateOfBirth).slice(0, 10) : null,
      height: athlete.displayHeight ? String(athlete.displayHeight) : null,
      weight: athlete.displayWeight ? String(athlete.displayWeight) : null,
      experience: athlete.experience?.years !== undefined ? `${athlete.experience.years} años` : null,
      college: athlete.college?.name ? String(athlete.college.name) : null,
      draftInfo: athlete.draft?.displayText ? String(athlete.draft.displayText) : null,
      injuryStatus: mapInjuryStatus(injuryObj?.status),
      injuryReason: injuryObj?.longComment || injuryObj?.shortComment ? String(injuryObj.shortComment ?? injuryObj.longComment) : null,
      injuryUpdatedAt: injuryObj?.date ? String(injuryObj.date) : null,
    };

    // Parse season history from stats endpoint
    const seasonHistory: PlayerStatLine[] = [];
    if (statsRes.ok) {
      const statsJson = await statsRes.json();
      const cat = statsJson.categories?.[0];
      const names: string[] = cat?.names ?? [];
      const idx = (key: string) => names.indexOf(key);
      for (const row of cat?.statistics ?? []) {
        const s: string[] = row.stats ?? [];
        const num = (key: string) => {
          const i = idx(key);
          if (i < 0 || s[i] === undefined) return null;
          const v = Number(String(s[i]).replace('%', ''));
          return Number.isFinite(v) ? v : null;
        };
        const parseMade = (key: string) => {
          const i = idx(key);
          if (i < 0 || !s[i]) return null;
          const part = String(s[i]).split('-')[0];
          const v = Number(part);
          return Number.isFinite(v) ? v : null;
        };
        seasonHistory.push({
          season: String(row.season?.displayName ?? ''),
          teamTricode: row.teamSlug ? String(row.teamSlug).toUpperCase() : bio.teamTricode,
          gp: num('gamesPlayed') ?? num('GP'),
          min: num('avgMinutes') ?? num('MIN'),
          pts: num('avgPoints') ?? num('PTS'),
          reb: num('avgRebounds') ?? num('REB'),
          oreb: num('avgOffensiveRebounds') ?? num('OREB'),
          dreb: num('avgDefensiveRebounds') ?? num('DREB'),
          ast: num('avgAssists') ?? num('AST'),
          tpm: parseMade('avgThreePointFieldGoalsMade-avgThreePointFieldGoalsAttempted') ?? num('3PM'),
          stl: num('avgSteals') ?? num('STL'),
          blk: num('avgBlocks') ?? num('BLK'),
          tov: num('avgTurnovers') ?? num('TO'),
          pf: num('avgFouls') ?? num('PF'),
          fgPct: num('fieldGoalPct') ?? num('FG%'),
          tpPct: num('threePointFieldGoalPct') ?? num('3P%'),
          ftPct: num('freeThrowPct') ?? num('FT%'),
        });
      }
    }

    // Parse real game logs
    const gameLogs: PlayerGameLogEntry[] = [];
    if (gamelogRes.ok) {
      const glJson = await gamelogRes.json();
      const labels: string[] = glJson.labels ?? [];
      const names: string[] = glJson.names ?? [];
      const eventsMap: Record<string, Record<string, unknown>> = glJson.events ?? {};
      const col = (...keys: string[]) => {
        for (const k of keys) {
          const li = labels.indexOf(k);
          if (li >= 0) return li;
          const ni = names.indexOf(k);
          if (ni >= 0) return ni;
        }
        return -1;
      };

      for (const seasonType of glJson.seasonTypes ?? []) {
        const seasonLabel = String(seasonType.displayName ?? getCurrentSeasonLabel()).split(' ')[0];
        for (const cat of seasonType.categories ?? []) {
          for (const evRow of cat.events ?? []) {
            const eventId = String(evRow.eventId ?? '');
            const meta = eventsMap[eventId] ?? {};
            const s: string[] = evRow.stats ?? [];

            const numAt = (...keys: string[]) => {
              const i = col(...keys);
              if (i < 0 || s[i] === undefined) return null;
              const v = Number(s[i]);
              return Number.isFinite(v) ? v : null;
            };
            const splitPair = (...keys: string[]): [number | null, number | null] => {
              const i = col(...keys);
              if (i < 0 || !s[i]) return [null, null];
              const [a, b] = String(s[i]).split('-').map(Number);
              return [Number.isFinite(a) ? a : null, Number.isFinite(b) ? b : null];
            };

            const [fgm, fga] = splitPair('FG', 'fieldGoalsMade-fieldGoalsAttempted');
            const [tpm, tpmAtt] = splitPair('3PT', 'threePointFieldGoalsMade-threePointFieldGoalsAttempted');
            const [ftm, fta] = splitPair('FT', 'freeThrowsMade-freeThrowsAttempted');
            const minVal = numAt('MIN', 'minutes');
            const oppObj = meta.opponent as { abbreviation?: string; displayName?: string } | undefined;
            const oppTeam = findTeamByTricode(oppObj?.abbreviation);

            gameLogs.push({
              gameId: eventId,
              dateIso: meta.gameDate ? String(meta.gameDate).slice(0, 10) : '',
              season: seasonLabel,
              opponentTricode: oppTeam?.tricode ?? String(oppObj?.abbreviation ?? 'NBA'),
              opponentName: oppTeam?.fullName ?? String(oppObj?.displayName ?? 'Rival'),
              isHome: String(meta.atVs ?? '').toLowerCase() === 'vs',
              result: meta.gameResult === 'W' ? 'W' : meta.gameResult === 'L' ? 'L' : null,
              scoreLabel: meta.score ? String(meta.score) : null,
              didNotPlay: minVal === null || minVal === 0,
              isStarter: null,
              min: minVal,
              pts: numAt('PTS', 'points'),
              reb: numAt('REB', 'totalRebounds'),
              oreb: numAt('OREB', 'offensiveRebounds'),
              dreb: numAt('DREB', 'defensiveRebounds'),
              ast: numAt('AST', 'assists'),
              tpm,
              stl: numAt('STL', 'steals'),
              blk: numAt('BLK', 'blocks'),
              tov: numAt('TO', 'turnovers'),
              pf: numAt('PF', 'fouls'),
              fgm,
              fga,
              tpmAtt,
              ftm,
              fta,
              plusMinus: numAt('+/-', 'plusMinus'),
            });
          }
        }
      }
    }

    const sortedLogs = gameLogs
      .filter((g) => g.dateIso)
      .sort((a, b) => b.dateIso.localeCompare(a.dateIso));

    const currentSeason = seasonHistory[seasonHistory.length - 1] ?? null;
    const availableSeasons = Array.from(
      new Set([
        ...seasonHistory.map((s) => s.season).filter(Boolean),
        ...sortedLogs.map((g) => g.season).filter(Boolean),
      ])
    );

    return {
      status: 'available',
      data: {
        bio,
        currentSeason,
        advancedStats: null, // ESPN core v3 does not expose full advanced metrics (TS%/USG%/PER); rendered honestly as unavailable
        seasonHistory: [...seasonHistory].reverse(),
        gameLogs: sortedLogs,
        availableSeasons,
      },
      provenance: buildProvenance({
        source: 'espn_nba_api',
        fetchedAt: checkedAt,
        playerId,
        teamId: bio.teamId,
        statPeriod: 'season_avg',
        sampleSize: sortedLogs.length,
      }),
    };
  } catch (err) {
    return {
      status: 'unavailable',
      label: 'Pendiente de conexión',
      reason: err instanceof Error ? err.message : 'No fue posible consultar perfil del jugador',
      expectedSource: 'espn_nba_api',
      checkedAt,
    };
  }
}

export async function fetchGamesByDate(
  dateIso: string
): Promise<DataResult<{ dateIso: string; games: NbaGameSummary[] }>> {
  const checkedAt = new Date().toISOString();
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(dateIso)
    ? dateIso
    : getBogotaDateIso(0);
  const espnDate = cleanDate.replace(/-/g, '');

  try {
    const res = await fetch(`${ESPN_BASE}/scoreboard?dates=${espnDate}`, {
      next: { revalidate: 45 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      throw new Error(`ESPN scoreboard HTTP ${res.status}`);
    }
    const json = await res.json();
    const parsed = parseScoreboardGames(json.events ?? []);

    return {
      status: 'available',
      data: { dateIso: cleanDate, games: parsed.games },
      provenance: buildProvenance({
        source: 'espn_nba_api',
        gameDate: cleanDate,
        fetchedAt: checkedAt,
        statPeriod: 'single_game',
        sampleSize: parsed.games.length,
      }),
    };
  } catch (err) {
    return {
      status: 'unavailable',
      label: 'Pendiente de conexión',
      reason: err instanceof Error ? err.message : 'Error consultando cartelera NBA',
      expectedSource: 'espn_nba_api',
      checkedAt,
    };
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parsePlayerBoxGroup(teamBox: any): GamePlayerBoxRow[] {
  const rows: GamePlayerBoxRow[] = [];
  const statGroup = teamBox?.statistics?.[0];
  const labels: string[] = statGroup?.names ?? [];
  const idx = (key: string) => labels.indexOf(key);

  for (const ath of statGroup?.athletes ?? []) {
    const a = ath?.athlete;
    if (!a?.id || !a?.displayName) continue;
    const s: string[] = ath.stats ?? [];
    const get = (key: string) => {
      const i = idx(key);
      return i >= 0 && s[i] !== undefined ? String(s[i]) : null;
    };

    rows.push({
      playerId: String(a.id),
      name: String(a.displayName),
      position: a.position?.abbreviation ? String(a.position.abbreviation) : null,
      starter: Boolean(ath.starter),
      didNotPlay: Boolean(ath.didNotPlay),
      dnpReason: ath.reason ? String(ath.reason) : null,
      min: get('MIN'),
      pts: get('PTS'),
      reb: get('REB'),
      ast: get('AST'),
      fg: get('FG'),
      tp: get('3PT'),
      ft: get('FT'),
      stl: get('STL'),
      blk: get('BLK'),
      tov: get('TO'),
      plusMinus: get('+/-'),
    });
  }
  return rows;
}

export async function fetchGameDetail(
  gameId: string
): Promise<DataResult<GameDetailPayload>> {
  const checkedAt = new Date().toISOString();
  if (!/^\d+$/.test(gameId)) {
    return {
      status: 'unavailable',
      label: 'Datos no disponibles',
      reason: 'Identificador de partido inválido',
      expectedSource: 'espn_nba_api',
      checkedAt,
    };
  }

  try {
    const res = await fetch(`${ESPN_BASE}/summary?event=${gameId}`, {
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return {
        status: 'unavailable',
        label: res.status === 404 ? 'Datos no disponibles' : 'Pendiente de conexión',
        reason: `ESPN summary HTTP ${res.status}`,
        expectedSource: 'espn_nba_api',
        checkedAt,
      };
    }

    const json = await res.json();
    const comp = json.header?.competitions?.[0];
    if (!comp) {
      return {
        status: 'unavailable',
        label: 'Datos no disponibles',
        reason: 'Encuentro no encontrado en ESPN Summary',
        expectedSource: 'espn_nba_api',
        checkedAt,
      };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const homeRaw = comp.competitors?.find((c: any) => c.homeAway === 'home');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const awayRaw = comp.competitors?.find((c: any) => c.homeAway === 'away');
    if (!homeRaw || !awayRaw) {
      throw new Error('Competidores incompletos en ESPN Summary');
    }

    const state = comp.status?.type?.state;
    const status: NbaGameSummary['status'] =
      state === 'in' ? 'live' : state === 'post' ? 'final' : 'scheduled';

    const homeOff = findTeamByTricode(homeRaw.team?.abbreviation);
    const awayOff = findTeamByTricode(awayRaw.team?.abbreviation);
    const homeTricode = homeOff?.tricode ?? String(homeRaw.team?.abbreviation ?? '');
    const awayTricode = awayOff?.tricode ?? String(awayRaw.team?.abbreviation ?? '');

    const summary: NbaGameSummary = {
      gameId,
      status,
      startTimeIso: String(comp.date ?? new Date().toISOString()),
      clockDetail: comp.status?.type?.shortDetail ? String(comp.status.type.shortDetail) : null,
      venue: json.gameInfo?.venue?.fullName ? String(json.gameInfo.venue.fullName) : null,
      broadcast: comp.broadcasts?.[0]?.media?.shortName
        ? String(comp.broadcasts[0].media.shortName)
        : null,
      homeTeam: {
        id: homeOff?.nbaId ?? String(homeRaw.team?.id ?? ''),
        tricode: homeTricode,
        name: homeOff?.fullName ?? String(homeRaw.team?.displayName ?? ''),
        record: homeRaw.record?.[0]?.summary ? String(homeRaw.record[0].summary) : null,
        score:
          status === 'scheduled'
            ? null
            : Number.isFinite(Number(homeRaw.score))
              ? Number(homeRaw.score)
              : null,
        logoUrl: getOfficialTeamLogoUrl(homeOff?.nbaId) ?? (homeRaw.team?.logos?.[0]?.href ?? null),
        isWinner: Boolean(homeRaw.winner),
      },
      awayTeam: {
        id: awayOff?.nbaId ?? String(awayRaw.team?.id ?? ''),
        tricode: awayTricode,
        name: awayOff?.fullName ?? String(awayRaw.team?.displayName ?? ''),
        record: awayRaw.record?.[0]?.summary ? String(awayRaw.record[0].summary) : null,
        score:
          status === 'scheduled'
            ? null
            : Number.isFinite(Number(awayRaw.score))
              ? Number(awayRaw.score)
              : null,
        logoUrl: getOfficialTeamLogoUrl(awayOff?.nbaId) ?? (awayRaw.team?.logos?.[0]?.href ?? null),
        isWinner: Boolean(awayRaw.winner),
      },
    };

    // Quarter linescores
    const awayLines: number[] = (awayRaw.linescores ?? []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (ls: any) => Number(ls.displayValue ?? 0)
    );
    const homeLines: number[] = (homeRaw.linescores ?? []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (ls: any) => Number(ls.displayValue ?? 0)
    );
    const quarterScores =
      awayLines.length > 0 && homeLines.length > 0
        ? {
            headers: awayLines.map((_, idx) => (idx < 4 ? `Q${idx + 1}` : `OT${idx - 3}`)),
            away: awayLines,
            home: homeLines,
          }
        : null;

    // Team box stats
    const boxTeams = json.boxscore?.teams ?? [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const awayTeamBox = boxTeams.find((t: any) => t.team?.abbreviation === awayRaw.team?.abbreviation);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const homeTeamBox = boxTeams.find((t: any) => t.team?.abbreviation === homeRaw.team?.abbreviation);
    const teamStats: GameTeamBoxStat[] = [];
    if (awayTeamBox?.statistics && homeTeamBox?.statistics) {
      for (const st of homeTeamBox.statistics) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const awaySt = awayTeamBox.statistics.find((x: any) => x.name === st.name);
        if (st.label && st.displayValue !== undefined) {
          teamStats.push({
            label: String(st.label),
            homeValue: String(st.displayValue),
            awayValue: awaySt?.displayValue !== undefined ? String(awaySt.displayValue) : '—',
          });
        }
      }
    }

    // Player boxscores
    const boxPlayers = json.boxscore?.players ?? [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const awayPlBox = boxPlayers.find((p: any) => p.team?.abbreviation === awayRaw.team?.abbreviation);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const homePlBox = boxPlayers.find((p: any) => p.team?.abbreviation === homeRaw.team?.abbreviation);
    const awayPlayers = awayPlBox ? parsePlayerBoxGroup(awayPlBox) : [];
    const homePlayers = homePlBox ? parsePlayerBoxGroup(homePlBox) : [];

    // Injuries
    const injuries: GameInjuryEntry[] = [];
    for (const teamInj of json.injuries ?? []) {
      const tricode =
        findTeamByTricode(teamInj.team?.abbreviation)?.tricode ??
        String(teamInj.team?.abbreviation ?? '');
      for (const item of teamInj.injuries ?? []) {
        if (!item?.athlete?.displayName) continue;
        injuries.push({
          playerId: item.athlete?.id ? String(item.athlete.id) : null,
          playerName: String(item.athlete.displayName),
          teamTricode: tricode,
          status: mapInjuryStatus(item.status),
          reason: item.shortComment || item.longComment ? String(item.shortComment ?? item.longComment) : null,
          updatedAt: item.date ? String(item.date) : null,
        });
      }
    }

    // Recent form (lastFiveGames if present)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parseLastFive = (teamId: string): GameRecentFormItem[] => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const entry = (json.lastFiveGames ?? []).find((x: any) => String(x.team?.id) === String(teamId));
      if (!entry?.events) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return entry.events.map((ev: any) => ({
        dateIso: ev.gameDate ? String(ev.gameDate).slice(0, 10) : '',
        opponentTricode: String(ev.opponent?.abbreviation ?? 'NBA'),
        isHome: String(ev.atVs ?? '').toLowerCase() === 'vs',
        score: String(ev.score ?? '—'),
        result: ev.gameResult === 'W' ? 'W' : ev.gameResult === 'L' ? 'L' : null,
      }));
    };

    return {
      status: 'available',
      data: {
        summary,
        quarterScores,
        teamStats,
        awayPlayers,
        homePlayers,
        injuries,
        awayRecentGames: parseLastFive(awayRaw.team?.id),
        homeRecentGames: parseLastFive(homeRaw.team?.id),
      },
      provenance: buildProvenance({
        source: 'espn_nba_api',
        gameDate: summary.startTimeIso.slice(0, 10),
        fetchedAt: checkedAt,
        statPeriod: status === 'live' ? 'live_in_game' : 'single_game',
      }),
    };
  } catch (err) {
    return {
      status: 'unavailable',
      label: 'Pendiente de conexión',
      reason: err instanceof Error ? err.message : 'No fue posible cargar el partido',
      expectedSource: 'espn_nba_api',
      checkedAt,
    };
  }
}

export async function fetchTeamDetail(
  tricodeOrId: string
): Promise<DataResult<TeamDetailPayload>> {
  const checkedAt = new Date().toISOString();
  const team =
    findTeamByTricode(tricodeOrId) ??
    NBA_TEAMS.find((t) => t.espnId === tricodeOrId || t.nbaId === tricodeOrId);

  if (!team) {
    return {
      status: 'unavailable',
      label: 'Datos no disponibles',
      reason: 'Franquicia NBA no reconocida en el catálogo oficial de 30 equipos',
      expectedSource: 'espn_nba_api',
      checkedAt,
    };
  }

  try {
    const [teamSettled, schedSettled] = await Promise.allSettled([
      fetch(`${ESPN_BASE}/teams/${team.espnId}?enable=roster,stats`, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`${ESPN_BASE}/teams/${team.espnId}/schedule`, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(8000),
      }),
    ]);

    if (teamSettled.status !== 'fulfilled' || !teamSettled.value.ok) {
      const code = teamSettled.status === 'fulfilled' ? teamSettled.value.status : 'TIMEOUT';
      throw new Error(`ESPN team HTTP ${code}`);
    }

    const json = await teamSettled.value.json();
    const tObj = json.team ?? json;
    const recordSummary = tObj.record?.items?.[0]?.summary
      ? String(tObj.record.items[0].summary)
      : null;
    const standingSummary = tObj.standingSummary ? String(tObj.standingSummary) : null;

    const roster: TeamRosterPlayer[] = [];
    for (const ath of tObj.athletes ?? []) {
      if (!ath?.id || !ath?.displayName) continue;
      const inj = ath.injuries?.[0];
      roster.push({
        playerId: String(ath.id),
        fullName: String(ath.displayName),
        jerseyNumber: ath.jersey ? String(ath.jersey) : null,
        position: ath.position?.abbreviation ? String(ath.position.abbreviation) : null,
        headshotUrl: ath.headshot?.href ? String(ath.headshot.href) : null,
        age: Number.isFinite(Number(ath.age)) ? Number(ath.age) : null,
        height: ath.displayHeight ? String(ath.displayHeight) : null,
        weight: ath.displayWeight ? String(ath.displayWeight) : null,
        experience:
          ath.experience?.years !== undefined ? `${ath.experience.years} años` : null,
        injuryStatus: mapInjuryStatus(inj?.status),
        injuryReason:
          inj?.shortComment || inj?.longComment
            ? String(inj.shortComment ?? inj.longComment)
            : null,
      });
    }

    const recentGames: TeamScheduleGame[] = [];
    const upcomingGames: TeamScheduleGame[] = [];
    let totalScored = 0;
    let totalAllowed = 0;
    let completedCount = 0;

    if (schedSettled.status === 'fulfilled' && schedSettled.value.ok) {
      const schedJson = await schedSettled.value.json();
      for (const ev of schedJson.events ?? []) {
        const comp = ev?.competitions?.[0];
        if (!comp) continue;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const selfComp = comp.competitors?.find((c: any) => String(c.id) === team.espnId);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const oppComp = comp.competitors?.find((c: any) => String(c.id) !== team.espnId);
        if (!selfComp || !oppComp) continue;

        const state = comp.status?.type?.state;
        const st: TeamScheduleGame['status'] =
          state === 'in' ? 'live' : state === 'post' ? 'final' : 'scheduled';
        const oppOff = findTeamByTricode(oppComp.team?.abbreviation);

        const teamScore = Number.isFinite(Number(selfComp.score?.value ?? selfComp.score))
          ? Number(selfComp.score?.value ?? selfComp.score)
          : null;
        const oppScore = Number.isFinite(Number(oppComp.score?.value ?? oppComp.score))
          ? Number(oppComp.score?.value ?? oppComp.score)
          : null;

        const item: TeamScheduleGame = {
          gameId: String(ev.id),
          dateIso: String(ev.date ?? '').slice(0, 10),
          opponentTricode: oppOff?.tricode ?? String(oppComp.team?.abbreviation ?? 'NBA'),
          opponentName: oppOff?.fullName ?? String(oppComp.team?.displayName ?? 'Rival'),
          isHome: selfComp.homeAway === 'home',
          status: st,
          teamScore: st === 'scheduled' ? null : teamScore,
          oppScore: st === 'scheduled' ? null : oppScore,
          result:
            st === 'final' && teamScore !== null && oppScore !== null
              ? teamScore > oppScore
                ? 'W'
                : 'L'
              : null,
        };

        if (st === 'final') {
          recentGames.push(item);
          if (teamScore !== null && oppScore !== null) {
            totalScored += teamScore;
            totalAllowed += oppScore;
            completedCount += 1;
          }
        } else {
          upcomingGames.push(item);
        }
      }
    }

    const orderedRecent = recentGames.slice(-8).reverse();
    if (orderedRecent.length > 0) {
      try {
        const lastRes = await fetch(
          `${ESPN_BASE}/summary?event=${orderedRecent[0].gameId}`,
          { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) }
        );
        if (lastRes.ok) {
          const lastJson = await lastRes.json();
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const teamBox = (lastJson.boxscore?.players ?? []).find((p: any) => {
            const off = findTeamByTricode(p.team?.abbreviation);
            return off?.tricode === team.tricode;
          });
          if (teamBox) {
            const boxRows = parsePlayerBoxGroup(teamBox);
            const boxMap = new Map(boxRows.map((r) => [r.playerId, r]));
            for (const rp of roster) {
              const b = boxMap.get(rp.playerId);
              if (b) {
                const minNum = b.didNotPlay ? 0 : Number(b.min);
                rp.lastGameMin = Number.isFinite(minNum) ? minNum : null;
                rp.isStarter = b.starter;
              }
            }
          }
        }
      } catch {
        // Optional enrichment; keep roster intact if timeout
      }
    }

    return {
      status: 'available',
      data: {
        nbaId: team.nbaId,
        espnId: team.espnId,
        tricode: team.tricode,
        fullName: team.fullName,
        conference: team.conference,
        division: team.division,
        logoUrl: getOfficialTeamLogoUrl(team.nbaId),
        recordSummary,
        standingSummary,
        ppg: completedCount > 0 ? Number((totalScored / completedCount).toFixed(1)) : null,
        oppPpg: completedCount > 0 ? Number((totalAllowed / completedCount).toFixed(1)) : null,
        sampleSizeGames: completedCount,
        roster,
        recentGames: orderedRecent,
        upcomingGames: upcomingGames.slice(0, 6),
      },
      provenance: buildProvenance({
        source: 'espn_nba_api',
        fetchedAt: checkedAt,
        teamId: team.nbaId,
        statPeriod: 'season_avg',
        sampleSize: roster.length,
      }),
    };
  } catch (err) {
    return {
      status: 'unavailable',
      label: 'Pendiente de conexión',
      reason: err instanceof Error ? err.message : 'Error consultando plantilla del equipo',
      expectedSource: 'espn_nba_api',
      checkedAt,
    };
  }
}
