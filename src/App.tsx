import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  DEFAULT_CLUB_INFO,
  DEFAULT_MATCHES,
  DEFAULT_NEWS,
  DEFAULT_PLAYERS,
  DEFAULT_TRANSFERS,
} from './data/seedData';
import type {
  CartItem,
  ClubInfo,
  MatchRecord,
  NewsArticle,
  Player,
  TacticalLineup,
  TransferRecord,
  ViewKey,
} from './types/club';
import {
  auth,
  checkUserIsAdmin,
  deleteMatchDoc,
  deleteNewsDoc,
  deletePlayerDoc,
  deleteTransferDoc,
  fetchClubSnapshot,
  fetchSavedLineups,
  googleProvider,
  saveClubInfoDoc,
  saveLineupDoc,
  saveMatchDoc,
  saveNewsDoc,
  savePlayerDoc,
  saveTransferDoc,
  testConnection,
} from './lib/firebase';
import { coachApi, setCoachToken, type CoachUser } from './lib/coachApi';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CinematicIntro } from './components/CinematicIntro';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { SquadView } from './components/SquadView';
import { PlayerModal } from './components/PlayerModal';
import { LeadershipView } from './components/LeadershipView';
import { TacticsView } from './components/TacticsView';
import { StadiumView } from './components/StadiumView';
import { ShopView } from './components/ShopView';
import { TransferMarketView } from './components/TransferMarketView';
import { MediaView } from './components/MediaView';
import { MatchesView } from './components/MatchesView';
import { CoachAdminLogin } from './components/CoachAdminLogin';
import { CoachAdminDashboard } from './components/CoachAdminDashboard';

function isCoachAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.startsWith('/coach-admin');
}

export default function App() {
  const [onCoachRoute, setOnCoachRoute] = useState<boolean>(() => isCoachAdminPath());
  const [coachUser, setCoachUser] = useState<CoachUser | null>(null);
  const [showIntro, setShowIntro] = useState<boolean>(() => !isCoachAdminPath());
  const [activeView, setActiveView] = useState<ViewKey>('home');

  // Firebase Auth & RBAC (used for optional Cloud Firestore persistence sync)
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Domain state (hydrated immediately with club defaults, overlaid with Firestore records when available)
  const [clubInfo, setClubInfo] = useState<ClubInfo>(DEFAULT_CLUB_INFO);
  const [players, setPlayers] = useState<Player[]>(DEFAULT_PLAYERS);
  const [news, setNews] = useState<NewsArticle[]>(DEFAULT_NEWS);
  const [matches, setMatches] = useState<MatchRecord[]>(DEFAULT_MATCHES);
  const [transfers, setTransfers] = useState<TransferRecord[]>(DEFAULT_TRANSFERS);
  const [savedLineups, setSavedLineups] = useState<TacticalLineup[]>([]);

  // Interactive overlays
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);

  // Sync browser history navigation (/coach-admin separation)
  useEffect(() => {
    const onPopState = () => {
      const coach = isCoachAdminPath();
      setOnCoachRoute(coach);
      if (coach) setShowIntro(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openCoachPortal = useCallback(() => {
    window.history.pushState({}, '', '/coach-admin');
    setShowIntro(false);
    setOnCoachRoute(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const exitCoachPortal = useCallback(() => {
    window.history.pushState({}, '', '/');
    setOnCoachRoute(false);
    setActiveView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Verify existing in-memory session with server when entering /coach-admin
  useEffect(() => {
    if (!onCoachRoute || !coachUser) return;
    coachApi
      .me()
      .then((res) => setCoachUser(res.user))
      .catch(() => {
        setCoachToken(null);
        setCoachUser(null);
      });
  }, [onCoachRoute]);

  // Startup Firestore connectivity check & initial snapshot fetch
  useEffect(() => {
    let active = true;
    (async () => {
      await testConnection();
      try {
        const snap = await fetchClubSnapshot();
        if (!active) return;
        if (snap.clubInfo) setClubInfo(snap.clubInfo);
        if (snap.players.length > 0) setPlayers(snap.players);
        if (snap.news.length > 0) setNews(snap.news);
        if (snap.matches.length > 0) setMatches(snap.matches);
        if (snap.transfers.length > 0) setTransfers(snap.transfers);
      } catch {
        // Fallback smoothly to bundled defaults if Firestore is empty
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const admin = await checkUserIsAdmin(
          nextUser.uid,
          nextUser.email,
          nextUser.emailVerified
        );
        setIsAdmin(admin);
      } else {
        setIsAdmin(false);
      }

      try {
        const lineups = await fetchSavedLineups(nextUser?.uid);
        setSavedLineups(lineups);
      } catch {
        // Ignore if unseeded
      }
    });
    return unsub;
  }, []);

  const handleSignInGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      console.error('Google Sign-In failed:', err);
      throw err;
    }
  }, []);

  const handleSignOutGoogle = useCallback(async () => {
    await signOut(auth);
  }, []);

  const handleSaveClubInfo = useCallback(
    async (info: ClubInfo) => {
      setClubInfo(info);
      if (isAdmin) {
        await saveClubInfoDoc(info);
      }
    },
    [isAdmin]
  );

  const handleSavePlayer = useCallback(
    async (player: Player) => {
      setPlayers((prev) => {
        const idx = prev.findIndex((p) => p.id === player.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = player;
          return copy;
        }
        return [...prev, player];
      });
      if (isAdmin) {
        await savePlayerDoc(player);
      }
    },
    [isAdmin]
  );

  const handleDeletePlayer = useCallback(
    async (id: string) => {
      setPlayers((prev) => prev.filter((p) => p.id !== id));
      if (isAdmin) {
        await deletePlayerDoc(id);
      }
    },
    [isAdmin]
  );

  const handleSaveNews = useCallback(
    async (article: NewsArticle) => {
      setNews((prev) => [article, ...prev.filter((a) => a.id !== article.id)]);
      if (isAdmin) {
        await saveNewsDoc(article);
      }
    },
    [isAdmin]
  );

  const handleDeleteNews = useCallback(
    async (id: string) => {
      setNews((prev) => prev.filter((a) => a.id !== id));
      if (isAdmin) {
        await deleteNewsDoc(id);
      }
    },
    [isAdmin]
  );

  const handleSaveMatch = useCallback(
    async (match: MatchRecord) => {
      setMatches((prev) => [match, ...prev.filter((m) => m.id !== match.id)]);
      if (isAdmin) {
        await saveMatchDoc(match);
      }
    },
    [isAdmin]
  );

  const handleDeleteMatch = useCallback(
    async (id: string) => {
      setMatches((prev) => prev.filter((m) => m.id !== id));
      if (isAdmin) {
        await deleteMatchDoc(id);
      }
    },
    [isAdmin]
  );

  const handleSaveTransfer = useCallback(
    async (transfer: TransferRecord) => {
      setTransfers((prev) => [transfer, ...prev.filter((t) => t.id !== transfer.id)]);
      if (isAdmin) {
        await saveTransferDoc(transfer);
      }
    },
    [isAdmin]
  );

  const handleDeleteTransfer = useCallback(
    async (id: string) => {
      setTransfers((prev) => prev.filter((t) => t.id !== id));
      if (isAdmin) {
        await deleteTransferDoc(id);
      }
    },
    [isAdmin]
  );

  const handleSaveLineup = useCallback(async (lineup: Omit<TacticalLineup, 'ownerId'>) => {
    const saved = await saveLineupDoc(lineup);
    setSavedLineups((prev) => [saved, ...prev.filter((l) => l.id !== saved.id)]);
  }, []);

  const handleSeedDatabase = useCallback(async () => {
    await saveClubInfoDoc(clubInfo);
    await Promise.all([
      ...players.map((p) => savePlayerDoc(p)),
      ...news.map((a) => saveNewsDoc(a)),
      ...matches.map((m) => saveMatchDoc(m)),
      ...transfers.map((t) => saveTransferDoc(t)),
    ]);
  }, [clubInfo, players, news, matches, transfers]);

  const handleCoachLogout = useCallback(async () => {
    await coachApi.logout().catch(() => undefined);
    setCoachUser(null);
  }, []);

  const handleAddToCart = useCallback((item: Omit<CartItem, 'key'>) => {
    const key = `${item.product.id}-${item.size}-${item.customName || ''}-${item.customNumber || ''}`;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.key === key);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + item.quantity };
        return copy;
      }
      return [...prev, { ...item, key }];
    });
  }, []);

  const handleRemoveFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  }, []);

  const handlePublicNavigate = useCallback(
    (v: ViewKey) => {
      if (v === 'admin') {
        openCoachPortal();
        return;
      }
      setActiveView(v);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [openCoachPortal]
  );

  const totalCartItems = cart.reduce((acc, c) => acc + c.quantity, 0);

  // STRICT SEPARATION: /coach-admin route renders only Private Login or Owner Dashboard
  if (onCoachRoute) {
    return (
      <ErrorBoundary>
        {!coachUser ? (
          <CoachAdminLogin
            onAuthenticated={(authedUser) => setCoachUser(authedUser)}
            onExitToPublic={exitCoachPortal}
          />
        ) : (
          <CoachAdminDashboard
            coachUser={coachUser}
            fbUser={user}
            fbIsAdmin={isAdmin}
            clubInfo={clubInfo}
            players={players}
            news={news}
            matches={matches}
            transfers={transfers}
            savedLineups={savedLineups}
            onSignInGoogle={handleSignInGoogle}
            onSignOutGoogle={handleSignOutGoogle}
            onSeedDatabase={handleSeedDatabase}
            onSaveClubInfo={handleSaveClubInfo}
            onSavePlayer={handleSavePlayer}
            onDeletePlayer={handleDeletePlayer}
            onSaveNews={handleSaveNews}
            onDeleteNews={handleDeleteNews}
            onSaveMatch={handleSaveMatch}
            onDeleteMatch={handleDeleteMatch}
            onSaveTransfer={handleSaveTransfer}
            onDeleteTransfer={handleDeleteTransfer}
            onSaveLineup={handleSaveLineup}
            onLogout={handleCoachLogout}
            onExitToPublic={exitCoachPortal}
          />
        )}
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#060609] text-[#f2f4f8]">
        <AnimatePresence>
          {showIntro && <CinematicIntro onComplete={() => setShowIntro(false)} />}
        </AnimatePresence>

        <Navbar
          activeView={activeView}
          onNavigate={handlePublicNavigate}
          cartCount={totalCartItems}
        />

        <main className="flex-1">
          {activeView === 'home' && (
            <HomeView
              clubInfo={clubInfo}
              players={players}
              news={news}
              matches={matches}
              onNavigate={handlePublicNavigate}
              onSelectPlayer={setSelectedPlayer}
              onSelectArticle={(article) => {
                setSelectedArticle(article);
                setActiveView('media');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeView === 'squad' && (
            <SquadView players={players} onSelectPlayer={setSelectedPlayer} />
          )}

          {activeView === 'tactics' && (
            <TacticsView
              players={players}
              savedLineups={savedLineups}
              isSignedIn={Boolean(user)}
              isAdmin={isAdmin}
              onSaveLineup={handleSaveLineup}
              onSignIn={() => void handleSignInGoogle()}
            />
          )}

          {activeView === 'leadership' && (
            <LeadershipView
              clubInfo={clubInfo}
              players={players}
              onSelectPlayer={setSelectedPlayer}
            />
          )}

          {activeView === 'stadium' && <StadiumView clubInfo={clubInfo} />}

          {activeView === 'shop' && (
            <ShopView
              cart={cart}
              onAddToCart={handleAddToCart}
              onRemoveFromCart={handleRemoveFromCart}
              onClearCart={() => setCart([])}
            />
          )}

          {activeView === 'market' && (
            <TransferMarketView
              clubInfo={clubInfo}
              players={players}
              transfers={transfers}
              isAdmin={isAdmin}
              onAddProposal={handleSaveTransfer}
            />
          )}

          {activeView === 'media' && (
            <MediaView
              news={news}
              initialArticle={selectedArticle}
              onClearInitial={() => setSelectedArticle(null)}
            />
          )}

          {activeView === 'matches' && <MatchesView matches={matches} players={players} />}
        </main>

        <Footer
          clubInfo={clubInfo}
          onNavigate={handlePublicNavigate}
          onReplayIntro={() => setShowIntro(true)}
        />

        {selectedPlayer && (
          <PlayerModal player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />
        )}
      </div>
    </ErrorBoundary>
  );
}
