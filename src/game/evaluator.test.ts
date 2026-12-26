import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES } from './puzzles';
import { evaluatePuzzleCode } from './evaluator';
import { calculateStars, evaluateUnlockedBadges, getLevelInfo } from './progression';

test('every puzzle solutionSnippet passes its own evaluator', () => {
  for (const puzzle of PUZZLES) {
    const result = evaluatePuzzleCode(puzzle.id, puzzle.solutionSnippet);
    assert.equal(
      result.passed,
      true,
      `Expected solution for ${puzzle.id} to pass, got error: ${result.errorMessage}`
    );
  }
});

test('empty code fails cleanly with message', () => {
  const result = evaluatePuzzleCode('py-1', '   ');
  assert.equal(result.passed, false);
  assert.ok(result.errorMessage && result.errorMessage.length > 0);
});

test('starter code fails on incomplete puzzles', () => {
  for (const puzzle of PUZZLES) {
    const result = evaluatePuzzleCode(puzzle.id, puzzle.starterCode);
    assert.equal(result.passed, false, `Expected starterCode for ${puzzle.id} to not pass yet`);
  }
});

test('pygame parser updates visual sprite state accurately', () => {
  const result = evaluatePuzzleCode(
    'pg-4',
    'import pygame\nscreen.fill("yellow")\nscore = 120\nspeed_x = 6\nspeed_y = 4\nshape = "star"\nsize = 44\n'
  );
  assert.equal(result.passed, true);
  assert.equal(result.pygameState?.bgColor, '#FFE135');
  assert.equal(result.pygameState?.score, 120);
  assert.equal(result.pygameState?.shape, 'star');
  assert.equal(result.pygameState?.bouncing, true);
});

test('tkinter parser extracts Label, Entry, and Button widgets', () => {
  const result = evaluatePuzzleCode(
    'tk-4',
    'import tkinter as tk\nroot = tk.Tk()\nroot.title("My App")\ntk.Label(root, text="Hi").pack()\ntk.Entry(root).pack()\ntk.Button(root, text="Go", bg="pink").pack()'
  );
  assert.equal(result.passed, true);
  assert.equal(result.tkinterState?.widgets.length, 3);
  assert.equal(result.tkinterState?.title, 'My App');
});

test('level and star calculations work correctly', () => {
  const l1 = getLevelInfo(0);
  assert.equal(l1.level, 1);
  assert.equal(l1.progressPercent, 0);

  const l2 = getLevelInfo(225);
  assert.equal(l2.level, 2);
  assert.equal(l2.progressPercent, 50);

  assert.equal(calculateStars(1, false), 3);
  assert.equal(calculateStars(3, true), 2);
  assert.equal(calculateStars(6, true), 1);
});

test('badge evaluator unlocks First Spark, Polyglot Kid, and Coding Expert', () => {
  const partial = {
    'py-1': { puzzleId: 'py-1', track: 'python' as const, completedAt: '2026-01-01', attempts: 1, usedHint: false, stars: 3 },
    'js-1': { puzzleId: 'js-1', track: 'javascript' as const, completedAt: '2026-01-01', attempts: 1, usedHint: false, stars: 3 },
    'pg-1': { puzzleId: 'pg-1', track: 'pygame' as const, completedAt: '2026-01-01', attempts: 1, usedHint: false, stars: 3 },
    'tk-1': { puzzleId: 'tk-1', track: 'tkinter' as const, completedAt: '2026-01-01', attempts: 2, usedHint: true, stars: 2 },
  };
  const res = evaluateUnlockedBadges(partial, []);
  assert.ok(res.badges.includes('first_spark'));
  assert.ok(res.badges.includes('polyglot_kid'));
  assert.ok(res.badges.includes('hint_free_pro'));
  assert.ok(!res.badges.includes('coding_expert'));
});
