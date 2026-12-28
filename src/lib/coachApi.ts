// Strictly in-memory session token (never persisted to localStorage or sessionStorage)
let activeCoachToken: string | null = null;

export function setCoachToken(token: string | null) {
  activeCoachToken = token;
}

export function getCoachToken(): string | null {
  return activeCoachToken;
}

export interface CoachStatus {
  initialized: boolean;
  envManaged: boolean;
  ownerName: string;
  twoFactorEnabled: boolean;
  lockedOutSeconds: number;
}

export interface CoachUser {
  name: string;
  username: string;
  role: 'OWNER_HEAD_COACH';
  twoFactorEnabled: boolean;
  envManaged?: boolean;
  sessionId: string;
  expiresAt: number;
}

export interface SecurityOverview {
  ownerName: string;
  username: string;
  role: string;
  envManaged: boolean;
  twoFactorEnabled: boolean;
  claimedAt: string | null;
  activeSessions: {
    id: string;
    ip: string;
    userAgent: string;
    createdAt: string;
    lastActiveAt: string;
    expiresAt: string;
    current: boolean;
  }[];
  auditLog: {
    id: string;
    timestamp: string;
    event: string;
    ip: string;
    detail: string;
    severity: 'info' | 'warning' | 'critical';
  }[];
}

export interface MatchStrategy {
  id: string;
  title: string;
  formation: '4-4-2' | '4-3-3' | '4-2-3-1';
  pressing: 'Low Block' | 'Mid Block' | 'High Press';
  tempo: 'Controlled' | 'Balanced' | 'Direct';
  notes: string;
  updatedAt: string;
}

export interface TrainingSession {
  id: string;
  title: string;
  day: string;
  focus: 'Tactical' | 'Conditioning' | 'Finishing' | 'Recovery' | 'Set Pieces';
  intensity: 'Low' | 'Medium' | 'High';
  leadGroup: string;
  notes: string;
  updatedAt: string;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (activeCoachToken) {
    headers.Authorization = `Bearer ${activeCoachToken}`;
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      lockedOutSeconds?: number;
    };
    err.status = res.status;
    err.lockedOutSeconds = data?.lockedOutSeconds;
    throw err;
  }
  return data as T;
}

export const coachApi = {
  getStatus: () => apiFetch<CoachStatus>('/api/coach-admin/status'),

  setup: (username: string, password: string) =>
    apiFetch<{ token: string; recoveryCode: string; user: CoachUser }>('/api/coach-admin/setup', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  login: (username: string, password: string) =>
    apiFetch<{
      requiresTwoFactor: boolean;
      pendingToken?: string;
      token?: string;
      user?: CoachUser;
    }>('/api/coach-admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  verifyTwoFactor: (pendingToken: string, code: string) =>
    apiFetch<{ token: string; user: CoachUser }>('/api/coach-admin/verify-2fa', {
      method: 'POST',
      body: JSON.stringify({ pendingToken, code }),
    }),

  recoverPassword: (recoveryCode: string, newPassword: string) =>
    apiFetch<{ message: string; newRecoveryCode: string }>('/api/coach-admin/recover', {
      method: 'POST',
      body: JSON.stringify({ recoveryCode, newPassword }),
    }),

  logout: () =>
    apiFetch<{ ok: boolean }>('/api/coach-admin/logout', { method: 'POST' }).finally(() => {
      setCoachToken(null);
    }),

  me: () => apiFetch<{ user: CoachUser }>('/api/coach-admin/me'),

  getSecurity: () => apiFetch<SecurityOverview>('/api/coach-admin/security'),

  enroll2fa: () =>
    apiFetch<{ secret: string; otpauthUri: string }>('/api/coach-admin/security/2fa/enroll', {
      method: 'POST',
    }),

  confirm2fa: (code: string) =>
    apiFetch<{ twoFactorEnabled: boolean }>('/api/coach-admin/security/2fa/confirm', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  disable2fa: (password: string) =>
    apiFetch<{ twoFactorEnabled: boolean }>('/api/coach-admin/security/2fa/disable', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiFetch<{ ok: boolean }>('/api/coach-admin/security/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  revokeSession: (sessionId: string) =>
    apiFetch<{ ok: boolean }>('/api/coach-admin/security/revoke-session', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),

  getWorkspace: () =>
    apiFetch<{ strategies: MatchStrategy[]; trainingSessions: TrainingSession[] }>(
      '/api/coach-admin/workspace'
    ),

  addStrategy: (payload: Omit<MatchStrategy, 'id' | 'updatedAt'>) =>
    apiFetch<MatchStrategy>('/api/coach-admin/strategies', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteStrategy: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/coach-admin/strategies/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  addTraining: (payload: Omit<TrainingSession, 'id' | 'updatedAt'>) =>
    apiFetch<TrainingSession>('/api/coach-admin/training', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteTraining: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/coach-admin/training/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
