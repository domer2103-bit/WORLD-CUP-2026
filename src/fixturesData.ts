import { Fixture } from './types';

export const POPULAR_PLAYERS = [
  'Kylian Mbappé (France)',
  'Lionel Messi (Argentina)',
  'Cristiano Ronaldo (Portugal)',
  'Harry Kane (England)',
  'Vinícius Júnior (Brazil)',
  'Jude Bellingham (England)',
  'Kevin De Bruyne (Belgium)',
  'Antoine Griezmann (France)',
  'Rodri (Spain)',
  'Lamine Yamal (Spain)',
  'Jamal Musiala (Germany)',
  'Florian Wirtz (Germany)',
  'Christian Pulisic (USA)',
  'Alphonso Davies (Canada)',
  'Santiago Giménez (Mexico)'
];

export const POPULAR_COUNTRIES = [
  'United States',
  'Mexico',
  'Canada',
  'Argentina',
  'Brazil',
  'France',
  'England',
  'Spain',
  'Germany',
  'Portugal',
  'Netherlands',
  'Italy',
  'Belgium',
  'Morocco',
  'Japan',
  'Senegal',
  'South Korea',
  'Uruguay',
  'Colombia',
  'Switzerland',
  'Denmark',
  'Ukraine',
  'Austria',
  'Turkey',
  'Ecuador',
  'Algeria',
  'Nigeria',
  'Cameroon',
  'Ghana'
];

interface GroupDef {
  name: string;
  t1: string;
  t2: string;
  t3: string;
  t4: string;
}

const GROUP_DEFS: GroupDef[] = [
  { name: 'Group A', t1: 'Mexico', t2: 'South Africa', t3: 'Uruguay', t4: 'France' },
  { name: 'Group B', t1: 'Canada', t2: 'B2', t3: 'B3', t4: 'B4' },
  { name: 'Group C', t1: 'C1', t2: 'C2', t3: 'C3', t4: 'C4' },
  { name: 'Group D', t1: 'United States', t2: 'D2', t3: 'D3', t4: 'D4' },
  { name: 'Group E', t1: 'E1', t2: 'E2', t3: 'E3', t4: 'E4' },
  { name: 'Group F', t1: 'F1', t2: 'F2', t3: 'F3', t4: 'F4' },
  { name: 'Group G', t1: 'G1', t2: 'G2', t3: 'G3', t4: 'G4' },
  { name: 'Group H', t1: 'H1', t2: 'H2', t3: 'H3', t4: 'H4' },
  { name: 'Group I', t1: 'I1', t2: 'I2', t3: 'I3', t4: 'I4' },
  { name: 'Group J', t1: 'J1', t2: 'J2', t3: 'J3', t4: 'J4' },
  { name: 'Group K', t1: 'K1', t2: 'K2', t3: 'K3', t4: 'K4' },
  { name: 'Group L', t1: 'L1', t2: 'L2', t3: 'L3', t4: 'L4' },
];

function getGroupMatchTime(groupName: string, round: number, matchInRound: number): string {
  const gIndex = GROUP_DEFS.findIndex((g) => g.name === groupName);
  
  if (round === 1) {
    // Round 1 is June 11 to June 16 (2 groups per day)
    const dayOffset = Math.floor(gIndex / 2);
    const date = new Date('2026-06-11T14:00:00Z');
    date.setDate(date.getDate() + dayOffset);
    if (matchInRound === 2) {
      date.setHours(date.getHours() + 4);
    }
    return date.toISOString();
  } else if (round === 2) {
    // Round 2 is June 17 to June 22 (2 groups per day)
    const dayOffset = Math.floor(gIndex / 2);
    const date = new Date('2026-06-17T14:00:00Z');
    date.setDate(date.getDate() + dayOffset);
    if (matchInRound === 2) {
      date.setHours(date.getHours() + 4);
    }
    return date.toISOString();
  } else {
    // Round 3 is June 23 to June 27 (roughly 2.4 groups per day, map systematically)
    const dayOffset = Math.floor(gIndex / 2.5);
    const date = new Date('2026-06-23T14:00:00Z');
    date.setDate(date.getDate() + dayOffset);
    if (matchInRound === 2) {
      date.setHours(date.getHours() + 4);
    }
    return date.toISOString();
  }
}

const generateFixtures = (): Fixture[] => {
  const fixtures: Fixture[] = [];

  // A. Generate All Group Stage Matches (72 matches)
  GROUP_DEFS.forEach((g) => {
    const groupCode = g.name.slice(-1).toLowerCase();

    // Round 1
    fixtures.push({
      id: `m_${groupCode}_r1_1`,
      homeTeam: g.t1,
      awayTeam: g.t2,
      matchTime: getGroupMatchTime(g.name, 1, 1),
      stage: 'group_stage_1',
      group: g.name,
      realHomeScore: null,
      realAwayScore: null,
      status: 'scheduled'
    });
    fixtures.push({
      id: `m_${groupCode}_r1_2`,
      homeTeam: g.t3,
      awayTeam: g.t4,
      matchTime: getGroupMatchTime(g.name, 1, 2),
      stage: 'group_stage_1',
      group: g.name,
      realHomeScore: null,
      realAwayScore: null,
      status: 'scheduled'
    });

    // Round 2
    fixtures.push({
      id: `m_${groupCode}_r2_1`,
      homeTeam: g.t1,
      awayTeam: g.t3,
      matchTime: getGroupMatchTime(g.name, 2, 1),
      stage: 'group_stage_2',
      group: g.name,
      realHomeScore: null,
      realAwayScore: null,
      status: 'scheduled'
    });
    fixtures.push({
      id: `m_${groupCode}_r2_2`,
      homeTeam: g.t4,
      awayTeam: g.t2,
      matchTime: getGroupMatchTime(g.name, 2, 2),
      stage: 'group_stage_2',
      group: g.name,
      realHomeScore: null,
      realAwayScore: null,
      status: 'scheduled'
    });

    // Round 3
    fixtures.push({
      id: `m_${groupCode}_r3_1`,
      homeTeam: g.t4,
      awayTeam: g.t1,
      matchTime: getGroupMatchTime(g.name, 3, 1),
      stage: 'group_stage_3',
      group: g.name,
      realHomeScore: null,
      realAwayScore: null,
      status: 'scheduled'
    });
    fixtures.push({
      id: `m_${groupCode}_r3_2`,
      homeTeam: g.t2,
      awayTeam: g.t3,
      matchTime: getGroupMatchTime(g.name, 3, 2),
      stage: 'group_stage_3',
      group: g.name,
      realHomeScore: null,
      realAwayScore: null,
      status: 'scheduled'
    });
  });

  // B. Generate Knockout Stage Matches (Representing Round of 16, Quarters, Semis, Finals)
  // Round of 16
  const r16Matches = [
    { id: 'm_ko_r16_1', home: 'Winner Grp A', away: 'Runner-up Grp B', time: '2026-06-30T18:00:00Z', name: 'Round of 16 - Match 1' },
    { id: 'm_ko_r16_2', home: 'Winner Grp B', away: 'Runner-up Grp A', time: '2026-06-30T21:00:00Z', name: 'Round of 16 - Match 2' },
    { id: 'm_ko_r16_3', home: 'Winner Grp C', away: 'Runner-up Grp D', time: '2026-07-01T18:00:00Z', name: 'Round of 16 - Match 3' },
    { id: 'm_ko_r16_4', home: 'Winner Grp D', away: 'Runner-up Grp C', time: '2026-07-01T21:00:00Z', name: 'Round of 16 - Match 4' },
    { id: 'm_ko_r16_5', home: 'Winner Grp E', away: 'Runner-up Grp F', time: '2026-07-02T18:00:00Z', name: 'Round of 16 - Match 5' },
    { id: 'm_ko_r16_6', home: 'Winner Grp F', away: 'Runner-up Grp E', time: '2026-07-02T21:00:00Z', name: 'Round of 16 - Match 6' },
    { id: 'm_ko_r16_7', home: 'Winner Grp G', away: 'Runner-up Grp H', time: '2026-07-03T18:00:00Z', name: 'Round of 16 - Match 7' },
    { id: 'm_ko_r16_8', home: 'Winner Grp H', away: 'Runner-up Grp G', time: '2026-07-03T21:00:00Z', name: 'Round of 16 - Match 8' },
  ];

  r16Matches.forEach((m) => {
    fixtures.push({
      id: m.id,
      homeTeam: m.home,
      awayTeam: m.away,
      matchTime: m.time,
      stage: 'round_of_16',
      group: 'Knockout',
      realHomeScore: null,
      realAwayScore: null,
      status: 'scheduled'
    });
  });

  // Quarter Finals
  const qfMatches = [
    { id: 'm_ko_qf_1', home: 'Winner R16-1', away: 'Winner R16-3', time: '2026-07-04T18:00:00Z', name: 'Quarter-Final 1' },
    { id: 'm_ko_qf_2', home: 'Winner R16-2', away: 'Winner R16-4', time: '2026-07-04T21:00:00Z', name: 'Quarter-Final 2' },
    { id: 'm_ko_qf_3', home: 'Winner R16-5', away: 'Winner R16-7', time: '2026-07-05T18:00:00Z', name: 'Quarter-Final 3' },
    { id: 'm_ko_qf_4', home: 'Winner R16-6', away: 'Winner R16-8', time: '2026-07-05T21:00:00Z', name: 'Quarter-Final 4' },
  ];

  qfMatches.forEach((m) => {
    fixtures.push({
      id: m.id,
      homeTeam: m.home,
      awayTeam: m.away,
      matchTime: m.time,
      stage: 'quarter_finals',
      group: 'Knockout',
      realHomeScore: null,
      realAwayScore: null,
      status: 'scheduled'
    });
  });

  // Semi Finals
  const sfMatches = [
    { id: 'm_ko_sf_1', home: 'Winner QF1', away: 'Winner QF3', time: '2026-07-08T18:00:00Z', name: 'Semi-Final 1' },
    { id: 'm_ko_sf_2', home: 'Winner QF2', away: 'Winner QF4', time: '2026-07-08T21:00:00Z', name: 'Semi-Final 2' },
  ];

  sfMatches.forEach((m) => {
    fixtures.push({
      id: m.id,
      homeTeam: m.home,
      awayTeam: m.away,
      matchTime: m.time,
      stage: 'semi_finals',
      group: 'Knockout',
      realHomeScore: null,
      realAwayScore: null,
      status: 'scheduled'
    });
  });

  // Final
  fixtures.push({
    id: 'm_ko_fn_1',
    homeTeam: 'Winner SF1',
    awayTeam: 'Winner SF2',
    matchTime: '2026-07-19T18:00:00Z',
    stage: 'finals',
    group: 'Knockout',
    realHomeScore: null,
    realAwayScore: null,
    status: 'scheduled'
  });

  return fixtures;
};

export const INITIAL_FIXTURES: Fixture[] = generateFixtures();

export const TOURNAMENT_CONFIGS = {
  topScorerLockTime: '2026-06-17T14:00:00Z', // Locks on round 2 start
  cupWinnerLockTime: '2026-06-23T14:00:00Z',  // Locks on round 3 start
};
