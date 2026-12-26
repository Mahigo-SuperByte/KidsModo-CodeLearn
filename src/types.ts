export type TrackId = 'python' | 'javascript' | 'pygame' | 'tkinter';

export type LanguageCode = 'en' | 'bn' | 'hi' | 'es' | 'ja' | 'ko' | 'fr' | 'it';

export type AppScreen = 'startup' | 'hub' | 'track' | 'editor' | 'badges' | 'parental';

export type Difficulty = 'Easy' | 'Medium' | 'Pro' | 'Expert';

export type AgeBand = '5-7' | '8-10' | '11-14';

export interface CompletedPuzzleRecord {
  puzzleId: string;
  track: TrackId;
  completedAt: string;
  attempts: number;
  usedHint: boolean;
  stars: number;
}

export interface UserProfile {
  id: string;
  username: string;
  childName: string;
  age: number;
  avatarId: string;
  createdAt: string;
  updatedAt: string;
  language: LanguageCode;
  dailyLimitMinutes: number;
  lockAudio: boolean;
  hasParentPin: boolean;
  xp: number;
  completedPuzzles: Record<string, CompletedPuzzleRecord>;
  attemptsByPuzzle: Record<string, number>;
  unlockedBadges: string[];
  totalPlaySeconds: number;
  isDemo?: boolean;
}

export interface PygameState {
  bgColor: string;
  spriteColor: string;
  spriteSize: number;
  spriteX: number;
  spriteY: number;
  speedX: number;
  speedY: number;
  score: number;
  shape: 'circle' | 'square' | 'star';
  bouncing: boolean;
}

export interface TkinterWidget {
  type: 'Label' | 'Button' | 'Entry';
  text: string;
  fg?: string;
  bg?: string;
  fontSize?: number;
}

export interface TkinterState {
  title: string;
  bgColor: string;
  width: number;
  height: number;
  widgets: TkinterWidget[];
}

export interface EvaluationResult {
  passed: boolean;
  logs: string[];
  errorMessage?: string;
  hint?: string;
  robotSteps?: number;
  robotMessage?: string;
  robotColor?: string;
  itemsCollected?: string[];
  pygameState?: PygameState;
  tkinterState?: TkinterState;
}

export interface PuzzleDef {
  id: string;
  track: TrackId;
  order: number;
  title: string;
  difficulty: Difficulty;
  xpReward: number;
  goal: string;
  ageTips: Record<AgeBand, string>;
  starterCode: string;
  solutionSnippet: string;
  editorLanguage: 'python' | 'javascript';
  conceptTag: string;
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  accent: 'yellow' | 'pink' | 'white';
}

export interface AudioMixerState {
  musicOn: boolean;
  sfxOn: boolean;
  drums: boolean;
  bass: boolean;
  guitar: boolean;
  volume: number;
}
