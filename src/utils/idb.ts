import type { CompletedPuzzleRecord, ExamResultRecord, TrackId, UserProfile } from '../types';

const DB_NAME = 'kidsmodo_codelearn_db';
const DB_VERSION = 1;
const STORE_ACCOUNTS = 'accounts';
const STORE_META = 'meta';
const KEY_ACTIVE_ACCOUNT = 'active_account_id';
const KEY_LAST_USERNAME = 'last_username';

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB not available'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ACCOUNTS)) {
        db.createObjectStore(STORE_ACCOUNTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

// Never persist passwords or Bearer tokens in IndexedDB—strip any unexpected sensitive keys
function sanitizeProfileForStorage(user: UserProfile): UserProfile {
  return {
    id: user.id,
    username: user.username,
    childName: user.childName,
    age: user.age,
    avatarId: user.avatarId,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    language: user.language,
    dailyLimitMinutes: user.dailyLimitMinutes,
    lockAudio: user.lockAudio,
    hasParentPin: user.hasParentPin,
    xp: Math.max(0, Math.floor(user.xp || 0)),
    completedPuzzles: user.completedPuzzles || {},
    attemptsByPuzzle: user.attemptsByPuzzle || {},
    unlockedBadges: Array.isArray(user.unlockedBadges) ? Array.from(new Set(user.unlockedBadges)) : [],
    totalPlaySeconds: Math.max(0, Math.floor(user.totalPlaySeconds || 0)),
    streakDays: Math.max(0, Math.floor(user.streakDays || 0)),
    lastActiveDate: user.lastActiveDate || '',
    birthDate: typeof user.birthDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(user.birthDate) ? user.birthDate : undefined,
    practiceSolved: Math.max(0, Math.floor(user.practiceSolved || 0)),
    examResults: Array.isArray(user.examResults) ? user.examResults.slice(0, 100) : [],
    isDemo: Boolean(user.isDemo),
  };
}

// Pure merge helper: keeps the best/union of progress between server and local IndexedDB snapshot
export function mergeUserProfiles(serverUser: UserProfile, localUser: UserProfile | null): UserProfile {
  if (!localUser || localUser.id !== serverUser.id) {
    return sanitizeProfileForStorage(serverUser);
  }

  const completedPuzzles: Record<string, CompletedPuzzleRecord> = { ...(serverUser.completedPuzzles || {}) };
  for (const [id, loc] of Object.entries(localUser.completedPuzzles || {})) {
    const srv = completedPuzzles[id];
    if (!srv) {
      completedPuzzles[id] = loc;
    } else {
      completedPuzzles[id] = {
        ...srv,
        stars: Math.max(srv.stars, loc.stars),
        attempts: Math.max(srv.attempts, loc.attempts),
        usedHint: srv.usedHint && loc.usedHint,
        completedAt: srv.completedAt <= loc.completedAt ? srv.completedAt : loc.completedAt,
      };
    }
  }

  const attemptsByPuzzle: Record<string, number> = { ...(serverUser.attemptsByPuzzle || {}) };
  for (const [id, count] of Object.entries(localUser.attemptsByPuzzle || {})) {
    attemptsByPuzzle[id] = Math.max(attemptsByPuzzle[id] || 0, count || 0);
  }

  const examById = new Map<string, ExamResultRecord>();
  for (const ex of [...(serverUser.examResults || []), ...(localUser.examResults || [])]) {
    if (ex && ex.id && !examById.has(ex.id)) {
      examById.set(ex.id, ex);
    }
  }
  const examResults = Array.from(examById.values())
    .sort((a, b) => (b.completedAt > a.completedAt ? 1 : -1))
    .slice(0, 100);

  const mergedLastDate =
    (localUser.lastActiveDate || '') > (serverUser.lastActiveDate || '')
      ? localUser.lastActiveDate || ''
      : serverUser.lastActiveDate || '';
  const mergedStreak =
    mergedLastDate === (localUser.lastActiveDate || '') && mergedLastDate === (serverUser.lastActiveDate || '')
      ? Math.max(serverUser.streakDays || 0, localUser.streakDays || 0)
      : mergedLastDate === (localUser.lastActiveDate || '')
      ? localUser.streakDays || 0
      : serverUser.streakDays || 0;

  return sanitizeProfileForStorage({
    ...serverUser,
    xp: Math.max(serverUser.xp || 0, localUser.xp || 0),
    totalPlaySeconds: Math.max(serverUser.totalPlaySeconds || 0, localUser.totalPlaySeconds || 0),
    practiceSolved: Math.max(serverUser.practiceSolved || 0, localUser.practiceSolved || 0),
    streakDays: mergedStreak,
    lastActiveDate: mergedLastDate,
    birthDate: serverUser.birthDate || localUser.birthDate,
    completedPuzzles,
    attemptsByPuzzle,
    unlockedBadges: Array.from(new Set([...(serverUser.unlockedBadges || []), ...(localUser.unlockedBadges || [])])),
    examResults,
  });
}

export async function saveAccountToIdb(user: UserProfile, setAsActive = true): Promise<void> {
  const clean = sanitizeProfileForStorage(user);
  if (!hasIndexedDb()) {
    try {
      window.localStorage.setItem(`km_idb_fallback_${clean.id}`, JSON.stringify(clean));
      if (setAsActive) window.localStorage.setItem('km_active_account_id', clean.id);
    } catch {
      // Ignore storage errors
    }
    return;
  }

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_ACCOUNTS, STORE_META], 'readwrite');
      tx.objectStore(STORE_ACCOUNTS).put(clean);
      if (setAsActive) {
        tx.objectStore(STORE_META).put({ key: KEY_ACTIVE_ACCOUNT, value: clean.id });
      }
      if (!clean.isDemo && clean.username) {
        tx.objectStore(STORE_META).put({ key: KEY_LAST_USERNAME, value: clean.username });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to save account'));
    });
    db.close();
  } catch {
    try {
      window.localStorage.setItem(`km_idb_fallback_${clean.id}`, JSON.stringify(clean));
    } catch {
      // Ignore fallback errors
    }
  }
}

export async function loadAccountFromIdb(accountId: string): Promise<UserProfile | null> {
  if (!accountId) return null;
  if (!hasIndexedDb()) {
    try {
      const raw = window.localStorage.getItem(`km_idb_fallback_${accountId}`);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  }

  try {
    const db = await openDb();
    const record = await new Promise<UserProfile | null>((resolve, reject) => {
      const tx = db.transaction(STORE_ACCOUNTS, 'readonly');
      const req = tx.objectStore(STORE_ACCOUNTS).get(accountId);
      req.onsuccess = () => resolve((req.result as UserProfile | undefined) || null);
      req.onerror = () => reject(req.error || new Error('Failed to read account'));
    });
    db.close();
    return record ? sanitizeProfileForStorage(record) : null;
  } catch {
    try {
      const raw = window.localStorage.getItem(`km_idb_fallback_${accountId}`);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  }
}

export async function loadActiveAccountFromIdb(): Promise<UserProfile | null> {
  if (!hasIndexedDb()) {
    try {
      const id = window.localStorage.getItem('km_active_account_id');
      return id ? await loadAccountFromIdb(id) : null;
    } catch {
      return null;
    }
  }

  try {
    const db = await openDb();
    const activeId = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get(KEY_ACTIVE_ACCOUNT);
      req.onsuccess = () => {
        const res = req.result as { key: string; value: string } | undefined;
        resolve(res?.value || null);
      };
      req.onerror = () => reject(req.error || new Error('Failed to read meta'));
    });
    db.close();
    if (!activeId) return null;
    return await loadAccountFromIdb(activeId);
  } catch {
    return null;
  }
}

export async function listSavedAccountsFromIdb(): Promise<UserProfile[]> {
  if (!hasIndexedDb()) return [];
  try {
    const db = await openDb();
    const rows = await new Promise<UserProfile[]>((resolve, reject) => {
      const tx = db.transaction(STORE_ACCOUNTS, 'readonly');
      const req = tx.objectStore(STORE_ACCOUNTS).getAll();
      req.onsuccess = () => resolve((req.result as UserProfile[]) || []);
      req.onerror = () => reject(req.error || new Error('Failed to list accounts'));
    });
    db.close();
    return rows
      .filter((u) => u && typeof u.id === 'string')
      .map(sanitizeProfileForStorage)
      .sort((a, b) => (b.updatedAt > a.updatedAt ? 1 : -1));
  } catch {
    return [];
  }
}

export async function clearActiveAccountInIdb(): Promise<void> {
  if (!hasIndexedDb()) {
    try {
      window.localStorage.removeItem('km_active_account_id');
    } catch {
      // Ignore
    }
    return;
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).delete(KEY_ACTIVE_ACCOUNT);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to clear active meta'));
    });
    db.close();
  } catch {
    // Ignore
  }
}

export async function deleteAccountFromIdb(accountId: string): Promise<void> {
  if (!hasIndexedDb()) {
    try {
      window.localStorage.removeItem(`km_idb_fallback_${accountId}`);
    } catch {
      // Ignore
    }
    return;
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_ACCOUNTS, STORE_META], 'readwrite');
      tx.objectStore(STORE_ACCOUNTS).delete(accountId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to delete account'));
    });
    db.close();
  } catch {
    // Ignore
  }
}

export function normalizeTrackLabel(track: TrackId | string): string {
  switch (track) {
    case 'python': return 'Python';
    case 'javascript': return 'JavaScript';
    case 'pygame': return 'Pygame';
    case 'tkinter': return 'Tkinter';
    case 'html': return 'HTML';
    default: return String(track);
  }
}
