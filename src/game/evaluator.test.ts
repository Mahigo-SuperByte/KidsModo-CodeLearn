import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES, TOTAL_PUZZLES } from './puzzles';
import { evaluatePuzzleCode, previewSandboxCode } from './evaluator';
import { calculateStars, computeNextStreak, evaluateUnlockedBadges, getLevelInfo } from './progression';

test('curriculum contains exactly 500 minigames (125 per track)', () => {
  assert.equal(TOTAL_PUZZLES, 500);
  assert.equal(PUZZLES.length, 500);
  for (const track of ['python', 'javascript', 'pygame', 'tkinter']) {
    assert.equal(PUZZLES.filter((p) => p.track === track).length, 125);
  }
});

test('all 500 puzzle solutionSnippets pass their evaluator', () => {
  for (const puzzle of PUZZLES) {
    const result = evaluatePuzzleCode(puzzle.id, puzzle.solutionSnippet);
    assert.equal(result.passed, true, `Expected ${puzzle.id} solution to pass, got: ${result.errorMessage}`);
  }
});

test('all 500 starterCodes fail before editing', () => {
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

test('practice sandbox preview renders outputs across tracks', () => {
  const py = previewSandboxCode('python', 'print("Yay!")');
  assert.equal(py.passed, true);
  assert.equal(py.logs[0], 'Yay!');
  const pg = previewSandboxCode('pygame', 'screen.fill("yellow")\nscore = 90');
  assert.equal(pg.pygameState?.bgColor, '#FFE135');
  assert.equal(pg.pygameState?.score, 90);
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

test('badge evaluator unlocks practice, honest exam, and polyglot badges', () => {
  const partial = {
    'py-1': { puzzleId: 'py-1', track: 'python' as const, completedAt: '2026-01-01', attempts: 1, usedHint: false, stars: 3 },
    'js-1': { puzzleId: 'js-1', track: 'javascript' as const, completedAt: '2026-01-01', attempts: 1, usedHint: false, stars: 3 },
    'pg-1': { puzzleId: 'pg-1', track: 'pygame' as const, completedAt: '2026-01-01', attempts: 1, usedHint: false, stars: 3 },
    'tk-1': { puzzleId: 'tk-1', track: 'tkinter' as const, completedAt: '2026-01-01', attempts: 2, usedHint: true, stars: 2 },
  };
  const res = evaluateUnlockedBadges(partial, [], {
    practiceSolved: 3,
    examResults: [{ id: 'e1', completedAt: '2026-01-01', score: 3, total: 3, passed: true, secondsUsed: 60, violations: 0, tracks: ['python'] }],
  });
  assert.ok(res.badges.includes('first_spark'));
  assert.ok(res.badges.includes('polyglot_kid'));
  assert.ok(res.badges.includes('practice_pro'));
  assert.ok(res.badges.includes('honest_scholar'));
  assert.ok(!res.badges.includes('king_coding_expert'));
});
