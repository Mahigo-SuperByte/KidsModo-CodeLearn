import { useCallback, useEffect, useState } from 'react';
import type {
  AppScreen,
  AudioMixerState,
  ExamResultRecord,
  LanguageCode,
  PuzzleDef,
  TrackId,
  UserProfile,
} from './types';
import { getLanguageMeta, getTranslations } from './i18n/translations';
import { calculateStars, computeNextStreak, evaluateUnlockedBadges } from './game/progression';
import { saveProgressToServer, signOutAccount } from './utils/api';
import {
  clearActiveAccountInIdb,
  listSavedAccountsFromIdb,
  loadAccountFromIdb,
  loadActiveAccountFromIdb,
  mergeUserProfiles,
  saveAccountToIdb,
} from './utils/idb';
import { soundEngine } from './audio/soundEngine';
import { CustomCursor } from './components/CustomCursor';
import { StartupScreen } from './components/StartupScreen';
import { JoyConShell } from './components/JoyConShell';
import { ConsoleHub } from './components/ConsoleHub';
import { CodeEditorStage, TrackSelectView } from './components/CodeEditorStage';
import { PracticeDojo } from './components/PracticeDojo';
import { VExamView } from './components/VExamView';
import { BadgesView } from './components/BadgesView';
import { ParentalControls } from './components/ParentalControls';
import { LanguageModal, SoundMixerModal } from './components/Modals';

const DEMO_STORAGE_KEY = 'km_demo_profile_v1';
const LAST_USERNAME_KEY = 'km_last_username';

function createDemoProfile(childName: string, age: number, avatarId: string, language: LanguageCode): UserProfile {
  const now = new Date().toISOString();
  return {
    id: 'demo-player',
    username: 'demo_player',
    childName: childName || 'Alex',
    age: Math.min(14, Math.max(5, age || 8)),
    avatarId: avatarId || 'bottts:MayaStar',
    createdAt: now,
    updatedAt: now,
    language,
    dailyLimitMinutes: 45,
    lockAudio: false,
    hasParentPin: true,
    xp: 0,
    completedPuzzles: {},
    attemptsByPuzzle: {},
    unlockedBadges: [],
    totalPlaySeconds: 60,
    streakDays: 0,
    lastActiveDate: '',
    practiceSolved: 0,
    examResults: [],
    isDemo: true,
  };
}

function loadDemoProfile(fallbackName: string, fallbackAge: number, fallbackAvatar: string, language: LanguageCode): UserProfile {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserProfile;
      if (parsed && parsed.isDemo && typeof parsed.xp === 'number') {
        return {
          ...parsed,
          childName: fallbackName || parsed.childName,
          age: fallbackAge || parsed.age,
          avatarId: fallbackAvatar || parsed.avatarId,
          language,
          streakDays: parsed.streakDays || 0,
          lastActiveDate: parsed.lastActiveDate || '',
          practiceSolved: parsed.practiceSolved || 0,
          examResults: Array.isArray(parsed.examResults) ? parsed.examResults : [],
        };
      }
    }
  } catch {
    // Ignore storage parse errors
  }
  return createDemoProfile(fallbackName, fallbackAge, fallbackAvatar, language);
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [screen, setScreen] = useState<AppScreen>('startup');
  const [selectedTrack, setSelectedTrack] = useState<TrackId>('python');
  const [selectedPuzzle, setSelectedPuzzle] = useState<PuzzleDef | null>(null);
  const [language, setLanguage] = useState<LanguageCode>(() => {
    try {
      const saved = window.localStorage.getItem('km_lang') as LanguageCode | null;
      if (saved && ['en', 'bn', 'hi', 'es', 'ja', 'ko', 'fr', 'it'].includes(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'en';
  });
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showMixerModal, setShowMixerModal] = useState(false);
  const [langAlertBanner, setLangAlertBanner] = useState<string | null>(null);
  const [mixer, setMixer] = useState<AudioMixerState>({ ...soundEngine.state });
  const [savedAccounts, setSavedAccounts] = useState<UserProfile[]>([]);

  const t = getTranslations(language);

  const refreshSavedAccounts = useCallback(async () => {
    const list = await listSavedAccountsFromIdb();
    setSavedAccounts(list);
  }, []);

  // Load saved accounts from IndexedDB on boot (auto-resume active Demo profile cleanly)
  useEffect(() => {
    let active = true;
    void (async () => {
      const [list, activeSaved] = await Promise.all([
        listSavedAccountsFromIdb(),
        loadActiveAccountFromIdb(),
      ]);
      if (!active) return;
      setSavedAccounts(list);

      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        const existingDemo =
          (activeSaved?.isDemo ? activeSaved : null) ||
          list.find((a) => a.isDemo) ||
          loadDemoProfile('Maya', 8, 'bottts:MayaStar', language);
        setUser(existingDemo);
        void saveAccountToIdb(existingDemo, true);
        setScreen('hub');
        return;
      }

      if (activeSaved?.isDemo) {
        setUser(activeSaved);
        if (activeSaved.language) setLanguage(activeSaved.language);
        setScreen('hub');
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync document state for clarity and testability
  useEffect(() => {
    document.body.dataset.state = screen === 'startup' ? 'title' : 'playing';
  }, [screen]);

  // Track play seconds gently while logged in and checkpoint to IndexedDB
  useEffect(() => {
    if (!user || screen === 'startup') return;
    const timer = window.setInterval(() => {
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, totalPlaySeconds: (prev.totalPlaySeconds || 0) + 15 };
        void saveAccountToIdb(next, true);
        return next;
      });
    }, 15000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(user), screen]);

  const persistUser = useCallback((nextUser: UserProfile) => {
    void saveAccountToIdb(nextUser, true);
    if (nextUser.isDemo) {
      try {
        window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(nextUser));
      } catch {
        // Ignore storage quota errors
      }
      return;
    }
    saveProgressToServer(nextUser).catch(() => {
      // Keep IndexedDB snapshot intact on transient offline moment
    });
  }, []);

  const handleAuthenticated = async (authenticatedUser: UserProfile) => {
    try {
      window.localStorage.setItem(LAST_USERNAME_KEY, authenticatedUser.username);
    } catch {
      // Ignore storage errors
    }
    const localSnapshot = await loadAccountFromIdb(authenticatedUser.id);
    const merged = mergeUserProfiles(authenticatedUser, localSnapshot);
    setUser(merged);
    persistUser(merged);
    void refreshSavedAccounts();
    const nextLang = (merged.language as LanguageCode) || language;
    setLanguage(nextLang);
    setScreen('hub');
  };

  const handleStartDemo = async (childName: string, age: number, avatarId: string, birthDate?: string) => {
    const existingIdbDemo = await loadAccountFromIdb('demo-player');
    const base = existingIdbDemo || loadDemoProfile(childName, age, avatarId, language);
    const demo: UserProfile = {
      ...base,
      childName: childName || base.childName,
      age: age || base.age,
      birthDate: birthDate || base.birthDate,
      avatarId: avatarId || base.avatarId,
      language,
      updatedAt: new Date().toISOString(),
    };
    setUser(demo);
    persistUser(demo);
    void refreshSavedAccounts();
    setScreen('hub');
  };

  const handleResumeSaved = (profile: UserProfile) => {
    setUser(profile);
    if (profile.language) setLanguage(profile.language);
    persistUser(profile);
    setScreen('hub');
  };

  const handleSelectLanguage = (code: LanguageCode) => {
    setLanguage(code);
    try {
      window.localStorage.setItem('km_lang', code);
    } catch {
      // Ignore storage errors
    }
    const meta = getLanguageMeta(code);
    soundEngine.playLanguageAlert(code);
    setLangAlertBanner(meta.alertGreeting);
    window.setTimeout(() => {
      setLangAlertBanner((cur) => (cur === meta.alertGreeting ? null : cur));
    }, 3200);

    if (user) {
      const nextUser: UserProfile = { ...user, language: code };
      setUser(nextUser);
      persistUser(nextUser);
    }
  };

  const handleUpdateMixer = (patch: Partial<AudioMixerState>) => {
    const next = soundEngine.updateMixer(patch);
    setMixer(next);
  };

  const handleToggleMusic = () => {
    handleUpdateMixer({ musicOn: !mixer.musicOn });
  };

  const handleSolvedPuzzle = (puzzle: PuzzleDef, usedHint: boolean, attempts: number): string[] => {
    if (!user) return [];
    const alreadySolved = Boolean(user.completedPuzzles[puzzle.id]);
    const stars = calculateStars(attempts, usedHint);
    const existing = user.completedPuzzles[puzzle.id];

    const completedPuzzles = {
      ...user.completedPuzzles,
      [puzzle.id]: {
        puzzleId: puzzle.id,
        track: puzzle.track,
        completedAt: existing?.completedAt || new Date().toISOString(),
        attempts: existing ? Math.max(existing.attempts, attempts) : attempts,
        usedHint: existing ? existing.usedHint && usedHint : usedHint,
        stars: existing ? Math.max(existing.stars, stars) : stars,
      },
    };

    const attemptsByPuzzle = {
      ...user.attemptsByPuzzle,
      [puzzle.id]: (user.attemptsByPuzzle[puzzle.id] || 0) + attempts,
    };

    const streak = computeNextStreak(user.lastActiveDate, user.streakDays || 0);
    const xpGain = alreadySolved ? 0 : puzzle.xpReward;
    const { badges, newlyUnlocked } = evaluateUnlockedBadges(completedPuzzles, user.unlockedBadges, {
      practiceSolved: user.practiceSolved || 0,
      examResults: user.examResults || [],
    });

    const nextUser: UserProfile = {
      ...user,
      xp: user.xp + xpGain,
      completedPuzzles,
      attemptsByPuzzle,
      unlockedBadges: badges,
      streakDays: streak.streakDays,
      lastActiveDate: streak.lastActiveDate,
      updatedAt: new Date().toISOString(),
    };

    setUser(nextUser);
    persistUser(nextUser);
    return newlyUnlocked;
  };

  const handlePracticeSolved = (xpReward: number): string[] => {
    if (!user) return [];
    const practiceSolved = (user.practiceSolved || 0) + 1;
    const streak = computeNextStreak(user.lastActiveDate, user.streakDays || 0);
    const { badges, newlyUnlocked } = evaluateUnlockedBadges(user.completedPuzzles, user.unlockedBadges, {
      practiceSolved,
      examResults: user.examResults || [],
    });

    const nextUser: UserProfile = {
      ...user,
      xp: user.xp + xpReward,
      practiceSolved,
      unlockedBadges: badges,
      streakDays: streak.streakDays,
      lastActiveDate: streak.lastActiveDate,
      updatedAt: new Date().toISOString(),
    };

    setUser(nextUser);
    persistUser(nextUser);
    return newlyUnlocked;
  };

  const handleExamCompleted = (result: ExamResultRecord): string[] => {
    if (!user) return [];
    const examResults = [result, ...(user.examResults || [])].slice(0, 100);
    const streak = computeNextStreak(user.lastActiveDate, user.streakDays || 0);
    const xpGain = result.passed ? (result.violations === 0 ? 120 : 75) : 15;
    const { badges, newlyUnlocked } = evaluateUnlockedBadges(user.completedPuzzles, user.unlockedBadges, {
      practiceSolved: user.practiceSolved || 0,
      examResults,
    });

    const nextUser: UserProfile = {
      ...user,
      xp: user.xp + xpGain,
      examResults,
      unlockedBadges: badges,
      streakDays: streak.streakDays,
      lastActiveDate: streak.lastActiveDate,
      updatedAt: new Date().toISOString(),
    };

    setUser(nextUser);
    persistUser(nextUser);
    return newlyUnlocked;
  };

  const handleSignOut = async () => {
    if (user && !user.isDemo) {
      await signOutAccount();
    }
    await clearActiveAccountInIdb();
    await refreshSavedAccounts();
    setUser(null);
    setSelectedPuzzle(null);
    setScreen('startup');
  };

  return (
    <>
      <CustomCursor />

      {/* Language Audio Alert Toast */}
      {langAlertBanner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] bg-[#FFE135] text-[#0F0F14] border-4 border-[#0F0F14] rounded-2xl px-5 py-2.5 text-sm sm:text-base font-bold shadow-[0_8px_0_#09090D] animate-km-pop max-w-[92vw] text-center no-print"
        >
          {langAlertBanner}
        </div>
      )}

      {!user || screen === 'startup' ? (
        <StartupScreen
          language={language}
          t={t}
          musicOn={mixer.musicOn}
          onToggleMusic={handleToggleMusic}
          onOpenLanguage={() => setShowLanguageModal(true)}
          onAuthenticated={(u) => void handleAuthenticated(u)}
          onStartDemo={(name, age, avatarId, birthDate) => void handleStartDemo(name, age, avatarId, birthDate)}
          savedAccounts={savedAccounts}
          onResumeSaved={handleResumeSaved}
        />
      ) : (
        <JoyConShell
          user={user}
          screen={screen}
          t={t}
          musicOn={mixer.musicOn}
          onNavigate={(next) => {
            setScreen(next);
            if (next !== 'editor') setSelectedPuzzle(null);
          }}
          onOpenLanguage={() => setShowLanguageModal(true)}
          onOpenMixer={() => setShowMixerModal(true)}
        >
          {screen === 'hub' && (
            <ConsoleHub
              user={user}
              t={t}
              onSelectTrack={(track) => {
                setSelectedTrack(track);
                setScreen('track');
              }}
              onOpenBadges={() => setScreen('badges')}
              onOpenPractice={() => setScreen('practice')}
              onOpenExam={() => setScreen('exam')}
            />
          )}

          {screen === 'track' && (
            <TrackSelectView
              track={selectedTrack}
              user={user}
              t={t}
              onBack={() => setScreen('hub')}
              onPickPuzzle={(puzzle) => {
                setSelectedPuzzle(puzzle);
                setScreen('editor');
              }}
            />
          )}

          {screen === 'editor' && selectedPuzzle && (
            <CodeEditorStage
              puzzle={selectedPuzzle}
              user={user}
              t={t}
              onBack={() => setScreen('track')}
              onSolved={handleSolvedPuzzle}
              onNextPuzzle={(next) => {
                if (next) {
                  setSelectedPuzzle(next);
                } else {
                  setSelectedPuzzle(null);
                  setScreen('hub');
                }
              }}
            />
          )}

          {screen === 'practice' && (
            <PracticeDojo
              user={user}
              t={t}
              onBack={() => setScreen('hub')}
              onPracticeSolved={handlePracticeSolved}
            />
          )}

          {screen === 'exam' && (
            <VExamView
              user={user}
              t={t}
              onBack={() => setScreen('hub')}
              onExamCompleted={handleExamCompleted}
            />
          )}

          {screen === 'badges' && <BadgesView user={user} t={t} />}

          {screen === 'parental' && (
            <ParentalControls
              user={user}
              t={t}
              onUserUpdated={(updated) => {
                setUser(updated);
                persistUser(updated);
              }}
              onSignOut={handleSignOut}
            />
          )}
        </JoyConShell>
      )}

      {showLanguageModal && (
        <LanguageModal
          current={language}
          t={t}
          onSelect={handleSelectLanguage}
          onClose={() => setShowLanguageModal(false)}
        />
      )}

      {showMixerModal && (
        <SoundMixerModal
          mixer={mixer}
          t={t}
          onChange={handleUpdateMixer}
          onClose={() => setShowMixerModal(false)}
        />
      )}
    </>
  );
}
