import { useCallback, useEffect, useRef, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Download,
  Heart,
  Play,
  ShieldAlert,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import type { EvaluationResult, ExamResultRecord, PuzzleDef, TrackId, UserProfile } from '../types';
import { getPuzzlesByTrack } from '../game/puzzles';
import { evaluatePuzzleCode } from '../game/evaluator';
import type { TranslationDict } from '../i18n/translations';
import { LivePreviewStage } from './LivePreviewStage';
import { CertificateModal } from './CertificateModal';
import { buildCertificateData, downloadCertificatePng } from '../utils/certificate';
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

const EXAM_DURATION_SECONDS = 300; // 5 minutes
const MAX_VIOLATIONS = 3;
const QUESTION_COUNT = 3;

function buildExamQuestions(): PuzzleDef[] {
  const tracks: TrackId[] = ['python', 'javascript', 'pygame', 'tkinter', 'html'];
  const shuffled = [...tracks].sort(() => Math.random() - 0.5).slice(0, QUESTION_COUNT);
  return shuffled.map((tr) => {
    const easyAndMed = getPuzzlesByTrack(tr).filter((p) => p.order <= 40);
    return easyAndMed[Math.floor(Math.random() * easyAndMed.length)];
  });
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

interface VExamViewProps {
  user: UserProfile;
  t: TranslationDict;
  onBack: () => void;
  onExamCompleted: (result: ExamResultRecord) => string[];
}

export function VExamView({ user, t, onBack, onExamCompleted }: VExamViewProps) {
  const [phase, setPhase] = useState<'briefing' | 'active' | 'finished'>('briefing');
  const [questions, setQuestions] = useState<PuzzleDef[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [codes, setCodes] = useState<string[]>([]);
  const [passedFlags, setPassedFlags] = useState<boolean[]>([]);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(EXAM_DURATION_SECONDS);
  const [violations, setViolations] = useState(0);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<{
    record: ExamResultRecord;
    endedReason: 'submitted' | 'timeout' | 'integrity';
    newlyUnlocked: string[];
  } | null>(null);
  const [showCertificate, setShowCertificate] = useState(false);

  const lastViolationAtRef = useRef(0);
  const finishedRef = useRef(false);
  const prevCodeLenRef = useRef(0);

  const currentQuestion = questions[currentIdx];

  const finishExam = useCallback(
    (
      endedReason: 'submitted' | 'timeout' | 'integrity',
      finalPassedFlags: boolean[],
      finalViolations: number,
      finalSecondsLeft: number
    ) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const score = finalPassedFlags.filter(Boolean).length;
      const total = questions.length || QUESTION_COUNT;
      const passed = score >= 2 && finalViolations < MAX_VIOLATIONS;
      const record: ExamResultRecord = {
        id: `exam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        completedAt: new Date().toISOString(),
        score,
        total,
        passed,
        secondsUsed: EXAM_DURATION_SECONDS - Math.max(0, finalSecondsLeft),
        violations: finalViolations,
        tracks: questions.map((q) => q.track),
      };
      const newlyUnlocked = onExamCompleted(record);
      if (passed) {
        soundEngine.playSuccess();
        if (newlyUnlocked.length > 0) soundEngine.playBadgeUnlock();
      } else {
        soundEngine.playOops();
      }
      setSummary({ record, endedReason, newlyUnlocked });
      setPhase('finished');
    },
    [onExamCompleted, questions]
  );

  const recordViolation = useCallback(
    (reason: string) => {
      if (phase !== 'active' || finishedRef.current) return;
      const now = Date.now();
      if (now - lastViolationAtRef.current < 850) return;
      lastViolationAtRef.current = now;
      soundEngine.playOops();

      setViolations((prev) => {
        const next = prev + 1;
        setWarningMsg(`Integrity Alert (${next}/${MAX_VIOLATIONS}): ${reason}`);
        if (next >= MAX_VIOLATIONS) {
          window.setTimeout(() => {
            finishExam('integrity', passedFlags, next, secondsLeft);
          }, 120);
        }
        return next;
      });
    },
    [phase, finishExam, passedFlags, secondsLeft]
  );

  // Countdown Timer
  useEffect(() => {
    if (phase !== 'active') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          finishExam('timeout', passedFlags, violations, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, finishExam, passedFlags, violations]);

  // Tab switch & window focus monitoring during active exam
  useEffect(() => {
    if (phase !== 'active') return;
    const onVisibility = () => {
      if (document.hidden) recordViolation('Stay on the exam tab!');
    };
    const onBlur = () => {
      recordViolation('Do not switch windows during vExam!');
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
    };
  }, [phase, recordViolation]);

  const startExam = () => {
    soundEngine.playButton();
    const qs = buildExamQuestions();
    finishedRef.current = false;
    lastViolationAtRef.current = 0;
    setQuestions(qs);
    setCurrentIdx(0);
    setCodes(qs.map((q) => q.starterCode));
    setPassedFlags(qs.map(() => false));
    prevCodeLenRef.current = qs[0]?.starterCode.length || 0;
    setSecondsLeft(EXAM_DURATION_SECONDS);
    setViolations(0);
    setWarningMsg(null);
    setSummary(null);
    setEvaluation({
      passed: false,
      logs: ['Exam started! Type your answer without pasting or switching tabs.'],
    });
    setPhase('active');
  };

  const handleCodeChange = (nextVal: string | undefined) => {
    const val = nextVal ?? '';
    const prevVal = codes[currentIdx] ?? '';
    const delta = val.length - prevVal.length;

    // Anti-paste burst detection: typing normally rarely inserts > 20 chars in one event
    if (delta > 20) {
      recordViolation('Large text paste blocked! Type the code yourself.');
      return;
    }

    prevCodeLenRef.current = val.length;
    setCodes((prev) => {
      const copy = [...prev];
      copy[currentIdx] = val;
      return copy;
    });
  };

  const handleCheckCurrent = () => {
    if (!currentQuestion) return;
    const code = codes[currentIdx] ?? '';
    const result = evaluatePuzzleCode(currentQuestion.id, code);
    setEvaluation(result);

    if (result.passed) {
      soundEngine.playSuccess();
      setPassedFlags((prev) => {
        const copy = [...prev];
        copy[currentIdx] = true;
        return copy;
      });
    } else {
      soundEngine.playOops();
    }
  };

  const handleJumpQuestion = (idx: number) => {
    soundEngine.playButton();
    setCurrentIdx(idx);
    prevCodeLenRef.current = codes[idx]?.length || 0;
    setEvaluation({
      passed: passedFlags[idx],
      logs: [passedFlags[idx] ? 'Passed! You can review or move on.' : 'Type your code solution and tap Check Answer.'],
    });
  };

  const handleFinishButton = () => {
    // Evaluate current question before submitting so progress isn't missed
    const updatedFlags = [...passedFlags];
    if (currentQuestion) {
      const checkNow = evaluatePuzzleCode(currentQuestion.id, codes[currentIdx] ?? '');
      if (checkNow.passed) updatedFlags[currentIdx] = true;
    }
    finishExam('submitted', updatedFlags, violations, secondsLeft);
  };

  if (phase === 'briefing') {
    return (
      <div className="max-w-2xl mx-auto py-4 animate-km-pop" data-testid="vexam-briefing">
        <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-[32px] p-6 sm:p-8 shadow-[0_12px_0_#09090D] space-y-6">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playButton();
                onBack();
              }}
              className="btn-3d btn-3d-dark rounded-xl px-3.5 py-2 text-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.back}</span>
            </button>
            <div className="inline-flex items-center gap-1.5 bg-[#FF5DB1] text-white border-2 border-[#0F0F14] rounded-xl px-3 py-1 text-xs font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>Anti-Cheat Mode</span>
            </div>
          </div>

          <div className="text-center space-y-2">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FFE135] text-[#0F0F14] border-4 border-[#0F0F14] flex items-center justify-center shadow-[0_5px_0_#B59400]">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h1 className="text-3xl sm:text-4xl text-white">vExam: Honest Coder Test</h1>
            <p className="text-white/80 font-fredoka-body text-sm sm:text-base max-w-lg mx-auto">
              Prove your skills by typing <strong>3 coding challenges</strong> from scratch—no cheating, no hints, and no copy/paste!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="bg-[#0F0F14] border-2 border-white/15 rounded-2xl p-4">
              <Clock className="w-6 h-6 text-[#FFE135] mx-auto mb-1.5" />
              <div className="text-lg text-white">5:00 Timer</div>
              <div className="text-xs text-white/65 font-fredoka-body">3 random quests</div>
            </div>
            <div className="bg-[#0F0F14] border-2 border-white/15 rounded-2xl p-4">
              <AlertTriangle className="w-6 h-6 text-[#FF5DB1] mx-auto mb-1.5" />
              <div className="text-lg text-white">No Paste / Hints</div>
              <div className="text-xs text-white/65 font-fredoka-body">Copy, cut &amp; paste locked</div>
            </div>
            <div className="bg-[#0F0F14] border-2 border-white/15 rounded-2xl p-4">
              <Heart className="w-6 h-6 text-[#FF5DB1] fill-[#FF5DB1] mx-auto mb-1.5" />
              <div className="text-lg text-white">3 Integrity Hearts</div>
              <div className="text-xs text-white/65 font-fredoka-body">Tab switching costs 1</div>
            </div>
          </div>

          <div className="bg-[#0F0F14] border-2 border-[#FFE135]/40 rounded-2xl p-4 text-xs sm:text-sm text-white/85 font-fredoka-body space-y-1">
            <div>
              <strong>Earn the Honest Scholar badge:</strong> Pass at least 2 of 3 questions with all 3 Integrity Hearts intact!
            </div>
            <div className="text-[#FFE135]">
              All exam results are saved to your account and visible in Parental Controls.
            </div>
          </div>

          <button
            type="button"
            onClick={startExam}
            className="btn-3d btn-3d-yellow w-full rounded-2xl py-4 text-lg"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Start vExam Now</span>
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'finished' && summary) {
    const { record, endedReason, newlyUnlocked } = summary;
    return (
      <div className="max-w-xl mx-auto py-6 animate-km-pop" data-testid="vexam-summary">
        <div className="bg-[#181822] border-4 border-[#FFE135] rounded-[32px] p-7 text-center shadow-[0_12px_0_#09090D] space-y-5">
          <div
            className={`w-18 h-18 mx-auto rounded-2xl border-4 border-[#0F0F14] flex items-center justify-center ${
              record.passed ? 'bg-[#FFE135] text-[#0F0F14]' : 'bg-[#FF5DB1] text-white'
            }`}
          >
            {record.passed ? <Trophy className="w-10 h-10" /> : <ShieldAlert className="w-10 h-10" />}
          </div>

          <div>
            <h1 className="text-3xl text-white">
              {record.passed
                ? 'Exam Passed!'
                : endedReason === 'integrity'
                ? 'Exam Ended (Integrity Rule)'
                : endedReason === 'timeout'
                ? 'Time Up!'
                : 'Keep Practicing!'}
            </h1>
            <p className="text-sm text-white/75 font-fredoka-body mt-1">
              {record.passed
                ? 'Amazing honest coding work!'
                : 'Review in Practice Dojo and try again anytime.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 bg-[#0F0F14] border-2 border-white/10 rounded-2xl p-4">
            <div>
              <div className="text-2xl text-[#FFE135] tabular-nums">
                {record.score}/{record.total}
              </div>
              <div className="text-xs text-white/65 font-fredoka-body">Score</div>
            </div>
            <div>
              <div className="text-2xl text-white tabular-nums">{formatClock(record.secondsUsed)}</div>
              <div className="text-xs text-white/65 font-fredoka-body">Time Used</div>
            </div>
            <div>
              <div className={`text-2xl tabular-nums ${record.violations === 0 ? 'text-[#FFE135]' : 'text-[#FF5DB1]'}`}>
                {record.violations}/{MAX_VIOLATIONS}
              </div>
              <div className="text-xs text-white/65 font-fredoka-body">Alerts</div>
            </div>
          </div>

          {newlyUnlocked.length > 0 && (
            <div className="bg-[#FF5DB1] text-white border-3 border-[#0F0F14] rounded-2xl px-4 py-2.5 text-sm font-bold">
              Badge Unlocked:{' '}
              {newlyUnlocked
                .map((b) => b.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()))
                .join(', ')}
            </div>
          )}

          {record.passed && (
            <div className="bg-[#0F0F14] border-2 border-[#FFE135] rounded-2xl p-4 space-y-3">
              <div className="inline-flex items-center gap-2 text-[#FFE135] text-sm font-bold">
                <Award className="w-5 h-5" />
                <span>You earned an Official KidsModo Certificate!</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playButton();
                    void downloadCertificatePng(buildCertificateData(user, record));
                    soundEngine.playSuccess();
                  }}
                  className="btn-3d btn-3d-yellow rounded-xl py-2.5 px-4 flex-1 text-xs sm:text-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Certificate</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playDialogOpen();
                    setShowCertificate(true);
                  }}
                  className="btn-3d btn-3d-white rounded-xl py-2.5 px-4 flex-1 text-xs sm:text-sm"
                >
                  <Award className="w-4 h-4" />
                  <span>Preview &amp; Print</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button type="button" onClick={startExam} className="btn-3d btn-3d-pink rounded-2xl py-3 px-4 flex-1 text-sm">
              Retake vExam
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playButton();
                onBack();
              }}
              className="btn-3d btn-3d-yellow rounded-2xl py-3 px-4 flex-1 text-sm"
            >
              Back to Hub
            </button>
          </div>
        </div>

        {showCertificate && (
          <CertificateModal
            data={buildCertificateData(user, record)}
            onClose={() => setShowCertificate(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-km-slide" data-testid="vexam-active">
      {/* Exam Top Bar */}
      <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_6px_0_#09090D]">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 bg-[#0F0F14] border-2 border-[#FFE135] rounded-xl px-3.5 py-2 text-[#FFE135] text-base tabular-nums font-bold">
            <Clock className="w-4 h-4" />
            <span>{formatClock(secondsLeft)}</span>
          </div>
          <div className="flex items-center gap-1" aria-label={`Integrity hearts: ${MAX_VIOLATIONS - violations}`}>
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`w-6 h-6 transition-transform ${
                  i < MAX_VIOLATIONS - violations
                    ? 'fill-[#FF5DB1] text-[#0F0F14] scale-100'
                    : 'text-white/20 scale-90'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {questions.map((q, idx) => (
            <button
              key={q.id}
              type="button"
              onClick={() => handleJumpQuestion(idx)}
              className={`btn-3d rounded-xl px-3 py-1.5 text-xs ${
                passedFlags[idx]
                  ? 'btn-3d-yellow'
                  : idx === currentIdx
                  ? 'btn-3d-pink'
                  : 'btn-3d-dark'
              }`}
            >
              {passedFlags[idx] && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>Q{idx + 1}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={handleFinishButton}
            className="btn-3d btn-3d-white rounded-xl px-3.5 py-1.5 text-xs"
          >
            Submit Exam
          </button>
        </div>
      </div>

      {/* Violation Warning Banner */}
      {warningMsg && (
        <div
          role="alert"
          className="bg-[#FF5DB1] text-white border-4 border-[#0F0F14] rounded-2xl px-4 py-2.5 text-sm font-bold flex items-center justify-between gap-2 animate-km-pop"
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            {warningMsg}
          </span>
          <button
            type="button"
            onClick={() => setWarningMsg(null)}
            className="text-xs underline cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {/* Question Card */}
      {currentQuestion && (
        <div className="bg-[#181822] border-4 border-[#0F0F14] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[#FF5DB1] font-fredoka-body">
              Question {currentIdx + 1} of {questions.length} · {currentQuestion.track.toUpperCase()} · No Hints
            </div>
            <h1 className="text-xl sm:text-2xl text-white">{currentQuestion.title}</h1>
            <p className="text-sm text-[#FFE135] font-fredoka-body">{currentQuestion.goal}</p>
          </div>
          {passedFlags[currentIdx] && (
            <span className="inline-flex items-center gap-1.5 bg-[#FFE135] text-[#0F0F14] border-2 border-[#0F0F14] rounded-xl px-3 py-1.5 text-xs font-bold shrink-0">
              <CheckCircle2 className="w-4 h-4" />
              Passed!
            </span>
          )}
        </div>
      )}

      {/* Split Workspace */}
      {currentQuestion && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div
              className="bg-[#0F0F14] border-4 border-[#FF5DB1] rounded-3xl overflow-hidden shadow-[0_8px_0_#09090D] flex-1 flex flex-col min-h-[340px]"
              onContextMenu={(e) => {
                e.preventDefault();
                recordViolation('Right-click menu is disabled during vExam.');
              }}
              onPaste={(e) => {
                e.preventDefault();
                recordViolation('Paste is disabled during vExam!');
              }}
              onCopy={(e) => {
                e.preventDefault();
                recordViolation('Copy is disabled during vExam!');
              }}
              onCut={(e) => {
                e.preventDefault();
                recordViolation('Cut is disabled during vExam!');
              }}
            >
              <div className="bg-[#1C1C28] px-4 py-2.5 flex items-center justify-between border-b-2 border-white/10">
                <span className="text-xs font-code text-white/80">
                  exam-q{currentIdx + 1}.{currentQuestion.editorLanguage === 'python' ? 'py' : currentQuestion.editorLanguage === 'html' ? 'html' : 'js'}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF5DB1]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Copy/Paste Locked</span>
                </span>
              </div>
              <div className="flex-1 min-h-[290px]">
                <Editor
                  height="100%"
                  language={currentQuestion.editorLanguage}
                  theme="kidsmodo-switch"
                  value={codes[currentIdx] ?? ''}
                  beforeMount={ensureTheme}
                  onMount={(editor) => {
                    editor.onKeyDown((ev) => {
                      const isMod = ev.ctrlKey || ev.metaKey;
                      const key = ev.keyCode;
                      // Block Ctrl/Cmd + C (33), V (52), X (54)
                      if (isMod && (key === monaco.KeyCode.KeyC || key === monaco.KeyCode.KeyV || key === monaco.KeyCode.KeyX)) {
                        ev.preventDefault();
                        ev.stopPropagation();
                        recordViolation('Keyboard copy/cut/paste is locked during vExam!');
                      }
                    });
                  }}
                  onChange={handleCodeChange}
                  options={{
                    fontSize: 16,
                    fontFamily: "'JetBrains Mono', monospace",
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    lineNumbers: 'on',
                    contextmenu: false,
                    padding: { top: 14, bottom: 14 },
                    automaticLayout: true,
                    wordWrap: 'on',
                    tabSize: 4,
                    quickSuggestions: false,
                    suggestOnTriggerCharacters: false,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleCheckCurrent}
                className="btn-3d btn-3d-yellow rounded-2xl py-3.5 text-base flex-1"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Check Answer</span>
              </button>
              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => handleJumpQuestion(currentIdx + 1)}
                  className="btn-3d btn-3d-pink rounded-2xl py-3.5 px-5 text-base"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinishButton}
                  className="btn-3d btn-3d-white rounded-2xl py-3.5 px-5 text-base"
                >
                  <span>Finish Exam</span>
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <LivePreviewStage
              track={currentQuestion.track}
              avatarId={user.avatarId}
              evaluation={evaluation}
              livePreviewLabel={t.livePreview}
              consoleOutputLabel={t.consoleOutput}
            />
          </div>
        </div>
      )}
    </div>
  );
}
