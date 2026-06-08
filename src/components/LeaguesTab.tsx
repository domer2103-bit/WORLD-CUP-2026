import React, { useState, useEffect } from 'react';
import { Users, Plus, Award, Copy, Check, ShieldAlert, ArrowRight, Trophy, Heart } from 'lucide-react';
import { createLeague, joinLeagueByCode, fetchLeagueMembers } from '../dbHelpers';
import { League, LeagueMember, UserProfile } from '../types';
import { doc, getDoc, getDocs, collection, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { motion, AnimatePresence } from 'motion/react';

interface LeaguesTabProps {
  currentUserProfile: UserProfile;
  userLeagues: League[];
  selectedLeague: League | null;
  setSelectedLeague: (league: League | null) => void;
  onRefreshLeagues: () => Promise<void>;
}

export function LeaguesTab({
  currentUserProfile,
  userLeagues,
  selectedLeague,
  setSelectedLeague,
  onRefreshLeagues
}: LeaguesTabProps) {
  const [leagueName, setLeagueName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [members, setMembers] = useState<LeagueMember[]>([]);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load members of selected league
  useEffect(() => {
    if (selectedLeague) {
      fetchLeagueMembers(selectedLeague.id)
        .then((data) => setMembers(data))
        .catch((err) => console.error(err));
    } else {
      setMembers([]);
    }
  }, [selectedLeague, userLeagues]);

  const handleCreateLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leagueName.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setActionError(null);
    try {
      const newLeague = await createLeague(
        currentUserProfile.uid,
        currentUserProfile.displayName,
        currentUserProfile.photoURL,
        leagueName.trim()
      );
      setLeagueName('');
      await onRefreshLeagues();
      setSelectedLeague(newLeague);
    } catch (err: any) {
      setActionError(err.message || 'Failed to create league.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setActionError(null);
    try {
      const joinedLeague = await joinLeagueByCode(
        currentUserProfile.uid,
        currentUserProfile.displayName,
        currentUserProfile.photoURL,
        joinCode.trim()
      );
      setJoinCode('');
      await onRefreshLeagues();
      setSelectedLeague(joinedLeague);
    } catch (err: any) {
      setActionError(err.message || 'Failed to join league.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Copy referral invite link to clipboard
  const handleCopyInviteLink = (code: string) => {
    const shareUrl = `${window.location.origin}?invite=${code}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 min-h-0 w-full font-sans" id="leagues-container-grid">
      
      {/* 1. Left controls sidebar: Create/Join + Leagues list */}
      <div className="lg:col-span-1 space-y-6 flex flex-col" id="leagues-controls-sidebar">
        
        {/* Create / Join Forms */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-md" id="create-join-box">
          
          {/* Action error alerts if failures occur */}
          {actionError && (
            <div className="bg-rose-950/50 border border-rose-500/30 p-4 rounded-xl flex items-start gap-2 text-rose-200 text-xs" id="action-error-banner">
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Creation form */}
          <div>
            <h3 className="text-sm font-semibold text-emerald-400 font-mono tracking-wide uppercase mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4" /> Create Private League
            </h3>
            <form onSubmit={handleCreateLeague} className="flex gap-2">
              <input
                id="create-league-input"
                type="text"
                placeholder="League Name..."
                value={leagueName}
                onChange={(e) => setLeagueName(e.target.value)}
                maxLength={40}
                required
                className="flex-1 text-sm bg-slate-950 border border-slate-800 focus:border-emerald-500/50 rounded-xl px-3 py-2 text-slate-100 outline-none"
              />
              <button
                id="create-leagues-submit-btn"
                type="submit"
                disabled={isSubmitting || !leagueName.trim()}
                className="bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-xs text-white font-semibold font-mono uppercase px-4 py-2 rounded-xl transition-all cursor-pointer disabled:opacity-50"
              >
                Create
              </button>
            </form>
          </div>

          <div className="h-px bg-slate-800" />

          {/* Joining form */}
          <div>
            <h3 className="text-sm font-semibold text-teal-400 font-mono tracking-wide uppercase mb-3 flex items-center gap-2">
              <Users className="w-4 h-4" /> Enter Invite Code
            </h3>
            <form onSubmit={handleJoinLeague} className="flex gap-2">
              <input
                id="join-league-input"
                type="text"
                placeholder="e.g. 7KF89S"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                className="flex-1 text-sm bg-slate-950 border border-slate-800 focus:border-teal-500/50 rounded-xl px-3 py-2 text-slate-100 outline-none uppercase font-mono tracking-wide"
                maxLength={10}
                required
              />
              <button
                id="join-league-submit-btn"
                type="submit"
                disabled={isSubmitting || !joinCode.trim()}
                className="bg-slate-800 text-teal-400 hover:bg-slate-700 active:scale-95 text-xs font-semibold font-mono uppercase px-4 py-2 rounded-xl transition-all cursor-pointer border border-teal-500/20 disabled:opacity-50"
              >
                Join
              </button>
            </form>
          </div>

        </div>

        {/* User Leagues List */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex-1 flex flex-col min-h-[250px]" id="user-leagues-list-box">
          <h3 className="text-sm font-semibold text-slate-300 font-mono tracking-wide uppercase mb-4 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" /> My Leagues 
            <span className="text-xs bg-slate-800 text-slate-400 px-2.5 py-0.5 rounded-full font-sans">
              {userLeagues.length}
            </span>
          </h3>

          {userLeagues.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
              <p className="text-xs text-slate-500 max-w-xs mb-3">
                You are not a member of any Score Prediction Leagues yet.
              </p>
              <p className="text-xs text-emerald-400 font-mono">
                Create or join one above!
              </p>
            </div>
          ) : (
            <div className="space-y-2 overflow-y-auto max-h-96 pr-1 custom-scrollbar">
              {userLeagues.map((league) => {
                const isSelected = selectedLeague?.id === league.id;
                return (
                  <button
                    key={league.id}
                    id={`select-league-btn-${league.id}`}
                    onClick={() => setSelectedLeague(league)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all duration-150 cursor-pointer flex justify-between items-center ${
                      isSelected
                        ? 'bg-slate-800/85 border-emerald-500/45 shadow-[0_0_10px_rgba(16,185,129,0.05)]'
                        : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700/80'
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-slate-200 text-sm">{league.name}</p>
                      <p className="text-slate-500 text-[10px] uppercase font-mono mt-0.5">ID: {league.id}</p>
                    </div>
                    {isSelected && (
                      <ArrowRight className="w-4 h-4 text-emerald-400" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* 2. Right Standing Leaderboard Panel */}
      <div className="lg:col-span-2" id="leaderboard-standing-panel">
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 h-full flex flex-col justify-between shadow-xl min-h-[400px]">
          
          {selectedLeague ? (
            <>
              {/* Leaderboard Header */}
              <div className="pb-4 border-b border-slate-850 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4" id="leaderboard-hdr">
                <div>
                  <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                    {selectedLeague.name}
                  </h2>
                  <p className="text-slate-400 text-xs mt-1 font-mono">
                    COMPETE & INITIATE WITH {members.length} PLAYER{members.length === 1 ? '' : 'S'}
                  </p>
                </div>

                {/* Shareable Code block */}
                <div className="flex items-center gap-2.5 bg-slate-950 border border-slate-850 pl-3.5 pr-2 py-1.5 rounded-2xl shrink-0">
                  <div className="text-left select-none">
                    <span className="block text-[8px] uppercase font-mono text-slate-500 leading-none">INVITE CODE:</span>
                    <span className="text-sm font-mono font-bold text-teal-400 tracking-wider leading-none uppercase">{selectedLeague.inviteCode}</span>
                  </div>
                  <button
                    id="copy-invite-btn"
                    onClick={() => handleCopyInviteLink(selectedLeague.inviteCode)}
                    className="p-1.5 bg-slate-900 hover:bg-slate-800 hover:text-emerald-400 text-slate-400 cursor-pointer rounded-xl transition-all border border-slate-800 active:scale-95"
                    title="Copy full invite referral link"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Leaderboard Rankings Table */}
              <div className="flex-1 overflow-x-auto py-4" id="leaderboard-table-scroller">
                <table className="w-full text-left border-collapse" id="rankings-table">
                  <thead>
                    <tr className="border-b border-slate-850 text-[10px] uppercase font-mono text-slate-400">
                      <th className="py-2.5 px-2 text-center w-12">Rank</th>
                      <th className="py-2.5 px-3">Competitor</th>
                      <th className="py-2.5 px-3 text-right pr-6 w-24">Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((member, index) => {
                      const isGold = index === 0;
                      const isSilver = index === 1;
                      const isBronze = index === 2;
                      const isMe = member.userId === currentUserProfile.uid;

                      return (
                        <tr 
                          key={member.id}
                          className={`border-b border-slate-850 hover:bg-slate-800/25 transition-colors ${
                            isMe ? 'bg-slate-800/10' : ''
                          }`}
                        >
                          {/* Rank placement numbers or icons */}
                          <td className="py-4 px-2 text-center">
                            {isGold ? (
                              <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold">
                                <Trophy className="w-3.5 h-3.5" />
                              </div>
                            ) : isSilver ? (
                              <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-400/20 text-slate-300 border border-slate-300/30 text-xs font-bold">
                                2
                              </div>
                            ) : isBronze ? (
                              <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-orange-700/20 text-orange-400 border border-orange-500/30 text-xs font-bold">
                                3
                              </div>
                            ) : (
                              <span className="text-slate-500 font-mono text-xs">{index + 1}</span>
                            )}
                          </td>

                          {/* Member Competitor Display Name & Avatar */}
                          <td className="py-4 px-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={member.photoURL}
                                alt={member.displayName}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-full border border-slate-800 fill-neutral-800 shrink-0 object-cover"
                              />
                              <div className="truncate">
                                <div className="flex items-center gap-1.5 truncate">
                                  <span className={`text-sm font-sans truncate ${isMe ? 'font-bold text-emerald-400' : 'text-slate-200'}`}>
                                    {member.displayName}
                                  </span>
                                  {isMe && (
                                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded px-1 shrink-0 uppercase font-mono font-bold">
                                      YOU
                                    </span>
                                  )}
                                  {member.userId === selectedLeague.creatorId && (
                                    <span className="text-[9px] bg-slate-800 text-slate-400 border border-slate-700 rounded px-1 shrink-0 uppercase font-mono">
                                      CREATOR
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-slate-500 block leading-none mt-0.5">
                                  Joined {new Date(member.joinedAt).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Score standing tally */}
                          <td className="py-4 px-3 text-right pr-6">
                            <span className={`text-base font-mono font-bold ${
                              isGold ? 'text-amber-400' : isMe ? 'text-emerald-400' : 'text-slate-200'
                            }`}>
                              {member.points} <span className="text-[10px] text-slate-500 font-normal">PTS</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Informational tip in the bottom */}
              <div className="pt-3 border-t border-slate-850 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                <span>SCORING SYNCS REAL-WORLD TIMES</span>
                <span className="flex items-center gap-1">
                  KEEP IT <Heart className="w-3 h-3 text-rose-500" /> PLAY SPORTS
                </span>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="p-4 bg-slate-950 border border-slate-850 rounded-full mb-4">
                <Users className="w-10 h-10 text-slate-600" />
              </div>
              <h3 className="text-slate-300 font-bold mb-1">Select or Create a League</h3>
              <p className="text-slate-500 text-xs max-w-sm">
                Choose a tournament league from your left panel to display standouts, points rankings, and referral invitation assets.
              </p>
            </div>
          )}

        </div>
      </div>

    </div>
  );
}
