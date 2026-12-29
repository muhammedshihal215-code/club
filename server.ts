import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response, type NextFunction } from 'express';
import dotenv from 'dotenv';
import {
  buildOtpAuthUri,
  generateRecoveryCode,
  generateTotpSecret,
  hashPassword,
  safeEqualText,
  verifyPassword,
  verifyTotp,
} from './server/security.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const IDLE_TTL_MS = 60 * 60 * 1000; // 60 minutes
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
const PENDING_2FA_TTL_MS = 5 * 60 * 1000; // 5 minutes
const SESSION_SECRET = process.env.COACH_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface CoachSession {
  id: string;
  tokenHash: string;
  owner: string;
  role: 'OWNER_HEAD_COACH';
  createdAt: number;
  lastActiveAt: number;
  expiresAt: number;
  userAgent: string;
  ip: string;
}

interface PendingTwoFactor {
  tokenHash: string;
  createdAt: number;
  expiresAt: number;
  ip: string;
  userAgent: string;
}

interface AuditEvent {
  id: string;
  timestamp: string;
  event: string;
  ip: string;
  detail: string;
  severity: 'info' | 'warning' | 'critical';
}

interface MatchStrategy {
  id: string;
  title: string;
  formation: '4-4-2' | '4-3-3' | '4-2-3-1';
  pressing: 'Low Block' | 'Mid Block' | 'High Press';
  tempo: 'Controlled' | 'Balanced' | 'Direct';
  notes: string;
  updatedAt: string;
}

interface TrainingSession {
  id: string;
  title: string;
  day: string;
  focus: 'Tactical' | 'Conditioning' | 'Finishing' | 'Recovery' | 'Set Pieces';
  intensity: 'Low' | 'Medium' | 'High';
  leadGroup: string;
  notes: string;
  updatedAt: string;
}

// Single Owner & Head Coach state (strictly 1 administrator: Shihal)
const ownerState: {
  ownerName: string;
  role: 'OWNER_HEAD_COACH';
  username: string;
  claimedPasswordHash: string | null;
  recoveryCodeHash: string | null;
  totpSecret: string | null;
  totpEnabled: boolean;
  pendingTotpSecret: string | null;
  lastTotpCounter: number | null;
  claimedAt: string | null;
} = {
  ownerName: 'Shihal',
  role: 'OWNER_HEAD_COACH',
  username: (process.env.COACH_ADMIN_USERNAME || 'shihal').trim().toLowerCase(),
  claimedPasswordHash: null,
  recoveryCodeHash: null,
  totpSecret: null,
  totpEnabled: false,
  pendingTotpSecret: null,
  lastTotpCounter: null,
  claimedAt: null,
};

const sessions = new Map<string, CoachSession>();
const pending2faMap = new Map<string, PendingTwoFactor>();
const rateLimits = new Map<string, { attempts: number; lockedUntil: number; lastAttempt: number }>();
const auditLog: AuditEvent[] = [];

// Server-side protected tactical strategies & training sessions
const strategies: MatchStrategy[] = [
  {
    id: 'strat-high-press-442',
    title: 'Dome Night High-Press',
    formation: '4-4-2',
    pressing: 'High Press',
    tempo: 'Direct',
    notes: 'Immediate 5-second counter-press led by Haaland and Mbappé. Rodri screens central transitions while Hakimi & Davies overlap.',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'strat-european-control',
    title: 'European Away Control',
    formation: '4-2-3-1',
    pressing: 'Mid Block',
    tempo: 'Controlled',
    notes: 'Double pivot Rodri + Rice stabilizes away legs; Bellingham operates freely behind Haaland with Yamal cutting inside.',
    updatedAt: new Date().toISOString(),
  },
];

const trainingSessions: TrainingSession[] = [
  {
    id: 'trn-mon-transition',
    title: 'Vertical Transition Triggers',
    day: 'Monday · 18:00 CET',
    focus: 'Tactical',
    intensity: 'High',
    leadGroup: 'Starting XI + Forwards',
    notes: 'Rapid 3-pass vertical exits from defensive third into wide channels for Vinícius Jr., Saka, and Mbappé.',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'trn-wed-set-pieces',
    title: 'Attacking Corners & Dead Balls',
    day: 'Wednesday · 11:00 CET',
    focus: 'Set Pieces',
    intensity: 'Medium',
    leadGroup: 'Full Squad',
    notes: 'Delivery routines by Alexander-Arnold and Kimmich targeting Van Dijk, Araújo, and Haaland near-post runs.',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'trn-fri-recovery',
    title: 'Matchday -1 Activation & Finishing',
    day: 'Friday · 19:00 CET',
    focus: 'Recovery',
    intensity: 'Low',
    leadGroup: 'Matchday Squad (22)',
    notes: 'Rondo sharpness, light tactical walk-through, and penalty shootout sequence with Neuer, Lunin, and Raya.',
    updatedAt: new Date().toISOString(),
  },
];

function getEnvPassword(): string | null {
  const val = process.env.COACH_ADMIN_PASSWORD;
  return val && val.trim().length > 0 ? val.trim() : null;
}

function getOwnerUsername(): string {
  return (process.env.COACH_ADMIN_USERNAME || ownerState.username || 'shihal').trim().toLowerCase();
}

function isOwnerInitialized(): boolean {
  return Boolean(getEnvPassword() || ownerState.claimedPasswordHash);
}

function hashToken(rawToken: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(rawToken).digest('hex');
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  return (req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

function recordAudit(event: string, ip: string, detail: string, severity: AuditEvent['severity'] = 'info') {
  auditLog.unshift({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    event,
    ip,
    detail,
    severity,
  });
  if (auditLog.length > 80) auditLog.length = 80;
}

function getLockoutRemainingSeconds(key: string): number {
  const rec = rateLimits.get(key);
  if (!rec) return 0;
  const remaining = Math.ceil((rec.lockedUntil - Date.now()) / 1000);
  if (remaining <= 0) {
    if (rec.lockedUntil > 0) rateLimits.delete(key);
    return 0;
  }
  return remaining;
}

function recordFailedAttempt(key: string, ip: string, reason: string) {
  const now = Date.now();
  const prev = rateLimits.get(key) || { attempts: 0, lockedUntil: 0, lastAttempt: 0 };
  if (now - prev.lastAttempt > LOCKOUT_MS) {
    prev.attempts = 0;
  }
  prev.attempts += 1;
  prev.lastAttempt = now;
  if (prev.attempts >= MAX_FAILED_ATTEMPTS) {
    prev.lockedUntil = now + LOCKOUT_MS;
    recordAudit('Account Lockout', ip, `Locked for 15 minutes after ${prev.attempts} failed attempts (${reason}).`, 'critical');
  } else {
    recordAudit('Login Rejected', ip, `Attempt ${prev.attempts}/${MAX_FAILED_ATTEMPTS} — ${reason}`, 'warning');
  }
  rateLimits.set(key, prev);
}

function clearRateLimit(key: string) {
  rateLimits.delete(key);
}

function pruneExpiredAuth() {
  const now = Date.now();
  for (const [k, s] of sessions.entries()) {
    if (now > s.expiresAt || now - s.lastActiveAt > IDLE_TTL_MS) {
      sessions.delete(k);
    }
  }
  for (const [k, p] of pending2faMap.entries()) {
    if (now > p.expiresAt) {
      pending2faMap.delete(k);
    }
  }
}

function createCoachSession(req: Request): { rawToken: string; session: CoachSession } {
  pruneExpiredAuth();
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const session: CoachSession = {
    id: crypto.randomUUID().slice(0, 12),
    tokenHash: hashToken(rawToken),
    owner: ownerState.ownerName,
    role: ownerState.role,
    createdAt: now,
    lastActiveAt: now,
    expiresAt: now + SESSION_TTL_MS,
    userAgent: String(req.headers['user-agent'] || 'Unknown Device').slice(0, 120),
    ip: getClientIp(req),
  };
  sessions.set(session.tokenHash, session);
  return { rawToken, session };
}

function extractBearer(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length >= 20 ? token : null;
}

function verifyOwnerCredentials(username: string, password: string): boolean {
  const expectedUser = getOwnerUsername();
  const userMatches = safeEqualText(username.trim().toLowerCase(), expectedUser);
  const envPass = getEnvPassword();
  let passMatches = false;
  if (envPass) {
    passMatches = safeEqualText(password, envPass);
  } else if (ownerState.claimedPasswordHash) {
    passMatches = verifyPassword(password, ownerState.claimedPasswordHash);
  }
  return userMatches && passMatches;
}

interface AuthedRequest extends Request {
  coachSession?: CoachSession;
}

function requireCoachAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const raw = extractBearer(req);
  if (!raw) {
    return res.status(401).json({ error: 'Authentication required. Authorized personnel only.' });
  }
  const hashed = hashToken(raw);
  const session = sessions.get(hashed);
  const now = Date.now();
  if (!session) {
    return res.status(401).json({ error: 'Invalid or revoked session.' });
  }
  if (now > session.expiresAt || now - session.lastActiveAt > IDLE_TTL_MS) {
    sessions.delete(hashed);
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
  session.lastActiveAt = now;
  req.coachSession = session;
  return next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));
  app.use((err: { status?: number; type?: string } | null, _req: Request, res: Response, next: NextFunction) => {
    if (err && (err.type === 'entity.parse.failed' || err.status === 400)) {
      return res.status(400).json({ error: 'Invalid JSON request payload.' });
    }
    return next(err);
  });

  // Basic security headers on API responses
  app.use('/api/coach-admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // 1. Public non-sensitive status for login gate
  app.get('/api/coach-admin/status', (req, res) => {
    const ip = getClientIp(req);
    const lockSec = getLockoutRemainingSeconds(`ip:${ip}`);
    res.json({
      initialized: isOwnerInitialized(),
      envManaged: Boolean(getEnvPassword()),
      ownerName: ownerState.ownerName,
      twoFactorEnabled: ownerState.totpEnabled,
      lockedOutSeconds: lockSec,
    });
  });

  // 2. First-run one-time owner credential claim (only when COACH_ADMIN_PASSWORD is unset and never claimed)
  app.post('/api/coach-admin/setup', (req, res) => {
    const ip = getClientIp(req);
    if (isOwnerInitialized()) {
      recordAudit('Blocked Setup Attempt', ip, 'Rejected attempt to register after owner account already locked.', 'critical');
      return res.status(403).json({
        error: 'Owner account is already initialized. Additional registrations are forbidden.',
      });
    }
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (username !== getOwnerUsername()) {
      return res.status(403).json({
        error: `Only the designated owner username (${ownerState.ownerName.toLowerCase()}) may claim this portal.`,
      });
    }
    if (password.length < 10) {
      return res.status(400).json({ error: 'Password must be at least 10 characters long.' });
    }
    ownerState.username = username;
    ownerState.claimedPasswordHash = hashPassword(password);
    const recoveryCode = generateRecoveryCode();
    ownerState.recoveryCodeHash = hashPassword(recoveryCode);
    ownerState.claimedAt = new Date().toISOString();

    const { rawToken, session } = createCoachSession(req);
    recordAudit('Owner Account Claimed', ip, 'Exclusive owner access initialized and locked to Shihal.', 'info');

    return res.status(201).json({
      token: rawToken,
      recoveryCode,
      user: {
        name: ownerState.ownerName,
        username: ownerState.username,
        role: ownerState.role,
        twoFactorEnabled: ownerState.totpEnabled,
        sessionId: session.id,
        expiresAt: session.expiresAt,
      },
    });
  });

  // 3. Login (Rate limited, scrypt timing-safe, optional 2FA step)
  app.post('/api/coach-admin/login', (req, res) => {
    const ip = getClientIp(req);
    const lockKey = `ip:${ip}`;
    const lockSec = getLockoutRemainingSeconds(lockKey);
    if (lockSec > 0) {
      return res.status(429).json({
        error: `Too many failed attempts. Access locked for ${Math.ceil(lockSec / 60)} min.`,
        lockedOutSeconds: lockSec,
      });
    }
    if (!isOwnerInitialized()) {
      return res.status(400).json({ error: 'Owner account not initialized yet. Complete first-run setup.' });
    }

    const username = String(req.body?.username || '');
    const password = String(req.body?.password || '');
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const ok = verifyOwnerCredentials(username, password);
    if (!ok) {
      recordFailedAttempt(lockKey, ip, 'Invalid username or password');
      const updatedLock = getLockoutRemainingSeconds(lockKey);
      return res.status(updatedLock > 0 ? 429 : 401).json({
        error: 'Access denied. Invalid credentials.',
        lockedOutSeconds: updatedLock,
      });
    }

    if (ownerState.totpEnabled && ownerState.totpSecret) {
      pruneExpiredAuth();
      const pendingRaw = crypto.randomBytes(24).toString('base64url');
      const pendingHash = hashToken(pendingRaw);
      pending2faMap.set(pendingHash, {
        tokenHash: pendingHash,
        createdAt: Date.now(),
        expiresAt: Date.now() + PENDING_2FA_TTL_MS,
        ip,
        userAgent: String(req.headers['user-agent'] || 'Unknown Device').slice(0, 120),
      });
      recordAudit('Password Verified (2FA Pending)', ip, 'Awaiting 6-digit authenticator verification.', 'info');
      return res.json({
        requiresTwoFactor: true,
        pendingToken: pendingRaw,
      });
    }

    clearRateLimit(lockKey);
    const { rawToken, session } = createCoachSession(req);
    recordAudit('Coach Login Success', ip, `Authenticated session ${session.id} started for Shihal.`, 'info');
    return res.json({
      requiresTwoFactor: false,
      token: rawToken,
      user: {
        name: ownerState.ownerName,
        username: getOwnerUsername(),
        role: ownerState.role,
        twoFactorEnabled: ownerState.totpEnabled,
        envManaged: Boolean(getEnvPassword()),
        sessionId: session.id,
        expiresAt: session.expiresAt,
      },
    });
  });

  // 4. Verify 2FA step
  app.post('/api/coach-admin/verify-2fa', (req, res) => {
    const ip = getClientIp(req);
    const lockKey = `ip:${ip}`;
    const lockSec = getLockoutRemainingSeconds(lockKey);
    if (lockSec > 0) {
      return res.status(429).json({
        error: `Locked out. Try again in ${Math.ceil(lockSec / 60)} min.`,
        lockedOutSeconds: lockSec,
      });
    }

    pruneExpiredAuth();
    const pendingToken = String(req.body?.pendingToken || '');
    const code = String(req.body?.code || '');
    const pendingHash = hashToken(pendingToken);
    const pending = pending2faMap.get(pendingHash);

    if (!pending || Date.now() > pending.expiresAt || !ownerState.totpSecret) {
      pending2faMap.delete(pendingHash);
      return res.status(401).json({ error: 'Two-factor challenge expired. Sign in again.' });
    }

    const check = verifyTotp(ownerState.totpSecret, code, ownerState.lastTotpCounter);
    if (!check.valid) {
      recordFailedAttempt(lockKey, ip, 'Invalid 2FA verification code');
      return res.status(401).json({ error: 'Invalid 6-digit authentication code.' });
    }

    ownerState.lastTotpCounter = check.counter;
    pending2faMap.delete(pendingHash);
    clearRateLimit(lockKey);

    const { rawToken, session } = createCoachSession(req);
    recordAudit('Coach 2FA Login Success', ip, `2FA-verified session ${session.id} started for Shihal.`, 'info');
    return res.json({
      token: rawToken,
      user: {
        name: ownerState.ownerName,
        username: getOwnerUsername(),
        role: ownerState.role,
        twoFactorEnabled: ownerState.totpEnabled,
        envManaged: Boolean(getEnvPassword()),
        sessionId: session.id,
        expiresAt: session.expiresAt,
      },
    });
  });

  // 5. Forgot Password via One-Time Recovery Code
  app.post('/api/coach-admin/recover', (req, res) => {
    const ip = getClientIp(req);
    const lockKey = `ip:${ip}`;
    const lockSec = getLockoutRemainingSeconds(lockKey);
    if (lockSec > 0) {
      return res.status(429).json({
        error: `Locked out for ${Math.ceil(lockSec / 60)} min.`,
        lockedOutSeconds: lockSec,
      });
    }
    if (getEnvPassword()) {
      return res.status(400).json({
        error: 'Password is managed via server secret COACH_ADMIN_PASSWORD. Update it in Settings → Secrets.',
      });
    }
    const recoveryCode = String(req.body?.recoveryCode || '').trim().toUpperCase();
    const newPassword = String(req.body?.newPassword || '');
    if (!ownerState.recoveryCodeHash || !verifyPassword(recoveryCode, ownerState.recoveryCodeHash)) {
      recordFailedAttempt(lockKey, ip, 'Invalid recovery code');
      return res.status(401).json({ error: 'Invalid recovery code.' });
    }
    if (newPassword.length < 10) {
      return res.status(400).json({ error: 'New password must be at least 10 characters.' });
    }

    ownerState.claimedPasswordHash = hashPassword(newPassword);
    const nextRecovery = generateRecoveryCode();
    ownerState.recoveryCodeHash = hashPassword(nextRecovery);
    sessions.clear();
    clearRateLimit(lockKey);
    recordAudit('Password Recovered', ip, 'Owner password reset using one-time recovery code; all sessions revoked.', 'warning');

    return res.json({
      message: 'Password updated and all prior sessions revoked.',
      newRecoveryCode: nextRecovery,
    });
  });

  // 6. Logout
  app.post('/api/coach-admin/logout', (req, res) => {
    const raw = extractBearer(req);
    if (raw) {
      const hashed = hashToken(raw);
      const sess = sessions.get(hashed);
      if (sess) {
        sessions.delete(hashed);
        recordAudit('Coach Logout', getClientIp(req), `Session ${sess.id} terminated cleanly.`, 'info');
      }
    }
    res.json({ ok: true });
  });

  // 7. Protected Profile
  app.get('/api/coach-admin/me', requireCoachAuth, (req: AuthedRequest, res) => {
    res.json({
      user: {
        name: ownerState.ownerName,
        username: getOwnerUsername(),
        role: ownerState.role,
        twoFactorEnabled: ownerState.totpEnabled,
        envManaged: Boolean(getEnvPassword()),
        sessionId: req.coachSession!.id,
        expiresAt: req.coachSession!.expiresAt,
      },
    });
  });

  // 8. Protected Security Center Overview
  app.get('/api/coach-admin/security', requireCoachAuth, (req: AuthedRequest, res) => {
    pruneExpiredAuth();
    const activeSessions = Array.from(sessions.values()).map((s) => ({
      id: s.id,
      ip: s.ip,
      userAgent: s.userAgent,
      createdAt: new Date(s.createdAt).toISOString(),
      lastActiveAt: new Date(s.lastActiveAt).toISOString(),
      expiresAt: new Date(s.expiresAt).toISOString(),
      current: s.id === req.coachSession!.id,
    }));

    res.json({
      ownerName: ownerState.ownerName,
      username: getOwnerUsername(),
      role: 'Owner & Head Coach',
      envManaged: Boolean(getEnvPassword()),
      twoFactorEnabled: ownerState.totpEnabled,
      claimedAt: ownerState.claimedAt,
      activeSessions,
      auditLog: auditLog.slice(0, 30),
    });
  });

  // 9. Enroll 2FA (TOTP)
  app.post('/api/coach-admin/security/2fa/enroll', requireCoachAuth, (_req, res) => {
    const secret = generateTotpSecret();
    ownerState.pendingTotpSecret = secret;
    return res.json({
      secret,
      otpauthUri: buildOtpAuthUri(secret, getOwnerUsername()),
    });
  });

  // 10. Confirm 2FA (TOTP)
  app.post('/api/coach-admin/security/2fa/confirm', requireCoachAuth, (req, res) => {
    if (!ownerState.pendingTotpSecret) {
      return res.status(400).json({ error: 'Start 2FA enrollment first.' });
    }
    const code = String(req.body?.code || '');
    const check = verifyTotp(ownerState.pendingTotpSecret, code, null);
    if (!check.valid) {
      return res.status(400).json({ error: 'Verification code did not match. Check your authenticator app clock.' });
    }
    ownerState.totpSecret = ownerState.pendingTotpSecret;
    ownerState.pendingTotpSecret = null;
    ownerState.totpEnabled = true;
    ownerState.lastTotpCounter = check.counter;
    recordAudit('2FA Enabled', getClientIp(req), 'TOTP two-factor authentication activated for Shihal.', 'info');
    return res.json({ twoFactorEnabled: true });
  });

  // 11. Disable 2FA
  app.post('/api/coach-admin/security/2fa/disable', requireCoachAuth, (req, res) => {
    const password = String(req.body?.password || '');
    if (!verifyOwnerCredentials(getOwnerUsername(), password)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    ownerState.totpSecret = null;
    ownerState.pendingTotpSecret = null;
    ownerState.totpEnabled = false;
    ownerState.lastTotpCounter = null;
    recordAudit('2FA Disabled', getClientIp(req), 'TOTP two-factor authentication disabled by owner.', 'warning');
    return res.json({ twoFactorEnabled: false });
  });

  // 12. Change Password
  app.post('/api/coach-admin/security/password', requireCoachAuth, (req: AuthedRequest, res) => {
    if (getEnvPassword()) {
      return res.status(400).json({
        error: 'Password is set via COACH_ADMIN_PASSWORD env secret. Change it in Settings → Secrets.',
      });
    }
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (!verifyOwnerCredentials(getOwnerUsername(), currentPassword)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    if (newPassword.length < 10) {
      return res.status(400).json({ error: 'New password must be at least 10 characters.' });
    }
    ownerState.claimedPasswordHash = hashPassword(newPassword);
    const currentHash = req.coachSession!.tokenHash;
    for (const key of Array.from(sessions.keys())) {
      if (key !== currentHash) sessions.delete(key);
    }
    recordAudit('Password Changed', getClientIp(req), 'Owner password updated and other sessions revoked.', 'info');
    return res.json({ ok: true });
  });

  // 13. Revoke specific session
  app.post('/api/coach-admin/security/revoke-session', requireCoachAuth, (req, res) => {
    const sessionId = String(req.body?.sessionId || '');
    for (const [k, s] of sessions.entries()) {
      if (s.id === sessionId) {
        sessions.delete(k);
        recordAudit('Session Revoked', getClientIp(req), `Manually revoked session ${s.id}.`, 'warning');
        return res.json({ ok: true });
      }
    }
    return res.status(404).json({ error: 'Session not found.' });
  });

  // 14. Protected Match Strategies & Training Centre API
  app.get('/api/coach-admin/workspace', requireCoachAuth, (_req, res) => {
    res.json({ strategies, trainingSessions });
  });

  app.post('/api/coach-admin/strategies', requireCoachAuth, (req, res) => {
    const title = String(req.body?.title || '').trim().slice(0, 80);
    const formation = ['4-4-2', '4-3-3', '4-2-3-1'].includes(req.body?.formation)
      ? req.body.formation
      : '4-4-2';
    const pressing = ['Low Block', 'Mid Block', 'High Press'].includes(req.body?.pressing)
      ? req.body.pressing
      : 'High Press';
    const tempo = ['Controlled', 'Balanced', 'Direct'].includes(req.body?.tempo)
      ? req.body.tempo
      : 'Balanced';
    const notes = String(req.body?.notes || '').trim().slice(0, 600);
    if (!title) return res.status(400).json({ error: 'Strategy title is required.' });
    const item: MatchStrategy = {
      id: `strat-${Date.now()}`,
      title,
      formation,
      pressing,
      tempo,
      notes,
      updatedAt: new Date().toISOString(),
    };
    strategies.unshift(item);
    return res.status(201).json(item);
  });

  app.delete('/api/coach-admin/strategies/:id', requireCoachAuth, (req, res) => {
    const idx = strategies.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Strategy not found.' });
    strategies.splice(idx, 1);
    return res.json({ ok: true });
  });

  app.post('/api/coach-admin/training', requireCoachAuth, (req, res) => {
    const title = String(req.body?.title || '').trim().slice(0, 80);
    const day = String(req.body?.day || 'Tuesday · 18:00 CET').trim().slice(0, 50);
    const focus = ['Tactical', 'Conditioning', 'Finishing', 'Recovery', 'Set Pieces'].includes(req.body?.focus)
      ? req.body.focus
      : 'Tactical';
    const intensity = ['Low', 'Medium', 'High'].includes(req.body?.intensity)
      ? req.body.intensity
      : 'Medium';
    const leadGroup = String(req.body?.leadGroup || 'Full Squad').trim().slice(0, 60);
    const notes = String(req.body?.notes || '').trim().slice(0, 600);
    if (!title) return res.status(400).json({ error: 'Session title is required.' });
    const item: TrainingSession = {
      id: `trn-${Date.now()}`,
      title,
      day,
      focus,
      intensity,
      leadGroup,
      notes,
      updatedAt: new Date().toISOString(),
    };
    trainingSessions.unshift(item);
    return res.status(201).json(item);
  });

  app.delete('/api/coach-admin/training/:id', requireCoachAuth, (req, res) => {
    const idx = trainingSessions.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Training session not found.' });
    trainingSessions.splice(idx, 1);
    return res.json({ ok: true });
  });

  // Catch-all for unknown /api/coach-admin routes -> deny
  app.use('/api/coach-admin', (_req, res) => {
    res.status(404).json({ error: 'Unknown admin API route.' });
  });

  // Mount Vite in dev or serve built assets in prod
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build missing.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXORA FC server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
