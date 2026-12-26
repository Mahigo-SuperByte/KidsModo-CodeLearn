import type { LanguageCode, UserProfile } from '../types';

// Session token lives strictly in JS memory (never stored in localStorage/sessionStorage)
let sessionToken: string | null = null;

export function setAuthToken(token: string | null): void {
  sessionToken = token;
}

export function getAuthToken(): string | null {
  return sessionToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: 'Unexpected server response.' };
  }

  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Request failed.');
  }
  return data as T;
}

export async function signUpAccount(payload: {
  username: string;
  password: string;
  childName: string;
  age: number;
  birthDate?: string;
  parentPin: string;
  avatarId: string;
  language: LanguageCode;
}): Promise<{ token: string; user: UserProfile }> {
  const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(data.token);
  return data;
}

export async function signInAccount(payload: {
  username: string;
  password: string;
}): Promise<{ token: string; user: UserProfile }> {
  const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/signin', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(data.token);
  return data;
}

export async function signOutAccount(): Promise<void> {
  try {
    await apiFetch('/api/auth/signout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function saveProgressToServer(user: UserProfile): Promise<UserProfile> {
  const data = await apiFetch<{ user: UserProfile }>('/api/profile/progress', {
    method: 'PUT',
    body: JSON.stringify({
      xp: user.xp,
      totalPlaySeconds: user.totalPlaySeconds,
      language: user.language,
      avatarId: user.avatarId,
      completedPuzzles: user.completedPuzzles,
      attemptsByPuzzle: user.attemptsByPuzzle,
      unlockedBadges: user.unlockedBadges,
      streakDays: user.streakDays ?? 0,
      lastActiveDate: user.lastActiveDate ?? '',
      practiceSolved: user.practiceSolved ?? 0,
      examResults: user.examResults ?? [],
    }),
  });
  return data.user;
}

export async function verifyParentPinOnServer(pin: string): Promise<boolean> {
  const data = await apiFetch<{ verified: boolean }>('/api/parents/verify-pin', {
    method: 'POST',
    body: JSON.stringify({ pin }),
  });
  return Boolean(data.verified);
}

export async function updateParentSettingsOnServer(payload: {
  pin: string;
  dailyLimitMinutes: number;
  lockAudio: boolean;
  childName: string;
  age: number;
  birthDate?: string | null;
  newPin?: string;
}): Promise<UserProfile> {
  const data = await apiFetch<{ user: UserProfile }>('/api/parents/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function fetchServerReport(pin: string, format: 'json' | 'csv'): Promise<string> {
  const headers: Record<string, string> = { 'x-parent-pin': pin };
  if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
  const res = await fetch(`/api/parents/report?format=${format}`, { headers });
  if (!res.ok) {
    throw new Error('Could not export report from server.');
  }
  return res.text();
}
