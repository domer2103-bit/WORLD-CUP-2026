import React, { useState } from 'react';
import { Trophy, Shield, HelpCircle, Star, LogIn, AlertCircle } from 'lucide-react';
import { auth, signInWithGoogle } from '../firebase';
import { signInAnonymously } from 'firebase/auth';
import { motion } from 'motion/react';

interface LoginScreenProps {
  onLoginSuccess: (user: any) => void;
  isLoading: boolean;
  setIsLoading: (val: boolean) => void;
}

export function LoginScreen({ onLoginSuccess, isLoading, setIsLoading }: LoginScreenProps) {
  const [googleError, setGoogleError] = useState<string | null>(null);
  
  // Custom sandbox/developer fallback state
  const [showFallback, setShowFallback] = useState(false);
  const [fallbackEmail, setFallbackEmail] = useState('');
  const [fallbackName, setFallbackName] = useState('');
  const [fallbackError, setFallbackError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setIsLoading(true);
    setGoogleError(null);
    setFallbackError(null);
    try {
      const user = await signInWithGoogle();
      if (user) {
        onLoginSuccess(user);
      }
    } catch (error: any) {
      console.error(error);
      let errMsg = "An error occurred during Google Sign-In.";
      if (error?.code === 'auth/popup-blocked') {
        errMsg = "Popup was blocked by your browser! Please allow popups for this page or try the Instant Fallback option below.";
      } else if (error?.code === 'auth/unauthorized-domain') {
        errMsg = "Unauthorized Domain: This dynamic AI Studio preview URL is not allowed in Firebase Auth. Please use the Instant Fallback option below!";
      } else if (error?.message) {
        errMsg = `${error.message}. (We highly recommend using the instant fallback login option inside the AI Studio iframe!)`;
      }
      setGoogleError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFallbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFallbackError(null);
    setIsLoading(true);
    const emailStr = fallbackEmail.trim().toLowerCase();
    const nameStr = fallbackName.trim();

    if (!emailStr) {
      setFallbackError("Please enter an email address.");
      setIsLoading(false);
      return;
    }
    if (!nameStr) {
      setFallbackError("Please enter your display name.");
      setIsLoading(false);
      return;
    }

    try {
      // Authenticate anonymously using real Firebase Auth so security rules recognize the session
      const userCredential = await signInAnonymously(auth);
      const fbUser = userCredential.user;

      const mockUser = {
        uid: fbUser.uid,
        displayName: nameStr,
        email: emailStr,
        photoURL: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&fit=crop&q=80`
      };

      // Save to localStorage for persistent state across hot-reload / refreshes
      localStorage.setItem('world_cup_predictor_local_user', JSON.stringify(mockUser));

      // Sign in the React app!
      onLoginSuccess(mockUser);
    } catch (error: any) {
      console.error(error);
      setFallbackError(`Sandbox Bypass failed to authenticate: ${error.message || error}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between overflow-x-hidden relative">
      {/* Visual background lights representing stadium glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[400px] bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-[10%] w-[350px] h-[350px] bg-indigo-500/5 blur-[120px] rounded-full pointer-events-none" />

      {/* Main Container */}
      <div className="max-w-4xl mx-auto px-4 py-12 flex-1 flex flex-col justify-center items-center z-10 w-full animate-fade-in">
        
        {/* Brand Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
          id="brand-header"
        >
          <div className="inline-flex items-center justify-center p-3.5 bg-emerald-950/80 border border-emerald-500/30 rounded-2xl mb-5 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
            <Trophy className="w-12 h-12 text-emerald-400 stroke-[1.5]" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-mono font-extrabold uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-indigo-400">
            CUP PREDICTOR
          </h1>
          <p className="text-slate-400 font-sans mt-3 text-lg max-w-md mx-auto leading-relaxed">
            Predict scores, invite your friends, and dominate the World Cup Leaderboards.
          </p>
        </motion.div>

        {/* Auth Action */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="w-full max-w-md bg-slate-900/60 backdrop-blur-md border border-slate-800 p-8 rounded-3xl shadow-xl flex flex-col items-center mb-16 text-center"
          id="auth-card"
        >
          <h2 className="text-xl font-semibold font-sans text-slate-100 mb-2">Ready to compete?</h2>
          <p className="text-sm text-slate-400 mb-6 max-w-sm">
            Sign in below to start entering prediction scorelines and scoring points!
          </p>

          <button
            id="google-signin-btn"
            onClick={handleSignIn}
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-3 bg-white hover:bg-slate-100 text-slate-900 font-semibold py-3.5 px-6 rounded-2xl cursor-pointer transition-all duration-200 active:scale-[0.98] disabled:opacity-50"
          >
            {isLoading && !showFallback ? (
              <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.144-5.136 4.144A5.72 5.72 0 0 1 8 12.8a5.72 5.72 0 0 1 5.99-5.743c1.61 0 3.01.597 4.09 1.572l3.073-3.073C19.22 3.84 16.39 2.5 13.99 2.5a9.5 9.5 0 0 0-9.5 9.5 9.5 0 0 0 9.5 9.5c5.33 0 9.25-3.63 9.25-9.11 0-.616-.062-1.077-.144-1.505h-8.856z"
                  />
                </svg>
                <span className="font-sans font-medium text-slate-900 text-base">Sign in with Google</span>
              </>
            )}
          </button>

          {/* Google Error Notification feedback badge */}
          {googleError && (
            <div className="w-full mt-4 p-3.5 rounded-xl border border-rose-500/10 bg-rose-950/40 text-rose-400 text-xs text-left leading-normal flex gap-2" id="google-auth-error-notif">
              <AlertCircle className="w-4.5 h-4.5 shrink-0 text-rose-400 mt-0.5" />
              <span>{googleError}</span>
            </div>
          )}

          <div className="relative flex py-5 items-center w-full my-1">
            <div className="flex-grow border-t border-slate-800"></div>
            <span className="flex-shrink mx-4 text-xs font-mono text-slate-500 font-bold uppercase">OR</span>
            <div className="flex-grow border-t border-slate-800"></div>
          </div>

          {/* Fallback Selector Button / Form representation */}
          {!showFallback ? (
            <button
              id="show-sandbox-fallback-btn"
              type="button"
              onClick={() => setShowFallback(true)}
              className="w-full text-xs font-mono font-bold uppercase text-emerald-400 border border-emerald-500/15 bg-emerald-950/30 hover:bg-emerald-950/50 py-3 rounded-xl transition-all cursor-pointer hover:border-emerald-500/30 animate-fade-in"
            >
              Sign In via Sandbox Bypass Email
            </button>
          ) : (
            <form onSubmit={handleFallbackSubmit} className="w-full space-y-4 text-left animate-fade-in" id="fallback-sandbox-login-form">
              <div>
                <label className="text-[10px] font-mono uppercase font-bold text-slate-400 block mb-1.5">
                  Sandbox Active Email
                </label>
                <input
                  id="fallback-email-input"
                  type="email"
                  placeholder="e.g. domer2103@gmail.com"
                  value={fallbackEmail}
                  onChange={(e) => setFallbackEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500/40 rounded-xl px-3.5 py-3 text-sm text-slate-100 outline-none"
                  required
                />
                <span className="text-[10px] text-slate-500 font-mono mt-1 block leading-normal">
                  Note: Using "domer2103@gmail.com" automatically unlocks the Admin Control Room tab!
                </span>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase font-bold text-slate-400 block mb-1.5">
                  Competitor Nickname
                </label>
                <input
                  id="fallback-name-input"
                  type="text"
                  placeholder="e.g. Liam_99"
                  value={fallbackName}
                  onChange={(e) => setFallbackName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500/40 rounded-xl px-3.5 py-3 text-sm text-slate-100 outline-none"
                  required
                />
              </div>

              {fallbackError && (
                <div className="p-3 text-xs border border-rose-500/10 rounded-xl text-rose-400 bg-rose-950/30 leading-normal" id="fallback-error-banner">
                  {fallbackError}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  id="fallback-action-back-btn"
                  type="button"
                  onClick={() => setShowFallback(false)}
                  className="w-1/3 text-xs font-mono font-bold uppercase text-slate-400 hover:text-slate-200 border border-slate-800 py-3 rounded-xl hover:bg-slate-850 cursor-pointer transition-all"
                >
                  Back
                </button>
                <button
                  id="fallback-action-submit-btn"
                  type="submit"
                  disabled={isLoading}
                  className="w-2/3 bg-emerald-700 hover:bg-emerald-600 text-white font-mono font-bold text-xs uppercase py-3 rounded-xl cursor-pointer shadow shadow-emerald-500/10 hover:shadow-emerald-500/20 active:scale-98 transition-all"
                >
                  Bypass Sign-In
                </button>
              </div>
            </form>
          )}

        </motion.div>

        {/* Scoring Grid */}
        <div className="w-full max-w-3xl" id="rules-section">
          <div className="text-center mb-6">
            <h3 className="text-xs uppercase tracking-widest font-mono text-emerald-400 font-semibold">
              Tournament Scoring Rules
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl flex flex-col items-center text-center">
              <span className="text-2xl font-black font-mono text-emerald-400 mb-2">3 PTS</span>
              <span className="font-bold text-slate-200 text-sm mb-1">Exact Scoreline</span>
              <p className="text-xs text-slate-400 leading-relaxed max-w-[200px]">
                Correctly predict the exact score for a match (e.g., predicted 1-0, actual 1-0).
              </p>
            </div>

            <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl flex flex-col items-center text-center">
              <span className="text-2xl font-black font-mono text-amber-500 mb-2">1 PT</span>
              <span className="font-bold text-slate-200 text-sm mb-1">Correct Outcome</span>
              <p className="text-xs text-slate-400 leading-relaxed max-w-[200px]">
                Correct match result or goal difference, but wrong scores (e.g., predicted 2-0, actual 3-1).
              </p>
            </div>

            <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl flex flex-col items-center text-center">
              <span className="text-2xl font-black font-mono text-teal-400 mb-2">10 PTS</span>
              <span className="font-bold text-slate-200 text-sm mb-1">Tournament Bonus Picks</span>
              <p className="text-xs text-slate-400 leading-relaxed max-w-[200px]">
                Get extra points if you guess the correct Golden Boot Winner and overall Tournament Champion.
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* Modern Humble Footer */}
      <div className="py-6 border-t border-slate-900 text-center z-10">
        <p className="text-xs text-slate-500 font-mono">
          World Cup Predictor &bull; Google AI Studio Powered
        </p>
      </div>
    </div>
  );
}
