import { useMemo, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  Lightbulb,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import type { EvaluationResult, PuzzleDef, TrackId, UserProfile } from '../types';
import { getAgeBand, getPuzzlesByTrack, TRACKS } from '../game/puzzles';
import { evaluatePuzzleCode, previewSandboxCode } from '../game/evaluator';
import type { TranslationDict } from '../i18n/translations';
import { LivePreviewStage } from './LivePreviewStage';
import { soundEngine } from '../audio/soundEngine';

loader.config({ monaco });

function ensureTheme(monacoInstance: typeof monaco) {
  monacoInstance.editor.defineTheme('kidsmodo-switch', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: 'FFE135', fontStyle: 'bold' },
      { token: 'tag', foreground: 'FF5DB1', fontStyle: 'bold' },
      { token: 'attribute.name', foreground: 'FFE135' },
      { token: 'attribute.value', foreground: 'FFFFFF' },
      { token: 'delimiter.html', foreground: 'FFE135' },
      { token: 'string', foreground: 'FF5DB1' },
      { token: 'number', foreground: 'FFE135' },
      { token: 'comment', foreground: '7E809B', fontStyle: 'italic' },
      { token: 'identifier', foreground: 'FFFFFF' },
    ],
    colors: {
      'editor.background': '#0F0F14',
      'editor.foreground': '#FFFFFF',
      'editor.lineHighlightBackground': '#1C1C28',
      'editorLineNumber.foreground': '#FFE13599',
      'editorLineNumber.activeForeground': '#FFE135',
      'editorCursor.foreground': '#FF5DB1',
      'editor.selectionBackground': '#FF5DB144',
    },
  });
}

const SANDBOX_STARTERS: Record<TrackId, string> = {
  python: `# Freeform Python Sandbox!\nhero = "Robo-Cat"\nprint("Hello " + hero)\nprint("I love coding!")`,
  javascript: `// Freeform JavaScript Sandbox!\nlet score = 25;\nconsole.log("KidsModo Ready!");\nconsole.log(score);`,
  pygame: `# Freeform Pygame Stage!\nscreen.fill("pink")\nsize = 44\nspeed_x = 4\nspeed_y = 3\nscore = 99\nshape = "star"\npygame.draw.circle(screen, "yellow", (160, 110), size)`,
  tkinter: `# Freeform Tkinter Window!\nimport tkinter as tk\nroot = tk.Tk()\nroot.title("My Cool App")\ntk.Label(root, text="Hello Coder!", fg="black").pack()\ntk.Entry(root).pack()\ntk.Button(root, text="Boost!", bg="pink", fg="white").pack()`,
  html: `<!-- Freeform HTML Web Page! -->\n<div style="background-color: yellow;">\n  <h1>Hello HTML World!</h1>\n  <p>Edit tags to build your own web page!</p>\n  <ul>\n    <li>Headings &amp; Text</li>\n    <li>Lists &amp; Cards</li>\n  </ul>\n  <button>Click Me!</button>\n</div>`,
};

function pickRandomPuzzle(track: TrackId, excludeId?: string): PuzzleDef {
  const pool = getPuzzlesByTrack(track).filter((p) => p.order <= 75);
  const candidates = excludeId ? pool.filter((p) => p.id !== excludeId) : pool;
  const source = candidates.length > 0 ? candidates : pool;
  return source[Math.floor(Math.random() * source.length)];
}

interface PracticeDojoProps {
  user: UserProfile;
  t: TranslationDict;
  onBack: () => void;
  onPracticeSolved: (xpReward: number) => string[];
}

export function PracticeDojo({ user, t, onBack, onPracticeSolved }: PracticeDojoProps) {
  const [mode, setMode] = useState<'drill' | 'sandbox'>('drill');
  const [track, setTrack] = useState<TrackId>('python');
  const [drillPuzzle, setDrillPuzzle] = useState<PuzzleDef>(() => pickRandomPuzzle('python'));
  const [code, setCode] = useState<string>(() => drillPuzzle.starterCode);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>({
    passed: false,
    logs: ['Ready! Practice as much as you want!'],
  });
  const [showHint, setShowHint] = useState(false);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [solvedCurrent, setSolvedCurrent] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const ageBand = getAgeBand(user.age);
  const editorLanguage = useMemo(() => (track === 'javascript' ? 'javascript' : track === 'html' ? 'html' : 'python'), [track]);

  const switchMode = (nextMode: 'drill' | 'sandbox') => {
    soundEngine.playButton();
    setMode(nextMode);
    setBanner(null);
    setShowHint(false);
    setSolvedCurrent(false);
    if (nextMode === 'sandbox') {
      setCode(SANDBOX_STARTERS[track]);
      setEvaluation(previewSandboxCode(track, SANDBOX_STARTERS[track]));
    } else {
      const next = pickRandomPuzzle(track);
      setDrillPuzzle(next);
      setCode(next.starterCode);
      setEvaluation({ passed: false, logs: ['Edit the drill code and tap Run Practice!'] });
    }
  };

  const switchTrack = (nextTrack: TrackId) => {
    soundEngine.playButton();
    setTrack(nextTrack);
    setBanner(null);
    setShowHint(false);
    setSolvedCurrent(false);
    if (mode === 'sandbox') {
      setCode(SANDBOX_STARTERS[nextTrack]);
      setEvaluation(previewSandboxCode(nextTrack, SANDBOX_STARTERS[nextTrack]));
    } else {
      const next = pickRandomPuzzle(nextTrack);
      setDrillPuzzle(next);
      setCode(next.starterCode);
      setEvaluation({ passed: false, logs: ['New drill loaded! Give it a try.'] });
    }
  };

  const handleNextDrill = () => {
    soundEngine.playButton();
    const next = pickRandomPuzzle(track, drillPuzzle.id);
    setDrillPuzzle(next);
    setCode(next.starterCode);
    setShowHint(false);
    setSolvedCurrent(false);
    setBanner(null);
    setEvaluation({ passed: false, logs: ['New random drill ready!'] });
  };

  const handleRun = () => {
    if (mode === 'sandbox') {
      const result = previewSandboxCode(track, code);
      setEvaluation(result);
      soundEngine.playSuccess();
      setBanner('Sandbox updated! Experiment freely.');
      return;
    }

    const result = evaluatePuzzleCode(drillPuzzle.id, code);
    setEvaluation(result);

    if (result.passed) {
      soundEngine.playSuccess();
      if (!solvedCurrent) {
        setSolvedCurrent(true);
        setSessionStreak((s) => s + 1);
        const newlyUnlocked = onPracticeSolved(25);
        if (newlyUnlocked.length > 0) {
          soundEngine.playBadgeUnlock();
          setBanner(
            `Awesome! +25 XP · Badge Unlocked: ${newlyUnlocked
              .map((b) => b.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()))
              .join(', ')}`
          );
        } else {
          setBanner('Nailed it! +25 Practice XP earned.');
        }
      } else {
        setBanner('Still passing! Tap Next Drill for a fresh challenge.');
      }
    } else {
      soundEngine.playOops();
      setBanner(null);
    }
  };

  return (
    <div className="space-y-4 animate-km-slide" data-testid="practice-dojo">
      {/* Header */}
      <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-3xl p-4 sm:p-5 shadow-[0_6px_0_#09090D] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playButton();
              onBack();
            }}
            className="btn-3d btn-3d-dark rounded-xl px-3.5 py-2 text-xs shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.back}</span>
          </button>
          <div>
            <div className="flex items-center gap-2 text-[#FFE135] text-xs font-fredoka-body">
              <Target className="w-4 h-4 text-[#FF5DB1]" />
              <span>Practice Dojo · Total Solved: {user.practiceSolved || 0}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl text-white">Practice Minigame</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 bg-[#0F0F14] border-2 border-[#FFE135]/50 rounded-xl px-3 py-1.5 text-xs text-[#FFE135] tabular-nums">
            <Flame className="w-4 h-4 fill-[#FF5DB1] text-[#FF5DB1]" />
            <span>Streak: {sessionStreak}</span>
          </div>

          <div className="inline-flex bg-[#0F0F14] p-1 rounded-xl border-2 border-white/10">
            <button
              type="button"
              onClick={() => switchMode('drill')}
              className={`btn-3d rounded-lg px-3 py-1.5 text-xs ${
                mode === 'drill' ? 'btn-3d-yellow' : 'bg-transparent text-white/75 border-0 shadow-none'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Quick Drill</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('sandbox')}
              className={`btn-3d rounded-lg px-3 py-1.5 text-xs ${
                mode === 'sandbox' ? 'btn-3d-pink' : 'bg-transparent text-white/75 border-0 shadow-none'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sandbox</span>
            </button>
          </div>
        </div>
      </div>

      {/* Track Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {TRACKS.map((tr) => {
          const active = tr.id === track;
          return (
            <button
              key={tr.id}
              type="button"
              onClick={() => switchTrack(tr.id)}
              className={`btn-3d rounded-xl px-4 py-2 text-xs sm:text-sm ${
                active ? (tr.accent === 'yellow' ? 'btn-3d-yellow' : 'btn-3d-pink') : 'btn-3d-dark'
              }`}
            >
              {tr.name}
            </button>
          );
        })}
      </div>

      {/* Active Challenge Info */}
      {mode === 'drill' ? (
        <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[#FF5DB1] font-fredoka-body">
              {drillPuzzle.track.toUpperCase()} Drill · #{drillPuzzle.order} · {drillPuzzle.conceptTag}
            </div>
            <div className="text-lg sm:text-xl text-white">{drillPuzzle.title}</div>
            <div className="text-sm text-[#FFE135] font-fredoka-body">{drillPuzzle.goal}</div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playDialogOpen();
                setShowHint((v) => !v);
              }}
              className="btn-3d btn-3d-white rounded-xl px-3 py-2 text-xs"
            >
              <Lightbulb className="w-4 h-4" />
              <span>Hint</span>
            </button>
            <button
              type="button"
              onClick={handleNextDrill}
              className="btn-3d btn-3d-pink rounded-xl px-3.5 py-2 text-xs"
            >
              <Shuffle className="w-4 h-4" />
              <span>Next Drill</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-2xl p-4 text-sm text-white/85 font-fredoka-body">
          Freeform Playground: Change colors, numbers, text, or widgets in <strong>{track.toUpperCase()}</strong> and press Run to test anything live!
        </div>
      )}

      {mode === 'drill' && showHint && (
        <div className="bg-[#FFE135] text-[#0F0F14] border-4 border-[#0F0F14] rounded-2xl px-4 py-2.5 text-sm font-fredoka-body animate-km-pop">
          <strong>Tip ({ageBand}):</strong> {drillPuzzle.ageTips[ageBand]}
        </div>
      )}

      {banner && (
        <div className="bg-[#FFE135] text-[#0F0F14] border-4 border-[#0F0F14] rounded-2xl px-4 py-2.5 text-sm font-bold flex items-center gap-2 animate-km-pop">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{banner}</span>
        </div>
      )}

      {/* Split Editor & Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="bg-[#0F0F14] border-4 border-[#0F0F14] rounded-3xl overflow-hidden shadow-[0_8px_0_#09090D] flex-1 flex flex-col min-h-[340px]">
            <div className="bg-[#1C1C28] px-4 py-2.5 flex items-center justify-between border-b-2 border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#FF5DB1]" />
                <span className="w-3 h-3 rounded-full bg-[#FFE135]" />
                <span className="w-3 h-3 rounded-full bg-white" />
                <span className="ml-2 text-xs font-code text-white/80">
                  {mode === 'sandbox'
                    ? `sandbox.${editorLanguage === 'python' ? 'py' : editorLanguage === 'html' ? 'html' : 'js'}`
                    : `drill-${drillPuzzle.id}.${editorLanguage === 'python' ? 'py' : editorLanguage === 'html' ? 'html' : 'js'}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playButton();
                  setCode(mode === 'sandbox' ? SANDBOX_STARTERS[track] : drillPuzzle.starterCode);
                  setSolvedCurrent(false);
                  setBanner(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] text-[#FFE135] hover:underline cursor-pointer"
                aria-label="Reset practice code"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
            <div className="flex-1 min-h-[290px]">
              <Editor
                height="100%"
                language={editorLanguage}
                theme="kidsmodo-switch"
                value={code}
                beforeMount={ensureTheme}
                onChange={(val) => setCode(val ?? '')}
                options={{
                  fontSize: 16,
                  fontFamily: "'JetBrains Mono', monospace",
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  lineNumbers: 'on',
                  padding: { top: 14, bottom: 14 },
                  automaticLayout: true,
                  wordWrap: 'on',
                  tabSize: 4,
                }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleRun}
            className="btn-3d btn-3d-yellow rounded-2xl py-3.5 text-lg w-full"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{mode === 'sandbox' ? 'Preview Sandbox' : 'Check Practice Code'}</span>
          </button>
        </div>

        <div className="lg:col-span-5">
          <LivePreviewStage
            track={track}
            avatarId={user.avatarId}
            evaluation={evaluation}
            livePreviewLabel={t.livePreview}
            consoleOutputLabel={t.consoleOutput}
          />
        </div>
      </div>
    </div>
  );
}
