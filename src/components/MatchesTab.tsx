import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Lock, Unlock, Check, Trophy, Filter, AlertCircle } from 'lucide-react';
import { Fixture, Prediction } from '../types';
import { submitMatchPrediction } from '../dbHelpers';
import { motion, AnimatePresence } from 'motion/react';

interface MatchesTabProps {
  currentUserId: string;
  fixtures: Fixture[];
  predictions: Record<string, Prediction>;
  onRefreshPredictions: () => Promise<void>;
}

type StageFilter = 'all' | 'group1' | 'group2' | 'group3' | 'knockout';

export function MatchesTab({
  currentUserId,
  fixtures,
  predictions,
  onRefreshPredictions
}: MatchesTabProps) {
  const [selectedStage, setSelectedStage] = useState<StageFilter>('all');
  const [inputState, setInputState] = useState<Record<string, { home: string; away: string; state: 'idle' | 'saving' | 'saved' | 'error' }>>({});
  const [errorText, setErrorText] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Periodically refresh current time to ensure active locks trigger dynamically
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000 * 30);
    return () => clearInterval(timer);
  }, []);

  // Pre-fill input state from predictions when they load or change
  useEffect(() => {
    const initialInputs: typeof inputState = {};
    fixtures.forEach((fix) => {
      const pred = predictions[fix.id];
      initialInputs[fix.id] = {
        home: pred ? String(pred.predictedHomeScore) : '0',
        away: pred ? String(pred.predictedAwayScore) : '0',
        state: 'idle'
      };
    });
    setInputState(initialInputs);
  }, [predictions, fixtures]);

  const handleScoreChange = (fixtureId: string, team: 'home' | 'away', val: string) => {
    // Sanitary digits validation
    const sanitized = val.replace(/[^0-9]/g, '');
    setInputState((prev) => ({
      ...prev,
      [fixtureId]: {
        ...prev[fixtureId],
        [team]: sanitized,
        state: 'idle'
      }
    }));
  };

  const incrementScore = (fixtureId: string, team: 'home' | 'away') => {
    const currentVal = parseInt(inputState[fixtureId]?.[team] || '0', 10);
    handleScoreChange(fixtureId, team, String(currentVal + 1));
  };

  const decrementScore = (fixtureId: string, team: 'home' | 'away') => {
    const currentVal = parseInt(inputState[fixtureId]?.[team] || '0', 10);
    if (currentVal > 0) {
      handleScoreChange(fixtureId, team, String(currentVal - 1));
    }
  };

  const handleSavePrediction = async (fixture: Fixture) => {
    const pState = inputState[fixture.id];
    const homeVal = parseInt(pState?.home || '0', 10);
    const awayVal = parseInt(pState?.away || '0', 15);

    if (isNaN(homeVal) || isNaN(awayVal)) return;

    // Transition state
    setInputState((prev) => ({
      ...prev,
      [fixture.id]: { ...prev[fixture.id], state: 'saving' }
    }));
    setErrorText(null);

    try {
      await submitMatchPrediction(
        currentUserId,
        fixture.id,
        homeVal,
        awayVal,
        fixture.matchTime
      );
      
      setInputState((prev) => ({
        ...prev,
        [fixture.id]: { ...prev[fixture.id], state: 'saved' }
      }));
      // Re-trigger global refresh
      await onRefreshPredictions();

      // Reset to idle state after momentary feedback duration
      setTimeout(() => {
        setInputState((prev) => ({
          ...prev,
          [fixture.id]: { ...prev[fixture.id], state: 'idle' }
        }));
      }, 1500);

    } catch (err: any) {
      setErrorText(err.message || 'Failed to submit scoreline.');
      setInputState((prev) => ({
        ...prev,
        [fixture.id]: { ...prev[fixture.id], state: 'error' }
      }));
    }
  };

  // Filters calculation
  const filteredFixtures = fixtures.filter((fix) => {
    if (selectedStage === 'all') return true;
    if (selectedStage === 'group1') return fix.stage === 'group_stage_1';
    if (selectedStage === 'group2') return fix.stage === 'group_stage_2';
    if (selectedStage === 'group3') return fix.stage === 'group_stage_3';
    return ['round_of_16', 'quarter_finals', 'semi_finals', 'finals'].includes(fix.stage);
  });

  const getStageLabel = (stage: string) => {
    switch (stage) {
      case 'group_stage_1': return 'Round 1';
      case 'group_stage_2': return 'Round 2 (TS Locked)';
      case 'group_stage_3': return 'Round 3 (CW Locked)';
      case 'round_of_16': return 'Round of 16';
      case 'quarter_finals': return 'Quarter Finals';
      case 'semi_finals': return 'Semi Finals';
      case 'finals': return 'Final';
      default: return stage;
    }
  };

  // Relative countdown or status feedback generator
  const getMatchTimeFeedback = (matchTimeISO: string) => {
    const diff = new Date(matchTimeISO).getTime() - currentTime.getTime();
    if (diff <= 0) {
      return { label: 'Locked & Live', isLocked: true, badgeStyle: 'bg-rose-950/40 text-rose-400 border border-rose-500/20' };
    }
    
    const minutes = Math.floor(diff / 1000 / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return { label: `Locks in ${days}d ${hours % 24}h`, isLocked: false, badgeStyle: 'bg-slate-950 text-emerald-400 border border-slate-800' };
    } else if (hours > 0) {
      return { label: `Locks in ${hours}h ${minutes % 60}m`, isLocked: false, badgeStyle: 'bg-emerald-950/40 text-emerald-400 border border-emerald-500/20' };
    } else {
      return { label: `Locks in ${minutes}m`, isLocked: false, badgeStyle: 'bg-amber-950/40 text-amber-500 border border-amber-500/20 animate-pulse' };
    }
  };

  return (
    <div className="space-y-6 font-sans w-full" id="fixtures-tab-container">
      
      {/* Filters Head Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900/60 backdrop-blur border border-slate-800 p-4 rounded-2xl" id="fixtures-filters-container">
        <span className="text-sm font-semibold font-mono uppercase tracking-wide text-slate-300 flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" /> Filter Tournament Stages
        </span>
        
        <div className="inline-flex flex-wrap gap-1 bg-slate-950 p-1 rounded-xl border border-slate-850">
          {[
            { id: 'all', label: 'All Matchdays' },
            { id: 'group1', label: 'Group Rd 1' },
            { id: 'group2', label: 'Group Rd 2' },
            { id: 'group3', label: 'Group Rd 3' },
            { id: 'knockout', label: 'Knockouts' }
          ].map((item) => (
            <button
              key={item.id}
              id={`filter-matches-btn-${item.id}`}
              onClick={() => setSelectedStage(item.id as StageFilter)}
              className={`text-xs px-3 py-1.5 rounded-lg cursor-pointer font-mono filter-btn transition-all ${
                selectedStage === item.id
                  ? 'bg-emerald-600 text-white font-bold font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {errorText && (
        <div className="bg-rose-950/40 border border-rose-500/20 p-4 rounded-xl flex items-center gap-3 text-rose-300 text-sm" id="fixtures-error">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorText}</span>
        </div>
      )}

      {/* Grid of Fixture Match Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="fixtures-grids">
        <AnimatePresence mode="popLayout">
          {filteredFixtures.map((fixture) => {
            const timeInfo = getMatchTimeFeedback(fixture.matchTime);
            const isMatchLocked = timeInfo.isLocked;
            const pred = predictions[fixture.id];
            const pState = inputState[fixture.id] || { home: '0', away: '0', state: 'idle' };
            const isFinished = fixture.status === 'finished';

            return (
              <motion.div
                key={fixture.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className={`relative border rounded-2xl p-5 overflow-hidden flex flex-col justify-between ${
                  isFinished
                    ? 'bg-slate-900/30 border-slate-850'
                    : isMatchLocked
                    ? 'bg-slate-900/50 border-slate-800'
                    : 'bg-slate-900/90 border-slate-800 hover:border-slate-700/80 shadow-[0_4px_12px_rgba(0,0,0,0.1)]'
                }`}
                id={`match-card-${fixture.id}`}
              >
                {/* Decorative Group tag */}
                <div className="absolute top-0 right-0 h-1 w-20 bg-gradient-to-r from-emerald-500 to-indigo-500 opacity-60" />

                {/* Card Top Title bar */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-850/60 pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase bg-slate-850 px-2 py-0.5 rounded text-slate-400">
                      {getStageLabel(fixture.stage)}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">{fixture.group}</span>
                  </div>

                  {/* Countdown Timeline Badge */}
                  <div className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-mono font-bold flex items-center gap-1.5 ${timeInfo.badgeStyle}`}>
                    {isMatchLocked ? <Lock className="w-3 h-3 text-rose-400" /> : <Unlock className="w-3 h-3 text-emerald-400" />}
                    {timeInfo.label}
                  </div>
                </div>

                {/* Scoreboard block */}
                <div className="grid grid-cols-7 items-center justify-center my-2 gap-1.5">
                  
                  {/* Home Team */}
                  <div className="col-span-2 text-right">
                    <p className="font-sans font-bold text-slate-200 text-sm truncate uppercase tracking-wider">{fixture.homeTeam}</p>
                    <span className="text-[10px] font-mono text-emerald-500/70 font-bold block">HOME</span>
                  </div>

                  {/* Prediction input control inputs */}
                  <div className="col-span-3 flex items-center justify-center gap-2 px-1">
                    {/* Home Score Adjustment */}
                    <div className="flex flex-col items-center gap-1">
                      {!isMatchLocked && (
                        <button
                          id={`inc-${fixture.id}-home`}
                          onClick={() => incrementScore(fixture.id, 'home')}
                          className="w-6 h-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded cursor-pointer text-center text-[10px] leading-none"
                        >
                          &bull;
                        </button>
                      )}
                      
                      <input
                        id={`input-${fixture.id}-home`}
                        type="text"
                        disabled={isMatchLocked}
                        value={pState.home}
                        onChange={(e) => handleScoreChange(fixture.id, 'home', e.target.value)}
                        className={`w-9 text-center font-mono font-bold text-base bg-slate-950 border rounded py-1 ${
                          isMatchLocked
                            ? 'border-slate-850 text-slate-400 bg-slate-950/20'
                            : 'border-slate-800 text-slate-100 focus:border-emerald-500/50'
                        }`}
                      />
                      
                      {!isMatchLocked && (
                        <button
                          id={`dec-${fixture.id}-home`}
                          onClick={() => decrementScore(fixture.id, 'home')}
                          className="w-6 h-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded cursor-pointer text-center text-[10px] leading-none"
                        >
                          &mdash;
                        </button>
                      )}
                    </div>

                    <span className="text-slate-600 font-mono text-sm select-none">:</span>

                    {/* Away Score Adjustment */}
                    <div className="flex flex-col items-center gap-1">
                      {!isMatchLocked && (
                        <button
                          id={`inc-${fixture.id}-away`}
                          onClick={() => incrementScore(fixture.id, 'away')}
                          className="w-6 h-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded cursor-pointer text-center text-[10px] leading-none"
                        >
                          &bull;
                        </button>
                      )}
                      <input
                        id={`input-${fixture.id}-away`}
                        type="text"
                        disabled={isMatchLocked}
                        value={pState.away}
                        onChange={(e) => handleScoreChange(fixture.id, 'away', e.target.value)}
                        className={`w-9 text-center font-mono font-bold text-base bg-slate-950 border rounded py-1 ${
                          isMatchLocked
                            ? 'border-slate-850 text-slate-400 bg-slate-950/20'
                            : 'border-slate-800 text-slate-100 focus:border-emerald-500/50'
                        }`}
                      />
                      {!isMatchLocked && (
                        <button
                          id={`dec-${fixture.id}-away`}
                          onClick={() => decrementScore(fixture.id, 'away')}
                          className="w-6 h-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded cursor-pointer text-center text-[10px] leading-none"
                        >
                          &mdash;
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Away Team */}
                  <div className="col-span-2 text-left">
                    <p className="font-sans font-bold text-slate-200 text-sm truncate uppercase tracking-wider">{fixture.awayTeam}</p>
                    <span className="text-[10px] font-mono text-indigo-400/70 font-bold block">AWAY</span>
                  </div>

                </div>

                {/* Submitting predictions save box OR locked state status display */}
                <div className="mt-4 pt-3 border-t border-slate-850/60 flex items-center justify-between gap-2 min-h-12 text-xs">
                  <div>
                    {isFinished ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-mono font-bold bg-slate-950 text-slate-400 px-2 py-1 rounded border border-slate-850">
                          ACTUAL: {fixture.realHomeScore} - {fixture.realAwayScore}
                        </span>
                      </div>
                    ) : (
                      <p className="text-[10px] font-mono text-slate-500 flex items-center gap-1.5 uppercase">
                        <Calendar className="w-3.5 h-3.5" /> {new Date(fixture.matchTime).toLocaleString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'})}
                      </p>
                    )}
                  </div>

                  {/* Submission and Points calculation details */}
                  <div className="shrink-0">
                    {isFinished ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-400 uppercase">Points awarded:</span>
                        <span className={`px-2.5 py-1 text-xs font-mono font-extrabold rounded-md shadow-sm ${
                          pred?.pointsScored === 3
                            ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/20'
                            : pred?.pointsScored === 1
                            ? 'bg-amber-950/60 text-amber-500 border border-amber-500/20'
                            : 'bg-slate-950 text-slate-500 border border-slate-850'
                        }`}>
                          +{pred?.pointsScored || 0} PTS
                        </span>
                      </div>
                    ) : isMatchLocked ? (
                      <div className="inline-flex items-center gap-1.5 bg-slate-950 text-slate-500 px-2.5 py-1 rounded border border-slate-850 text-[10px] font-mono uppercase">
                        <Lock className="w-3 h-3 text-rose-400shrink-0" /> Prediction Locked
                      </div>
                    ) : (
                      <button
                        id={`save-prediction-${fixture.id}`}
                        onClick={() => handleSavePrediction(fixture)}
                        disabled={pState.state === 'saving'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-white font-mono uppercase font-bold rounded-xl cursor-pointer transition-all active:scale-95 ${
                          pState.state === 'saved'
                            ? 'bg-emerald-600'
                            : pState.state === 'saving'
                            ? 'bg-sky-600 opacity-60'
                            : pred
                            ? 'bg-slate-800 text-emerald-400 hover:bg-slate-700 hover:text-emerald-300 border border-emerald-500/25'
                            : 'bg-emerald-700 text-white hover:bg-emerald-600 font-bold shadow-[0_0_10px_rgba(16,185,129,0.15)]'
                        }`}
                      >
                        {pState.state === 'saved' ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Saved
                          </>
                        ) : pState.state === 'saving' ? (
                          'Saving...'
                        ) : pred ? (
                          'Update Pick'
                        ) : (
                          'Save Predict'
                        )}
                      </button>
                    )}
                  </div>
                </div>

              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

    </div>
  );
}
