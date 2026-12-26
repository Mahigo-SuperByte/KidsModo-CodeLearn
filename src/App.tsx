import { useCallback, useEffect, useState } from 'react';
import type { AppScreen, AudioMixerState, LanguageCode, PuzzleDef, TrackId, UserProfile } from './types';
import { getLanguageMeta, getTranslations } from './i18n/translations';
import { calculateStars, evaluateUnlockedBadges } from './game/progression';
import { saveProgressToServer, signOutAccount } from './utils/api';
import { soundEngine } from './audio/soundEngine';
import { CustomCursor } from './components/CustomCursor';
import { StartupScreen } from './components/StartupScreen';
import { JoyConShell } from './components/JoyConShell';
import { ConsoleHub } from './components/ConsoleHub';
import { CodeEditorStage, TrackSelectView } from './components/CodeEditorStage';
import { BadgesView } from './components/BadgesView';
import { ParentalControls } from './components/ParentalControls';
import { LanguageModal, SoundMixerModal } from './components/Modals';

function createDemoProfile(childName: string, age: number, avatarId: string, language: LanguageCode): UserProfile {
  const now = new Date().toISOString();
  return {
    id: 'demo-player',
    username: 'demo_player',
    childName: childName || 'Alex',
    age: Math.min(14, Math.max(5, age || 8)),
    avatarId: avatarId || 'cat',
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
    isDemo: true,
  };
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

  const t = getTranslations(language);

  // Sync document state for clarity and testability
  useEffect(() => {
    document.body.dataset.state = screen === 'startup' ? 'title' : 'playing';
  }, [screen]);

  // Support ?autostart=1 to launch directly into Demo Console Hub
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !user) {
      const demo = createDemoProfile('Maya', 8, 'bottts:MayaStar', language);
      setUser(demo);
      setScreen('hub');
    }
  }, [language, user]);

  // Track play seconds gently while logged in
  useEffect(() => {
    if (!user || screen === 'startup') return;
    const timer = window.setInterval(() => {
      setUser((prev) => {
        if (!prev) return prev;
        return { ...prev, totalPlaySeconds: (prev.totalPlaySeconds || 0) + 15 };
      });
    }, 15000);
    return () => window.clearInterval(timer);
  }, [user !== null, screen]);

  const persistIfServerUser = useCallback((nextUser: UserProfile) => {
    if (!nextUser.isDemo) {
      saveProgressToServer(nextUser).catch(() => {
        // Keep optimistic UI state on transient offline moment
      });
    }
  }, []);

  const handleAuthenticated = (authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    const nextLang = (authenticatedUser.language as LanguageCode) || language;
    setLanguage(nextLang);
    setScreen('hub');
  };

  const handleStartDemo = (childName: string, age: number, avatarId: string) => {
    const demo = createDemoProfile(childName, age, avatarId, language);
    setUser(demo);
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
      persistIfServerUser(nextUser);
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

    const xpGain = alreadySolved ? 0 : puzzle.xpReward;
    const { badges, newlyUnlocked } = evaluateUnlockedBadges(completedPuzzles, user.unlockedBadges);

    const nextUser: UserProfile = {
      ...user,
      xp: user.xp + xpGain,
      completedPuzzles,
      attemptsByPuzzle,
      unlockedBadges: badges,
      updatedAt: new Date().toISOString(),
    };

    setUser(nextUser);
    persistIfServerUser(nextUser);
    return newlyUnlocked;
  };

  const handleSignOut = async () => {
    if (user && !user.isDemo) {
      await signOutAccount();
    }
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
          onAuthenticated={handleAuthenticated}
          onStartDemo={handleStartDemo}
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

          {screen === 'badges' && <BadgesView user={user} t={t} />}

          {screen === 'parental' && (
            <ParentalControls
              user={user}
              t={t}
              onUserUpdated={(updated) => setUser(updated)}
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
