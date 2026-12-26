import { Code2, Flame, Gamepad2, Globe, Layout, Play, ShieldCheck, Star, Target, Terminal, Trophy, Zap } from 'lucide-react';
import type { TrackId, UserProfile } from '../types';
import { BADGES, PUZZLES, TRACKS } from '../game/puzzles';
import { countCompletedInTrack, getLevelInfo } from '../game/progression';
import type { TranslationDict } from '../i18n/translations';
import { soundEngine } from '../audio/soundEngine';

interface ConsoleHubProps {
  user: UserProfile;
  t: TranslationDict;
  onSelectTrack: (track: TrackId) => void;
  onOpenBadges: () => void;
  onOpenPractice: () => void;
  onOpenExam: () => void;
}

function TrackIcon({ id, className }: { id: TrackId; className?: string }) {
  switch (id) {
    case 'python': return <Terminal className={className} />;
    case 'javascript': return <Zap className={className} />;
    case 'pygame': return <Gamepad2 className={className} />;
    case 'tkinter': return <Layout className={className} />;
    case 'html': return <Globe className={className} />;
  }
}

export function ConsoleHub({
  user,
  t,
  onSelectTrack,
  onOpenBadges,
  onOpenPractice,
  onOpenExam,
}: ConsoleHubProps) {
  const levelInfo = getLevelInfo(user.xp);
  const totalSolved = Object.keys(user.completedPuzzles).length;
  const totalStars = Object.values(user.completedPuzzles).reduce((acc, p) => acc + p.stars, 0);
  const streak = user.streakDays || 0;
  const passedExams = (user.examResults || []).filter((e) => e.passed).length;

  return (
    <div className="space-y-6 animate-km-slide">
      {/* Welcome Banner + Account Level Summary */}
      <section className="bg-[#181822] border-4 border-[#0F0F14] rounded-[28px] p-5 sm:p-6 shadow-[0_8px_0_#09090D] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div>
          <h1 className="text-2xl sm:text-4xl text-white">
            Hi <span className="text-[#FFE135]">{user.childName}</span>! {t.chooseWorld}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-white/75 font-fredoka-body">
            {levelInfo.title} · {totalSolved}/{PUZZLES.length} {t.completed} · {totalStars} Stars
          </p>
        </div>

        {/* Account Level + Streak Compact Card */}
        <div className="w-full lg:w-auto flex flex-wrap items-center justify-between gap-3 bg-[#0F0F14] border-3 border-white/15 rounded-2xl px-3.5 py-3 shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-[#FFE135] text-[#0F0F14] border-3 border-[#0F0F14] flex flex-col items-center justify-center leading-none shadow-[0_3px_0_#C29F00] shrink-0">
            <span className="text-[10px] font-fredoka-body">LVL</span>
            <span className="text-xl tabular-nums">{levelInfo.level}</span>
          </div>
          <div className="flex-1 min-w-[96px] md:min-w-[140px]">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-[#FF5DB1] font-bold tabular-nums">{levelInfo.currentXp} XP</span>
              <span className="text-white/60 tabular-nums">{levelInfo.nextLevelXp} XP</span>
            </div>
            <div className="h-3 w-full rounded-full bg-[#1C1C28] overflow-hidden border border-white/10">
              <div
                className="h-full bg-[#FFE135] transition-all duration-500"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>

          <div
            className="inline-flex items-center gap-1 bg-[#181822] border-2 border-[#FFE135]/40 rounded-xl px-2.5 py-2 text-xs text-[#FFE135] font-bold tabular-nums shrink-0"
            title="Daily Streak"
          >
            <Flame className="w-4 h-4 fill-[#FF5DB1] text-[#FF5DB1]" />
            <span>{streak}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playButton();
              onOpenBadges();
            }}
            className="btn-3d btn-3d-pink rounded-xl px-3 py-2 text-xs shrink-0"
            aria-label={t.badges}
          >
            <Trophy className="w-4 h-4" />
            <span className="tabular-nums">{user.unlockedBadges.length}/{BADGES.length}</span>
          </button>
        </div>
      </section>

      {/* 5 Coding Game Tracks */}
      <section aria-label="Coding Game Tracks">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {TRACKS.map((track, idx) => {
            const solved = countCompletedInTrack(user.completedPuzzles, track.id);
            const total = PUZZLES.filter((p) => p.track === track.id).length;
            const isYellow = track.accent === 'yellow';
            const cardBg = isYellow ? 'bg-[#FFE135] text-[#0F0F14]' : 'bg-[#FF5DB1] text-white';
            const shadowClass = isYellow
              ? 'shadow-[0_10px_0_#B59400,0_16px_24px_rgba(0,0,0,0.45)]'
              : 'shadow-[0_10px_0_#A61E67,0_16px_24px_rgba(0,0,0,0.45)]';
            const iconBoxBg = isYellow ? 'bg-[#0F0F14] text-[#FFE135]' : 'bg-[#0F0F14] text-[#FF5DB1]';
            const trackStars = Object.values(user.completedPuzzles)
              .filter((c) => c.track === track.id)
              .reduce((sum, c) => sum + c.stars, 0);

            return (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  soundEngine.playButton();
                  onSelectTrack(track.id);
                }}
                onMouseEnter={() => soundEngine.playHover()}
                className={`switch-tile text-left rounded-[28px] border-4 border-[#0F0F14] p-5 flex flex-col justify-between min-h-[260px] cursor-pointer switch-focus animate-km-pop ${cardBg} ${shadowClass}`}
                style={{ animationDelay: `${idx * 65}ms` }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className={`w-14 h-14 rounded-2xl border-3 border-[#0F0F14] flex items-center justify-center shadow-[0_4px_0_rgba(0,0,0,0.3)] ${iconBoxBg}`}>
                      <TrackIcon id={track.id} className="w-7 h-7" />
                    </div>
                    <span className="bg-[#0F0F14] text-white text-xs px-3 py-1 rounded-full tabular-nums">
                      {solved}/{total}
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl leading-tight">{track.name}</h2>
                  <div className={`text-xs font-fredoka-body mt-0.5 ${isYellow ? 'text-[#0F0F14]/75' : 'text-white/85'}`}>
                    {track.shortTag}
                  </div>
                  <p className={`text-sm font-fredoka-body mt-3 leading-snug ${isYellow ? 'text-[#0F0F14]/90' : 'text-white/95'}`}>
                    {track.tagline}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t-2 border-[#0F0F14]/20 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums">
                    <Star className={`w-4 h-4 fill-current ${isYellow ? 'text-[#0F0F14]' : 'text-[#FFE135]'}`} />
                    {trackStars}
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-[#0F0F14] text-white rounded-xl px-3 py-1.5 text-xs">
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {t.playTrack}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Practice Dojo & vExam Action Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-label="Practice and Exam Modes">
        <button
          type="button"
          onClick={() => {
            soundEngine.playButton();
            onOpenPractice();
          }}
          onMouseEnter={() => soundEngine.playHover()}
          className="switch-tile text-left bg-white text-[#0F0F14] border-4 border-[#0F0F14] rounded-[28px] p-5 flex items-center justify-between gap-4 shadow-[0_8px_0_#BFC0CC] cursor-pointer switch-focus"
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-[#FFE135] border-3 border-[#0F0F14] flex items-center justify-center shrink-0">
              <Target className="w-7 h-7 text-[#0F0F14]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl leading-tight">Practice Dojo</h2>
              <p className="text-xs sm:text-sm font-fredoka-body text-[#0F0F14]/75 mt-0.5">
                Quick drills &amp; freeform sandbox · {user.practiceSolved || 0} solved
              </p>
            </div>
          </div>
          <span className="btn-3d btn-3d-yellow rounded-xl px-3.5 py-2 text-xs shrink-0">
            Practice
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playButton();
            onOpenExam();
          }}
          onMouseEnter={() => soundEngine.playHover()}
          className="switch-tile text-left bg-[#181822] text-white border-4 border-[#FF5DB1] rounded-[28px] p-5 flex items-center justify-between gap-4 shadow-[0_8px_0_#09090D] cursor-pointer switch-focus"
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-[#FF5DB1] border-3 border-[#0F0F14] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-7 h-7 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl leading-tight">vExam Mode</h2>
              <p className="text-xs sm:text-sm font-fredoka-body text-white/75 mt-0.5">
                No-cheat coding test · {passedExams} passed
              </p>
            </div>
          </div>
          <span className="btn-3d btn-3d-pink rounded-xl px-3.5 py-2 text-xs shrink-0">
            Take Exam
          </span>
        </button>
      </section>

      {/* Quick Coding Path Strip */}
      <section className="bg-[#181822] border-4 border-[#0F0F14] rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[#0F0F14] border-2 border-[#0F0F14] flex items-center justify-center shrink-0">
            <Code2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm sm:text-base text-white">{PUZZLES.length.toLocaleString()} Quests · 500 HTML Minigames to King HTML Expert</div>
            <div className="text-xs text-white/70 font-fredoka-body">
              Python · JavaScript · Pygame · Tkinter · HTML — 5 Duolingo-style units per track
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-fredoka-body text-[#FFE135] tabular-nums">
          <span>Age Band: {user.age <= 7 ? '5–7 Starter' : user.age <= 10 ? '8–10 Builder' : '11–14 Creator'}</span>
        </div>
      </section>
    </div>
  );
}
