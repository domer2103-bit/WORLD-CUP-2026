import React, { useState, useEffect } from 'react';
import { auth, logoutUser } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { syncUserProfile, ensureFixturesSeeded, fetchUserLeagues, fetchUserPredictions, fetchUserBonusPrediction } from './dbHelpers';
import { UserProfile, League, Fixture, Prediction, BonusPrediction } from './types';
import { LoginScreen } from './components/LoginScreen';
import { LeaguesTab } from './components/LeaguesTab';
import { MatchesTab } from './components/MatchesTab';
import { BonusPicksTab } from './components/BonusPicksTab';
import { AdminTab } from './components/AdminTab';
import { Calendar, Users, Trophy, ShieldAlert, LogOut, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type TabId = 'matches' | 'leagues' | 'bonus' | 'admin';

export default function App() {
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [predictions, setPredictions] = useState<Record<string, Prediction>>({});
  const [bonusPrediction, setBonusPrediction] = useState<BonusPrediction | null>(null);
  const [userLeagues, setUserLeagues] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<League | null>(null);
  
  const [activeTab, setActiveTab] = useState<TabId>('matches');
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [inviteCodeToJoin, setInviteCodeToJoin] = useState<string | null>(null);

  // Look for private code in query parameter: ?invite=CODE on initial load
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('invite') || urlParams.get('join');
    if (code) {
      setInviteCodeToJoin(code.toUpperCase());
    }
  }, []);

  // Listen to Auth State
  useEffect(() => {
    const initSession = async (userObj: any) => {
      try {
        const profile = await syncUserProfile(
          userObj.uid,
          userObj.displayName || 'Anonymous Player',
          userObj.photoURL || '',
          userObj.email || ''
        );
        setCurrentUserProfile(profile);
        
        // Seed & load fixtures
        const loadedFixtures = await ensureFixturesSeeded();
        setFixtures(loadedFixtures);

        // Initial load of user variables
        await refreshUserVariables(userObj.uid);
      } catch (err) {
        console.error("Initialization error:", err);
      } finally {
        setIsLoadingAuth(false);
      }
    };

    // Check localStorage first for Sandbox Bypass login
    const localUserStr = localStorage.getItem('world_cup_predictor_local_user');
    if (localUserStr) {
      try {
        const localUserObj = JSON.parse(localUserStr);
        setCurrentUser(localUserObj);
        setIsLoadingAuth(true);
        initSession(localUserObj);
        return;
      } catch (e) {
        console.error("Error loading local fallback user:", e);
        localStorage.removeItem('world_cup_predictor_local_user');
      }
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setIsLoadingAuth(true);
      if (user) {
        setCurrentUser(user);
        await initSession(user);
      } else {
        setCurrentUser(null);
        setCurrentUserProfile(null);
        setIsLoadingAuth(false);
      }
    });

    return () => unsubscribe();
  }, [inviteCodeToJoin]);

  // Dynamic user data variables syncing
  const refreshUserVariables = async (userId: string) => {
    setIsLoadingData(true);
    try {
      const leagues = await fetchUserLeagues(userId);
      setUserLeagues(leagues);
      
      const preds = await fetchUserPredictions(userId);
      setPredictions(preds);
      
      const bonus = await fetchUserBonusPrediction(userId);
      setBonusPrediction(bonus);

      // If there is a pending invite link, trigger auto-joining
      if (inviteCodeToJoin) {
        // Import joining directly
        const { joinLeagueByCode } = await import('./dbHelpers');
        const joined = await joinLeagueByCode(
          userId,
          currentUser?.displayName || 'Anonymous Player',
          currentUser?.photoURL || '',
          inviteCodeToJoin
        );
        
        // Success join!
        // Clear param, refresh leagues and open it up!
        setInviteCodeToJoin(null);
        const urlWithoutInvite = window.location.pathname;
        window.history.replaceState({}, document.title, urlWithoutInvite);
        
        const freshLeagues = await fetchUserLeagues(userId);
        setUserLeagues(freshLeagues);
        setSelectedLeague(joined);
        setActiveTab('leagues');
        alert(`Successfully joined League: ${joined.name}!`);
      } else if (!selectedLeague && leagues.length > 0) {
        // Auto-select first league for dashboard consistency
        setSelectedLeague(leagues[0]);
      }
    } catch (err) {
      console.error("Data loading failure:", err);
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleRefreshLeagues = async () => {
    if (currentUser) {
      const leagues = await fetchUserLeagues(currentUser.uid);
      setUserLeagues(leagues);
    }
  };

  const handleRefreshPredictions = async () => {
    if (currentUser) {
      const preds = await fetchUserPredictions(currentUser.uid);
      setPredictions(preds);
    }
  };

  const handleRefreshBonus = async () => {
    if (currentUser) {
      const bonus = await fetchUserBonusPrediction(currentUser.uid);
      setBonusPrediction(bonus);
    }
  };

  const handleGlobalRefresh = async () => {
    if (currentUser) {
      const seed = await ensureFixturesSeeded();
      setFixtures(seed);
      await refreshUserVariables(currentUser.uid);
    }
  };

  const handleSignOut = async () => {
    localStorage.removeItem('world_cup_predictor_local_user');
    await logoutUser();
    setSelectedLeague(null);
  };

  // Check if admin: domer2103@gmail.com
  const isAdmin = currentUser?.email === "domer2103@gmail.com";

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center font-sans gap-3">
        <Loader2 className="w-10 h-10 text-emerald-450 animate-spin" />
        <span className="text-xs uppercase font-mono text-slate-500 tracking-widest animate-pulse">
          Connecting Stadium Servers...
        </span>
      </div>
    );
  }

  if (!currentUser || !currentUserProfile) {
    return (
      <LoginScreen
        onLoginSuccess={async (user) => {
          setCurrentUser(user);
          const profile = await syncUserProfile(user.uid, user.displayName || '', user.photoURL || '', user.email || '');
          setCurrentUserProfile(profile);
          await refreshUserVariables(user.uid);
        }}
        isLoading={isLoadingData}
        setIsLoading={setIsLoadingData}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none relative">
      {/* Dynamic ambient lights */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/5 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-indigo-500/5 blur-[150px] rounded-full pointer-events-none" />

      {/* 1. Dashboard Header */}
      <header className="bg-slate-900/60 backdrop-blur-md border-b border-slate-900 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center shadow-[0_0_10px_rgba(16,185,129,0.3)]">
              <Trophy className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-mono font-black text-sm uppercase tracking-wider text-slate-100 block sm:inline">
                CUP PREDICTOR
              </span>
              <span className="hidden sm:inline-block text-[10px] uppercase font-mono text-emerald-400 bg-emerald-950 border border-emerald-500/10 px-1.5 py-0.5 rounded ml-2">
                2026 World Cup
              </span>
            </div>
          </div>

          {/* User controls */}
          <div className="flex items-center gap-3.5" id="user-controls-block">
            <div className="flex items-center gap-2.5 bg-slate-950 border border-slate-850 px-3.5 py-1.5 rounded-2xl">
              <img
                src={currentUserProfile.photoURL}
                alt={currentUserProfile.displayName}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full border border-emerald-500/30 object-cover shrink-0"
              />
              <div className="text-left hidden md:block">
                <p className="text-xs font-bold text-slate-200 leading-tight truncate max-w-28">{currentUserProfile.displayName}</p>
                <p className="text-[9px] font-mono text-slate-500 leading-none mt-0.5 uppercase">Competitor</p>
              </div>
            </div>

            <button
              id="global-logout"
              onClick={handleSignOut}
              className="p-2.5 bg-slate-900 hover:bg-rose-950/20 hover:text-rose-400 text-slate-400 cursor-pointer rounded-xl border border-slate-850 transition-all flex items-center gap-1.5 active:scale-95 text-xs font-mono uppercase font-bold"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>

        </div>
      </header>

      {/* 2. Secondary Tab Navigation Bar */}
      <nav className="border-b border-slate-900 bg-slate-900/20">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap gap-2 justify-center sm:justify-start">
          {[
            { id: 'matches', label: 'Match Predictions', icon: Calendar },
            { id: 'leagues', label: 'Leagues & Leaderboards', icon: Users },
            { id: 'bonus', label: 'Tournament Bonus Picks', icon: Trophy }
          ].map((tab) => {
            const Icon = tab.icon;
            const isTabActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-select-${tab.id}`}
                onClick={() => setActiveTab(tab.id as TabId)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-mono uppercase font-bold tracking-wide transition-all cursor-pointer ${
                  isTabActive
                    ? 'bg-slate-900 border border-slate-800 text-emerald-450 text-emerald-400'
                    : 'text-slate-400 hover:text-slate-250 hover:bg-slate-900/50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {tab.label}
              </button>
            );
          })}

          {/* Render Admin entry if active user matches domer2103@gmail.com */}
          {isAdmin && (
            <button
              id="tab-select-admin"
              onClick={() => setActiveTab('admin')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-mono uppercase font-bold tracking-wide transition-all cursor-pointer border ${
                activeTab === 'admin'
                  ? 'bg-rose-950/40 border-rose-500/30 text-rose-300'
                  : 'text-rose-400/75 border-transparent hover:bg-rose-950/10'
              }`}
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              Admin panel
            </button>
          )}
        </div>
      </nav>

      {/* 3. Main Dashboard Pane wrapper */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 overflow-y-auto">
        <AnimatePresence mode="wait">
          {isLoadingData ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-96 flex flex-col items-center justify-center gap-2"
              id="dashboard-loading-indicator"
            >
              <Loader2 className="w-7 h-7 text-emerald-500 animate-spin" />
              <span className="text-xs uppercase font-mono text-slate-550 tracking-wider">Syncing Data Standings...</span>
            </motion.div>
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.15 }}
              className="h-full"
            >
              {activeTab === 'matches' && (
                <MatchesTab
                  currentUserId={currentUser.uid}
                  fixtures={fixtures}
                  predictions={predictions}
                  onRefreshPredictions={handleRefreshPredictions}
                />
              )}

              {activeTab === 'leagues' && (
                <LeaguesTab
                  currentUserProfile={currentUserProfile}
                  userLeagues={userLeagues}
                  selectedLeague={selectedLeague}
                  setSelectedLeague={setSelectedLeague}
                  onRefreshLeagues={handleRefreshLeagues}
                />
              )}

              {activeTab === 'bonus' && (
                <BonusPicksTab
                  currentUserId={currentUser.uid}
                  bonusPrediction={bonusPrediction}
                  onRefreshBonus={handleRefreshBonus}
                />
              )}

              {activeTab === 'admin' && isAdmin && (
                <AdminTab
                  fixtures={fixtures}
                  onRefreshAll={handleGlobalRefresh}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 4. Elegant footer */}
      <footer className="py-6 border-t border-slate-900 bg-slate-950 text-center z-10 shrink-0">
        <p className="text-[10px] text-slate-550 font-mono tracking-wide">
          World Cup Predictor &bull; Powered by Google AI Studio
        </p>
      </footer>
    </div>
  );
}
