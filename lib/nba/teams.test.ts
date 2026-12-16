import { describe, expect, it } from 'vitest';
import { findTeamByTricode, getOfficialTeamLogoUrl, NBA_TEAMS } from './teams';

describe('NBA official 30-team catalog', () => {
  it('contains exactly 30 unique official NBA teams (15 East, 15 West)', () => {
    expect(NBA_TEAMS).toHaveLength(30);
    expect(new Set(NBA_TEAMS.map((t) => t.nbaId)).size).toBe(30);
    expect(new Set(NBA_TEAMS.map((t) => t.tricode)).size).toBe(30);
    expect(new Set(NBA_TEAMS.map((t) => t.espnId)).size).toBe(30);
    expect(NBA_TEAMS.filter((t) => t.conference === 'East')).toHaveLength(15);
    expect(NBA_TEAMS.filter((t) => t.conference === 'West')).toHaveLength(15);
  });

  it('normalizes ESPN short tricodes to official NBA tricodes', () => {
    expect(findTeamByTricode('GS')?.tricode).toBe('GSW');
    expect(findTeamByTricode('NO')?.tricode).toBe('NOP');
    expect(findTeamByTricode('NY')?.tricode).toBe('NYK');
    expect(findTeamByTricode('SA')?.tricode).toBe('SAS');
    expect(findTeamByTricode('UTAH')?.tricode).toBe('UTA');
    expect(findTeamByTricode('WSH')?.tricode).toBe('WAS');
    expect(getOfficialTeamLogoUrl('1610612738')).toBe(
      'https://cdn.nba.com/logos/nba/1610612738/primary/L/logo.svg'
    );
  });
});
