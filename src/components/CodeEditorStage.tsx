import { useEffect, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import { ArrowLeft, ArrowRight, CheckCircle2, Crown, Lightbulb, Play, RotateCcw, Sparkles, Star, Wand2 } from 'lucide-react';
import type { EvaluationResult, PuzzleDef, TrackId, UserProfile } from '../types';
import { getAgeBand, getPuzzlesByTrack, getPuzzlesByTrackAndUnit, TRACKS, UNIT_TITLES } from '../game/puzzles';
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

interface TrackSelectProps {
  track: TrackId;
  user: UserProfile;
  t: TranslationDict;
  onBack: () => void;
  onPickPuzzle: (puzzle: PuzzleDef) => void;
}

export function TrackSelectView({ track, user, t, onBack, onPickPuzzle }: TrackSelectProps) {
  const meta = TRACKS.find((tr) => tr.id === track)!;
  const allPuzzles = getPuzzlesByTrack(track);
  const solvedTotal = allPuzzles.filter((p) => Boolean(user.completedPuzzles[p.id])).length;
  const pct = Math.round((solvedTotal / Math.max(1, allPuzzles.length)) * 100);

  // Pick the first unit that still has an unsolved quest by default
  const [activeUnit, setActiveUnit] = useState<number>(() => {
    const firstOpen = allPuzzles.find((p) => !user.completedPuzzles[p.id]);
    return firstOpen?.unit || 1;
  });

  useEffect(() => {
    const firstOpen = allPuzzles.find((p) => !user.completedPuzzles[p.id]);
    setActiveUnit(firstOpen?.unit || 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track]);

  const unitPuzzles = getPuzzlesByTrackAndUnit(track, activeUnit);
  const unitTitle = UNIT_TITLES[track][activeUnit - 1] || `Unit ${activeUnit}`;
  const unitSolved = unitPuzzles.filter((p) => Boolean(user.completedPuzzles[p.id])).length;
  const nextUnsolvedInTrack = allPuzzles.find((p) => !user.completedPuzzles[p.id]) || unitPuzzles[0];

  // Repeating gentle S-curve horizontal offsets (px) like Duolingo path
  const S_OFFSETS = [0, 44, 72, 44, 0, -44, -72, -44];

  return (
    <div className="space-y-5 animate-km-slide" data-testid="unit-path-view">
      {/* Header + Track Progress */}
      <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-[28px] p-5 shadow-[0_8px_0_#09090D] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playButton();
              onBack();
            }}
            className="btn-3d btn-3d-dark rounded-xl px-4 py-2.5 text-sm shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.back}</span>
          </button>
          <div>
            <h1 className="text-2xl sm:text-4xl text-white leading-tight">
              {meta.name} <span className="text-[#FFE135]">Path</span>
            </h1>
            <p className="text-xs sm:text-sm text-white/75 font-fredoka-body">
              {meta.tagline}
            </p>
          </div>
        </div>

        <div className="w-full md:w-[270px] space-y-1.5 shrink-0">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#FF5DB1] inline-flex items-center gap-1">
              <Crown className="w-3.5 h-3.5" />
              King Progress
            </span>
            <span className="text-[#FFE135] tabular-nums">
              {solvedTotal}/{allPuzzles.length} ({pct}%)
            </span>
          </div>
          <div className="h-3.5 w-full rounded-full bg-[#0F0F14] overflow-hidden border-2 border-white/10">
            <div
              className="h-full bg-[#FFE135] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 5 Unit Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {[1, 2, 3, 4, 5].map((u) => {
          const uList = getPuzzlesByTrackAndUnit(track, u);
          const uDone = uList.filter((p) => Boolean(user.completedPuzzles[p.id])).length;
          const active = activeUnit === u;
          return (
            <button
              key={u}
              type="button"
              onClick={() => {
                soundEngine.playButton();
                setActiveUnit(u);
              }}
              className={`btn-3d rounded-2xl py-2.5 px-3 text-left flex-col items-start gap-0.5 ${
                active ? (u === 5 ? 'btn-3d-pink' : 'btn-3d-yellow') : 'btn-3d-dark'
              }`}
            >
              <div className="flex items-center justify-between w-full text-xs">
                <span>Unit {u}</span>
                <span className="tabular-nums opacity-85">
                  {uDone}/{uList.length}
                </span>
              </div>
              <div className={`text-[10px] font-fredoka-body truncate w-full ${active ? 'opacity-85' : 'text-white/60'}`}>
                {UNIT_TITLES[track][u - 1]?.replace(/^Unit \d+ · /, '')}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Unit Banner */}
      <div
        className={`rounded-3xl border-4 border-[#0F0F14] px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_6px_0_#09090D] ${
          activeUnit === 5 ? 'bg-[#FF5DB1] text-white' : 'bg-[#FFE135] text-[#0F0F14]'
        }`}
      >
        <div>
          <div className="text-xs font-fredoka-body opacity-85">
            {meta.name} · {unitSolved}/{unitPuzzles.length} Quests Completed
          </div>
          <h2 className="text-xl sm:text-2xl flex items-center gap-2">
            {activeUnit === 5 && <Crown className="w-6 h-6" />}
            <span>{unitTitle}</span>
          </h2>
        </div>
        {nextUnsolvedInTrack && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playButton();
              onPickPuzzle(nextUnsolvedInTrack);
            }}
            className="btn-3d btn-3d-dark rounded-2xl px-4 py-2.5 text-xs sm:text-sm"
          >
            <Play className="w-4 h-4 fill-current text-[#FFE135]" />
            <span>Continue #{nextUnsolvedInTrack.order}</span>
          </button>
        )}
      </div>

      {/* Winding Duolingo-Style Stepping Stone Path */}
      <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-[32px] py-8 px-4 sm:px-8 shadow-[0_10px_0_#09090D] relative overflow-hidden">
        <div className="max-w-md mx-auto flex flex-col items-center gap-5">
          {unitPuzzles.map((p, idx) => {
            const rec = user.completedPuzzles[p.id];
            const isSolved = Boolean(rec);
            const isNext = nextUnsolvedInTrack?.id === p.id;
            const isCapstone = p.order === allPuzzles.length;
            const offset = S_OFFSETS[idx % S_OFFSETS.length];

            return (
              <div
                key={p.id}
                className="flex flex-col items-center w-full transition-transform"
                style={{ transform: `translateX(${offset}px)` }}
              >
                <div className="relative flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playButton();
                      onPickPuzzle(p);
                    }}
                    onMouseEnter={() => soundEngine.playHover()}
                    aria-label={`Quest #${p.order}: ${p.title}`}
                    className={`btn-3d rounded-full border-4 border-[#0F0F14] flex flex-col items-center justify-center relative cursor-pointer switch-focus ${
                      isCapstone ? 'w-22 h-22' : 'w-18 h-18'
                    } ${
                      isSolved
                        ? 'btn-3d-yellow'
                        : isNext
                        ? 'btn-3d-pink animate-km-float'
                        : 'btn-3d-dark'
                    }`}
                  >
                    {isCapstone ? (
                      <Crown className="w-8 h-8" />
                    ) : isSolved ? (
                      <CheckCircle2 className="w-7 h-7" />
                    ) : (
                      <span className="text-lg font-bold tabular-nums">{p.order}</span>
                    )}
                    <span className="text-[10px] font-fredoka-body leading-none mt-0.5 tabular-nums opacity-85">
                      +{p.xpReward}
                    </span>
                  </button>

                  {/* Compact label beside the node */}
                  <div
                    className={`hidden sm:block absolute whitespace-nowrap rounded-xl border-2 border-[#0F0F14] px-2.5 py-1 text-left pointer-events-none ${
                      offset >= 0 ? 'right-full mr-3 text-right' : 'left-full ml-3 text-left'
                    } ${isNext ? 'bg-[#FFE135] text-[#0F0F14]' : 'bg-[#0F0F14]/90 text-white'}`}
                  >
                    <div className="text-xs font-bold leading-tight">{p.title}</div>
                    <div className={`text-[10px] font-fredoka-body flex items-center gap-1 ${offset >= 0 ? 'justify-end' : 'justify-start'} ${isNext ? 'text-[#0F0F14]/80' : 'text-white/65'}`}>
                      <span>{p.difficulty}</span>
                      {rec && (
                        <span className="inline-flex items-center gap-0.5 ml-1">
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`w-2.5 h-2.5 ${n <= rec.stars ? 'fill-[#FF5DB1] text-[#0F0F14]' : 'text-white/25'}`}
                            />
                          ))}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Mobile short label underneath */}
                <div className="sm:hidden text-[11px] font-fredoka-body text-white/80 mt-1 text-center">
                  #{p.order} {p.title}
                </div>
              </div>
            );
          })}
        </div>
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
                  {puzzle.id}.{puzzle.editorLanguage === 'python' ? 'py' : puzzle.editorLanguage === 'html' ? 'html' : 'js'}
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
