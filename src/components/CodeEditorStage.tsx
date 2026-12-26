import { useEffect, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import { ArrowLeft, ArrowRight, CheckCircle2, Lightbulb, Play, RotateCcw, Sparkles, Star, Wand2 } from 'lucide-react';
import type { EvaluationResult, PuzzleDef, TrackId, UserProfile } from '../types';
import { getAgeBand, getPuzzlesByTrack, TRACKS } from '../game/puzzles';
import { evaluatePuzzleCode } from '../game/evaluator';
import type { TranslationDict } from '../i18n/translations';
import { LivePreviewStage } from './LivePreviewStage';
import { soundEngine } from '../audio/soundEngine';

// Bundle Monaco locally so it works offline & on Render/EdgeOne without CDN fetches
loader.config({ monaco });

let themeRegistered = false;
function registerKidsModoTheme(monacoInstance: typeof monaco) {
  if (themeRegistered) return;
  themeRegistered = true;
  monacoInstance.editor.defineTheme('kidsmodo-switch', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: 'FFE135', fontStyle: 'bold' },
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

interface TrackSelectProps {
  track: TrackId;
  user: UserProfile;
  t: TranslationDict;
  onBack: () => void;
  onPickPuzzle: (puzzle: PuzzleDef) => void;
}

export function TrackSelectView({ track, user, t, onBack, onPickPuzzle }: TrackSelectProps) {
  const meta = TRACKS.find((tr) => tr.id === track)!;
  const puzzles = getPuzzlesByTrack(track);

  return (
    <div className="space-y-5 animate-km-slide">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playButton();
              onBack();
            }}
            className="btn-3d btn-3d-dark rounded-xl px-4 py-2.5 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.back}</span>
          </button>
          <div>
            <h1 className="text-3xl sm:text-4xl text-white">
              {meta.name} <span className="text-[#FFE135]">Quest</span>
            </h1>
            <p className="text-sm text-white/75 font-fredoka-body">{meta.tagline}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {puzzles.map((p, idx) => {
          const rec = user.completedPuzzles[p.id];
          const isSolved = Boolean(rec);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                soundEngine.playButton();
                onPickPuzzle(p);
              }}
              onMouseEnter={() => soundEngine.playHover()}
              className={`switch-tile text-left rounded-3xl border-4 border-[#0F0F14] p-5 flex flex-col justify-between min-h-[210px] cursor-pointer switch-focus animate-km-pop ${
                isSolved
                  ? 'bg-[#FFE135] text-[#0F0F14] shadow-[0_8px_0_#B59400]'
                  : 'bg-[#181822] text-white shadow-[0_8px_0_#09090D]'
              }`}
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    isSolved ? 'bg-[#0F0F14] text-[#FFE135]' : 'bg-[#FF5DB1] text-white'
                  }`}>
                    #{p.order} · {p.difficulty}
                  </span>
                  {isSolved && <CheckCircle2 className="w-5 h-5 text-[#0F0F14]" />}
                </div>
                <h2 className="text-xl leading-snug">{p.title}</h2>
                <div className={`text-xs font-code mt-1.5 ${isSolved ? 'text-[#0F0F14]/75' : 'text-[#FFE135]'}`}>
                  {p.conceptTag}
                </div>
                <p className={`text-xs font-fredoka-body mt-2.5 ${isSolved ? 'text-[#0F0F14]/85' : 'text-white/75'}`}>
                  {p.goal}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 ${
                        rec && n <= rec.stars
                          ? 'fill-[#FF5DB1] text-[#0F0F14]'
                          : isSolved
                          ? 'text-[#0F0F14]/30'
                          : 'text-white/25'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-bold tabular-nums">+{p.xpReward} XP</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface CodeEditorStageProps {
  puzzle: PuzzleDef;
  user: UserProfile;
  t: TranslationDict;
  onBack: () => void;
  onSolved: (puzzle: PuzzleDef, usedHint: boolean, attempts: number) => string[];
  onNextPuzzle: (next: PuzzleDef | null) => void;
}

export function CodeEditorStage({
  puzzle,
  user,
  t,
  onBack,
  onSolved,
  onNextPuzzle,
}: CodeEditorStageProps) {
  const [code, setCode] = useState(puzzle.starterCode);
  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [hasRun, setHasRun] = useState(false);
  const [celebration, setCelebration] = useState<{ stars: number; newlyUnlocked: string[] } | null>(null);

  useEffect(() => {
    setCode(puzzle.starterCode);
    setShowHint(false);
    setUsedHint(false);
    setAttempts(0);
    setHasRun(false);
    const initial = evaluatePuzzleCode(puzzle.id, puzzle.starterCode);
    setEvaluation({
      ...initial,
      errorMessage: undefined,
      logs: ['Ready! Edit the code and tap Run Code.'],
    });
    setCelebration(null);
  }, [puzzle.id, puzzle.starterCode]);

  const ageBand = getAgeBand(user.age);
  const trackPuzzles = getPuzzlesByTrack(puzzle.track);
  const currentIdx = trackPuzzles.findIndex((p) => p.id === puzzle.id);
  const nextPuzzle = currentIdx >= 0 && currentIdx < trackPuzzles.length - 1 ? trackPuzzles[currentIdx + 1] : null;

  const handleRun = () => {
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setHasRun(true);
    const result = evaluatePuzzleCode(puzzle.id, code);
    setEvaluation(result);

    if (result.passed) {
      soundEngine.playSuccess();
      const newlyUnlocked = onSolved(puzzle, usedHint, nextAttempts);
      if (newlyUnlocked.length > 0) {
        soundEngine.playBadgeUnlock();
      }
      const stars = !usedHint && nextAttempts <= 2 ? 3 : nextAttempts <= 4 ? 2 : 1;
      setCelebration({ stars, newlyUnlocked });
    } else {
      soundEngine.playOops();
    }
  };

  const handleInsertSolutionTip = () => {
    soundEngine.playButton();
    setUsedHint(true);
    setShowHint(true);
    setCode(`${puzzle.solutionSnippet}\n`);
  };

  return (
    <div className="space-y-4 animate-km-slide" data-has-run={hasRun ? 'true' : 'false'}>
      {/* Top Mission Header */}
      <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-3xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-[0_6px_0_#09090D]">
        <div className="flex items-start sm:items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playButton();
              onBack();
            }}
            className="btn-3d btn-3d-dark rounded-xl px-3 py-2 text-xs shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.back}</span>
          </button>
          <div>
            <div className="text-xs text-[#FF5DB1] font-fredoka-body">
              {puzzle.track.toUpperCase()} · {puzzle.difficulty} · +{puzzle.xpReward} XP
            </div>
            <h1 className="text-xl sm:text-2xl text-white">{puzzle.title}</h1>
            <p className="text-sm text-[#FFE135] font-fredoka-body">{puzzle.goal}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playDialogOpen();
              setShowHint((v) => !v);
              setUsedHint(true);
            }}
            className="btn-3d btn-3d-white rounded-xl px-3 py-2 text-xs"
          >
            <Lightbulb className="w-4 h-4" />
            <span>{t.showHint}</span>
          </button>
          <button
            type="button"
            onClick={handleInsertSolutionTip}
            className="btn-3d btn-3d-dark rounded-xl px-3 py-2 text-xs"
          >
            <Wand2 className="w-4 h-4 text-[#FFE135]" />
            <span>{t.insertHelp}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playButton();
              setCode(puzzle.starterCode);
              setHasRun(false);
              const resetEval = evaluatePuzzleCode(puzzle.id, puzzle.starterCode);
              setEvaluation({
                ...resetEval,
                errorMessage: undefined,
                logs: ['Ready! Edit the code and tap Run Code.'],
              });
              setCelebration(null);
            }}
            className="btn-3d btn-3d-dark rounded-xl px-3 py-2 text-xs"
            aria-label={t.resetCode}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Age-Adaptive Hint Banner */}
      {showHint && (
        <div className="bg-[#FFE135] text-[#0F0F14] border-4 border-[#0F0F14] rounded-2xl px-4 py-3 text-sm sm:text-base font-fredoka-body animate-km-pop flex items-center justify-between gap-3">
          <span>
            <strong>Tip ({ageBand}):</strong> {puzzle.ageTips[ageBand]}
          </span>
        </div>
      )}

      {/* Main Split Coding Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Monaco Editor */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="bg-[#0F0F14] border-4 border-[#0F0F14] rounded-3xl overflow-hidden shadow-[0_8px_0_#09090D] flex-1 flex flex-col min-h-[340px]">
            <div className="bg-[#1C1C28] px-4 py-2.5 flex items-center justify-between border-b-2 border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#FF5DB1]" />
                <span className="w-3 h-3 rounded-full bg-[#FFE135]" />
                <span className="w-3 h-3 rounded-full bg-white" />
                <span className="ml-2 text-xs font-code text-white/80">
                  {puzzle.id}.{puzzle.editorLanguage === 'python' ? 'py' : 'js'}
                </span>
              </div>
              <span className="text-[11px] font-code text-[#FFE135]">Monaco Editor</span>
            </div>

            <div className="flex-1 min-h-[290px]" data-testid="monaco-container">
              <Editor
                height="100%"
                language={puzzle.editorLanguage}
                theme="kidsmodo-switch"
                value={code}
                beforeMount={registerKidsModoTheme}
                onChange={(val) => setCode(val ?? '')}
                options={{
                  fontSize: 16,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontLigatures: true,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  lineNumbers: 'on',
                  roundedSelection: true,
                  padding: { top: 16, bottom: 16 },
                  automaticLayout: true,
                  wordWrap: 'on',
                  tabSize: 4,
                  suggestOnTriggerCharacters: true,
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
            <span>{t.runCode}</span>
          </button>
        </div>

        {/* Right: Live Interactive Stage */}
        <div className="lg:col-span-5">
          <LivePreviewStage
            track={puzzle.track}
            avatarId={user.avatarId}
            evaluation={evaluation}
            livePreviewLabel={t.livePreview}
            consoleOutputLabel={t.consoleOutput}
          />
        </div>
      </div>

      {/* Victory Celebration Modal */}
      {celebration && (
        <div
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.puzzleSolved}
        >
          <div className="relative bg-[#181822] border-4 border-[#FFE135] rounded-[32px] p-7 max-w-md w-full text-center shadow-[0_14px_0_#08080C] animate-km-pop overflow-hidden">
            {/* Confetti shapes */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {Array.from({ length: 14 }, (_, i) => (
                <span
                  key={i}
                  className="absolute w-3 h-3 rounded-sm"
                  style={{
                    left: `${(i * 19 + 8) % 94}%`,
                    top: '-10px',
                    backgroundColor: i % 3 === 0 ? '#FFE135' : i % 3 === 1 ? '#FF5DB1' : '#FFFFFF',
                    animation: `km-confetti-fall ${1.2 + (i % 4) * 0.25}s ease-in ${i * 0.05}s infinite`,
                  }}
                />
              ))}
            </div>

            <div className="relative z-10">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FFE135] text-[#0F0F14] border-4 border-[#0F0F14] flex items-center justify-center mb-3 animate-km-squish">
                <Sparkles className="w-9 h-9" />
              </div>

              <h2 className="text-3xl text-white">{t.puzzleSolved}</h2>
              <p className="text-[#FFE135] text-lg mt-1">+{puzzle.xpReward} XP</p>

              <div className="flex items-center justify-center gap-2 my-4">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-9 h-9 ${
                      n <= celebration.stars
                        ? 'fill-[#FFE135] text-[#0F0F14]'
                        : 'text-white/25'
                    }`}
                  />
                ))}
              </div>

              {celebration.newlyUnlocked.length > 0 && (
                <div className="bg-[#FF5DB1] text-white border-3 border-[#0F0F14] rounded-2xl px-4 py-2 mb-4 text-sm">
                  Badge Unlocked:{' '}
                  {celebration.newlyUnlocked
                    .map((b) =>
                      b
                        .replace(/_/g, ' ')
                        .replace(/\b\w/g, (ch) => ch.toUpperCase())
                    )
                    .join(', ')}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playDialogClose();
                    setCelebration(null);
                  }}
                  className="btn-3d btn-3d-dark rounded-2xl py-3 px-4 flex-1 text-sm"
                >
                  Keep Tinkering
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playButton();
                    setCelebration(null);
                    onNextPuzzle(nextPuzzle);
                  }}
                  className="btn-3d btn-3d-yellow rounded-2xl py-3 px-4 flex-1 text-sm"
                >
                  <span>{nextPuzzle ? t.nextPuzzle : t.home}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
