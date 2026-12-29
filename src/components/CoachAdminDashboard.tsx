import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  BarChart3,
  Calendar,
  Compass,
  Database,
  Dumbbell,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Plus,
  Repeat2,
  Settings,
  Shield,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ASSETS, DEFAULT_STARTERS_442, FORMATIONS } from '../data/seedData';
import type {
  ClubInfo,
  FormationKey,
  MatchRecord,
  NewsArticle,
  NewsCategory,
  Player,
  PositionGroup,
  TacticalLineup,
  TransferRecord,
} from '../types/club';
import {
  coachApi,
  type CoachUser,
  type MatchStrategy,
  type SecurityOverview,
  type TrainingSession,
} from '../lib/coachApi';
import { sanitizeImageUrlClient, slugId } from '../lib/firebase';
import { SafeImage } from './ClubVisuals';
import { TacticsView } from './TacticsView';

type SidebarSection =
  | 'overview'
  | 'squad'
  | 'starting-xi'
  | 'tactical-board'
  | 'formations'
  | 'transfers'
  | 'training'
  | 'matches'
  | 'stats'
  | 'settings'
  | 'security';

interface CoachAdminDashboardProps {
  coachUser: CoachUser;
  fbUser: User | null;
  fbIsAdmin: boolean;
  clubInfo: ClubInfo;
  players: Player[];
  news: NewsArticle[];
  matches: MatchRecord[];
  transfers: TransferRecord[];
  savedLineups: TacticalLineup[];
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onSeedDatabase: () => Promise<void>;
  onSaveClubInfo: (info: ClubInfo) => Promise<void>;
  onSavePlayer: (player: Player) => Promise<void>;
  onDeletePlayer: (id: string) => Promise<void>;
  onSaveNews: (article: NewsArticle) => Promise<void>;
  onDeleteNews: (id: string) => Promise<void>;
  onSaveMatch: (match: MatchRecord) => Promise<void>;
  onDeleteMatch: (id: string) => Promise<void>;
  onSaveTransfer: (transfer: TransferRecord) => Promise<void>;
  onDeleteTransfer: (id: string) => Promise<void>;
  onSaveLineup: (lineup: Omit<TacticalLineup, 'ownerId'>) => Promise<void>;
  onLogout: () => Promise<void>;
  onExitToPublic: () => void;
}

const SIDEBAR_ITEMS: { key: SidebarSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'squad', label: 'Squad Management', icon: Users },
  { key: 'starting-xi', label: 'Starting XI', icon: UserCheck },
  { key: 'tactical-board', label: 'Tactical Board', icon: Compass },
  { key: 'formations', label: 'Formation Manager', icon: Layers },
  { key: 'transfers', label: 'Transfer Management', icon: Repeat2 },
  { key: 'training', label: 'Training Centre', icon: Dumbbell },
  { key: 'matches', label: 'Match Centre', icon: Calendar },
  { key: 'stats', label: 'Player Statistics', icon: BarChart3 },
  { key: 'settings', label: 'Club Settings', icon: Settings },
  { key: 'security', label: 'Security', icon: Shield },
];

export function CoachAdminDashboard(props: CoachAdminDashboardProps) {
  const {
    coachUser,
    fbUser,
    fbIsAdmin,
    clubInfo,
    players,
    news,
    matches,
    transfers,
    savedLineups,
    onSignInGoogle,
    onSignOutGoogle,
    onSeedDatabase,
    onSaveClubInfo,
    onSavePlayer,
    onDeletePlayer,
    onSaveNews,
    onDeleteNews,
    onSaveMatch,
    onDeleteMatch,
    onSaveTransfer,
    onDeleteTransfer,
    onSaveLineup,
    onLogout,
    onExitToPublic,
  } = props;

  const [section, setSection] = useState<SidebarSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Server-backed workspace state
  const [strategies, setStrategies] = useState<MatchStrategy[]>([]);
  const [trainingSessions, setTrainingSessions] = useState<TrainingSession[]>([]);
  const [security, setSecurity] = useState<SecurityOverview | null>(null);

  // Starting XI management
  const [xiFormation, setXiFormation] = useState<FormationKey>('4-4-2');
  const [xiStarters, setXiStarters] = useState<string[]>(() =>
    DEFAULT_STARTERS_442.filter((id) => players.some((p) => p.id === id)).slice(0, 11)
  );
  const [xiSelectedSlot, setXiSelectedSlot] = useState<number | null>(null);

  // Player form
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pNumber, setPNumber] = useState('30');
  const [pPos, setPPos] = useState<PositionGroup>('MID');
  const [pRole, setPRole] = useState('Central Mid');
  const [pNation, setPNation] = useState('Spain');
  const [pRating, setPRating] = useState('84');
  const [pValue, setPValue] = useState('45');
  const [pContract, setPContract] = useState('2030');
  const [pImageUrl, setPImageUrl] = useState('');

  // Strategy form
  const [stratTitle, setStratTitle] = useState('');
  const [stratForm, setStratForm] = useState<FormationKey>('4-4-2');
  const [stratPress, setStratPress] = useState<MatchStrategy['pressing']>('High Press');
  const [stratTempo, setStratTempo] = useState<MatchStrategy['tempo']>('Direct');
  const [stratNotes, setStratNotes] = useState('');

  // Training form
  const [trnTitle, setTrnTitle] = useState('');
  const [trnDay, setTrnDay] = useState('Tuesday · 18:00 CET');
  const [trnFocus, setTrnFocus] = useState<TrainingSession['focus']>('Tactical');
  const [trnIntensity, setTrnIntensity] = useState<TrainingSession['intensity']>('High');
  const [trnGroup, setTrnGroup] = useState('Full Squad');
  const [trnNotes, setTrnNotes] = useState('');

  // Transfer form
  const [tPlayer, setTPlayer] = useState('');
  const [tPos, setTPos] = useState<PositionGroup>('MID');
  const [tFrom, setTFrom] = useState('');
  const [tTo, setTTo] = useState('NEXORA FC');
  const [tDir, setTDir] = useState<TransferRecord['direction']>('incoming');
  const [tFee, setTFee] = useState('85');
  const [tStatus, setTStatus] = useState<TransferRecord['status']>('In Talks');

  // Match form
  const [mOpp, setMOpp] = useState('');
  const [mCode, setMCode] = useState('');
  const [mComp, setMComp] = useState('Iberian Premier League (Sim)');
  const [mDate, setMDate] = useState('Jan 24, 2027');
  const [mStatus, setMStatus] = useState<MatchRecord['status']>('upcoming');
  const [mNexScore, setMNexScore] = useState('0');
  const [mOppScore, setMOppScore] = useState('0');
  const [mMotm, setMMotm] = useState('TBD');

  // Club settings & news forms
  const [infoDraft, setInfoDraft] = useState<ClubInfo>(clubInfo);
  const [nTitle, setNTitle] = useState('');
  const [nCat, setNCat] = useState<NewsCategory>('Club News');
  const [nSummary, setNSummary] = useState('');
  const [nBody, setNBody] = useState('');
  const [nImage, setNImage] = useState('');

  // Security 2FA & password states
  const [totpEnroll, setTotpEnroll] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [totpConfirmCode, setTotpConfirmCode] = useState('');
  const [disable2faPassword, setDisable2faPassword] = useState('');
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const refreshSecurity = async () => {
    try {
      const data = await coachApi.getSecurity();
      setSecurity(data);
    } catch (err) {
      if ((err as { status?: number }).status === 401) {
        await onLogout();
      }
    }
  };

  useEffect(() => {
    coachApi
      .getWorkspace()
      .then((ws) => {
        setStrategies(ws.strategies);
        setTrainingSessions(ws.trainingSessions);
      })
      .catch(() => undefined);
    void refreshSecurity();
  }, []);

  useEffect(() => {
    if (section === 'security') {
      void refreshSecurity();
    }
  }, [section]);

  useEffect(() => {
    setInfoDraft(clubInfo);
  }, [clubInfo]);

  const squadValueM = useMemo(() => players.reduce((a, p) => a + p.marketValueM, 0), [players]);
  const avgRating = useMemo(
    () => (players.length ? (players.reduce((a, p) => a + p.rating, 0) / players.length).toFixed(1) : '0'),
    [players]
  );

  const playerMap = useMemo(() => {
    const m = new Map<string, Player>();
    players.forEach((p) => m.set(p.id, p));
    return m;
  }, [players]);

  const handleAssignArmband = async (target: Player, kind: 'captain' | 'vice') => {
    setBusy(true);
    try {
      const updates: Promise<void>[] = [];
      for (const p of players) {
        if (kind === 'captain') {
          if (p.id === target.id && !p.isCaptain) {
            updates.push(onSavePlayer({ ...p, isCaptain: true, isViceCaptain: false }));
          } else if (p.id !== target.id && p.isCaptain) {
            updates.push(onSavePlayer({ ...p, isCaptain: false }));
          }
        } else {
          if (p.id === target.id && !p.isViceCaptain) {
            updates.push(onSavePlayer({ ...p, isViceCaptain: true, isCaptain: false }));
          } else if (p.id !== target.id && p.isViceCaptain) {
            updates.push(onSavePlayer({ ...p, isViceCaptain: false }));
          }
        }
      }
      await Promise.all(updates);
      notify(`${target.name} assigned as ${kind === 'captain' ? 'Club Captain' : 'Vice-Captain'}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update armband.');
    } finally {
      setBusy(false);
    }
  };

  const handlePlayerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    setBusy(true);
    try {
      const existing = players.find((x) => x.id === editingPlayerId);
      const id = slugId(editingPlayerId || pName);
      const trimmedImage = pImageUrl.trim();
      const safeImg = trimmedImage ? sanitizeImageUrlClient(trimmedImage) : undefined;
      if (trimmedImage && !safeImg) {
        notify('Image URL must start with https://, http://, or /src/assets/.');
        return;
      }
      await onSavePlayer({
        id,
        name: pName.trim(),
        shortName: pName.trim().split(' ').slice(-1)[0],
        number: Number(pNumber) || 30,
        position: pPos,
        roleDetail: pRole.trim() || pPos,
        nationality: pNation.trim() || 'Spain',
        rating: Number(pRating) || 84,
        marketValueM: Number(pValue) || 40,
        contractEnd: pContract.trim() || '2030',
        goals: existing?.goals ?? 0,
        assists: existing?.assists ?? 0,
        appearances: existing?.appearances ?? 0,
        heightCm: existing?.heightCm ?? 182,
        preferredFoot: existing?.preferredFoot ?? 'Right',
        bio: existing?.bio ?? 'First-team squad player managed by Head Coach Shihal.',
        imageUrl: safeImg || existing?.imageUrl,
        isCaptain: existing?.isCaptain ?? false,
        isViceCaptain: existing?.isViceCaptain ?? false,
        pace: existing?.pace ?? 82,
        shooting: existing?.shooting ?? 78,
        passing: existing?.passing ?? 82,
        dribbling: existing?.dribbling ?? 82,
        defending: existing?.defending ?? 68,
        physical: existing?.physical ?? 78,
      });
      setEditingPlayerId(null);
      setPName('');
      setPImageUrl('');
      notify(fbIsAdmin ? 'Player saved & synced to Firestore.' : 'Player updated in workspace (sign in with Google in Security to persist to Firestore).');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveXiAsLineup = async () => {
    const coords = FORMATIONS[xiFormation].coords;
    const posMap: Record<string, { x: number; z: number }> = {};
    xiStarters.forEach((id, i) => {
      posMap[id] = { ...(coords[i] || { x: 0, z: 0 }) };
    });
    const subs = players.filter((p) => !xiStarters.includes(p.id)).map((p) => p.id);
    try {
      if (fbUser) {
        await onSaveLineup({
          id: `official-${xiFormation}`,
          name: `Shihal Official ${xiFormation}`,
          formation: xiFormation,
          starters: xiStarters,
          substitutes: subs,
          positions: posMap,
          isOfficial: fbIsAdmin,
        });
        notify(`Saved Official ${xiFormation} Starting XI to database.`);
      } else {
        notify('Connect Google Cloud sync in Security to persist Starting XI across devices.');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save Starting XI.');
    }
  };

  return (
    <div className="min-h-screen bg-[#050508] text-[#f2f4f8] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR — 12 Items */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[264px] shrink-0 bg-[#0a0a10] border-r border-white/[0.08] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-white/20 bg-black shrink-0">
              <SafeImage src={ASSETS.crest} alt="NEXORA FC Crest" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg font-bold tracking-wider text-white truncate">NEXORA FC</p>
              <p className="text-[11px] text-[#9aa1ae] truncate">Coach Portal · {coachUser.name}</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-[#9aa1ae] hover:text-white p-1"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Coach Admin navigation">
          {SIDEBAR_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = section === key;
            return (
              <button
                key={key}
                onClick={() => {
                  setSection(key);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#d91e36] text-white'
                    : 'text-[#9aa1ae] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/[0.08] space-y-1">
          <button
            onClick={onExitToPublic}
            className="w-full text-left px-3.5 py-2 text-xs text-[#9aa1ae] hover:text-white rounded-sm hover:bg-white/[0.04] cursor-pointer"
          >
            View Public Website
          </button>
          <button
            onClick={() => void onLogout()}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-[#ff9aa8] hover:text-white hover:bg-[#d91e36]/20 rounded-sm transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#07070c]/95 border-b border-white/[0.08] px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 text-[#c8cdd6] border border-white/12 rounded-sm"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display text-2xl font-bold text-white truncate">
              {SIDEBAR_ITEMS.find((i) => i.key === section)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#9aa1ae] shrink-0">
            <span className="hidden sm:inline">
              Owner &amp; Head Coach: <strong className="text-white">{coachUser.name}</strong>
            </span>
            <span className="hidden md:inline font-mono">
              2FA: <strong className={coachUser.twoFactorEnabled || security?.twoFactorEnabled ? 'text-emerald-400' : 'text-[#ef2e48]'}>
                {coachUser.twoFactorEnabled || security?.twoFactorEnabled ? 'ON' : 'OFF'}
              </strong>
            </span>
          </div>
        </header>

        {toast && (
          <div className="mx-5 sm:mx-8 mt-4 px-4 py-2.5 text-xs text-white bg-[#171225] border border-[#7c3aed]/60 rounded-sm">
            {toast}
          </div>
        )}

        <main className="flex-1 p-5 sm:p-8 max-w-[1280px] w-full space-y-8">
          {/* 1. OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/[0.09] bg-[#0c0c12]">
                <div className="p-6 border-b lg:border-b-0 border-r border-white/[0.08]">
                  <p className="text-xs text-[#8a92a0]">Squad Size</p>
                  <p className="font-display text-3xl font-bold text-white tabular-nums mt-1">{players.length}</p>
                </div>
                <div className="p-6 border-b lg:border-b-0 lg:border-r border-white/[0.08]">
                  <p className="text-xs text-[#8a92a0]">Average Rating</p>
                  <p className="font-display text-3xl font-bold text-white tabular-nums mt-1">{avgRating}</p>
                </div>
                <div className="p-6 border-r border-white/[0.08]">
                  <p className="text-xs text-[#8a92a0]">Squad Value</p>
                  <p className="font-display text-3xl font-bold text-white tabular-nums mt-1">€{(squadValueM / 1000).toFixed(2)}B</p>
                </div>
                <div className="p-6">
                  <p className="text-xs text-[#8a92a0]">Transfer Budget</p>
                  <p className="font-display text-3xl font-bold text-white tabular-nums mt-1">
                    €{clubInfo.transferBudgetBillions >= 1000 ? `${(clubInfo.transferBudgetBillions / 1000).toFixed(1)}T` : `${clubInfo.transferBudgetBillions}B`}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-white">Club Command</h2>
                    <span className="text-xs text-[#8a92a0]">Exclusive Owner Mode</span>
                  </div>
                  <p className="text-sm text-[#9aa1ae] leading-relaxed">
                    Welcome, <strong className="text-white">Shihal</strong>. All squad mutations, tactical setups, match strategies, training sessions, transfers, and security controls are centralized inside this private command centre.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                    {[
                      { label: 'Manage Squad', target: 'squad' as SidebarSection },
                      { label: 'Starting XI', target: 'starting-xi' as SidebarSection },
                      { label: '3D Tactics Board', target: 'tactical-board' as SidebarSection },
                      { label: 'Training Centre', target: 'training' as SidebarSection },
                      { label: 'Transfer Desk', target: 'transfers' as SidebarSection },
                      { label: 'Security & 2FA', target: 'security' as SidebarSection },
                    ].map((a) => (
                      <button
                        key={a.label}
                        onClick={() => setSection(a.target)}
                        className="px-3 py-2.5 text-xs font-semibold text-white bg-white/[0.05] hover:bg-[#d91e36] border border-white/10 rounded-sm transition-colors cursor-pointer"
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-4">
                  <h2 className="font-display text-2xl font-bold text-white">Persistence &amp; Sync</h2>
                  <p className="text-xs text-[#9aa1ae] leading-relaxed">
                    Coach authentication, 2FA, sessions, strategies, and training plans are verified server-side. Connect your authorized Google account to persist club edits to Cloud Firestore.
                  </p>
                  {fbUser ? (
                    <div className="space-y-3">
                      <p className="text-xs text-[#c8cdd6]">
                        Cloud Sync: <strong className="text-white">{fbUser.email}</strong> ({fbIsAdmin ? 'Verified Admin' : 'Read-Only'})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {fbIsAdmin && (
                          <button
                            disabled={busy}
                            onClick={async () => {
                              setBusy(true);
                              try {
                                await onSeedDatabase();
                                notify('All club collections synced to Cloud Firestore.');
                              } catch (err) {
                                notify(err instanceof Error ? err.message : 'Seed failed.');
                              } finally {
                                setBusy(false);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#7c3aed] hover:bg-[#9353ff] rounded-sm cursor-pointer disabled:opacity-50"
                          >
                            <Database className="w-3.5 h-3.5" />
                            <span>Sync Default DB</span>
                          </button>
                        )}
                        <button
                          onClick={() => void onSignOutGoogle()}
                          className="px-3.5 py-2 text-xs text-[#c8cdd6] bg-white/[0.06] border border-white/12 rounded-sm cursor-pointer"
                        >
                          Disconnect
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={async () => {
                        try {
                          await onSignInGoogle();
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Unable to connect Google Cloud sync.');
                        }
                      }}
                      className="px-4 py-2.5 text-xs font-semibold text-white bg-[#7c3aed] hover:bg-[#9353ff] rounded-sm cursor-pointer"
                    >
                      Connect Firestore Cloud Sync
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. SQUAD MANAGEMENT */}
          {section === 'squad' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form onSubmit={handlePlayerSubmit} className="lg:col-span-4 bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-3">
                <h2 className="font-display text-2xl font-bold text-white">
                  {editingPlayerId ? 'Edit Player' : 'Add Player'}
                </h2>
                <input required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Full Name" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" min={1} max={99} value={pNumber} onChange={(e) => setPNumber(e.target.value)} placeholder="Number" className="w-full px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  <select value={pPos} onChange={(e) => setPPos(e.target.value as PositionGroup)} className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white">
                    <option value="GK">GK</option>
                    <option value="DEF">DEF</option>
                    <option value="MID">MID</option>
                    <option value="FWD">FWD</option>
                  </select>
                </div>
                <input value={pRole} onChange={(e) => setPRole(e.target.value)} placeholder="Role Detail" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <div className="grid grid-cols-2 gap-3">
                  <input value={pNation} onChange={(e) => setPNation(e.target.value)} placeholder="Nationality" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  <input type="number" min={40} max={99} value={pRating} onChange={(e) => setPRating(e.target.value)} placeholder="OVR" className="w-full px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" min={0} value={pValue} onChange={(e) => setPValue(e.target.value)} placeholder="Value €M" className="w-full px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  <input value={pContract} onChange={(e) => setPContract(e.target.value)} placeholder="Contract End" className="w-full px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white" />
                </div>
                <input value={pImageUrl} onChange={(e) => setPImageUrl(e.target.value)} placeholder="Optional Image URL (https://...)" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <div className="flex gap-2">
                  <button disabled={busy} type="submit" className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm cursor-pointer disabled:opacity-50">
                    <Plus className="w-3.5 h-3.5" />
                    <span>{editingPlayerId ? 'Update Player' : 'Add to Squad'}</span>
                  </button>
                  {editingPlayerId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlayerId(null);
                        setPName('');
                        setPImageUrl('');
                      }}
                      className="px-3 py-2 text-xs text-[#c8cdd6] bg-white/[0.06] rounded-sm cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-8 bg-[#0c0c12] border border-white/[0.09] rounded-sm overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/[0.08] text-xs text-[#8a92a0]">
                    <tr>
                      <th className="py-3 px-4">#</th>
                      <th className="py-3 px-4">Player</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Armband</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {players.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 px-4 font-mono text-xs text-[#8a92a0]">{p.number}</td>
                        <td className="py-2.5 px-4">
                          <p className="font-medium text-white">{p.name}</p>
                          <p className="text-xs text-[#8a92a0]">{p.position} · OVR {p.rating} · {p.nationality}</p>
                        </td>
                        <td className="py-2.5 px-4 text-xs text-[#9aa1ae]">{p.roleDetail}</td>
                        <td className="py-2.5 px-4 text-xs space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => void handleAssignArmband(p, 'captain')}
                            className={`px-2 py-1 rounded-sm cursor-pointer ${p.isCaptain ? 'bg-[#d91e36] text-white' : 'bg-white/[0.06] text-[#9aa1ae] hover:text-white'}`}
                          >
                            C
                          </button>
                          <button
                            onClick={() => void handleAssignArmband(p, 'vice')}
                            className={`px-2 py-1 rounded-sm cursor-pointer ${p.isViceCaptain ? 'bg-[#7c3aed] text-white' : 'bg-white/[0.06] text-[#9aa1ae] hover:text-white'}`}
                          >
                            VC
                          </button>
                        </td>
                        <td className="py-2.5 px-4 text-right space-x-3 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setEditingPlayerId(p.id);
                              setPName(p.name);
                              setPNumber(String(p.number));
                              setPPos(p.position);
                              setPRole(p.roleDetail);
                              setPNation(p.nationality);
                              setPRating(String(p.rating));
                              setPValue(String(p.marketValueM));
                              setPContract(p.contractEnd);
                              setPImageUrl(p.imageUrl || '');
                            }}
                            className="text-xs text-[#c8cdd6] hover:text-white cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={async () => {
                              try {
                                await onDeletePlayer(p.id);
                                notify(`Removed ${p.name}.`);
                              } catch (err) {
                                notify(err instanceof Error ? err.message : 'Unable to remove player.');
                              }
                            }}
                            className="text-xs text-[#ef2e48] hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. STARTING XI */}
          {section === 'starting-xi' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-1 p-1 bg-[#0e0e15] border border-white/[0.08] rounded-sm">
                  {(Object.keys(FORMATIONS) as FormationKey[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => setXiFormation(f)}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-sm cursor-pointer ${xiFormation === f ? 'bg-[#d91e36] text-white' : 'text-[#9aa1ae] hover:text-white'}`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => void handleSaveXiAsLineup()}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#7c3aed] hover:bg-[#9353ff] rounded-sm cursor-pointer"
                >
                  Save Official Starting XI
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-2">
                  <h2 className="font-display text-2xl font-bold text-white mb-3">Starting XI ({xiFormation})</h2>
                  {xiStarters.map((pid, idx) => {
                    const p = playerMap.get(pid);
                    const active = xiSelectedSlot === idx;
                    return (
                      <button
                        key={idx}
                        onClick={() => setXiSelectedSlot(active ? null : idx)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 text-left rounded-sm border cursor-pointer transition-colors ${
                          active ? 'bg-[#d91e36]/20 border-[#d91e36]' : 'bg-white/[0.02] border-white/[0.06] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs text-[#8a92a0] w-9">{FORMATIONS[xiFormation].roleLabels[idx]}</span>
                          <span className="font-mono text-xs text-white w-7">#{p?.number}</span>
                          <span className="text-sm font-medium text-white">{p?.name || 'Empty Slot'}</span>
                        </div>
                        <span className="font-mono text-xs text-[#9aa1ae]">{p?.rating}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="lg:col-span-6 bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-3">
                  <h2 className="font-display text-2xl font-bold text-white">
                    Substitutes Pool
                  </h2>
                  <p className="text-xs text-[#8a92a0]">
                    {xiSelectedSlot !== null
                      ? `Select a player to replace ${FORMATIONS[xiFormation].roleLabels[xiSelectedSlot]}.`
                      : 'Click any Starting XI slot on the left to swap in a substitute.'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[440px] overflow-y-auto pr-1">
                    {players
                      .filter((p) => !xiStarters.includes(p.id))
                      .map((p) => (
                        <button
                          key={p.id}
                          disabled={xiSelectedSlot === null}
                          onClick={() => {
                            if (xiSelectedSlot === null) return;
                            const next = [...xiStarters];
                            next[xiSelectedSlot] = p.id;
                            setXiStarters(next);
                            setXiSelectedSlot(null);
                            notify(`${p.name} moved into Starting XI.`);
                          }}
                          className="flex items-center justify-between px-3 py-2 text-left bg-white/[0.03] border border-white/[0.07] hover:border-[#7c3aed] disabled:opacity-50 rounded-sm cursor-pointer"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-xs font-medium text-white truncate">#{p.number} {p.name}</p>
                            <p className="text-[11px] text-[#8a92a0]">{p.position} · {p.roleDetail}</p>
                          </div>
                          <span className="font-mono text-xs text-[#c8cdd6]">{p.rating}</span>
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. TACTICAL BOARD (Embedded 3D Pitch) */}
          {section === 'tactical-board' && (
            <div className="-mx-5 sm:-mx-8">
              <TacticsView
                players={players}
                savedLineups={savedLineups}
                isSignedIn={Boolean(fbUser)}
                isAdmin={fbIsAdmin}
                onSaveLineup={onSaveLineup}
                onSignIn={() => void onSignInGoogle()}
              />
            </div>
          )}

          {/* 5. FORMATION MANAGER & MATCH STRATEGIES */}
          {section === 'formations' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!stratTitle.trim()) return;
                  try {
                    const created = await coachApi.addStrategy({
                      title: stratTitle.trim(),
                      formation: stratForm,
                      pressing: stratPress,
                      tempo: stratTempo,
                      notes: stratNotes.trim(),
                    });
                    setStrategies((prev) => [created, ...prev]);
                    setStratTitle('');
                    setStratNotes('');
                    notify('Match strategy saved on server.');
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Unable to save strategy.');
                  }
                }}
                className="lg:col-span-5 bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-3.5"
              >
                <h2 className="font-display text-2xl font-bold text-white">Create Match Strategy</h2>
                <input required value={stratTitle} onChange={(e) => setStratTitle(e.target.value)} placeholder="Strategy Name" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <div className="grid grid-cols-3 gap-2">
                  <select value={stratForm} onChange={(e) => setStratForm(e.target.value as FormationKey)} className="px-2 py-2 text-xs bg-[#14141d] border border-white/12 rounded-sm text-white">
                    <option value="4-4-2">4-4-2</option>
                    <option value="4-3-3">4-3-3</option>
                    <option value="4-2-3-1">4-2-3-1</option>
                  </select>
                  <select value={stratPress} onChange={(e) => setStratPress(e.target.value as MatchStrategy['pressing'])} className="px-2 py-2 text-xs bg-[#14141d] border border-white/12 rounded-sm text-white">
                    <option value="High Press">High Press</option>
                    <option value="Mid Block">Mid Block</option>
                    <option value="Low Block">Low Block</option>
                  </select>
                  <select value={stratTempo} onChange={(e) => setStratTempo(e.target.value as MatchStrategy['tempo'])} className="px-2 py-2 text-xs bg-[#14141d] border border-white/12 rounded-sm text-white">
                    <option value="Direct">Direct</option>
                    <option value="Balanced">Balanced</option>
                    <option value="Controlled">Controlled</option>
                  </select>
                </div>
                <textarea rows={4} value={stratNotes} onChange={(e) => setStratNotes(e.target.value)} placeholder="Tactical instructions, pressing triggers, transition notes..." className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <button type="submit" className="w-full py-2.5 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm cursor-pointer">
                  Save Match Strategy
                </button>
              </form>

              <div className="lg:col-span-7 space-y-4">
                {strategies.map((s) => (
                  <div key={s.id} className="bg-[#0c0c12] border border-white/[0.09] rounded-sm p-5 space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#8a92a0]">{s.formation} · {s.pressing} · {s.tempo}</p>
                        <h3 className="font-display text-2xl font-bold text-white">{s.title}</h3>
                      </div>
                      <button
                        onClick={async () => {
                          try {
                            await coachApi.deleteStrategy(s.id);
                            setStrategies((prev) => prev.filter((x) => x.id !== s.id));
                            notify('Strategy deleted.');
                          } catch (err) {
                            if ((err as { status?: number }).status === 401) await onLogout();
                            else notify(err instanceof Error ? err.message : 'Unable to delete strategy.');
                          }
                        }}
                        className="text-[#ef2e48] p-1 cursor-pointer"
                        aria-label="Delete strategy"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-[#9aa1ae] leading-relaxed">{s.notes}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. TRANSFER MANAGEMENT */}
          {section === 'transfers' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!tPlayer.trim()) return;
                  try {
                    await onSaveTransfer({
                      id: `tx-${Date.now()}`,
                      playerName: tPlayer.trim(),
                      position: tPos,
                      fromClub: tFrom.trim() || 'European Club (Sim)',
                      toClub: tTo.trim() || 'NEXORA FC',
                      direction: tDir,
                      feeM: Number(tFee) || 0,
                      contractYears: 5,
                      wageK: 220,
                      status: tStatus,
                      windowLabel: 'Winter 2027',
                    });
                    setTPlayer('');
                    setTFrom('');
                    notify('Transfer record updated.');
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Unable to save transfer.');
                  }
                }}
                className="lg:col-span-4 bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-3"
              >
                <h2 className="font-display text-2xl font-bold text-white">New Transfer Action</h2>
                <input required value={tPlayer} onChange={(e) => setTPlayer(e.target.value)} placeholder="Player Name" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={tPos} onChange={(e) => setTPos(e.target.value as PositionGroup)} className="px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white">
                    <option value="GK">GK</option><option value="DEF">DEF</option><option value="MID">MID</option><option value="FWD">FWD</option>
                  </select>
                  <select value={tDir} onChange={(e) => setTDir(e.target.value as TransferRecord['direction'])} className="px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white">
                    <option value="incoming">Incoming</option><option value="outgoing">Outgoing</option><option value="proposal">Proposal</option>
                  </select>
                </div>
                <input value={tFrom} onChange={(e) => setTFrom(e.target.value)} placeholder="From Club" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <input value={tTo} onChange={(e) => setTTo(e.target.value)} placeholder="To Club" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min={0} value={tFee} onChange={(e) => setTFee(e.target.value)} placeholder="Fee €M" className="px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  <select value={tStatus} onChange={(e) => setTStatus(e.target.value as TransferRecord['status'])} className="px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white">
                    <option value="Completed">Completed</option><option value="In Talks">In Talks</option><option value="Proposal Sent">Proposal Sent</option><option value="Declined">Declined</option>
                  </select>
                </div>
                <button type="submit" className="w-full py-2.5 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm cursor-pointer">
                  Save Transfer
                </button>
              </form>

              <div className="lg:col-span-8 space-y-2.5">
                {transfers.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-4 p-4 bg-[#0c0c12] border border-white/[0.08] rounded-sm">
                    <div>
                      <p className="text-xs text-[#8a92a0]">{t.direction} · {t.status} · €{t.feeM}M</p>
                      <p className="text-sm font-medium text-white">{t.playerName} ({t.fromClub} &rarr; {t.toClub})</p>
                    </div>
                    <button onClick={async () => { try { await onDeleteTransfer(t.id); notify('Transfer removed.'); } catch (err) { notify(err instanceof Error ? err.message : 'Unable to remove transfer.'); } }} className="text-[#ef2e48] p-1 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. TRAINING CENTRE */}
          {section === 'training' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!trnTitle.trim()) return;
                  try {
                    const created = await coachApi.addTraining({
                      title: trnTitle.trim(),
                      day: trnDay.trim(),
                      focus: trnFocus,
                      intensity: trnIntensity,
                      leadGroup: trnGroup.trim(),
                      notes: trnNotes.trim(),
                    });
                    setTrainingSessions((prev) => [created, ...prev]);
                    setTrnTitle('');
                    setTrnNotes('');
                    notify('Training session scheduled.');
                  } catch (err) {
                    if ((err as { status?: number }).status === 401) await onLogout();
                    else notify(err instanceof Error ? err.message : 'Unable to schedule session.');
                  }
                }}
                className="lg:col-span-5 bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-3.5"
              >
                <h2 className="font-display text-2xl font-bold text-white">Schedule Session</h2>
                <input required value={trnTitle} onChange={(e) => setTrnTitle(e.target.value)} placeholder="Session Title" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <input value={trnDay} onChange={(e) => setTrnDay(e.target.value)} placeholder="Day & Time" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <div className="grid grid-cols-2 gap-3">
                  <select value={trnFocus} onChange={(e) => setTrnFocus(e.target.value as TrainingSession['focus'])} className="px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white">
                    <option value="Tactical">Tactical</option>
                    <option value="Conditioning">Conditioning</option>
                    <option value="Finishing">Finishing</option>
                    <option value="Recovery">Recovery</option>
                    <option value="Set Pieces">Set Pieces</option>
                  </select>
                  <select value={trnIntensity} onChange={(e) => setTrnIntensity(e.target.value as TrainingSession['intensity'])} className="px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white">
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <input value={trnGroup} onChange={(e) => setTrnGroup(e.target.value)} placeholder="Squad Group" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <textarea rows={3} value={trnNotes} onChange={(e) => setTrnNotes(e.target.value)} placeholder="Drills and objectives..." className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <button type="submit" className="w-full py-2.5 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm cursor-pointer">
                  Add Training Plan
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                {trainingSessions.map((t) => (
                  <div key={t.id} className="bg-[#0c0c12] border border-white/[0.09] rounded-sm p-5 space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#8a92a0]">{t.day} · {t.focus} · {t.intensity} Intensity · {t.leadGroup}</p>
                        <h3 className="font-display text-2xl font-bold text-white">{t.title}</h3>
                      </div>
                      <button
                        onClick={async () => {
                          try {
                            await coachApi.deleteTraining(t.id);
                            setTrainingSessions((prev) => prev.filter((x) => x.id !== t.id));
                            notify('Session removed.');
                          } catch (err) {
                            if ((err as { status?: number }).status === 401) await onLogout();
                            else notify(err instanceof Error ? err.message : 'Unable to remove session.');
                          }
                        }}
                        className="text-[#ef2e48] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-[#9aa1ae]">{t.notes}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. MATCH CENTRE */}
          {section === 'matches' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!mOpp.trim()) return;
                  try {
                    await onSaveMatch({
                      id: `match-${Date.now()}`,
                      opponent: mOpp.trim(),
                      opponentCode: (mCode.trim() || mOpp.slice(0, 3)).toUpperCase(),
                      competition: mComp,
                      date: mDate,
                      kickoff: '21:00 CET',
                      venue: clubInfo.stadiumName,
                      isHome: true,
                      status: mStatus,
                      nexoraScore: Number(mNexScore) || 0,
                      opponentScore: Number(mOppScore) || 0,
                      possession: 61,
                      shots: 16,
                      shotsOnTarget: 8,
                      xg: 2.3,
                      motm: mMotm || 'TBD',
                      scorersSummary: mStatus === 'finished' ? 'Result updated by Coach Shihal.' : 'Upcoming fixture.',
                    });
                    setMOpp('');
                    setMCode('');
                    notify('Match record saved.');
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Unable to save match.');
                  }
                }}
                className="lg:col-span-4 bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-3"
              >
                <h2 className="font-display text-2xl font-bold text-white">Add Fixture / Result</h2>
                <input required value={mOpp} onChange={(e) => setMOpp(e.target.value)} placeholder="Opponent" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <div className="grid grid-cols-2 gap-2">
                  <input value={mCode} onChange={(e) => setMCode(e.target.value)} maxLength={4} placeholder="Code" className="px-3 py-2 text-sm uppercase bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  <input value={mDate} onChange={(e) => setMDate(e.target.value)} placeholder="Date" className="px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                </div>
                <input value={mComp} onChange={(e) => setMComp(e.target.value)} placeholder="Competition" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <select value={mStatus} onChange={(e) => setMStatus(e.target.value as MatchRecord['status'])} className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white">
                  <option value="upcoming">Upcoming</option><option value="finished">Finished</option><option value="live">Live</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min={0} value={mNexScore} onChange={(e) => setMNexScore(e.target.value)} placeholder="NEX Score" className="px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  <input type="number" min={0} value={mOppScore} onChange={(e) => setMOppScore(e.target.value)} placeholder="Opp Score" className="px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white" />
                </div>
                <input value={mMotm} onChange={(e) => setMMotm(e.target.value)} placeholder="Man of the Match" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                <button type="submit" className="w-full py-2.5 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm cursor-pointer">
                  Save Match
                </button>
              </form>

              <div className="lg:col-span-8 space-y-2.5">
                {matches.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-4 p-4 bg-[#0c0c12] border border-white/[0.08] rounded-sm">
                    <div>
                      <p className="text-xs text-[#8a92a0]">{m.date} · {m.status} · {m.competition}</p>
                      <p className="text-sm font-medium text-white">
                        NEXORA FC {m.status === 'finished' ? `${m.nexoraScore}–${m.opponentScore}` : 'vs'} {m.opponent}
                      </p>
                    </div>
                    <button onClick={async () => { try { await onDeleteMatch(m.id); notify('Match removed.'); } catch (err) { notify(err instanceof Error ? err.message : 'Unable to remove match.'); } }} className="text-[#ef2e48] p-1 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. PLAYER STATISTICS */}
          {section === 'stats' && (
            <div className="bg-[#0c0c12] border border-white/[0.09] rounded-sm overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.08] text-xs text-[#8a92a0]">
                  <tr>
                    <th className="py-3 px-4">Player</th>
                    <th className="py-3 px-4 text-center">OVR</th>
                    <th className="py-3 px-4 text-center">Apps</th>
                    <th className="py-3 px-4 text-center">Goals</th>
                    <th className="py-3 px-4 text-center">Assists</th>
                    <th className="py-3 px-4 text-right">Value (€M)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {players.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-medium text-white whitespace-nowrap">
                        #{p.number} {p.name}
                      </td>
                      {(['rating', 'appearances', 'goals', 'assists', 'marketValueM'] as const).map((field) => (
                        <td key={field} className="py-2 px-2 text-center">
                          <input
                            key={`${field}-${p[field]}`}
                            type="number"
                            defaultValue={p[field]}
                            onBlur={async (e) => {
                              const val = Number(e.target.value);
                              if (!Number.isFinite(val) || val === p[field]) return;
                              const nextVal =
                                field === 'rating'
                                  ? Math.max(40, Math.min(99, Math.round(val)))
                                  : Math.max(0, Math.round(val));
                              if (nextVal === p[field]) return;
                              try {
                                await onSavePlayer({ ...p, [field]: nextVal });
                                notify(`Updated ${p.shortName} ${field}.`);
                              } catch (err) {
                                notify(err instanceof Error ? err.message : 'Unable to update player stat.');
                              }
                            }}
                            className="w-16 px-2 py-1 text-center font-mono text-xs bg-[#14141d] border border-white/10 rounded-sm text-white focus:border-[#d91e36] focus:outline-none"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 10. CLUB SETTINGS & NEWS */}
          {section === 'settings' && (
            <div className="space-y-10">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await onSaveClubInfo(infoDraft);
                    notify('Club settings saved.');
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Unable to save club settings.');
                  }
                }}
                className="bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 sm:p-8 space-y-4 max-w-3xl"
              >
                <h2 className="font-display text-2xl font-bold text-white">Club Identity &amp; Budget</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1 text-xs text-[#9aa1ae]">Club Name
                    <input value={infoDraft.clubName} onChange={(e) => setInfoDraft({ ...infoDraft, clubName: e.target.value })} className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  </label>
                  <label className="space-y-1 text-xs text-[#9aa1ae]">Stadium Name
                    <input value={infoDraft.stadiumName} onChange={(e) => setInfoDraft({ ...infoDraft, stadiumName: e.target.value })} className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  </label>
                  <label className="space-y-1 text-xs text-[#9aa1ae]">Capacity
                    <input type="number" value={infoDraft.stadiumCapacity} onChange={(e) => setInfoDraft({ ...infoDraft, stadiumCapacity: Number(e.target.value) || 0 })} className="w-full px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  </label>
                  <label className="space-y-1 text-xs text-[#9aa1ae]">Transfer Budget (€B)
                    <input type="number" value={infoDraft.transferBudgetBillions} onChange={(e) => setInfoDraft({ ...infoDraft, transferBudgetBillions: Number(e.target.value) || 0 })} className="w-full px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  </label>
                  <label className="space-y-1 text-xs text-[#9aa1ae]">Main Sponsor
                    <input value={infoDraft.mainSponsor} onChange={(e) => setInfoDraft({ ...infoDraft, mainSponsor: e.target.value })} className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  </label>
                  <label className="space-y-1 text-xs text-[#9aa1ae]">League Position / Points
                    <div className="grid grid-cols-2 gap-2">
                      <input type="number" value={infoDraft.leaguePosition} onChange={(e) => setInfoDraft({ ...infoDraft, leaguePosition: Number(e.target.value) || 1 })} className="px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white" />
                      <input type="number" value={infoDraft.leaguePoints} onChange={(e) => setInfoDraft({ ...infoDraft, leaguePoints: Number(e.target.value) || 0 })} className="px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white" />
                    </div>
                  </label>
                </div>
                <label className="block space-y-1 text-xs text-[#9aa1ae]">Club Philosophy
                  <textarea rows={2} value={infoDraft.philosophy} onChange={(e) => setInfoDraft({ ...infoDraft, philosophy: e.target.value })} className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                </label>
                <button type="submit" className="px-5 py-2.5 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm cursor-pointer">
                  Save Club Settings
                </button>
              </form>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!nTitle.trim()) return;
                    try {
                      const trimmedNewsImg = nImage.trim();
                      const safeNewsImg = trimmedNewsImg ? sanitizeImageUrlClient(trimmedNewsImg) : undefined;
                      if (trimmedNewsImg && !safeNewsImg) {
                        notify('Image URL must start with https://, http://, or /src/assets/.');
                        return;
                      }
                      await onSaveNews({
                        id: `news-${Date.now()}`,
                        title: nTitle.trim(),
                        category: nCat,
                        summary: nSummary.trim() || nTitle.trim(),
                        body: nBody.trim() || nSummary.trim(),
                        author: 'Shihal Office',
                        publishedDate: 'Dec 27, 2026',
                        readTime: '3 min read',
                        imageUrl: safeNewsImg,
                        featured: false,
                      });
                      setNTitle(''); setNSummary(''); setNBody(''); setNImage('');
                      notify('Club news article published.');
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Unable to publish article.');
                    }
                  }}
                  className="lg:col-span-5 bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-3"
                >
                  <h2 className="font-display text-2xl font-bold text-white">Publish News &amp; Media</h2>
                  <input required value={nTitle} onChange={(e) => setNTitle(e.target.value)} placeholder="Article Headline" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  <select value={nCat} onChange={(e) => setNCat(e.target.value as NewsCategory)} className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white">
                    <option value="Club News">Club News</option><option value="Match Report">Match Report</option><option value="Interview">Interview</option><option value="Press Conference">Press Conference</option><option value="Training">Training</option><option value="Highlights">Highlights</option>
                  </select>
                  <input value={nSummary} onChange={(e) => setNSummary(e.target.value)} placeholder="Short summary" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  <textarea rows={3} value={nBody} onChange={(e) => setNBody(e.target.value)} placeholder="Article body..." className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  <input value={nImage} onChange={(e) => setNImage(e.target.value)} placeholder="Image URL (https://...)" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                  <button type="submit" className="w-full py-2.5 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm cursor-pointer">
                    Publish Article
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-2.5">
                  {news.map((a) => (
                    <div key={a.id} className="flex items-center justify-between gap-4 p-4 bg-[#0c0c12] border border-white/[0.08] rounded-sm">
                      <div className="min-w-0">
                        <p className="text-xs text-[#8a92a0]">{a.category} · {a.publishedDate}</p>
                        <p className="text-sm font-medium text-white truncate">{a.title}</p>
                      </div>
                      <button onClick={async () => { try { await onDeleteNews(a.id); notify('Article deleted.'); } catch (err) { notify(err instanceof Error ? err.message : 'Unable to delete article.'); } }} className="text-[#ef2e48] p-1 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 11. SECURITY */}
          {section === 'security' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 2FA TOTP Card */}
                <div className="bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-white">Two-Factor Authentication (TOTP)</h2>
                    <span className="text-xs font-mono text-[#c8cdd6]">
                      {security?.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>

                  {security?.twoFactorEnabled ? (
                    <div className="space-y-3">
                      <p className="text-xs text-[#9aa1ae]">
                        Login requires both Shihal’s password and a live 6-digit authenticator code.
                      </p>
                      <input
                        type="password"
                        value={disable2faPassword}
                        onChange={(e) => setDisable2faPassword(e.target.value)}
                        placeholder="Enter current password to disable"
                        className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white"
                      />
                      <button
                        onClick={async () => {
                          try {
                            await coachApi.disable2fa(disable2faPassword);
                            setDisable2faPassword('');
                            await refreshSecurity();
                            notify('Two-factor authentication disabled.');
                          } catch (err) {
                            notify(err instanceof Error ? err.message : 'Unable to disable 2FA.');
                          }
                        }}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm cursor-pointer"
                      >
                        Disable 2FA
                      </button>
                    </div>
                  ) : totpEnroll ? (
                    <div className="space-y-3">
                      <p className="text-xs text-[#9aa1ae]">
                        Add this Base32 key to Google Authenticator, Authy, or 1Password, then enter the 6-digit code to activate:
                      </p>
                      <div className="px-3 py-2.5 bg-[#14141d] border border-[#7c3aed]/50 rounded-sm font-mono text-sm text-white break-all">
                        {totpEnroll.secret}
                      </div>
                      <input
                        value={totpConfirmCode}
                        onChange={(e) => setTotpConfirmCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="6-digit code"
                        maxLength={6}
                        className="w-full px-3 py-2 text-sm font-mono tracking-widest bg-[#14141d] border border-white/12 rounded-sm text-white"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={async () => {
                            try {
                              await coachApi.confirm2fa(totpConfirmCode);
                              setTotpEnroll(null);
                              setTotpConfirmCode('');
                              await refreshSecurity();
                              notify('TOTP 2FA enabled successfully.');
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Verification failed.');
                            }
                          }}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#7c3aed] hover:bg-[#9353ff] rounded-sm cursor-pointer"
                        >
                          Verify &amp; Enable
                        </button>
                        <button onClick={() => setTotpEnroll(null)} className="px-3 py-2 text-xs text-[#9aa1ae] bg-white/[0.05] rounded-sm cursor-pointer">
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs text-[#9aa1ae]">
                        Protect Shihal’s account with RFC 6238 authenticator-based two-factor verification.
                      </p>
                      <button
                        onClick={async () => {
                          try {
                            const res = await coachApi.enroll2fa();
                            setTotpEnroll(res);
                          } catch (err) {
                            if ((err as { status?: number }).status === 401) await onLogout();
                            else notify(err instanceof Error ? err.message : 'Unable to start 2FA setup.');
                          }
                        }}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#7c3aed] hover:bg-[#9353ff] rounded-sm cursor-pointer"
                      >
                        Set Up 2FA Authenticator
                      </button>
                    </div>
                  )}
                </div>

                {/* Change Password Card */}
                <div className="bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-4">
                  <h2 className="font-display text-2xl font-bold text-white">Change Owner Password</h2>
                  {security?.envManaged ? (
                    <p className="text-xs text-[#9aa1ae] leading-relaxed">
                      Password is controlled via <code className="font-mono text-white">COACH_ADMIN_PASSWORD</code> in server environment secrets. Update it in Settings &rarr; Secrets.
                    </p>
                  ) : (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await coachApi.changePassword(curPass, newPass);
                          setCurPass('');
                          setNewPass('');
                          await refreshSecurity();
                          notify('Password updated and other sessions revoked.');
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Password change failed.');
                        }
                      }}
                      className="space-y-3"
                    >
                      <input type="password" required value={curPass} onChange={(e) => setCurPass(e.target.value)} placeholder="Current password" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                      <input type="password" required value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="New password (min 10 chars)" className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white" />
                      <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm cursor-pointer">
                        Update Password
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Active Sessions */}
              <div className="bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold text-white">Active Sessions</h2>
                <div className="divide-y divide-white/[0.06]">
                  {(security?.activeSessions || []).map((s) => (
                    <div key={s.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="text-white font-medium">
                          Session {s.id} {s.current ? '(Current Device)' : ''}
                        </p>
                        <p className="text-[#8a92a0]">IP {s.ip} · Active {new Date(s.lastActiveAt).toLocaleTimeString()}</p>
                      </div>
                      {!s.current && (
                        <button
                          onClick={async () => {
                            try {
                              await coachApi.revokeSession(s.id);
                              await refreshSecurity();
                              notify(`Revoked session ${s.id}.`);
                            } catch (err) {
                              if ((err as { status?: number }).status === 401) await onLogout();
                              else notify(err instanceof Error ? err.message : 'Unable to revoke session.');
                            }
                          }}
                          className="text-[#ef2e48] hover:underline cursor-pointer w-fit"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit Log */}
              <div className="bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#d91e36]" />
                  <h2 className="font-display text-2xl font-bold text-white">Security Audit Log</h2>
                </div>
                <div className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
                  {(security?.auditLog || []).length === 0 ? (
                    <p className="py-4 text-xs text-[#8a92a0]">No audit events recorded yet.</p>
                  ) : (
                    security?.auditLog.map((ev) => (
                      <div key={ev.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                        <div>
                          <span className="font-semibold text-white">{ev.event}</span>
                          <span className="text-[#8a92a0]"> — {ev.detail}</span>
                        </div>
                        <span className="font-mono text-[#727a88] shrink-0">
                          {ev.ip} · {new Date(ev.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
