import React, { useState, useEffect } from 'react';
import { Target, Flag, Lock, Unlock, Check, AlertTriangle, Clock, HelpCircle } from 'lucide-react';
import { BonusPrediction } from '../types';
import { POPULAR_PLAYERS, POPULAR_COUNTRIES, TOURNAMENT_CONFIGS } from '../fixturesData';
import { submitBonusPicks } from '../dbHelpers';
import { motion } from 'motion/react';

interface BonusPicksTabProps {
  currentUserId: string;
  bonusPrediction: BonusPrediction | null;
  onRefreshBonus: () => Promise<void>;
}

export function BonusPicksTab({
  currentUserId,
  bonusPrediction,
  onRefreshBonus
}: BonusPicksTabProps) {
  const [topScorer, setTopScorer] = useState('');
  const [cupWinner, setCupWinner] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Periodically refresh timers
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000 * 20);
    return () => clearInterval(timer);
  }, []);

  // Set internal selections from loaded database predictions
  useEffect(() => {
    if (bonusPrediction) {
      setTopScorer(bonusPrediction.topScorer || '');
      setCupWinner(bonusPrediction.cupWinner || '');
    }
  }, [bonusPrediction]);

  // Determine locking states
  const nowMs = currentTime.getTime();
  
  const tsLockMs = new Date(TOURNAMENT_CONFIGS.topScorerLockTime).getTime();
  const isTsLocked = nowMs >= tsLockMs;

  const cwLockMs = new Date(TOURNAMENT_CONFIGS.cupWinnerLockTime).getTime();
  const isCwLocked = nowMs >= cwLockMs;

  const getLockIndicator = (lockTimeISO: string, isLocked: boolean) => {
    if (isLocked) {
      return { label: 'Locked & Closed', badgeStyle: 'bg-rose-950/40 text-rose-400 border border-rose-500/10' };
    }
    const diff = new Date(lockTimeISO).getTime() - nowMs;
    const minutes = Math.floor(diff / 1000 / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return { label: `Locks in ${days}d ${hours % 24}h`, badgeStyle: 'bg-emerald-950/40 text-emerald-400 border border-emerald-500/15' };
    } else {
      return { label: `Locks in ${hours}h ${minutes % 60}m`, badgeStyle: 'bg-amber-950/40 text-amber-500 border border-amber-500/15 animate-pulse' };
    }
  };

  const tsIndicator = getLockIndicator(TOURNAMENT_CONFIGS.topScorerLockTime, isTsLocked);
  const cwIndicator = getLockIndicator(TOURNAMENT_CONFIGS.cupWinnerLockTime, isCwLocked);

  const handleSaveBonus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setSaveSuccess(false);
    setErrorText(null);

    try {
      await submitBonusPicks(currentUserId, topScorer, cupWinner);
      setSaveSuccess(true);
      await onRefreshBonus();
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (err: any) {
      setErrorText(err.message || 'Failed to submit tournament picks.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 font-sans w-full" id="bonus-tab-container">
      
      {/* Tab Headline banner */}
      <div className="bg-gradient-to-r from-emerald-950/50 via-slate-900/40 to-indigo-950/40 border border-slate-800 p-6 rounded-3xl" id="bonus-banner">
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          Special Tournament Bonus Predictions
        </h2>
        <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
          Pacing picks requires strategic timing! Score extra points that could make or break your leaderboard standings on completion of the bracket.
        </p>
      </div>

      <form onSubmit={handleSaveBonus} className="space-y-6" id="bonus-picks-form">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* A. Golden Boot predictor card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between space-y-6 shadow-md" id="golden-boot-card">
            
            {/* Pick Header */}
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-850 gap-2 mb-4">
                <span className="text-xs uppercase font-mono tracking-widest text-slate-500 font-semibold flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-emerald-400" /> Golden Boot Speculation
                </span>
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 shrink-0 ${tsIndicator.badgeStyle}`}>
                  {isTsLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  {tsIndicator.label}
                </span>
              </div>

              <h3 className="text-base font-semibold text-slate-200">World Cup Top Scorer</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                locks precisely at the kickoff of the second round of group stage games. You cannot replace this once closed.
              </p>
            </div>

            {/* Inputs Selection list */}
            <div>
              <label className="text-xs font-semibold uppercase font-mono text-slate-400 block mb-2">Selected Goalscorer</label>
              {isTsLocked ? (
                <div className="bg-slate-950/80 border border-slate-850 p-3.5 rounded-xl flex items-center justify-between gap-2 text-slate-400">
                  <span className="text-sm font-sans font-bold text-slate-300">
                    {bonusPrediction?.topScorer || 'No prediction entered'}
                  </span>
                  <span className="text-[10px] uppercase font-mono bg-rose-950/20 text-rose-400 border border-rose-500/20 rounded px-2.5 py-0.5 font-bold flex items-center gap-1 shrink-0">
                    <Lock className="w-3 h-3" /> Closed
                  </span>
                </div>
              ) : (
                <select
                  id="topscorer-select"
                  value={topScorer}
                  onChange={(e) => setTopScorer(e.target.value)}
                  className="w-full text-sm bg-slate-950 border border-slate-800 focus:border-emerald-500/50 rounded-xl px-4 py-3 text-slate-100 outline-none cursor-pointer"
                >
                  <option value="">-- Choose Golden Boot Candidate --</option>
                  {POPULAR_PLAYERS.map((player) => (
                    <option key={player} value={player}>
                      {player}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Point values reward badge */}
            <div className="bg-slate-950/50 border border-slate-850 p-4 rounded-2xl flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400">POINTS ALLOCATED:</span>
              <div className="text-right">
                {bonusPrediction && bonusPrediction.topScorerPoints > 0 ? (
                  <span className="text-xs font-mono font-bold bg-emerald-950/50 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-md">
                    +10 PTS CORRECT
                  </span>
                ) : (
                  <span className="text-xs font-mono font-bold text-teal-400">+10 PTS BOND</span>
                )}
              </div>
            </div>

          </div>

          {/* B. Tournament Champion card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between space-y-6 shadow-md" id="cup-winner-card">
            
            {/* Header */}
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-850 gap-2 mb-4">
                <span className="text-xs uppercase font-mono tracking-widest text-slate-500 font-semibold flex items-center gap-1.5">
                  <Flag className="w-4 h-4 text-emerald-400" /> Champion Prediction
                </span>
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 shrink-0 ${cwIndicator.badgeStyle}`}>
                  {isCwLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  {cwIndicator.label}
                </span>
              </div>

              <h3 className="text-base font-semibold text-slate-200">Ultimate Cup Champion</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                locks precisely at kickoff of the third round of group stages. Choose wisely before timelines merge.
              </p>
            </div>

            {/* Input Selection */}
            <div>
              <label className="text-xs font-semibold uppercase font-mono text-slate-400 block mb-2">Winning Country</label>
              {isCwLocked ? (
                <div className="bg-slate-950/80 border border-slate-850 p-3.5 rounded-xl flex items-center justify-between gap-2 text-slate-400">
                  <span className="text-sm font-sans font-bold text-slate-300">
                    {bonusPrediction?.cupWinner || 'No prediction entered'}
                  </span>
                  <span className="text-[10px] uppercase font-mono bg-rose-950/20 text-rose-400 border border-rose-500/20 rounded px-2.5 py-0.5 font-bold flex items-center gap-1 shrink-0">
                    <Lock className="w-3 h-3" /> Closed
                  </span>
                </div>
              ) : (
                <select
                  id="cupwinner-select"
                  value={cupWinner}
                  onChange={(e) => setCupWinner(e.target.value)}
                  className="w-full text-sm bg-slate-950 border border-slate-800 focus:border-emerald-500/50 rounded-xl px-4 py-3 text-slate-100 outline-none cursor-pointer"
                >
                  <option value="">-- Choose Tournament Winner --</option>
                  {POPULAR_COUNTRIES.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Point rewards */}
            <div className="bg-slate-950/50 border border-slate-850 p-4 rounded-2xl flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400">POINTS ALLOCATED:</span>
              <div className="text-right">
                {bonusPrediction && bonusPrediction.cupWinnerPoints > 0 ? (
                  <span className="text-xs font-mono font-bold bg-emerald-950/50 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-md">
                    +10 PTS CORRECT
                  </span>
                ) : (
                  <span className="text-xs font-mono font-bold text-teal-400">+10 PTS BOND</span>
                )}
              </div>
            </div>

          </div>

        </div>

        {/* Global Save Form Trigger */}
        {(!isTsLocked || !isCwLocked) && (
          <div className="flex flex-col items-center justify-center p-4" id="save-bonus-footer">
            {errorText && (
              <div className="text-rose-400 text-xs text-center border-rose-500/20 border p-3.5 rounded-xl bg-rose-950/40 mb-3 max-w-md w-full">
                {errorText}
              </div>
            )}
            
            <button
              id="save-bonus-payout-btn"
              type="submit"
              disabled={isSaving}
              className={`px-8 py-3.5 text-sm uppercase font-mono font-bold cursor-pointer tracking-wider rounded-2xl shadow-lg transition-transform active:scale-98 ${
                saveSuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-700 hover:bg-emerald-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.15)] disabled:opacity-50'
              }`}
            >
              {saveSuccess ? (
                <span className="flex items-center gap-2">
                  <Check className="w-4 h-4" /> Picks Submitted Successfully
                </span>
              ) : isSaving ? (
                'Submitting Selections...'
              ) : (
                'Submit Tournament Selections'
              )}
            </button>
          </div>
        )}
      </form>

    </div>
  );
}
