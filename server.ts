import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();
try {
  fs.appendFileSync('/tmp/km-dev-diag.log', `\n[${new Date().toISOString()}] pid=${process.pid} uid=${process.getuid?.()} argv=${JSON.stringify(process.argv)} NODE_ENV=${process.env.NODE_ENV} PORT=${process.env.PORT} NGINX_PORT=${process.env.NGINX_PORT} DEFAULT_APP_PORT=${process.env.DEFAULT_APP_PORT}\n`);
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP', 'exit'] as const) {
    process.on(sig, (arg) => {
      try { fs.appendFileSync('/tmp/km-dev-diag.log', `[${new Date().toISOString()}] EVENT ${sig} arg=${arg}\n`); } catch {}
    });
  }
} catch {}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDevFlag = process.argv.includes('--dev');
const isProdEnv = !isDevFlag && process.env.NODE_ENV === 'production';
const rawPort = Number(process.env.PORT || 0);
const nginxPort = Number(process.env.NGINX_PORT || 0);
const defaultAppPort = Number(process.env.DEFAULT_APP_PORT || process.env.APP_PORT || 3000);
const PORT =
  isProdEnv && rawPort > 0 && rawPort !== nginxPort
    ? rawPort
    : defaultAppPort;
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const MAX_BODY_BYTES = '256kb';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const VALID_LANGUAGES = new Set(['en', 'bn', 'hi', 'es', 'ja', 'ko', 'fr', 'it']);

type CompletedPuzzleRecord = {
  puzzleId: string;
  track: string;
  completedAt: string;
  attempts: number;
  usedHint: boolean;
  stars: number;
};

type ExamResultRecord = {
  id: string;
  completedAt: string;
  score: number;
  total: number;
  passed: boolean;
  secondsUsed: number;
  violations: number;
  tracks: string[];
};

type StoredAccount = {
  id: string;
  username: string;
  childName: string;
  age: number;
  avatarId: string;
  passwordHash: string;
  parentPinHash: string;
  createdAt: string;
  updatedAt: string;
  language: string;
  dailyLimitMinutes: number;
  lockAudio: boolean;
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
};

type StoredSession = {
  tokenHash: string;
  accountId: string;
  createdAt: number;
  expiresAt: number;
};

type PublicUser = {
  id: string;
  username: string;
  childName: string;
  age: number;
  avatarId: string;
  createdAt: string;
  updatedAt: string;
  language: string;
  dailyLimitMinutes: number;
  lockAudio: boolean;
  hasParentPin: boolean;
  xp: number;
  completedPuzzles: Record<string, CompletedPuzzleRecord>;
  attemptsByPuzzle: Record<string, number>;
  unlockedBadges: string[];
  totalPlaySeconds: number;
  streakDays: number;
  lastActiveDate: string;
  birthDate?: string;
  practiceSolved: number;
  examResults: ExamResultRecord[];
};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  ensureDataDir();
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  const tmpPath = `${resolved}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, resolved);
}

function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifySecret(secret: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(secret, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function sanitizeUser(account: StoredAccount): PublicUser {
  return {
    id: account.id,
    username: account.username,
    childName: account.childName,
    age: account.age,
    avatarId: account.avatarId,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
    language: account.language,
    dailyLimitMinutes: account.dailyLimitMinutes,
    lockAudio: account.lockAudio,
    hasParentPin: Boolean(account.parentPinHash),
    xp: account.xp,
    completedPuzzles: account.completedPuzzles || {},
    attemptsByPuzzle: account.attemptsByPuzzle || {},
    unlockedBadges: account.unlockedBadges || [],
    totalPlaySeconds: account.totalPlaySeconds || 0,
    streakDays: account.streakDays || 0,
    lastActiveDate: account.lastActiveDate || '',
    birthDate: account.birthDate || undefined,
    practiceSolved: account.practiceSolved || 0,
    examResults: Array.isArray(account.examResults) ? account.examResults : [],
  };
}

function normalizeUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

function isValidUsername(username: string): boolean {
  return /^[a-z0-9._@-]{3,48}$/.test(username);
}

function csvSafeCell(val: unknown): string {
  let str = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

// In-memory rate limiter for auth and PIN verification endpoints
const rateAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxAttempts = 15, windowMs = 5 * 60 * 1000): boolean {
  const now = Date.now();
  const entry = rateAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    rateAttempts.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxAttempts) {
    return false;
  }
  entry.count += 1;
  return true;
}

ensureDataDir();

let accounts: StoredAccount[] = readJsonFile<StoredAccount[]>(ACCOUNTS_FILE, []);
let sessions: StoredSession[] = readJsonFile<StoredSession[]>(SESSIONS_FILE, []).filter(
  (s) => s.expiresAt > Date.now()
);

function persistAccounts(): void {
  writeJsonAtomic(ACCOUNTS_FILE, accounts);
}

function persistSessions(): void {
  sessions = sessions.filter((s) => s.expiresAt > Date.now());
  writeJsonAtomic(SESSIONS_FILE, sessions);
}

function createSession(accountId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  sessions.push({
    tokenHash: hashToken(token),
    accountId,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  persistSessions();
  return token;
}

function getAuthenticatedAccount(req: express.Request): StoredAccount | null {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (token.length < 32) return null;
  const tokenHash = hashToken(token);
  const now = Date.now();
  const session = sessions.find((s) => s.tokenHash === tokenHash && s.expiresAt > now);
  if (!session) return null;
  return accounts.find((a) => a.id === session.accountId) || null;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: MAX_BODY_BYTES }));

// Health check for Render, EdgeOne, Docker, and local monitoring
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'KidsModo CodeLearn',
    accountsCount: accounts.length,
    storageReady: fs.existsSync(DATA_DIR),
  });
});

// Sign Up
app.post('/api/auth/signup', (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`signup:${clientIp}`, 20)) {
    res.status(429).json({ error: 'Too many signup attempts. Please wait a minute and try again.' });
    return;
  }

  const username = normalizeUsername(req.body?.username);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const childName = typeof req.body?.childName === 'string' ? req.body.childName.trim().slice(0, 32) : '';
  const age = Number(req.body?.age);
  const parentPin = typeof req.body?.parentPin === 'string' ? req.body.parentPin.trim() : '';
  const avatarId = typeof req.body?.avatarId === 'string' && /^[a-zA-Z0-9_.: -]{1,64}$/.test(req.body.avatarId)
    ? req.body.avatarId.trim()
    : 'bottts:KidsModo';
  const language = VALID_LANGUAGES.has(req.body?.language) ? String(req.body.language) : 'en';
  const birthDate = typeof req.body?.birthDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.birthDate.trim())
    ? req.body.birthDate.trim()
    : undefined;

  if (!isValidUsername(username)) {
    res.status(400).json({ error: 'Username or email must be 3–48 characters (letters, numbers, ., _, -, @).' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }
  if (childName.length < 1) {
    res.status(400).json({ error: "Please enter the child's name." });
    return;
  }
  if (!Number.isInteger(age) || age < 5 || age > 14) {
    res.status(400).json({ error: 'Please pick an age between 5 and 14.' });
    return;
  }
  if (!/^\d{4}$/.test(parentPin)) {
    res.status(400).json({ error: 'Parent PIN must be exactly 4 digits.' });
    return;
  }

  if (accounts.some((a) => a.username === username)) {
    res.status(409).json({ error: 'An account with this username already exists. Try signing in!' });
    return;
  }

  const nowIso = new Date().toISOString();
  const newAccount: StoredAccount = {
    id: crypto.randomUUID(),
    username,
    childName,
    age,
    avatarId,
    passwordHash: hashSecret(password),
    parentPinHash: hashSecret(parentPin),
    createdAt: nowIso,
    updatedAt: nowIso,
    language,
    dailyLimitMinutes: 45,
    lockAudio: false,
    xp: 0,
    completedPuzzles: {},
    attemptsByPuzzle: {},
    unlockedBadges: [],
    totalPlaySeconds: 0,
    streakDays: 0,
    lastActiveDate: '',
    birthDate,
    practiceSolved: 0,
    examResults: [],
  };

  accounts.push(newAccount);
  persistAccounts();

  const token = createSession(newAccount.id);
  res.status(201).json({
    token,
    user: sanitizeUser(newAccount),
  });
});

// Sign In
app.post('/api/auth/signin', (req, res) => {
  const clientIp = req.ip || 'unknown';
  const username = normalizeUsername(req.body?.username);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!checkRateLimit(`signin:${clientIp}:${username}`, 12)) {
    res.status(429).json({ error: 'Too many sign-in tries. Wait a few minutes and try again.' });
    return;
  }

  if (!username || !password) {
    res.status(400).json({ error: 'Please enter both username and password.' });
    return;
  }

  const account = accounts.find((a) => a.username === username);
  if (!account || !verifySecret(password, account.passwordHash)) {
    res.status(401).json({ error: 'Wrong username or password. Please check and try again.' });
    return;
  }

  const token = createSession(account.id);
  res.json({
    token,
    user: sanitizeUser(account),
  });
});

// Sign Out
app.post('/api/auth/signout', (req, res) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    if (token) {
      const tokenHash = hashToken(token);
      sessions = sessions.filter((s) => s.tokenHash !== tokenHash);
      persistSessions();
    }
  }
  res.json({ ok: true });
});

// Get Profile
app.get('/api/profile', (req, res) => {
  const account = getAuthenticatedAccount(req);
  if (!account) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }
  res.json({ user: sanitizeUser(account) });
});

// Update Progress
app.put('/api/profile/progress', (req, res) => {
  const account = getAuthenticatedAccount(req);
  if (!account) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }

  const body = req.body || {};

  if (typeof body.xp === 'number' && Number.isFinite(body.xp) && body.xp >= 0 && body.xp <= 1000000) {
    account.xp = Math.max(account.xp, Math.floor(body.xp));
  }

  if (typeof body.totalPlaySeconds === 'number' && Number.isFinite(body.totalPlaySeconds) && body.totalPlaySeconds >= 0 && body.totalPlaySeconds <= 10000000) {
    account.totalPlaySeconds = Math.max(account.totalPlaySeconds, Math.floor(body.totalPlaySeconds));
  }

  if (typeof body.language === 'string' && VALID_LANGUAGES.has(body.language)) {
    account.language = body.language;
  }

  if (typeof body.avatarId === 'string' && /^[a-zA-Z0-9_.: -]{1,64}$/.test(body.avatarId)) {
    account.avatarId = body.avatarId.trim();
  }

  if (body.completedPuzzles && typeof body.completedPuzzles === 'object' && !Array.isArray(body.completedPuzzles)) {
    const allowedTracks = new Set(['python', 'javascript', 'pygame', 'tkinter', 'html']);
    for (const [id, rec] of Object.entries(body.completedPuzzles)) {
      if (!/^[a-z0-9_-]{1,40}$/.test(id) || !rec || typeof rec !== 'object') continue;
      const r = rec as Partial<CompletedPuzzleRecord>;
      const track = typeof r.track === 'string' && allowedTracks.has(r.track) ? r.track : 'python';
      const existing = account.completedPuzzles[id];
      const nextStars = typeof r.stars === 'number' ? Math.min(3, Math.max(1, Math.floor(r.stars))) : 1;
      const nextAttempts = typeof r.attempts === 'number' ? Math.max(1, Math.min(999, Math.floor(r.attempts))) : 1;
      account.completedPuzzles[id] = {
        puzzleId: id,
        track,
        completedAt: existing?.completedAt || (typeof r.completedAt === 'string' ? r.completedAt.slice(0, 40) : new Date().toISOString()),
        attempts: existing ? Math.max(existing.attempts, nextAttempts) : nextAttempts,
        usedHint: existing ? (existing.usedHint && Boolean(r.usedHint)) : Boolean(r.usedHint),
        stars: existing ? Math.max(existing.stars, nextStars) : nextStars,
      };
    }
  }

  if (body.attemptsByPuzzle && typeof body.attemptsByPuzzle === 'object' && !Array.isArray(body.attemptsByPuzzle)) {
    for (const [id, val] of Object.entries(body.attemptsByPuzzle)) {
      if (!/^[a-z0-9_-]{1,40}$/.test(id)) continue;
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0 && val <= 999) {
        account.attemptsByPuzzle[id] = Math.max(account.attemptsByPuzzle[id] || 0, Math.floor(val));
      }
    }
  }

  if (Array.isArray(body.unlockedBadges)) {
    const merged = new Set(account.unlockedBadges);
    for (const badgeId of body.unlockedBadges) {
      if (typeof badgeId === 'string' && /^[a-z0-9_-]{1,40}$/.test(badgeId)) {
        merged.add(badgeId);
      }
    }
    account.unlockedBadges = Array.from(merged);
  }

  if (typeof body.streakDays === 'number' && Number.isFinite(body.streakDays) && body.streakDays >= 0 && body.streakDays <= 36500) {
    account.streakDays = Math.floor(body.streakDays);
  }

  if (typeof body.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.lastActiveDate)) {
    if (!account.lastActiveDate || body.lastActiveDate >= account.lastActiveDate) {
      account.lastActiveDate = body.lastActiveDate;
    }
  }

  if (typeof body.practiceSolved === 'number' && Number.isFinite(body.practiceSolved) && body.practiceSolved >= 0 && body.practiceSolved <= 100000) {
    account.practiceSolved = Math.max(account.practiceSolved || 0, Math.floor(body.practiceSolved));
  }

  if (Array.isArray(body.examResults)) {
    const allowedTracks = new Set(['python', 'javascript', 'pygame', 'tkinter', 'html']);
    const existingList = Array.isArray(account.examResults) ? account.examResults : [];
    const byId = new Map<string, ExamResultRecord>();
    for (const item of existingList) {
      if (item && typeof item.id === 'string') byId.set(item.id, item);
    }
    for (const raw of body.examResults) {
      if (!raw || typeof raw !== 'object') continue;
      const r = raw as Partial<ExamResultRecord>;
      const id = typeof r.id === 'string' && /^[a-zA-Z0-9_-]{4,64}$/.test(r.id) ? r.id : '';
      if (!id || byId.has(id)) continue;
      const total = typeof r.total === 'number' ? Math.max(1, Math.min(20, Math.floor(r.total))) : 3;
      const score = typeof r.score === 'number' ? Math.max(0, Math.min(total, Math.floor(r.score))) : 0;
      const secondsUsed = typeof r.secondsUsed === 'number' ? Math.max(0, Math.min(7200, Math.floor(r.secondsUsed))) : 0;
      const violations = typeof r.violations === 'number' ? Math.max(0, Math.min(99, Math.floor(r.violations))) : 0;
      const tracks = Array.isArray(r.tracks)
        ? r.tracks.filter((tr): tr is string => typeof tr === 'string' && allowedTracks.has(tr)).slice(0, 10)
        : [];
      byId.set(id, {
        id,
        completedAt: typeof r.completedAt === 'string' ? r.completedAt.slice(0, 40) : new Date().toISOString(),
        score,
        total,
        passed: Boolean(r.passed),
        secondsUsed,
        violations,
        tracks,
      });
    }
    account.examResults = Array.from(byId.values())
      .sort((a, b) => (b.completedAt > a.completedAt ? 1 : -1))
      .slice(0, 100);
  }

  account.updatedAt = new Date().toISOString();
  persistAccounts();

  res.json({ user: sanitizeUser(account) });
});

// Verify Parent PIN
app.post('/api/parents/verify-pin', (req, res) => {
  const account = getAuthenticatedAccount(req);
  if (!account) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }
  if (!checkRateLimit(`pin:${account.id}`, 10)) {
    res.status(429).json({ error: 'Too many PIN attempts. Please wait a few minutes.' });
    return;
  }

  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  if (!/^\d{4}$/.test(pin)) {
    res.status(400).json({ error: 'PIN must be 4 digits.' });
    return;
  }

  if (!account.parentPinHash) {
    account.parentPinHash = hashSecret(pin);
    account.updatedAt = new Date().toISOString();
    persistAccounts();
    res.json({ verified: true, user: sanitizeUser(account) });
    return;
  }

  if (!verifySecret(pin, account.parentPinHash)) {
    res.status(403).json({ error: 'Incorrect Parent PIN.' });
    return;
  }

  res.json({ verified: true });
});

// Update Parental Settings (PIN required)
app.put('/api/parents/settings', (req, res) => {
  const account = getAuthenticatedAccount(req);
  if (!account) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }

  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  if (!verifySecret(pin, account.parentPinHash)) {
    res.status(403).json({ error: 'Incorrect Parent PIN.' });
    return;
  }

  if (typeof req.body?.dailyLimitMinutes === 'number') {
    account.dailyLimitMinutes = Math.min(180, Math.max(10, Math.floor(req.body.dailyLimitMinutes)));
  }
  if (typeof req.body?.lockAudio === 'boolean') {
    account.lockAudio = req.body.lockAudio;
  }
  if (typeof req.body?.childName === 'string' && req.body.childName.trim().length >= 1) {
    account.childName = req.body.childName.trim().slice(0, 32);
  }
  if (typeof req.body?.age === 'number' && Number.isInteger(req.body.age) && req.body.age >= 5 && req.body.age <= 14) {
    account.age = req.body.age;
  }
  if (req.body?.birthDate === null || req.body?.birthDate === '') {
    account.birthDate = undefined;
  } else if (typeof req.body?.birthDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.birthDate.trim())) {
    account.birthDate = req.body.birthDate.trim();
  }
  if (typeof req.body?.newPin === 'string' && /^\d{4}$/.test(req.body.newPin.trim())) {
    account.parentPinHash = hashSecret(req.body.newPin.trim());
  }

  account.updatedAt = new Date().toISOString();
  persistAccounts();
  res.json({ user: sanitizeUser(account) });
});

// Export Progress Report (JSON or CSV)
app.get('/api/parents/report', (req, res) => {
  const account = getAuthenticatedAccount(req);
  if (!account) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }

  const pinHeader = String(req.headers['x-parent-pin'] || '').trim();
  if (!verifySecret(pinHeader, account.parentPinHash)) {
    res.status(403).json({ error: 'Parent PIN required to export report.' });
    return;
  }

  const completedList = Object.values(account.completedPuzzles);
  const format = String(req.query.format || 'json').toLowerCase();
  const level = Math.floor(account.xp / 150) + 1;

  if (format === 'csv') {
    const header = ['Child Name', 'Age', 'Level', 'XP', 'Streak Days', 'Practice Solved', 'Track', 'Puzzle ID', 'Stars', 'Attempts', 'Used Hint', 'Completed At'];
    const rows = completedList.length
      ? completedList.map((p) =>
          [
            account.childName,
            account.age,
            level,
            account.xp,
            account.streakDays || 0,
            account.practiceSolved || 0,
            p.track,
            p.puzzleId,
            p.stars,
            p.attempts,
            p.usedHint ? 'Yes' : 'No',
            p.completedAt,
          ]
            .map(csvSafeCell)
            .join(',')
        )
      : [
          [account.childName, account.age, level, account.xp, account.streakDays || 0, account.practiceSolved || 0, 'none', 'none', 0, 0, 'No', new Date().toISOString()]
            .map(csvSafeCell)
            .join(','),
        ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="kidsmodo-report-${account.username.replace(/[^a-z0-9]/g, '')}.csv"`);
    res.send([header.join(','), ...rows].join('\n'));
    return;
  }

  res.json({
    generatedAt: new Date().toISOString(),
    childName: account.childName,
    username: account.username,
    age: account.age,
    level,
    xp: account.xp,
    streakDays: account.streakDays || 0,
    lastActiveDate: account.lastActiveDate || '',
    practiceSolved: account.practiceSolved || 0,
    examResults: Array.isArray(account.examResults) ? account.examResults : [],
    totalPlaySeconds: account.totalPlaySeconds,
    dailyLimitMinutes: account.dailyLimitMinutes,
    badgesCount: account.unlockedBadges.length,
    unlockedBadges: account.unlockedBadges,
    completedPuzzles: completedList,
  });
});

// Unknown API route handler
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer(): Promise<void> {
  const isProd = isProdEnv;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const enableHmr = process.env.DISABLE_HMR !== 'true' && !process.env.NGINX_PORT;
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: enableHmr,
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const publicDir = path.resolve(__dirname, 'public');
    if (fs.existsSync(publicDir)) {
      app.use(express.static(publicDir));
    }
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`KidsModo CodeLearn server running on http://localhost:${PORT}`);
  });
  server.on('error', (err: NodeJS.ErrnoException) => {
    console.error(`Server failed to bind port ${PORT}:`, err.message);
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
