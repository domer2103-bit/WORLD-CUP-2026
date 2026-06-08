import React, { useState } from 'react';
import { Shield, Sparkles, ChevronRight, AlertTriangle, Check, RotateCcw } from 'lucide-react';
import { Fixture } from '../types';
import { POPULAR_PLAYERS, POPULAR_COUNTRIES } from '../fixturesData';
import { adminUpdateMatchScore, adminEnterTournamentResults } from '../dbHelpers';
import { motion } from 'motion/react';

interface AdminTabProps {
  fixtures: Fixture[];
  onRefreshAll: () => Promise<void>;
}

export function AdminTab({ fixtures, onRefreshAll }: AdminTabProps) {
  const [matchHomeScores, setMatchHomeScores] = useState<Record<string, string>>({});
  const [matchAwayScores, setMatchAwayScores] = useState<Record<string, string>>({});
  const [submitStates, setSubmitStates] = useState<Record<string, 'idle' | 'loading' | 'success'>>({});
  
  // Bonus award options
  const [actualTopScorer, setActualTopScorer] = useState('');
  const [actualCupWinner, setActualCupWinner] = useState('');
  const [bonusState, setBonusState] = useState<'idle' | 'loading' | 'success'>('idle');

  const [globalError, setGlobalError] = useState<string | null>(null);

  const handleScoreChange = (fixtureId: string, team: 'home' | 'away', val: string) => {
    const clean = val.replace(/[^0-9]/g, '');
    if (team === 'home') {
      setMatchHomeScores((prev) => ({ ...prev, [fixtureId]: clean }));
    } else {
      setMatchAwayScores((prev) => ({ ...prev, [fixtureId]: clean }));
    }
  };

  const handleUpdateMatchScore = async (fixture: Fixture) => {
    const homeVal = matchHomeScores[fixture.id];
    const awayVal = matchAwayScores[fixture.id];

    if (!homeVal || !awayVal) {
      alert("Please enter both home and away scores.");
      return;
    }

    setSubmitStates((prev) => ({ ...prev, [fixture.id]: 'loading' }));
    setGlobalError(null);

    try {
      await adminUpdateMatchScore(
        fixture.id,
        parseInt(homeVal, 10),
        parseInt(awayVal, 10),
        fixture.matchTime
      );
      
      setSubmitStates((prev) => ({ ...prev, [fixture.id]: 'success' }));
      await onRefreshAll();
      setTimeout(() => {
        setSubmitStates((prev) => ({ ...prev, [fixture.id]: 'idle' }));
      }, 2000);
    } catch (err: any) {
      setGlobalError(err.message || 'Failed to update final scores');
      setSubmitStates((prev) => ({ ...prev, [fixture.id]: 'idle' }));
    }
  };

  const handlePayoutBonusPicks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actualTopScorer || !actualCupWinner) {
      alert("Please designate candidates for both Top Scorer and Cup Winner.");
      return;
    }

    if (!confirm("Are you sure? This will assess every user's picks and modify total points standings!")) {
      return;
    }

    setBonusState('loading');
    setGlobalError(null);

    try {
      await adminEnterTournamentResults(actualTopScorer, actualCupWinner);
      setBonusState('success');
      await onRefreshAll();
      setTimeout(() => setBonusState('idle'), 3000);
    } catch (err: any) {
      setGlobalError(err.message || 'Failed to trigger bonus payout calculation.');
      setBonusState('idle');
    }
  };

  return (
    <div className="space-y-8 font-sans w-full" id="admin-panel-container">
      
      {/* Title banner */}
      <div className="bg-rose-950/20 border border-rose-500/20 p-6 rounded-3xl" id="admin-title-card">
        <h2 className="text-xl font-bold text-rose-300 flex items-center gap-2">
          <Shield className="w-6 h-6 text-rose-400 stroke-[1.5]" /> Administrator Control Room
        </h2>
        <p className="text-rose-400/80 text-xs mt-1.5 leading-relaxed">
          Verify matches and payouts. Since you are registered as **domer2103@gmail.com**, you have write access to edit real scores and recalculate scores across leagues.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="admin-grid-layout">
        
        {/* Match Final scores inputs */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-md" id="admin-scores-inputs">
          <div>
            <h3 className="text-base font-bold text-slate-200">Submit Match Final Results</h3>
            <p className="text-slate-500 text-xs mt-0.5 mb-4">
              Enter final scorelines here. Standings and player points will update immediately after saving.
            </p>
          </div>

          {globalError && (
            <div className="bg-rose-950/40 border border-rose-500/20 p-4 rounded-xl text-rose-300 text-xs">
              {globalError}
            </div>
          )}

          <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1 scrollbar-custom" id="match-results-list">
            {fixtures.map((fix) => {
              const hScore = matchHomeScores[fix.id] ?? (fix.realHomeScore !== null ? String(fix.realHomeScore) : '');
              const aScore = matchAwayScores[fix.id] ?? (fix.realAwayScore !== null ? String(fix.realAwayScore) : '');
              const status = submitStates[fix.id] || 'idle';
              const isFinished = fix.status === 'finished';

              return (
                <div 
                  key={fix.id}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                    isFinished
                      ? 'bg-slate-950/40 border-slate-900'
                      : 'bg-slate-950 border-slate-850 hover:border-slate-800'
                  }`}
                  id={`admin-fixture-${fix.id}`}
                >
                  {/* Fixture Team layout details */}
                  <div className="sm:w-1/2">
                    <p className="text-[10px] font-mono text-slate-550 uppercase tracking-widest leading-none">
                      {fix.stage.replace(/_/g, ' ')} &bull; {fix.group}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <span className="text-sm font-semibold text-slate-200">{fix.homeTeam}</span>
                      <span className="text-xs font-mono text-slate-500">vs</span>
                      <span className="text-sm font-semibold text-slate-200">{fix.awayTeam}</span>
                    </div>
                  </div>

                  {/* Input controllers */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-1.5">
                      <input
                        id={`admin-home-${fix.id}`}
                        type="text"
                        placeholder="H"
                        value={hScore}
                        onChange={(e) => handleScoreChange(fix.id, 'home', e.target.value)}
                        className="w-10 text-center font-mono font-bold bg-slate-900 focus:bg-slate-850 border border-slate-800 focus:border-rose-500/40 rounded-lg p-1.5 text-slate-100 placeholder-slate-600 text-sm outline-none"
                      />
                      <span className="text-slate-600 font-mono text-xs">:</span>
                      <input
                        id={`admin-away-${fix.id}`}
                        type="text"
                        placeholder="A"
                        value={aScore}
                        onChange={(e) => handleScoreChange(fix.id, 'away', e.target.value)}
                        className="w-10 text-center font-mono font-bold bg-slate-900 focus:bg-slate-850 border border-slate-800 focus:border-rose-500/40 rounded-lg p-1.5 text-slate-100 placeholder-slate-600 text-sm outline-none"
                      />
                    </div>

                    <button
                      id={`apply-admin-score-${fix.id}`}
                      onClick={() => handleUpdateMatchScore(fix)}
                      disabled={status === 'loading'}
                      className={`text-xs px-3 py-2 cursor-pointer font-mono font-bold uppercase rounded-xl transition-all active:scale-95 flex items-center gap-1 ${
                        status === 'success'
                          ? 'bg-emerald-600 text-white'
                          : isFinished
                          ? 'bg-slate-800 text-slate-400 hover:bg-slate-705 shadow'
                          : 'bg-rose-700 hover:bg-rose-600 text-white shadow'
                      }`}
                    >
                      {status === 'success' ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Applied
                        </>
                      ) : status === 'loading' ? (
                        'Syncing...'
                      ) : isFinished ? (
                        'Modify Score'
                      ) : (
                        'Post Score'
                      )}
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        </div>

        {/* Tournament Special Honors Award */}
        <div className="lg:col-span-1 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-md h-fit space-y-6" id="tournament-honors-card">
          <div>
            <h3 className="text-base font-bold text-slate-200">Declare Tournament Champions</h3>
            <p className="text-slate-500 text-xs mt-0.5">
              Grade bonus predictions! This will distribute exactly 10 points for matches against correct selections.
            </p>
          </div>

          <form onSubmit={handlePayoutBonusPicks} className="space-y-4" id="bonus-honors-form">
            <div>
              <label className="text-xs font-semibold font-mono uppercase text-slate-400 block mb-2">Golden Boot Champion</label>
              <select
                id="admin-ts-select"
                value={actualTopScorer}
                onChange={(e) => setActualTopScorer(e.target.value)}
                required
                className="w-full text-xs bg-slate-950 border border-slate-800 focus:border-rose-500/40 rounded-xl px-3 py-2.5 text-slate-100 outline-none cursor-pointer"
              >
                <option value="">-- Choose Golden Boot Winner --</option>
                {POPULAR_PLAYERS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold font-mono uppercase text-slate-400 block mb-2">Tournament Winner</label>
              <select
                id="admin-cw-select"
                value={actualCupWinner}
                onChange={(e) => setActualCupWinner(e.target.value)}
                required
                className="w-full text-xs bg-slate-950 border border-slate-800 focus:border-rose-500/40 rounded-xl px-3 py-2.5 text-slate-100 outline-none cursor-pointer"
              >
                <option value="">-- Choose Campaign Champion --</option>
                {POPULAR_COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="bg-slate-950/80 border border-slate-850 p-4 rounded-2xl flex items-start gap-2.5 text-[10px] text-slate-500 leading-normal font-mono uppercase">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>WARNING: Clicking finalize assesses bonus picks. STANDINGS RE-SORT IMMEDIATELY.</span>
            </div>

            <button
              id="admin-honors-submit-btn"
              type="submit"
              disabled={bonusState === 'loading'}
              className={`w-full py-3 text-xs uppercase font-mono font-bold tracking-wider rounded-xl cursor-pointer transition-all active:scale-95 ${
                bonusState === 'success'
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'bg-rose-700 hover:bg-rose-600 text-white shadow shadow-rose-500/10'
              }`}
            >
              {bonusState === 'success' ? (
                'Standings Recalculated!'
              ) : bonusState === 'loading' ? (
                'Assessing standouts...'
              ) : (
                'Finalize Bonus Picks'
              )}
            </button>
          </form>
        </div>

      </div>

    </div>
  );
}
