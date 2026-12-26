import type { ReactNode } from 'react';
import { Globe, Home, ShieldCheck, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { AppScreen, UserProfile } from '../types';
import { getLevelInfo } from '../game/progression';
import type { TranslationDict } from '../i18n/translations';
import { AvatarIcon } from './AvatarIcon';
import { soundEngine } from '../audio/soundEngine';

interface JoyConShellProps {
  user: UserProfile;
  screen: AppScreen;
  t: TranslationDict;
  musicOn: boolean;
  onNavigate: (screen: AppScreen) => void;
  onOpenLanguage: () => void;
  onOpenMixer: () => void;
  children: ReactNode;
}

export function JoyConShell({
  user,
  screen,
  t,
  musicOn,
  onNavigate,
  onOpenLanguage,
  onOpenMixer,
  children,
}: JoyConShellProps) {
  const levelInfo = getLevelInfo(user.xp);

  const clickGo = (next: AppScreen) => {
    soundEngine.playButton();
    onNavigate(next);
  };

  return (
    <div className="min-h-screen w-full bg-switch-dots flex items-stretch relative overflow-x-hidden">
      {/* Left Joy-Con Rail (Yellow) */}
      <aside
        aria-hidden="true"
        className="hidden xl:flex flex-col items-center justify-between py-10 w-16 shrink-0 bg-[#FFE135] border-r-4 border-[#0F0F14] no-print"
      >
        <div className="w-8 h-2 rounded-full bg-[#0F0F14]/25" />
        <div className="flex flex-col items-center gap-6">
          <div className="w-10 h-10 rounded-full bg-[#0F0F14] border-2 border-[#0F0F14] shadow-inner flex items-center justify-center">
            <div className="w-6 h-6 rounded-full bg-[#222230]" />
          </div>
          <div className="grid grid-cols-3 gap-1 w-10">
            <div />
            <div className="w-3 h-3 rounded-full bg-[#0F0F14]" />
            <div />
            <div className="w-3 h-3 rounded-full bg-[#0F0F14]" />
            <div />
            <div className="w-3 h-3 rounded-full bg-[#0F0F14]" />
            <div />
            <div className="w-3 h-3 rounded-full bg-[#0F0F14]" />
            <div />
          </div>
        </div>
        <div className="w-6 h-6 rounded-md bg-[#0F0F14]" />
      </aside>

      {/* Main Console Screen Area */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        {/* Top Switch Status Bar */}
        <header className="w-full px-4 sm:px-6 lg:px-8 pt-4 pb-3 border-b-2 border-white/10 bg-[#0F0F14]/95 sticky top-0 z-30 no-print">
          <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-3">
            {/* Brand + Child Profile */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => clickGo('hub')}
                onMouseEnter={() => soundEngine.playHover()}
                className="switch-focus rounded-xl p-1 shrink-0 transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                aria-label="Go to KidsModo Home"
              >
                <img
                  src="/assets/aistudio/KidsModo-removebg-preview__1__657b15d0.png"
                  alt="KidsModo"
                  className="h-8 sm:h-9 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              </button>

              <div className="hidden sm:flex items-center gap-2.5 bg-[#1C1C28] border-2 border-white/15 rounded-2xl px-3 py-1.5 min-w-0">
                <div className="shrink-0 -my-1">
                  <AvatarIcon id={user.avatarId} size={34} />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-sm font-bold text-white truncate max-w-[130px]">
                    {user.childName}
                  </div>
                  <div className="text-[11px] text-[#FFE135] font-fredoka-body tabular-nums whitespace-nowrap">
                    {t.level} {levelInfo.level} · {user.age} {t.yearsOld}
                  </div>
                </div>
                <div className="w-20 hidden md:block ml-1">
                  <div className="h-2.5 w-full rounded-full bg-[#0F0F14] overflow-hidden border border-white/10">
                    <div
                      className="h-full bg-[#FF5DB1] transition-all duration-300"
                      style={{ width: `${levelInfo.progressPercent}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-white/70 font-fredoka-body tabular-nums text-right mt-0.5">
                    {levelInfo.currentXp} XP
                  </div>
                </div>
              </div>
            </div>

            {/* Right Switch Action Controls */}
            <nav className="flex items-center gap-2 shrink-0" aria-label="Console Menu">
              <button
                type="button"
                aria-label={t.home}
                onClick={() => clickGo('hub')}
                onMouseEnter={() => soundEngine.playHover()}
                className={`btn-3d rounded-xl px-3 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0 ${
                  screen === 'hub' ? 'btn-3d-yellow' : 'btn-3d-dark'
                }`}
              >
                <Home className="w-4 h-4" />
                <span className="hidden md:inline">{t.home}</span>
              </button>

              <button
                type="button"
                aria-label={t.badges}
                onClick={() => clickGo('badges')}
                onMouseEnter={() => soundEngine.playHover()}
                className={`btn-3d rounded-xl px-3 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0 ${
                  screen === 'badges' ? 'btn-3d-pink' : 'btn-3d-dark'
                }`}
              >
                <Trophy className="w-4 h-4" />
                <span className="hidden md:inline">{t.badges}</span>
                <span className="tabular-nums text-[11px] opacity-90">
                  {user.unlockedBadges.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playDialogOpen();
                  onOpenMixer();
                }}
                onMouseEnter={() => soundEngine.playHover()}
                className="btn-3d btn-3d-dark rounded-xl px-3 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0"
                aria-label={t.soundMixer}
              >
                {musicOn ? (
                  <Volume2 className="w-4 h-4 text-[#FFE135]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-white/60" />
                )}
                <span className="hidden lg:inline">{t.music}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playDialogOpen();
                  onOpenLanguage();
                }}
                onMouseEnter={() => soundEngine.playHover()}
                className="btn-3d btn-3d-dark rounded-xl px-3 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0"
                aria-label={t.language}
              >
                <Globe className="w-4 h-4 text-[#FF5DB1]" />
                <span className="hidden lg:inline uppercase">{user.language}</span>
              </button>

              <button
                type="button"
                aria-label={t.parents}
                onClick={() => clickGo('parental')}
                onMouseEnter={() => soundEngine.playHover()}
                className={`btn-3d rounded-xl px-3 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0 ${
                  screen === 'parental' ? 'btn-3d-white' : 'btn-3d-dark'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span className="hidden md:inline">{t.parents}</span>
              </button>
            </nav>
          </div>
        </header>

        {/* Active Screen Viewport */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          {children}
        </main>

        {/* Bottom Switch Controller Button Hint Bar */}
        <footer className="w-full px-4 sm:px-8 py-3 border-t-2 border-white/10 bg-[#0F0F14]/95 no-print">
          <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-white/75 font-fredoka-body">
            <div className="flex items-center gap-2">
              <span className="text-[#FFE135] font-bold">KidsModo CodeLearn</span>
              <span aria-hidden="true">·</span>
              <span>{user.isDemo ? 'Local Demo Mode' : t.savedOnServer}</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#FFE135] text-[#0F0F14] font-bold text-[11px] inline-flex items-center justify-center">
                  A
                </span>
                <span>{screen === 'editor' ? t.runCode : t.playTrack}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#FF5DB1] text-white font-bold text-[11px] inline-flex items-center justify-center">
                  X
                </span>
                <span>{t.badges}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-white text-[#0F0F14] font-bold text-[11px] inline-flex items-center justify-center">
                  Y
                </span>
                <span>{t.language}</span>
              </span>
            </div>
          </div>
        </footer>
      </div>

      {/* Right Joy-Con Rail (Pink) */}
      <aside
        aria-hidden="true"
        className="hidden xl:flex flex-col items-center justify-between py-10 w-16 shrink-0 bg-[#FF5DB1] border-l-4 border-[#0F0F14] no-print"
      >
        <div className="w-8 h-2 rounded-full bg-[#0F0F14]/25" />
        <div className="flex flex-col items-center gap-6">
          <div className="grid grid-cols-3 gap-1 w-10 text-[9px] font-bold text-white">
            <div />
            <div className="w-3.5 h-3.5 rounded-full bg-[#0F0F14] flex items-center justify-center">X</div>
            <div />
            <div className="w-3.5 h-3.5 rounded-full bg-[#0F0F14] flex items-center justify-center">Y</div>
            <div />
            <div className="w-3.5 h-3.5 rounded-full bg-[#0F0F14] flex items-center justify-center">A</div>
            <div />
            <div className="w-3.5 h-3.5 rounded-full bg-[#0F0F14] flex items-center justify-center">B</div>
            <div />
          </div>
          <div className="w-10 h-10 rounded-full bg-[#0F0F14] border-2 border-[#0F0F14] shadow-inner flex items-center justify-center">
            <div className="w-6 h-6 rounded-full bg-[#222230]" />
          </div>
        </div>
        <div className="w-7 h-7 rounded-full bg-[#0F0F14] border-2 border-white/60" />
      </aside>
    </div>
  );
}
