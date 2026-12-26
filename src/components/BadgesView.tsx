import { Lock, Star, Trophy } from 'lucide-react';
import type { UserProfile } from '../types';
import { BADGES, PUZZLES } from '../game/puzzles';
import { getLevelInfo } from '../game/progression';
import type { TranslationDict } from '../i18n/translations';
import { BadgeLucideIcon } from './AvatarIcon';

interface BadgesViewProps {
  user: UserProfile;
  t: TranslationDict;
}

export function BadgesView({ user, t }: BadgesViewProps) {
  const levelInfo = getLevelInfo(user.xp);
  const solvedCount = Object.keys(user.completedPuzzles).length;
  const totalStars = Object.values(user.completedPuzzles).reduce((acc, p) => acc + p.stars, 0);

  return (
    <div className="space-y-6 animate-km-slide">
      {/* Level & Trophy Summary */}
      <section className="bg-[#181822] border-4 border-[#0F0F14] rounded-[28px] p-6 shadow-[0_8px_0_#09090D] grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#FFE135] text-[#0F0F14] border-4 border-[#0F0F14] flex flex-col items-center justify-center leading-none shadow-[0_5px_0_#C29F00]">
            <span className="text-[11px] font-fredoka-body">LVL</span>
            <span className="text-3xl tabular-nums">{levelInfo.level}</span>
          </div>
          <div>
            <h1 className="text-2xl text-white">{levelInfo.title}</h1>
            <p className="text-sm text-[#FF5DB1] font-fredoka-body tabular-nums">
              {levelInfo.currentXp} / {levelInfo.nextLevelXp} XP
            </p>
          </div>
        </div>

        <div className="flex items-center justify-around bg-[#0F0F14] border-3 border-white/10 rounded-2xl py-3 px-4">
          <div className="text-center">
            <div className="text-2xl text-[#FFE135] tabular-nums">{user.unlockedBadges.length}/{BADGES.length}</div>
            <div className="text-xs text-white/70 font-fredoka-body">{t.badges}</div>
          </div>
          <div className="text-center">
            <div className="text-2xl text-[#FF5DB1] tabular-nums">{solvedCount}/{PUZZLES.length}</div>
            <div className="text-xs text-white/70 font-fredoka-body">{t.completed}</div>
          </div>
          <div className="text-center">
            <div className="text-2xl text-white inline-flex items-center gap-1 tabular-nums">
              <Star className="w-5 h-5 fill-[#FFE135] text-[#FFE135]" />
              {totalStars}
            </div>
            <div className="text-xs text-white/70 font-fredoka-body">Stars</div>
          </div>
        </div>

        <div>
          <div className="text-xs text-white/75 mb-1.5 font-fredoka-body">Next Level Progress ({levelInfo.progressPercent}%)</div>
          <div className="h-4 w-full rounded-full bg-[#0F0F14] overflow-hidden border-2 border-white/15">
            <div
              className="h-full bg-[#FF5DB1] transition-all duration-500"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Badge Grid */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-6 h-6 text-[#FFE135]" />
          <h2 className="text-2xl text-white">{t.badges}</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BADGES.map((badge, i) => {
            const unlocked = user.unlockedBadges.includes(badge.id);
            const cardColor = !unlocked
              ? 'bg-[#181822] text-white/55 border-[#0F0F14]'
              : badge.accent === 'yellow'
              ? 'bg-[#FFE135] text-[#0F0F14] border-[#0F0F14] shadow-[0_7px_0_#B59400]'
              : badge.accent === 'pink'
              ? 'bg-[#FF5DB1] text-white border-[#0F0F14] shadow-[0_7px_0_#A61E67]'
              : 'bg-white text-[#0F0F14] border-[#0F0F14] shadow-[0_7px_0_#BFC0CC]';

            return (
              <div
                key={badge.id}
                className={`rounded-3xl border-4 p-4 flex items-start gap-3 animate-km-pop ${cardColor}`}
                style={{ animationDelay: `${i * 35}ms` }}
              >
                <div
                  className={`w-12 h-12 rounded-2xl border-3 border-[#0F0F14] flex items-center justify-center shrink-0 ${
                    unlocked ? 'bg-[#0F0F14] text-[#FFE135]' : 'bg-[#0F0F14]/70 text-white/35'
                  }`}
                >
                  {unlocked ? (
                    <BadgeLucideIcon name={badge.icon} className="w-6 h-6" />
                  ) : (
                    <Lock className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-base font-bold leading-tight">{badge.title}</div>
                  <div className={`text-xs font-fredoka-body mt-1 ${unlocked ? 'opacity-90' : 'opacity-65'}`}>
                    {badge.description}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
