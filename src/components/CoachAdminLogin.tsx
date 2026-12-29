import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Copy, Check, KeyRound, Lock, ShieldAlert } from 'lucide-react';
import { ASSETS } from '../data/seedData';
import { coachApi, setCoachToken, type CoachStatus, type CoachUser } from '../lib/coachApi';
import { DragonParticles, SafeImage } from './ClubVisuals';

interface CoachAdminLoginProps {
  onAuthenticated: (user: CoachUser, recoveryCode?: string) => void;
  onExitToPublic: () => void;
}

type AuthMode = 'login' | 'setup' | '2fa' | 'forgot';

export function CoachAdminLogin({ onAuthenticated, onExitToPublic }: CoachAdminLoginProps) {
  const [status, setStatus] = useState<CoachStatus | null>(null);
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('shihal');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pendingToken, setPendingToken] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [issuedRecovery, setIssuedRecovery] = useState<string | null>(null);
  const [copiedRecovery, setCopiedRecovery] = useState(false);
  const [pendingUser, setPendingUser] = useState<CoachUser | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [lockoutSec, setLockoutSec] = useState(0);

  useEffect(() => {
    coachApi
      .getStatus()
      .then((s) => {
        setStatus(s);
        setLockoutSec(s.lockedOutSeconds || 0);
        if (!s.initialized) {
          setMode('setup');
        }
      })
      .catch(() => {
        setError('Unable to reach authentication server.');
      });
  }, []);

  useEffect(() => {
    if (lockoutSec <= 0) return;
    const t = window.setTimeout(() => setLockoutSec((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(t);
  }, [lockoutSec]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await coachApi.login(username, password);
      if (res.requiresTwoFactor && res.pendingToken) {
        setPendingToken(res.pendingToken);
        setMode('2fa');
        setTotpCode('');
      } else if (res.token && res.user) {
        setCoachToken(res.token);
        onAuthenticated(res.user);
      }
    } catch (err) {
      const eObj = err as Error & { lockedOutSeconds?: number };
      if (eObj.lockedOutSeconds) setLockoutSec(eObj.lockedOutSeconds);
      setError(eObj.message || 'Authentication rejected.');
    } finally {
      setBusy(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 10) {
      setError('Password must be at least 10 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await coachApi.setup(username, password);
      setCoachToken(res.token);
      setIssuedRecovery(res.recoveryCode);
      setPendingUser(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerify2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await coachApi.verifyTwoFactor(pendingToken, totpCode);
      setCoachToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      const eObj = err as Error & { lockedOutSeconds?: number };
      if (eObj.lockedOutSeconds) setLockoutSec(eObj.lockedOutSeconds);
      setError(eObj.message || 'Invalid verification code.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const res = await coachApi.recoverPassword(recoveryCode, newPassword);
      setInfoMsg(`${res.message} New recovery code: ${res.newRecoveryCode}`);
      setRecoveryCode('');
      setNewPassword('');
    } catch (err) {
      const eObj = err as Error & { lockedOutSeconds?: number };
      if (eObj.lockedOutSeconds) setLockoutSec(eObj.lockedOutSeconds);
      setError(eObj.message || 'Recovery failed.');
    } finally {
      setBusy(false);
    }
  };

  const formatLockout = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="relative min-h-screen bg-[#040407] text-[#f2f4f8] flex flex-col items-center justify-center px-5 py-12 overflow-hidden">
      {/* Animated crimson & electric purple lighting backdrop */}
      <motion.div
        animate={{
          opacity: [0.55, 0.85, 0.55],
          scale: [1, 1.04, 1],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 22% 30%, rgba(217,30,54,0.28) 0%, transparent 45%), radial-gradient(circle at 78% 72%, rgba(124,58,237,0.3) 0%, transparent 48%), radial-gradient(circle at 50% 50%, rgba(20,16,30,0.4) 0%, #040407 80%)',
        }}
      />
      <DragonParticles density={32} className="absolute inset-0 w-full h-full" />

      {/* Back to public site */}
      <button
        onClick={onExitToPublic}
        className="absolute top-6 left-6 z-20 inline-flex items-center gap-2 text-xs font-medium text-[#9aa1ae] hover:text-white transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to NEXORA FC</span>
      </button>

      {/* Main Card */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[440px] bg-[#0b0b12]/90 border border-white/12 rounded-sm p-8 sm:p-10 shadow-[0_24px_80px_rgba(0,0,0,0.75)] space-y-7"
      >
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-20 h-20 rounded-full overflow-hidden border border-white/20 bg-black shadow-[0_0_45px_rgba(217,30,54,0.35)]">
            <SafeImage
              src={ASSETS.crest}
              alt="NEXORA FC Dragon Crest"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-1">
            <p className="font-display text-xl font-bold tracking-[0.14em] text-white">
              NEXORA FC
            </p>
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#c8cdd6]">
              COACH ADMINISTRATION
            </p>
            <p className="text-[11px] font-medium tracking-[0.18em] text-[#ef2e48]">
              AUTHORIZED PERSONNEL ONLY
            </p>
          </div>

          <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-white/15 to-transparent" />

          <h1 className="font-display text-3xl font-bold tracking-tight text-white">
            {issuedRecovery
              ? 'Save Recovery Code'
              : mode === 'setup'
              ? 'Initialize Owner Access'
              : mode === '2fa'
              ? 'Two-Factor Verification'
              : mode === 'forgot'
              ? 'Owner Account Recovery'
              : 'Private Coach Access'}
          </h1>
        </div>

        {/* Recovery code issued right after one-time setup */}
        {issuedRecovery && pendingUser ? (
          <div className="space-y-5">
            <p className="text-xs text-[#b2b8c4] leading-relaxed text-center">
              Exclusive owner access is now permanently locked to <strong className="text-white">Shihal</strong>. Store this one-time recovery code safely — it will not be shown again.
            </p>
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#14141e] border border-[#d91e36]/50 rounded-sm">
              <span className="font-mono text-base font-bold text-white tracking-widest">
                {issuedRecovery}
              </span>
              <button
                onClick={() => {
                  if (navigator.clipboard?.writeText) {
                    navigator.clipboard
                      .writeText(issuedRecovery)
                      .then(() => {
                        setCopiedRecovery(true);
                        window.setTimeout(() => setCopiedRecovery(false), 1800);
                      })
                      .catch(() => undefined);
                  }
                }}
                className="text-xs text-[#c8cdd6] hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedRecovery ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedRecovery ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <button
              onClick={() => onAuthenticated(pendingUser, issuedRecovery)}
              className="w-full py-3 text-xs font-semibold tracking-wider uppercase text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm transition-colors cursor-pointer"
            >
              Enter Coach Dashboard
            </button>
          </div>
        ) : mode === 'setup' ? (
          <form onSubmit={handleSetup} className="space-y-4">
            <p className="text-xs text-[#9aa1ae] leading-relaxed">
              First-run setup for Owner &amp; Head Coach <strong className="text-white">Shihal</strong>. Once saved, public registration is permanently closed.
            </p>
            <div className="space-y-1.5">
              <label className="text-xs text-[#b2b8c4]" htmlFor="setup-user">Owner Username</label>
              <input
                id="setup-user"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-[#12121b] border border-white/15 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[#b2b8c4]" htmlFor="setup-pass">Create Password (min 10 chars)</label>
              <input
                id="setup-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-[#12121b] border border-white/15 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[#b2b8c4]" htmlFor="setup-confirm">Confirm Password</label>
              <input
                id="setup-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-[#12121b] border border-white/15 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
              />
            </div>
            {error && (
              <div className="flex items-start gap-2 p-3 text-xs text-[#ffd1d8] bg-[#d91e36]/15 border border-[#d91e36]/40 rounded-sm">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 text-xs font-semibold tracking-wider uppercase text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Encrypting & Locking...' : 'Claim Exclusive Owner Access'}
            </button>
          </form>
        ) : mode === '2fa' ? (
          <form onSubmit={handleVerify2fa} className="space-y-4">
            <p className="text-xs text-[#9aa1ae] leading-relaxed text-center">
              Enter the 6-digit code from your authenticator app to complete sign-in.
            </p>
            <div className="space-y-1.5">
              <label className="text-xs text-[#b2b8c4]" htmlFor="totp-code">6-Digit Code</label>
              <input
                id="totp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                required
                className="w-full px-4 py-3 text-center font-mono text-2xl tracking-[0.4em] bg-[#12121b] border border-white/15 rounded-sm text-white focus:outline-none focus:border-[#7c3aed]"
              />
            </div>
            {error && (
              <div className="flex items-start gap-2 p-3 text-xs text-[#ffd1d8] bg-[#d91e36]/15 border border-[#d91e36]/40 rounded-sm">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={busy || lockoutSec > 0}
              className="w-full py-3 text-xs font-semibold tracking-wider uppercase text-white bg-[#7c3aed] hover:bg-[#9353ff] rounded-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Verifying...' : 'Verify & Enter'}
            </button>
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); }}
              className="w-full py-2 text-xs text-[#9aa1ae] hover:text-white cursor-pointer"
            >
              Back to Password Login
            </button>
          </form>
        ) : mode === 'forgot' ? (
          <form onSubmit={handleRecover} className="space-y-4">
            {status?.envManaged ? (
              <div className="space-y-3 text-xs text-[#b2b8c4] leading-relaxed bg-[#13131d] border border-white/10 p-4 rounded-sm">
                <p>
                  This portal’s password is managed by the server environment secret <code className="font-mono text-white">COACH_ADMIN_PASSWORD</code>.
                </p>
                <p>
                  To reset access, update that secret in your hosting Settings &rarr; Secrets panel and restart the server.
                </p>
              </div>
            ) : (
              <>
                <p className="text-xs text-[#9aa1ae] leading-relaxed">
                  Enter the one-time recovery code issued during owner setup to reset Shihal’s password and revoke all active sessions.
                </p>
                <div className="space-y-1.5">
                  <label className="text-xs text-[#b2b8c4]" htmlFor="rec-code">Recovery Code</label>
                  <input
                    id="rec-code"
                    value={recoveryCode}
                    onChange={(e) => setRecoveryCode(e.target.value)}
                    placeholder="XXXX-XXXX-XXXX"
                    required
                    className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-[#12121b] border border-white/15 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-[#b2b8c4]" htmlFor="rec-new">New Password (min 10 chars)</label>
                  <input
                    id="rec-new"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 text-sm bg-[#12121b] border border-white/15 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
                  />
                </div>
                {infoMsg && (
                  <p className="text-xs text-white bg-[#7c3aed]/20 border border-[#7c3aed]/50 rounded-sm p-3 leading-relaxed">
                    {infoMsg}
                  </p>
                )}
                {error && (
                  <div className="flex items-start gap-2 p-3 text-xs text-[#ffd1d8] bg-[#d91e36]/15 border border-[#d91e36]/40 rounded-sm">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={busy || lockoutSec > 0}
                  className="w-full py-3 text-xs font-semibold tracking-wider uppercase text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Resetting...' : 'Reset Owner Password'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); setInfoMsg(null); }}
              className="w-full py-2 text-xs text-[#9aa1ae] hover:text-white cursor-pointer"
            >
              Back to Login
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-[#b2b8c4]" htmlFor="coach-username">Username</label>
              <input
                id="coach-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="shihal"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-[#12121b] border border-white/15 rounded-sm text-white placeholder:text-[#666f7d] focus:outline-none focus:border-[#d91e36]"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs text-[#b2b8c4]" htmlFor="coach-password">Password</label>
                <button
                  type="button"
                  onClick={() => { setMode('forgot'); setError(null); }}
                  className="text-xs text-[#9aa1ae] hover:text-white transition-colors cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <input
                id="coach-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Enter password"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-[#12121b] border border-white/15 rounded-sm text-white placeholder:text-[#666f7d] focus:outline-none focus:border-[#d91e36]"
              />
            </div>

            {lockoutSec > 0 && (
              <div className="flex items-center gap-2 p-3 text-xs text-[#ffd1d8] bg-[#d91e36]/18 border border-[#d91e36]/45 rounded-sm font-mono">
                <Lock className="w-4 h-4 shrink-0" />
                <span>Rate limit active — retry in {formatLockout(lockoutSec)}</span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 p-3 text-xs text-[#ffd1d8] bg-[#d91e36]/15 border border-[#d91e36]/40 rounded-sm">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy || lockoutSec > 0}
              className="w-full inline-flex items-center justify-center gap-2 py-3 text-xs font-semibold tracking-wider uppercase text-white bg-gradient-to-r from-[#d91e36] to-[#9b1b4a] hover:from-[#ef2e48] hover:to-[#b02255] rounded-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>{busy ? 'Authenticating...' : 'Secure Login'}</span>
            </button>
          </form>
        )}

        <p className="text-center text-[11px] text-[#727a88] leading-relaxed">
          One Owner · Shihal · Server-Verified Session &amp; Rate Limiting
        </p>
      </motion.div>
    </div>
  );
}
