import type { CompletedPuzzleRecord, ExamResultRecord, TrackId, UserProfile } from '../types';
import { PUZZLES, TOTAL_PUZZLES } from './puzzles';

export const XP_PER_LEVEL = 150;

export interface LevelInfo {
  level: number;
  title: string;
  currentXp: number;
  levelStartXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

const LEVEL_TITLES = [
  'Starter Spark',
  'Loop Explorer',
  'Script Buddy',
  'Bug Buster',
  'Pixel Coder',
  'Game Builder',
  'GUI Creator',
  'Code Ninja',
  'Logic Hero',
  'Royal Coder',
  'Coding Master',
  'King Coding Expert',
];

export function getLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const levelStartXp = (level - 1) * XP_PER_LEVEL;
  const nextLevelXp = level * XP_PER_LEVEL;
  const progressPercent = Math.min(100, Math.round(((safeXp - levelStartXp) / XP_PER_LEVEL) * 100));
  const title = LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, level - 1)];
  return { level, title, currentXp: safeXp, levelStartXp, nextLevelXp, progressPercent };
}

export function calculateStars(attempts: number, usedHint: boolean): number {
  if (!usedHint && attempts <= 2) return 3;
  if (attempts <= 4) return 2;
  return 1;
}

export function countCompletedInTrack(
  completedPuzzles: Record<string, CompletedPuzzleRecord>,
  track: TrackId
): number {
  const validIds = new Set(PUZZLES.filter((p) => p.track === track).map((p) => p.id));
  return Object.keys(completedPuzzles).filter((id) => validIds.has(id)).length;
}

export function computeNextStreak(prevDate?: string, prevStreak = 0, now = new Date()): { streakDays: number; lastActiveDate: string } {
  const today = now.toISOString().slice(0, 10);
  if (!prevDate) return { streakDays: Math.max(1, prevStreak), lastActiveDate: today };
  if (prevDate === today) return { streakDays: Math.max(1, prevStreak), lastActiveDate: today };
  const prevMs = Date.parse(`${prevDate}T00:00:00Z`);
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  const diffDays = Math.round((todayMs - prevMs) / 86400000);
  if (diffDays === 1) return { streakDays: Math.max(1, prevStreak) + 1, lastActiveDate: today };
  return { streakDays: 1, lastActiveDate: today };
}

export function calculateAgeFromBirthDate(
  birthDateStr: string,
  referenceDate = new Date()
): { valid: boolean; age?: number; error?: string } {
  const trimmed = (birthDateStr || '').trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return { valid: false, error: "Please enter your child's birth date." };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dob = new Date(Date.UTC(year, month - 1, day));
  if (
    dob.getUTCFullYear() !== year ||
    dob.getUTCMonth() !== month - 1 ||
    dob.getUTCDate() !== day
  ) {
    return { valid: false, error: 'Please enter a valid calendar birth date.' };
  }

  const refY = referenceDate.getFullYear();
  const refM = referenceDate.getMonth() + 1;
  const refD = referenceDate.getDate();

  let age = refY - year;
  if (refM < month || (refM === month && refD < day)) {
    age -= 1;
  }

  if (age < 5 || age > 14) {
    return {
      valid: false,
      age,
      error: `Age calculated as ${age}. KidsModo supports ages 5–14 (or switch to Select Age).`,
    };
  }
  return { valid: true, age };
}

export function evaluateUnlockedBadges(
  completedPuzzles: Record<string, CompletedPuzzleRecord>,
  existingBadges: string[],
  extras?: { practiceSolved?: number; examResults?: ExamResultRecord[] }
): { badges: string[]; newlyUnlocked: string[] } {
  const unlocked = new Set(existingBadges);
  const totalCompleted = Object.keys(completedPuzzles).length;
  const pyCount = countCompletedInTrack(completedPuzzles, 'python');
  const jsCount = countCompletedInTrack(completedPuzzles, 'javascript');
  const pgCount = countCompletedInTrack(completedPuzzles, 'pygame');
  const tkCount = countCompletedInTrack(completedPuzzles, 'tkinter');
  const htmlCount = countCompletedInTrack(completedPuzzles, 'html');
  const practiceSolved = extras?.practiceSolved ?? 0;
  const passedCleanExam = (extras?.examResults ?? []).some((e) => e.passed && e.violations === 0);

  const checks: [string, boolean][] = [
    ['first_spark', totalCompleted >= 1],
    ['ten_club', totalCompleted >= 10],
    ['fifty_hero', totalCompleted >= 50],
    ['hundred_legend', totalCompleted >= 100],
    ['python_pal', pyCount >= 5],
    ['python_king', pyCount >= 125],
    ['js_jumper', jsCount >= 5],
    ['js_king', jsCount >= 125],
    ['pygame_maker', pgCount >= 5],
    ['pygame_king', pgCount >= 125],
    ['tkinter_builder', tkCount >= 5],
    ['tkinter_king', tkCount >= 125],
    ['html_spark', htmlCount >= 5],
    ['html_pro', htmlCount >= 100],
    ['html_king', htmlCount >= 500],
    ['polyglot_kid', pyCount >= 1 && jsCount >= 1 && pgCount >= 1 && tkCount >= 1 && htmlCount >= 1],
    ['practice_pro', practiceSolved >= 3],
    ['honest_scholar', passedCleanExam],
    ['king_coding_expert', totalCompleted >= TOTAL_PUZZLES],
  ];

  const newlyUnlocked: string[] = [];
  for (const [id, ok] of checks) {
    if (ok && !unlocked.has(id)) {
      unlocked.add(id);
      newlyUnlocked.push(id);
    }
  }
  return { badges: Array.from(unlocked), newlyUnlocked };
}

export function buildProgressCsv(user: UserProfile): string {
  const safeCell = (val: unknown): string => {
    let str = String(val ?? '');
    if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
    return `"${str.replace(/"/g, '""')}"`;
  };
  const levelInfo = getLevelInfo(user.xp);
  const headers = ['Child Name', 'Age', 'Level', 'Level Title', 'XP', 'Streak Days', 'Track', 'Puzzle ID', 'Stars', 'Attempts', 'Used Hint', 'Completed At'];
  const completed = Object.values(user.completedPuzzles);
  const rows = completed.length
    ? completed.map((c) =>
        [user.childName, user.age, levelInfo.level, levelInfo.title, user.xp, user.streakDays || 1, c.track, c.puzzleId, c.stars, c.attempts, c.usedHint ? 'Yes' : 'No', c.completedAt]
          .map(safeCell)
          .join(',')
      )
    : [[user.childName, user.age, levelInfo.level, levelInfo.title, user.xp, user.streakDays || 1, 'none', 'none', 0, 0, 'No', new Date().toISOString()].map(safeCell).join(',')];
  return [headers.join(','), ...rows].join('\n');
}
