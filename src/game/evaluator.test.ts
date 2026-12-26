import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES, TOTAL_PUZZLES } from './puzzles';
import { evaluatePuzzleCode, previewSandboxCode } from './evaluator';
import {
  calculateAgeFromBirthDate,
  calculateStars,
  computeNextStreak,
  evaluateUnlockedBadges,
  getLevelInfo,
} from './progression';
import { mergeUserProfiles } from '../utils/idb';
import { buildCertificateCode, buildCertificateSvg, escapeXml } from '../utils/certificate';

test('curriculum contains 1000 minigames (125x4 core + 500 HTML)', () => {
  assert.equal(TOTAL_PUZZLES, 1000);
  assert.equal(PUZZLES.length, 1000);
  for (const track of ['python', 'javascript', 'pygame', 'tkinter']) {
    assert.equal(PUZZLES.filter((p) => p.track === track).length, 125);
  }
  assert.equal(PUZZLES.filter((p) => p.track === 'html').length, 500);
});

test('all 1000 puzzle solutionSnippets pass their evaluator', () => {
  for (const puzzle of PUZZLES) {
    const result = evaluatePuzzleCode(puzzle.id, puzzle.solutionSnippet);
    assert.equal(result.passed, true, `Expected ${puzzle.id} solution to pass, got: ${result.errorMessage}`);
  }
});

test('all 1000 starterCodes fail before editing', () => {
  for (const puzzle of PUZZLES) {
    const result = evaluatePuzzleCode(puzzle.id, puzzle.starterCode);
    assert.equal(result.passed, false, `Expected ${puzzle.id} starterCode to fail`);
  }
});

test('empty code fails cleanly with message', () => {
  const result = evaluatePuzzleCode('py-1', '   ');
  assert.equal(result.passed, false);
  assert.ok(result.errorMessage && result.errorMessage.length > 0);
});

test('practice sandbox preview renders outputs across tracks including HTML', () => {
  const py = previewSandboxCode('python', 'print("Yay!")');
  assert.equal(py.passed, true);
  assert.equal(py.logs[0], 'Yay!');
  const pg = previewSandboxCode('pygame', 'screen.fill("yellow")\nscore = 90');
  assert.equal(pg.pygameState?.bgColor, '#FFE135');
  assert.equal(pg.pygameState?.score, 90);
  const html = previewSandboxCode('html', '<div style="background-color: pink;"><h1>My Site</h1><button>Go</button></div>');
  assert.equal(html.passed, true);
  assert.equal(html.htmlState?.bgColor, '#FF5DB1');
  assert.equal(html.htmlState?.elements.length, 2);
});

test('level, stars, and streak calculations work correctly', () => {
  assert.equal(getLevelInfo(0).level, 1);
  assert.equal(getLevelInfo(225).progressPercent, 50);
  assert.equal(calculateStars(1, false), 3);
  assert.equal(calculateStars(3, true), 2);
  assert.equal(calculateStars(6, true), 1);

  const s1 = computeNextStreak('2026-12-25', 3, new Date('2026-12-26T10:00:00Z'));
  assert.equal(s1.streakDays, 4);
  const s2 = computeNextStreak('2026-12-26', 4, new Date('2026-12-26T15:00:00Z'));
  assert.equal(s2.streakDays, 4);
  const s3 = computeNextStreak('2026-12-20', 4, new Date('2026-12-26T15:00:00Z'));
  assert.equal(s3.streakDays, 1);
});

test('badge evaluator unlocks practice, honest exam, HTML Expert, and 5-track polyglot badges', () => {
  const partial: Record<string, { puzzleId: string; track: 'python' | 'javascript' | 'pygame' | 'tkinter' | 'html'; completedAt: string; attempts: number; usedHint: boolean; stars: number }> = {
    'py-1': { puzzleId: 'py-1', track: 'python', completedAt: '2026-01-01', attempts: 1, usedHint: false, stars: 3 },
    'js-1': { puzzleId: 'js-1', track: 'javascript', completedAt: '2026-01-01', attempts: 1, usedHint: false, stars: 3 },
    'pg-1': { puzzleId: 'pg-1', track: 'pygame', completedAt: '2026-01-01', attempts: 1, usedHint: false, stars: 3 },
    'tk-1': { puzzleId: 'tk-1', track: 'tkinter', completedAt: '2026-01-01', attempts: 2, usedHint: true, stars: 2 },
    'html-1': { puzzleId: 'html-1', track: 'html', completedAt: '2026-01-01', attempts: 1, usedHint: false, stars: 3 },
  };
  const res = evaluateUnlockedBadges(partial, [], {
    practiceSolved: 3,
    examResults: [{ id: 'e1', completedAt: '2026-01-01', score: 3, total: 3, passed: true, secondsUsed: 60, violations: 0, tracks: ['python', 'html'] }],
  });
  assert.ok(res.badges.includes('first_spark'));
  assert.ok(res.badges.includes('polyglot_kid'));
  assert.ok(res.badges.includes('practice_pro'));
  assert.ok(res.badges.includes('honest_scholar'));
  assert.ok(!res.badges.includes('html_king'));
  assert.ok(!res.badges.includes('king_coding_expert'));

  for (let i = 2; i <= 500; i++) {
    partial[`html-${i}`] = { puzzleId: `html-${i}`, track: 'html', completedAt: '2026-01-01', attempts: 1, usedHint: false, stars: 3 };
  }
  const kingHtmlRes = evaluateUnlockedBadges(partial, res.badges);
  assert.ok(kingHtmlRes.badges.includes('html_spark'));
  assert.ok(kingHtmlRes.badges.includes('html_pro'));
  assert.ok(kingHtmlRes.badges.includes('html_king'));
});

test('mergeUserProfiles merges server and IndexedDB snapshots without losing progress', () => {
  const base = {
    id: 'acc-1',
    username: 'maya_kid',
    childName: 'Maya',
    age: 8,
    avatarId: 'bottts:Maya',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-20T00:00:00Z',
    language: 'en' as const,
    dailyLimitMinutes: 45,
    lockAudio: false,
    hasParentPin: true,
    xp: 120,
    completedPuzzles: {
      'py-1': { puzzleId: 'py-1', track: 'python' as const, completedAt: '2026-12-10T00:00:00Z', attempts: 2, usedHint: true, stars: 2 },
    },
    attemptsByPuzzle: { 'py-1': 2 },
    unlockedBadges: ['first_spark'],
    totalPlaySeconds: 180,
    streakDays: 2,
    lastActiveDate: '2026-12-25',
    practiceSolved: 1,
    examResults: [
      { id: 'exam_srv', completedAt: '2026-12-20T00:00:00Z', score: 2, total: 3, passed: true, secondsUsed: 120, violations: 0, tracks: ['python' as const] },
    ],
  };

  const local = {
    ...base,
    xp: 260,
    completedPuzzles: {
      'py-1': { puzzleId: 'py-1', track: 'python' as const, completedAt: '2026-12-10T00:00:00Z', attempts: 1, usedHint: false, stars: 3 },
      'js-1': { puzzleId: 'js-1', track: 'javascript' as const, completedAt: '2026-12-26T00:00:00Z', attempts: 1, usedHint: false, stars: 3 },
    },
    attemptsByPuzzle: { 'py-1': 3, 'js-1': 1 },
    unlockedBadges: ['first_spark', 'practice_pro'],
    totalPlaySeconds: 420,
    streakDays: 3,
    lastActiveDate: '2026-12-26',
    practiceSolved: 3,
    examResults: [
      { id: 'exam_loc', completedAt: '2026-12-26T00:00:00Z', score: 3, total: 3, passed: true, secondsUsed: 80, violations: 0, tracks: ['python' as const, 'javascript' as const] },
    ],
  };

  const merged = mergeUserProfiles(base, local);
  assert.equal(merged.xp, 260);
  assert.equal(merged.totalPlaySeconds, 420);
  assert.equal(merged.streakDays, 3);
  assert.equal(merged.lastActiveDate, '2026-12-26');
  assert.equal(merged.practiceSolved, 3);
  assert.equal(Object.keys(merged.completedPuzzles).length, 2);
  assert.equal(merged.completedPuzzles['py-1'].stars, 3);
  assert.equal(merged.completedPuzzles['py-1'].usedHint, false);
  assert.equal(merged.unlockedBadges.length, 2);
  assert.equal(merged.examResults?.length, 2);
  assert.equal(merged.examResults?.[0].id, 'exam_loc');
});

test('certificate SVG builder escapes untrusted characters and includes stats', () => {
  assert.equal(escapeXml('<script>"&\''), '&lt;script&gt;&quot;&amp;&#39;');
  const code = buildCertificateCode('exam_123456_abcd');
  assert.match(code, /^KM-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

  const svg = buildCertificateSvg({
    childName: 'Maya <Star>',
    age: 9,
    level: 4,
    levelTitle: 'Bug Buster',
    score: 3,
    total: 3,
    secondsUsed: 95,
    violations: 0,
    tracksLabel: 'Python · JavaScript · Pygame',
    issuedDate: 'December 26, 2026',
    certificateCode: code,
    honestAward: true,
  });

  assert.ok(svg.includes('Maya &lt;Star&gt;'));
  assert.ok(!svg.includes('<Star>'));
  assert.ok(svg.includes('HONEST CODER'));
  assert.ok(svg.includes('3/3'));
  assert.ok(svg.includes('1:35'));
  assert.ok(svg.includes(code));
});

test('calculateAgeFromBirthDate validates calendar dates and 5-14 range', () => {
  const ref = new Date(2026, 11, 26, 12, 0, 0);
  const jan2015 = calculateAgeFromBirthDate('2015-01-05', ref);
  assert.equal(jan2015.valid, true);
  assert.equal(jan2015.age, 11);

  const exact = calculateAgeFromBirthDate('2018-12-26', ref);
  assert.equal(exact.valid, true);
  assert.equal(exact.age, 8);

  const dayBefore = calculateAgeFromBirthDate('2018-12-27', ref);
  assert.equal(dayBefore.valid, true);
  assert.equal(dayBefore.age, 7);

  const tooYoung = calculateAgeFromBirthDate('2024-01-01', ref);
  assert.equal(tooYoung.valid, false);
  assert.equal(tooYoung.age, 2);

  const invalidDate = calculateAgeFromBirthDate('2018-02-30', ref);
  assert.equal(invalidDate.valid, false);
});
