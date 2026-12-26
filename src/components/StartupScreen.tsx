import { useState, type FormEvent } from 'react';
import { Calendar, Dices, Globe, Play, Sparkles, UserCheck, UserPlus, Volume2 } from 'lucide-react';
import type { LanguageCode, UserProfile } from '../types';
import type { TranslationDict } from '../i18n/translations';
import { TOTAL_PUZZLES } from '../game/puzzles';
import { calculateAgeFromBirthDate } from '../game/progression';
import { signInAccount, signUpAccount } from '../utils/api';
import {
  AvatarIcon,
  DICEBEAR_STYLES,
  formatAvatarId,
  getRandomSeed,
  type DiceBearStyleId,
} from './AvatarIcon';
import { soundEngine } from '../audio/soundEngine';

interface StartupScreenProps {
  language: LanguageCode;
  t: TranslationDict;
  musicOn: boolean;
  onToggleMusic: () => void;
  onOpenLanguage: () => void;
  onAuthenticated: (user: UserProfile) => void;
  onStartDemo: (childName: string, age: number, avatarId: string, birthDate?: string) => void;
  savedAccounts?: UserProfile[];
  onResumeSaved?: (profile: UserProfile) => void;
}

const AGES = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export function StartupScreen({
  language,
  t,
  musicOn,
  onToggleMusic,
  onOpenLanguage,
  onAuthenticated,
  onStartDemo,
  savedAccounts = [],
  onResumeSaved,
}: StartupScreenProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [childName, setChildName] = useState('');
  const [age, setAge] = useState(8);
  const [birthDate, setBirthDate] = useState('');
  const [avatarStyle, setAvatarStyle] = useState<DiceBearStyleId>('bottts');
  const [avatarSeed, setAvatarSeed] = useState('MayaStar');
  const [username, setUsername] = useState(() => {
    try {
      return window.localStorage.getItem('km_last_username') || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [parentPin, setParentPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const effectiveAvatarId = formatAvatarId(avatarStyle, avatarSeed || childName || 'KidsModo');
  const birthDateEval = birthDate.trim() ? calculateAgeFromBirthDate(birthDate) : null;

  const resolveSetupAge = (): { ok: boolean; resolvedAge: number; resolvedBirthDate?: string; error?: string } => {
    const trimmedDob = birthDate.trim();
    if (trimmedDob) {
      const check = calculateAgeFromBirthDate(trimmedDob);
      if (!check.valid || check.age === undefined) {
        return { ok: false, resolvedAge: age, error: check.error || "Please enter a valid birth date (ages 5–14) or clear it to pick age." };
      }
      return { ok: true, resolvedAge: check.age, resolvedBirthDate: trimmedDob };
    }
    return { ok: true, resolvedAge: age, resolvedBirthDate: undefined };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    soundEngine.playButton();

    if (mode === 'signup') {
      if (!childName.trim()) {
        soundEngine.playOops();
        setError("Please enter the child's name.");
        return;
      }
      const ageRes = resolveSetupAge();
      if (!ageRes.ok) {
        soundEngine.playOops();
        setError(ageRes.error || "Please select your child's age or enter a valid birth date.");
        return;
      }
      if (username.trim().length < 3) {
        soundEngine.playOops();
        setError('Username or email must be at least 3 characters.');
        return;
      }
      if (password.length < 6) {
        soundEngine.playOops();
        setError('Password must be at least 6 characters.');
        return;
      }
      if (!/^\d{4}$/.test(parentPin.trim())) {
        soundEngine.playOops();
        setError('Parent PIN must be exactly 4 digits (for Parental Controls).');
        return;
      }

      setLoading(true);
      try {
        const res = await signUpAccount({
          username: username.trim(),
          password,
          childName: childName.trim(),
          age: ageRes.resolvedAge,
          birthDate: ageRes.resolvedBirthDate,
          parentPin: parentPin.trim(),
          avatarId: effectiveAvatarId,
          language,
        });
        soundEngine.playSuccess();
        onAuthenticated(res.user);
      } catch (err) {
        soundEngine.playOops();
        setError(err instanceof Error ? err.message : 'Could not create account.');
      } finally {
        setLoading(false);
      }
    } else {
      if (!username.trim() || !password) {
        soundEngine.playOops();
        setError('Please enter your username and password.');
        return;
      }

      setLoading(true);
      try {
        const res = await signInAccount({ username: username.trim(), password });
        soundEngine.playSuccess();
        onAuthenticated(res.user);
      } catch (err) {
        soundEngine.playOops();
        setError(err instanceof Error ? err.message : 'Could not sign in.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleQuickDemo = () => {
    setError(null);
    if (mode === 'signup' && birthDate.trim()) {
      const ageRes = resolveSetupAge();
      if (!ageRes.ok) {
        soundEngine.playOops();
        setError(ageRes.error || 'Please enter a valid birth date (ages 5–14) or clear it to select age.');
        return;
      }
      soundEngine.playSuccess();
      onStartDemo(childName.trim() || 'Alex', ageRes.resolvedAge, effectiveAvatarId, ageRes.resolvedBirthDate);
      return;
    }
    soundEngine.playSuccess();
    onStartDemo(childName.trim() || 'Alex', age, effectiveAvatarId);
  };

  return (
    <div className="min-h-screen w-full bg-switch-dots flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Quick Top-Right Utilities */}
      <div className="fixed top-4 right-4 sm:right-6 flex items-center gap-2 z-20">
        <button
          type="button"
          onClick={() => {
            soundEngine.playButton();
            onToggleMusic();
          }}
          className={`btn-3d rounded-xl px-3 py-2 text-xs ${musicOn ? 'btn-3d-yellow' : 'btn-3d-dark'}`}
          aria-label="Toggle Music"
        >
          <Volume2 className="w-4 h-4" />
          <span className="hidden sm:inline">{t.music}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playDialogOpen();
            onOpenLanguage();
          }}
          className="btn-3d btn-3d-dark rounded-xl px-3 py-2 text-xs"
          aria-label="Change Language"
        >
          <Globe className="w-4 h-4 text-[#FF5DB1]" />
          <span className="uppercase">{language}</span>
        </button>
      </div>

      {/* Main Split Startup Showcase */}
      <div className="w-full max-w-[1120px] grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center z-10">
        {/* Left: Brand Showcase & Logo */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left animate-km-pop">
          <div className="animate-km-float mb-4">
            <img
              src="/assets/aistudio/KidsModo-removebg-preview__1__657b15d0.png"
              alt="KidsModo Logo"
              className="h-24 sm:h-32 w-auto object-contain drop-shadow-[0_10px_0_rgba(0,0,0,0.65)]"
              referrerPolicy="no-referrer"
            />
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[56px] leading-[1.06] text-white tracking-tight">
            Code<span className="text-[#FFE135]">Learn</span>
          </h1>
          <p className="mt-3 text-lg sm:text-xl text-white/90 font-fredoka-body max-w-md">
            {t.appSubtitle} Python, JavaScript, Pygame, Tkinter &amp; HTML built like a playful console.
          </p>

          {/* Track preview tiles */}
          <div className="mt-6 grid grid-cols-3 sm:grid-cols-5 gap-2.5 w-full max-w-lg">
            {[
              { name: 'Python', bg: 'bg-[#FFE135] text-[#0F0F14]' },
              { name: 'JS', bg: 'bg-[#FF5DB1] text-white' },
              { name: 'Pygame', bg: 'bg-white text-[#0F0F14]' },
              { name: 'Tkinter', bg: 'bg-[#FFE135] text-[#0F0F14]' },
              { name: 'HTML', bg: 'bg-[#FF5DB1] text-white' },
            ].map((item) => (
              <div
                key={item.name}
                className={`${item.bg} border-3 border-[#0F0F14] rounded-2xl py-2.5 px-2 text-center text-sm shadow-[0_4px_0_#0A0A0E]`}
              >
                {item.name}
              </div>
            ))}
          </div>

          {/* Quick Demo Button for Instant Play */}
          <button
            type="button"
            data-start="true"
            onClick={handleQuickDemo}
            className="btn-3d btn-3d-white rounded-2xl px-6 py-3 mt-7 text-base"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{t.tryDemo}</span>
          </button>
        </div>

        {/* Right: Sign Up / Sign In Card */}
        <div className="lg:col-span-6 animate-km-pop space-y-4" style={{ animationDelay: '70ms' }}>
          {savedAccounts.length > 0 && onResumeSaved && (
            <div className="bg-[#181822] border-4 border-[#FFE135] rounded-[24px] p-4 shadow-[0_8px_0_#08080C] space-y-2.5">
              <div className="text-xs font-bold text-[#FFE135]">Saved on This Device</div>
              <div className="space-y-2">
                {savedAccounts.slice(0, 2).map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center justify-between gap-3 bg-[#0F0F14] border-2 border-white/10 rounded-2xl px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarIcon id={acc.avatarId} size={38} />
                      <div className="min-w-0 leading-tight">
                        <div className="text-sm font-bold text-white truncate">{acc.childName}</div>
                        <div className="text-[11px] font-fredoka-body text-white/65 tabular-nums truncate">
                          {acc.xp} XP · {Object.keys(acc.completedPuzzles || {}).length}/{TOTAL_PUZZLES} · {acc.isDemo ? 'Demo' : `@${acc.username}`}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playSuccess();
                        if (acc.isDemo) {
                          onResumeSaved(acc);
                        } else {
                          setMode('signin');
                          setUsername(acc.username);
                          setError(null);
                        }
                      }}
                      className="btn-3d btn-3d-yellow rounded-xl px-3 py-1.5 text-xs shrink-0"
                    >
                      {acc.isDemo ? 'Resume' : 'Sign In'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-[28px] p-5 sm:p-7 shadow-[0_12px_0_#08080C]">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-2.5 p-1.5 bg-[#0F0F14] rounded-2xl mb-5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playButton();
                  setError(null);
                  setMode('signup');
                }}
                className={`btn-3d rounded-xl py-2.5 text-sm ${
                  mode === 'signup' ? 'btn-3d-yellow' : 'bg-transparent text-white/75 hover:text-white border-0 shadow-none'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>{t.signUp}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playButton();
                  setError(null);
                  setMode('signin');
                }}
                className={`btn-3d rounded-xl py-2.5 text-sm ${
                  mode === 'signin' ? 'btn-3d-pink' : 'bg-transparent text-white/75 hover:text-white border-0 shadow-none'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>{t.signIn}</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  {/* Child Name */}
                  <div>
                    <label htmlFor="km-child-name" className="block text-xs text-[#FFE135] mb-1.5">
                      {t.childName}
                    </label>
                    <input
                      id="km-child-name"
                      type="text"
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      placeholder="e.g. Maya"
                      maxLength={32}
                      className="w-full rounded-xl bg-[#0F0F14] border-2 border-white/20 focus:border-[#FFE135] outline-none px-3.5 py-2.5 text-white font-fredoka-body text-base"
                    />
                  </div>

                  {/* Child Birth Date & Auto-Calculated Age */}
                  <div className="bg-[#0F0F14] border-2 border-white/15 rounded-2xl p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-[#FFE135] flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#FF5DB1]" />
                        <span>Child&apos;s Birth Date or {t.age}</span>
                      </span>
                      {birthDate.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playButton();
                            setError(null);
                            setBirthDate('');
                          }}
                          className="text-[11px] font-bold text-[#FF5DB1] hover:underline cursor-pointer"
                        >
                          Clear Date
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                      <div className="sm:col-span-7">
                        <label htmlFor="km-birthdate" className="block text-[11px] text-white/70 mb-1">
                          Birth Date (auto-calculates age)
                        </label>
                        <input
                          id="km-birthdate"
                          aria-label="Child's Birth Date"
                          type="date"
                          value={birthDate}
                          onChange={(e) => {
                            setError(null);
                            const nextVal = e.target.value;
                            setBirthDate(nextVal);
                            if (nextVal.trim()) {
                              const check = calculateAgeFromBirthDate(nextVal);
                              if (check.valid && check.age !== undefined) {
                                setAge(check.age);
                              }
                            }
                          }}
                          className="w-full rounded-xl bg-[#181822] border-2 border-white/20 focus:border-[#FF5DB1] outline-none px-3 py-2 text-white font-fredoka-body text-sm [color-scheme:dark]"
                        />
                      </div>

                      <div className="sm:col-span-5">
                        <label htmlFor="km-age" className="flex items-center justify-between gap-1 text-[11px] text-white/70 mb-1">
                          <span>{t.age}</span>
                          {birthDateEval?.valid && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFE135] text-[#0F0F14]">
                              Auto
                            </span>
                          )}
                        </label>
                        <select
                          id="km-age"
                          aria-label={t.age}
                          value={age}
                          onChange={(e) => {
                            soundEngine.playHover();
                            setError(null);
                            setBirthDate('');
                            setAge(Number(e.target.value));
                          }}
                          className={`w-full rounded-xl bg-[#181822] border-2 outline-none px-3 py-2 text-white font-fredoka-body text-sm ${
                            birthDateEval?.valid ? 'border-[#FFE135]' : 'border-white/20 focus:border-[#FFE135]'
                          }`}
                        >
                          {AGES.map((a) => (
                            <option key={a} value={a}>
                              {a} {t.yearsOld}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {birthDateEval && !birthDateEval.valid && (
                      <div className="text-xs font-bold px-3 py-1.5 rounded-xl bg-[#FF5DB1]/20 text-[#FF5DB1] border border-[#FF5DB1] tabular-nums">
                        {birthDateEval.age !== undefined
                          ? `Calculated: ${birthDateEval.age} ${t.yearsOld} — KidsModo supports ages 5–14`
                          : birthDateEval.error || 'Please enter a valid calendar birth date.'}
                      </div>
                    )}
                  </div>

                  {/* DiceBear Avatar Seed Picker */}
                  <div className="bg-[#0F0F14] border-2 border-white/15 rounded-2xl p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="km-avatar-seed" className="text-xs text-[#FF5DB1]">
                        {t.pickAvatar} (DiceBear Seed)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playButton();
                          setAvatarSeed(getRandomSeed());
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-[#FFE135] hover:underline cursor-pointer"
                      >
                        <Dices className="w-3.5 h-3.5" />
                        <span>Random</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="shrink-0">
                        <AvatarIcon id={effectiveAvatarId} size={58} />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <input
                          id="km-avatar-seed"
                          type="text"
                          value={avatarSeed}
                          onChange={(e) => setAvatarSeed(e.target.value.slice(0, 40))}
                          placeholder="Type any word or name..."
                          className="w-full rounded-xl bg-[#181822] border-2 border-white/20 focus:border-[#FFE135] outline-none px-3 py-1.5 text-white font-fredoka-body text-sm"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {DICEBEAR_STYLES.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => {
                                soundEngine.playButton();
                                setAvatarStyle(st.id);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] border-2 transition-transform active:scale-95 cursor-pointer ${
                                avatarStyle === st.id
                                  ? 'bg-[#FFE135] text-[#0F0F14] border-[#0F0F14]'
                                  : 'bg-[#181822] text-white/75 border-white/15 hover:text-white'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="km-username" className="block text-xs text-white/85 mb-1.5">
                  {t.username}
                </label>
                <input
                  id="km-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="maya_coder"
                  className="w-full rounded-xl bg-[#0F0F14] border-2 border-white/20 focus:border-[#FF5DB1] outline-none px-3.5 py-2.5 text-white font-fredoka-body text-base"
                />
              </div>

              <div className={`grid grid-cols-1 ${mode === 'signup' ? 'sm:grid-cols-2' : ''} gap-3`}>
                <div>
                  <label htmlFor="km-password" className="block text-xs text-white/85 mb-1.5">
                    {t.password}
                  </label>
                  <input
                    id="km-password"
                    type="password"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full rounded-xl bg-[#0F0F14] border-2 border-white/20 focus:border-[#FF5DB1] outline-none px-3.5 py-2.5 text-white font-fredoka-body text-base"
                  />
                </div>

                {mode === 'signup' && (
                  <div>
                    <label htmlFor="km-pin" className="block text-xs text-[#FF5DB1] mb-1.5">
                      {t.parentPin}
                    </label>
                    <input
                      id="km-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={parentPin}
                      onChange={(e) => setParentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="1234"
                      className="w-full rounded-xl bg-[#0F0F14] border-2 border-white/20 focus:border-[#FFE135] outline-none px-3.5 py-2.5 text-white font-fredoka-body text-base tracking-[0.25em]"
                    />
                  </div>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#FF5DB1]/20 border-2 border-[#FF5DB1] px-3.5 py-2.5 text-sm text-white font-fredoka-body"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`btn-3d w-full rounded-2xl py-3.5 text-lg mt-2 ${
                  mode === 'signup' ? 'btn-3d-yellow' : 'btn-3d-pink'
                }`}
              >
                <Sparkles className="w-5 h-5" />
                <span>{loading ? 'Loading...' : mode === 'signup' ? t.startPlaying : t.signIn}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
