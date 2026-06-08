import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  writeBatch 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { Fixture, Prediction, League, LeagueMember, UserProfile, BonusPrediction } from './types';
import { INITIAL_FIXTURES, TOURNAMENT_CONFIGS } from './fixturesData';

// 1. Point Calculator
export function calculatePredictionPoints(
  predHome: number,
  predAway: number,
  realHome: number,
  realAway: number
): number {
  if (predHome === realHome && predAway === realAway) {
    return 3;
  }
  const predDiff = predHome - predAway;
  const realDiff = realHome - realAway;
  
  const isPredHomeWin = predDiff > 0;
  const isRealHomeWin = realDiff > 0;
  
  const isPredAwayWin = predDiff < 0;
  const isRealAwayWin = realDiff < 0;
  
  const isPredDraw = predDiff === 0;
  const isRealDraw = realDiff === 0;

  if (
    (isPredHomeWin && isRealHomeWin) ||
    (isPredAwayWin && isRealAwayWin) ||
    (isPredDraw && isRealDraw)
  ) {
    return 1;
  }
  return 0;
}

// 2. Seeding Fixtures
export async function ensureFixturesSeeded(): Promise<Fixture[]> {
  const collectionName = 'fixtures';
  try {
    const fixtureSnap = await getDocs(collection(db, collectionName));
    let needsUpdate = false;
    
    if (fixtureSnap.empty) {
      needsUpdate = true;
    } else {
      // If the number of fixtures in DB doesn't match our exact 2026 tournament size, trigger refresh
      if (fixtureSnap.size !== INITIAL_FIXTURES.length) {
        needsUpdate = true;
      } else {
        const dbFixturesMap = new Map<string, any>();
        fixtureSnap.forEach(doc => dbFixturesMap.set(doc.id, doc.data()));
        
        for (const fix of INITIAL_FIXTURES) {
          const dbFix = dbFixturesMap.get(fix.id);
          if (
            !dbFix || 
            dbFix.homeTeam !== fix.homeTeam || 
            dbFix.awayTeam !== fix.awayTeam || 
            dbFix.matchTime !== fix.matchTime ||
            dbFix.group !== fix.group ||
            dbFix.stage !== fix.stage
          ) {
            needsUpdate = true;
            break;
          }
        }
      }
    }

    if (needsUpdate) {
      console.log('Seeding / updating initial fixtures in Firestore to real 2026 World Cup schedule...');
      
      // Step A: Purge all existing fixture documents first
      const deleteBatch = writeBatch(db);
      fixtureSnap.forEach((fixtureDoc) => {
        deleteBatch.delete(fixtureDoc.ref);
      });
      await deleteBatch.commit();

      // Step B: Seed the clean initial fixtures
      const seedBatch = writeBatch(db);
      for (const fix of INITIAL_FIXTURES) {
        const fixtureRef = doc(db, collectionName, fix.id);
        seedBatch.set(fixtureRef, fix);
      }
      await seedBatch.commit();
      
      return INITIAL_FIXTURES;
    } else {
      const fixtures: Fixture[] = [];
      fixtureSnap.forEach((doc) => {
        fixtures.push(doc.data() as Fixture);
      });
      // Sort by matchTime
      return fixtures.sort((a, b) => new Date(a.matchTime).getTime() - new Date(b.matchTime).getTime());
    }
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

// 3. User Profiles creation
export async function syncUserProfile(uid: string, displayName: string, photoURL: string, email: string): Promise<UserProfile> {
  const userRef = doc(db, 'users', uid);
  const now = new Date().toISOString();
  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      const newUser: UserProfile = {
        uid,
        displayName: displayName || 'Anonymous Player',
        photoURL: photoURL || 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=60',
        email,
        createdAt: now,
        updatedAt: now
      };
      await setDoc(userRef, newUser);
      return newUser;
    } else {
      const existing = userSnap.data() as UserProfile;
      // Keep it up to date if avatar or display name changes
      if (existing.displayName !== displayName || existing.photoURL !== photoURL) {
        const updated = {
          ...existing,
          displayName: displayName || existing.displayName,
          photoURL: photoURL || existing.photoURL,
          updatedAt: now
        };
        await updateDoc(userRef, { 
          displayName: updated.displayName,
          photoURL: updated.photoURL,
          updatedAt: now
        });
        return updated;
      }
      return existing;
    }
  } catch (error) {
    return handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

// 4. Create League and self join
export async function createLeague(userId: string, displayName: string, photoURL: string, leagueName: string): Promise<League> {
  const leagueId = 'league_' + Math.random().toString(36).substr(2, 9);
  const inviteCode = Math.random().toString(36).substr(2, 6).toUpperCase();
  const now = new Date().toISOString();

  const leagueRef = doc(db, 'leagues', leagueId);
  const leagueData: League = {
    id: leagueId,
    name: leagueName,
    creatorId: userId,
    inviteCode,
    createdAt: now,
    updatedAt: now
  };

  try {
    // Write League Doc
    await setDoc(leagueRef, leagueData);

    // Self-join Creator to League Member Subcollection
    const memberId = `${leagueId}_${userId}`;
    const memberRef = doc(db, 'leagues', leagueId, 'members', memberId);
    const memberData: LeagueMember = {
      id: memberId,
      leagueId,
      userId,
      displayName,
      photoURL,
      joinedAt: now,
      points: 0
    };
    await setDoc(memberRef, memberData);

    // Initialise empty Bonus Prediction if not exits to avoid crashes
    const bonusRef = doc(db, 'bonusPredictions', userId);
    const bonusSnap = await getDoc(bonusRef);
    if (!bonusSnap.exists()) {
      await setDoc(bonusRef, {
        id: userId,
        userId,
        topScorer: '',
        topScorerPoints: 0,
        cupWinner: '',
        cupWinnerPoints: 0,
        updatedAt: now
      });
    }

    return leagueData;
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, `leagues/${leagueId}`);
  }
}

// 5. Join League via Invite Code
export async function joinLeagueByCode(userId: string, displayName: string, photoURL: string, inviteCode: string): Promise<League> {
  const cleanedCode = inviteCode.trim().toUpperCase();
  const leaguesCol = collection(db, 'leagues');
  const q = query(leaguesCol, where('inviteCode', '==', cleanedCode));
  
  try {
    const querySnap = await getDocs(q);
    if (querySnap.empty) {
      throw new Error("Invalid invitation code. League not found.");
    }
    
    const leagueDoc = querySnap.docs[0];
    const league = leagueDoc.data() as League;
    
    // Check if membership already exists
    const memberId = `${league.id}_${userId}`;
    const memberRef = doc(db, 'leagues', league.id, 'members', memberId);
    const memberSnap = await getDoc(memberRef);
    
    if (memberSnap.exists()) {
      return league; // User has already joined
    }

    // Join League
    const now = new Date().toISOString();
    const memberData: LeagueMember = {
      id: memberId,
      leagueId: league.id,
      userId,
      displayName,
      photoURL,
      joinedAt: now,
      points: 0 // Will recalculate base predictions points
    };
    await setDoc(memberRef, memberData);

    // Re-sum initial points for the joined member immediately
    await recalculateUserPointsInLeague(userId, league.id);

    return league;
  } catch (error) {
    if (error instanceof Error && error.message.includes('League not found')) {
      throw error;
    }
    return handleFirestoreError(error, OperationType.CREATE, `leagues/join`);
  }
}

// Recalculates points for a single user in a single league
export async function recalculateUserPointsInLeague(userId: string, leagueId: string) {
  try {
    // 1. Fetch user predictions
    const predictionsSnap = await getDocs(query(collection(db, 'predictions'), where('userId', '==', userId)));
    let totalPoints = 0;
    predictionsSnap.forEach((doc) => {
      const pred = doc.data() as Prediction;
      totalPoints += (pred.pointsScored || 0);
    });

    // 2. Fetch user bonus prediction
    const bonusSnap = await getDoc(doc(db, 'bonusPredictions', userId));
    if (bonusSnap.exists()) {
      const bonus = bonusSnap.data() as BonusPrediction;
      totalPoints += (bonus.topScorerPoints || 0);
      totalPoints += (bonus.cupWinnerPoints || 0);
    }

    // 3. Update League Member Doc
    const memberId = `${leagueId}_${userId}`;
    const memberRef = doc(db, 'leagues', leagueId, 'members', memberId);
    await updateDoc(memberRef, { points: totalPoints });
  } catch (err) {
    console.error("Error recalculating single league user score:", err);
  }
}

// 6. Fetch Leagues a user belongs to
export async function fetchUserLeagues(userId: string): Promise<League[]> {
  const leagues: League[] = [];
  try {
    const leaguesSnap = await getDocs(collection(db, 'leagues'));
    for (const lDoc of leaguesSnap.docs) {
      const league = lDoc.data() as League;
      const mId = `${league.id}_${userId}`;
      const mSnap = await getDoc(doc(db, 'leagues', league.id, 'members', mId));
      if (mSnap.exists()) {
        leagues.push(league);
      }
    }
    return leagues;
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, 'leagues');
  }
}

// 7. Get league leaderboard
export async function fetchLeagueMembers(leagueId: string): Promise<LeagueMember[]> {
  const membersCol = collection(db, 'leagues', leagueId, 'members');
  try {
    const snaps = await getDocs(membersCol);
    const list: LeagueMember[] = [];
    snaps.forEach((doc) => {
      list.push(doc.data() as LeagueMember);
    });
    // Order by points desc
    return list.sort((a, b) => b.points - a.points);
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, `leagues/${leagueId}/members`);
  }
}

// 8. Submit Prediction
export async function submitMatchPrediction(
  userId: string,
  fixtureId: string,
  homeScore: number,
  awayScore: number,
  matchStartTimeISO: string
): Promise<void> {
  // Check if current time > match start time
  if (new Date().getTime() >= new Date(matchStartTimeISO).getTime()) {
    throw new Error('This match has already started. Predictions are locked!');
  }

  const predictionId = `${userId}_${fixtureId}`;
  const predRef = doc(db, 'predictions', predictionId);
  const now = new Date().toISOString();

  try {
    const snap = await getDoc(predRef);
    if (snap.exists()) {
      await updateDoc(predRef, {
        predictedHomeScore: homeScore,
        predictedAwayScore: awayScore,
        updatedAt: now
      });
    } else {
      const pred: Prediction = {
        id: predictionId,
        userId,
        fixtureId,
        predictedHomeScore: homeScore,
        predictedAwayScore: awayScore,
        createdAt: now,
        updatedAt: now,
        pointsScored: 0
      };
      await setDoc(predRef, pred);
    }
  } catch (error) {
    return handleFirestoreError(error, OperationType.WRITE, `predictions/${predictionId}`);
  }
}

// 9. Fetch specific user predictions
export async function fetchUserPredictions(userId: string): Promise<Record<string, Prediction>> {
  const predictionsCol = collection(db, 'predictions');
  const q = query(predictionsCol, where('userId', '==', userId));
  const results: Record<string, Prediction> = {};
  
  try {
    const snap = await getDocs(q);
    snap.forEach((doc) => {
      const pred = doc.data() as Prediction;
      results[pred.fixtureId] = pred;
    });
    return results;
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, 'predictions');
  }
}

// 10. Fetch specific user bonus prediction
export async function fetchUserBonusPrediction(userId: string): Promise<BonusPrediction | null> {
  const bonusRef = doc(db, 'bonusPredictions', userId);
  try {
    const snap = await getDoc(bonusRef);
    if (snap.exists()) {
      return snap.data() as BonusPrediction;
    }
    return null;
  } catch (error) {
    return handleFirestoreError(error, OperationType.GET, `bonusPredictions/${userId}`);
  }
}

// 11. Submit / Keep Updated user bonus predictions
export async function submitBonusPicks(
  userId: string,
  topScorer: string,
  cupWinner: string
): Promise<void> {
  const now = new Date();
  const isTopScorerAvailable = now.getTime() < new Date(TOURNAMENT_CONFIGS.topScorerLockTime).getTime();
  const isCupWinnerAvailable = now.getTime() < new Date(TOURNAMENT_CONFIGS.cupWinnerLockTime).getTime();

  const bonusRef = doc(db, 'bonusPredictions', userId);
  
  try {
    const snap = await getDoc(bonusRef);
    if (snap.exists()) {
      const existing = snap.data() as BonusPrediction;
      const updates: Partial<BonusPrediction> = {
        updatedAt: now.toISOString()
      };

      if (isTopScorerAvailable) {
        updates.topScorer = topScorer;
      }
      if (isCupWinnerAvailable) {
        updates.cupWinner = cupWinner;
      }

      await updateDoc(bonusRef, updates);
    } else {
      const bonus: BonusPrediction = {
        id: userId,
        userId,
        topScorer: isTopScorerAvailable ? topScorer : '',
        topScorerPoints: 0,
        cupWinner: isCupWinnerAvailable ? cupWinner : '',
        cupWinnerPoints: 0,
        updatedAt: now.toISOString()
      };
      await setDoc(bonusRef, bonus);
    }
  } catch (error) {
    return handleFirestoreError(error, OperationType.WRITE, `bonusPredictions/${userId}`);
  }
}

// 12. ADMIN CONTROL: Update Match Final Scoreline
// Calculates scoreline points for ALL predictions for that match, and syncs standings
export async function adminUpdateMatchScore(
  fixtureId: string,
  homeScore: number,
  awayScore: number,
  matchTimeISO: string
): Promise<void> {
  const fixRef = doc(db, 'fixtures', fixtureId);
  const now = new Date().toISOString();

  try {
    // A. Update Fixture doc
    await updateDoc(fixRef, {
      realHomeScore: homeScore,
      realAwayScore: awayScore,
      status: 'finished'
    });

    // B. Recalculate all predictions for this fixture
    const predsCol = collection(db, 'predictions');
    const q = query(predsCol, where('fixtureId', '==', fixtureId));
    const predsSnap = await getDocs(q);

    const updatedUserIds: string[] = [];
    
    const batch = writeBatch(db);
    predsSnap.forEach((pDoc) => {
      const pred = pDoc.data() as Prediction;
      const points = calculatePredictionPoints(
        pred.predictedHomeScore,
        pred.predictedAwayScore,
        homeScore,
        awayScore
      );
      
      const predDocRef = doc(db, 'predictions', pred.id);
      batch.update(predDocRef, { pointsScored: points });
      
      if (!updatedUserIds.includes(pred.userId)) {
        updatedUserIds.push(pred.userId);
      }
    });
    
    await batch.commit();

    // C. Trigger standings updates for all leagues
    // We will list all leagues, then recalculate each modified user's standing
    const leaguesSnap = await getDocs(collection(db, 'leagues'));
    for (const lDoc of leaguesSnap.docs) {
      const league = lDoc.data() as League;
      for (const uId of updatedUserIds) {
        const memberId = `${league.id}_${uId}`;
        const mRef = doc(db, 'leagues', league.id, 'members', memberId);
        const mSnap = await getDoc(mRef);
        if (mSnap.exists()) {
          // Re-sum for this member inside this league
          await recalculateUserPointsInLeague(uId, league.id);
        }
      }
    }
  } catch (error) {
    return handleFirestoreError(error, OperationType.WRITE, `fixtures/${fixtureId}`);
  }
}

// 13. ADMIN CONTROL: Score Special Tournament Bonus Picks
// Validates selected answers against picks, payout 10 points bonus, and updates league standings
export async function adminEnterTournamentResults(
  actualTopScorer: string,
  actualCupWinner: string
): Promise<void> {
  const bonusCol = collection(db, 'bonusPredictions');
  const now = new Date().toISOString();

  try {
    const snap = await getDocs(bonusCol);
    const affectedUserIds: string[] = [];

    const batch = writeBatch(db);
    snap.forEach((bDoc) => {
      const bonus = bDoc.data() as BonusPrediction;
      
      let tsPoints = 0;
      let cwPoints = 0;

      if (actualTopScorer && bonus.topScorer && bonus.topScorer.toLowerCase().trim() === actualTopScorer.toLowerCase().trim()) {
        tsPoints = 10;
      }
      if (actualCupWinner && bonus.cupWinner && bonus.cupWinner.toLowerCase().trim() === actualCupWinner.toLowerCase().trim()) {
        cwPoints = 10;
      }

      batch.update(doc(db, 'bonusPredictions', bonus.id), {
        topScorerPoints: tsPoints,
        cupWinnerPoints: cwPoints
      });

      affectedUserIds.push(bonus.userId);
    });

    await batch.commit();

    // Recalculate standings for leagues
    const leaguesSnap = await getDocs(collection(db, 'leagues'));
    for (const lDoc of leaguesSnap.docs) {
      const league = lDoc.data() as League;
      for (const uId of affectedUserIds) {
        const memberId = `${league.id}_${uId}`;
        const mRef = doc(db, 'leagues', league.id, 'members', memberId);
        const mSnap = await getDoc(mRef);
        if (mSnap.exists()) {
          await recalculateUserPointsInLeague(uId, league.id);
        }
      }
    }
  } catch (error) {
    return handleFirestoreError(error, OperationType.WRITE, `bonusPredictions/scores`);
  }
}
