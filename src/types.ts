export type TrackId = 'python' | 'javascript' | 'pygame' | 'tkinter' | 'html';

export type LanguageCode = 'en' | 'bn' | 'hi' | 'es' | 'ja' | 'ko' | 'fr' | 'it';

export type AppScreen =
  | 'startup'
  | 'hub'
  | 'track'
  | 'editor'
  | 'practice'
  | 'exam'
  | 'badges'
  | 'parental';

export type Difficulty = 'Easy' | 'Medium' | 'Pro' | 'Expert' | 'King';

export type AgeBand = '5-7' | '8-10' | '11-14';

export type MusicPatternId = 'sunny' | 'arcade' | 'chill';

export interface CompletedPuzzleRecord {
  puzzleId: string;
  track: TrackId;
  completedAt: string;
  attempts: number;
  usedHint: boolean;
  stars: number;
}

export interface ExamResultRecord {
  id: string;
  completedAt: string;
  score: number;
  total: number;
  passed: boolean;
  secondsUsed: number;
  violations: number;
  tracks: TrackId[];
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
  streakDays?: number;
  lastActiveDate?: string;
  birthDate?: string;
  practiceSolved?: number;
  examResults?: ExamResultRecord[];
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

export interface HtmlElementNode {
  tag: 'h1' | 'h2' | 'p' | 'strong' | 'a' | 'button' | 'li' | 'input' | 'div';
  text: string;
  href?: string;
  bgColor?: string;
  textColor?: string;
}

export interface HtmlState {
  pageTitle: string;
  bgColor: string;
  elements: HtmlElementNode[];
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
  htmlState?: HtmlState;
}

export interface PuzzleDef {
  id: string;
  track: TrackId;
  order: number;
  unit?: number;
  unitTitle?: string;
  title: string;
  difficulty: Difficulty;
  xpReward: number;
  goal: string;
  ageTips: Record<AgeBand, string>;
  starterCode: string;
  solutionSnippet: string;
  editorLanguage: 'python' | 'javascript' | 'html';
  conceptTag: string;
  expectedCheck?: {
    kind:
      | 'py_print_contains'
      | 'py_var_num'
      | 'py_loop_range'
      | 'py_def_print'
      | 'py_list_len'
      | 'py_if_threshold'
      | 'js_log_contains'
      | 'js_var_num'
      | 'js_array_len'
      | 'js_loop_count'
      | 'js_fn_if'
      | 'pg_color'
      | 'pg_size_min'
      | 'pg_speed_min'
      | 'pg_score_shape'
      | 'tk_title'
      | 'tk_label_text'
      | 'tk_button_color'
      | 'tk_full_form'
      | 'html_heading'
      | 'html_paragraph'
      | 'html_button_link'
      | 'html_list'
      | 'html_style_card'
      | 'html_full_page';
    token?: string;
    num?: number;
    minNum?: number;
    shape?: 'circle' | 'square' | 'star';
  };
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
  pattern: MusicPatternId;
  volume: number;
}
