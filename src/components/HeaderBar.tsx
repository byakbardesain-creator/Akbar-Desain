import React, { useState } from 'react';
import { Clock, Coins, History, LogIn, LogOut, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatRemainingDurationId } from '../lib/promptStudio';

interface HeaderBarProps {
  onOpenSignIn: () => void;
  onOpenHistory: () => void;
  onOpenAdmin: () => void;
}

export function HeaderBar({
  onOpenSignIn,
  onOpenHistory,
  onOpenAdmin,
}: HeaderBarProps) {
  const { user, profile, authLoading, isAdmin, signOutUser } = useAuth();
  const [logoError, setLogoError] = useState(false);

  const durationText = profile
    ? formatRemainingDurationId(profile.activeUntilMs)
    : 'Aktif';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        {/* Brand Zone */}
        <a
          href="#top"
          className="flex items-center gap-3 min-w-0 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 rounded-lg"
        >
          {!logoError ? (
            <img
              src="/assets/aistudio/logo_a51dae05.webp"
              alt="Logo Akbar Design"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-10 w-auto object-contain shrink-0 rounded-md"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-[#D90416] text-white font-display font-bold flex items-center justify-center text-sm shrink-0">
              AD
            </div>
          )}
          <div className="min-w-0">
            <div className="font-display font-extrabold text-base sm:text-lg leading-tight tracking-tight text-slate-900 whitespace-nowrap">
              Akbar <span className="text-[#D90416]">Design</span>
            </div>
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 leading-tight whitespace-nowrap">
              Prompt Studio Banner
            </p>
          </div>
        </a>

        {/* User / Credits / Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {authLoading ? (
            <div className="h-10 w-36 rounded-xl bg-slate-100 animate-pulse" aria-hidden="true" />
          ) : user && profile ? (
            <>
              <div className="flex items-center gap-2 sm:gap-3 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm">
                <span className="hidden md:inline-flex items-center gap-1.5 text-emerald-700 font-medium whitespace-nowrap tabular-nums">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  {durationText}
                </span>
                <span className="hidden md:inline text-slate-300" aria-hidden="true">
                  |
                </span>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-700 font-medium max-w-[110px] truncate">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{profile.displayName}</span>
                </span>
                <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                  |
                </span>
                <span
                  data-testid="user-credits"
                  className="inline-flex items-center gap-1.5 font-semibold text-slate-900 whitespace-nowrap tabular-nums"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  {profile.credits} Kredit
                </span>
              </div>

              <button
                type="button"
                onClick={onOpenHistory}
                aria-label="Buka riwayat prompt"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <History className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Riwayat</span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  aria-label="Kelola kredit pengguna"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Admin</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void signOutUser()}
                aria-label="Keluar dari akun"
                title="Keluar"
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 bg-white text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Masuk dengan Google</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
