export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  email: string;
  createdAt: any;
  updatedAt: any;
}

export interface League {
  id: string;
  name: string;
  creatorId: string;
  inviteCode: string;
  createdAt: any;
  updatedAt: any;
}

export interface LeagueMember {
  id: string; // leagueId_userId
  leagueId: string;
  userId: string;
  displayName: string;
  photoURL: string;
  joinedAt: any;
  points: number;
}

export interface Fixture {
  id: string;
  homeTeam: string;
  awayTeam: string;
  matchTime: string; // ISO String (e.g., "2026-06-08T18:00:00Z") or timestamp
  stage: 'group_stage_1' | 'group_stage_2' | 'group_stage_3' | 'round_of_16' | 'quarter_finals' | 'semi_finals' | 'finals';
  group: string; // e.g. "Group A"
  realHomeScore: number | null;
  realAwayScore: number | null;
  status: 'scheduled' | 'live' | 'finished';
}

export interface Prediction {
  id: string; // userId_fixtureId
  userId: string;
  fixtureId: string;
  predictedHomeScore: number;
  predictedAwayScore: number;
  createdAt: any;
  updatedAt: any;
  pointsScored: number; // 0, 1, or 3
}

export interface BonusPrediction {
  id: string; // userId
  userId: string;
  topScorer: string; // Name of selected player
  topScorerPoints: number; // 0 or 10
  cupWinner: string; // Selected country
  cupWinnerPoints: number; // 0 or 10
  updatedAt: any;
}

export interface TournamentConfig {
  topScorerLockTime: string; // ISO Date String: "2026-06-12T15:00:00Z" (beginning of group stage round 2)
  cupWinnerLockTime: string; // ISO Date String: "2026-06-18T16:00:00Z" (beginning of group stage round 3)
}
