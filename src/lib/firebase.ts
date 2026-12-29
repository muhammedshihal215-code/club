import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  limit,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  ClubInfo,
  Player,
  NewsArticle,
  MatchRecord,
  TransferRecord,
  TacticalLineup,
} from '../types/club';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

export async function checkUserIsAdmin(uid: string, email: string | null | undefined, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email === 'mention8989@gmail.com') return true;
  try {
    const snap = await getDocFromServer(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function slugId(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return clean || `item-${Date.now()}`;
}

export function sanitizeImageUrlClient(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/src/assets/')) return trimmed.slice(0, 500);
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export async function fetchClubSnapshot(): Promise<{
  clubInfo: ClubInfo | null;
  players: Player[];
  news: NewsArticle[];
  matches: MatchRecord[];
  transfers: TransferRecord[];
}> {
  const [infoSnap, playersSnap, newsSnap, matchesSnap, transfersSnap] = await Promise.all([
    getDocs(query(collection(db, 'clubInfo'), limit(5))).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, 'clubInfo');
    }),
    getDocs(query(collection(db, 'players'), limit(80))).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, 'players');
    }),
    getDocs(query(collection(db, 'news'), limit(40))).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, 'news');
    }),
    getDocs(query(collection(db, 'matches'), limit(40))).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, 'matches');
    }),
    getDocs(query(collection(db, 'transfers'), limit(50))).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, 'transfers');
    }),
  ]);

  const clubInfo = infoSnap.docs[0]
    ? ({ id: infoSnap.docs[0].id, ...infoSnap.docs[0].data() } as ClubInfo)
    : null;
  const players = playersSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Player));
  const news = newsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as NewsArticle));
  const matches = matchesSnap.docs.map((d) => ({ id: d.id, ...d.data() } as MatchRecord));
  const transfers = transfersSnap.docs.map((d) => ({ id: d.id, ...d.data() } as TransferRecord));

  return { clubInfo, players, news, matches, transfers };
}

export async function fetchSavedLineups(uid?: string): Promise<TacticalLineup[]> {
  try {
    const results: TacticalLineup[] = [];
    const seen = new Set<string>();

    const officialSnap = await getDocs(
      query(collection(db, 'lineups'), where('isOfficial', '==', true), limit(15))
    );
    officialSnap.docs.forEach((d) => {
      if (!seen.has(d.id)) {
        seen.add(d.id);
        results.push({ id: d.id, ...d.data() } as TacticalLineup);
      }
    });

    if (uid) {
      const ownSnap = await getDocs(
        query(collection(db, 'lineups'), where('ownerId', '==', uid), limit(15))
      );
      ownSnap.docs.forEach((d) => {
        if (!seen.has(d.id)) {
          seen.add(d.id);
          results.push({ id: d.id, ...d.data() } as TacticalLineup);
        }
      });
    }
    return results;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'lineups');
  }
}

export async function saveClubInfoDoc(info: ClubInfo): Promise<void> {
  const path = 'clubInfo/primary';
  try {
    await setDoc(doc(db, 'clubInfo', 'primary'), {
      clubName: info.clubName.slice(0, 80),
      country: info.country.slice(0, 60),
      stadiumName: info.stadiumName.slice(0, 80),
      stadiumCapacity: Math.max(1000, Math.min(500000, Number(info.stadiumCapacity) || 110000)),
      chairman: info.chairman.slice(0, 80),
      headCoach: info.headCoach.slice(0, 80),
      mainSponsor: info.mainSponsor.slice(0, 60),
      kitManufacturer: info.kitManufacturer.slice(0, 60),
      motto: info.motto.slice(0, 80),
      philosophy: info.philosophy.slice(0, 240),
      transferBudgetBillions: Math.max(0, Math.min(10000, Number(info.transferBudgetBillions) || 1000)),
      leaguePosition: Math.max(1, Math.min(30, Number(info.leaguePosition) || 1)),
      leaguePoints: Math.max(0, Math.min(150, Number(info.leaguePoints) || 0)),
      seasonLabel: info.seasonLabel.slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function savePlayerDoc(player: Player): Promise<void> {
  const id = slugId(player.id || player.name);
  const payload: Record<string, unknown> = {
    name: player.name.slice(0, 80),
    shortName: player.shortName.slice(0, 30),
    number: Math.max(1, Math.min(99, Math.round(player.number))),
    position: player.position,
    roleDetail: player.roleDetail.slice(0, 40),
    nationality: player.nationality.slice(0, 50),
    rating: Math.max(40, Math.min(99, Math.round(player.rating))),
    marketValueM: Math.max(0, Math.min(5000, Number(player.marketValueM) || 0)),
    contractEnd: player.contractEnd.slice(0, 20),
    goals: Math.max(0, Math.min(500, Math.round(player.goals))),
    assists: Math.max(0, Math.min(500, Math.round(player.assists))),
    appearances: Math.max(0, Math.min(1000, Math.round(player.appearances))),
    heightCm: Math.max(140, Math.min(230, Math.round(player.heightCm))),
    preferredFoot: player.preferredFoot,
    bio: (player.bio || '').slice(0, 400),
    isCaptain: Boolean(player.isCaptain),
    isViceCaptain: Boolean(player.isViceCaptain),
    pace: Math.max(1, Math.min(99, Math.round(player.pace ?? 80))),
    shooting: Math.max(1, Math.min(99, Math.round(player.shooting ?? 75))),
    passing: Math.max(1, Math.min(99, Math.round(player.passing ?? 80))),
    dribbling: Math.max(1, Math.min(99, Math.round(player.dribbling ?? 80))),
    defending: Math.max(1, Math.min(99, Math.round(player.defending ?? 70))),
    physical: Math.max(1, Math.min(99, Math.round(player.physical ?? 80))),
    updatedAt: serverTimestamp(),
  };
  const safeImg = sanitizeImageUrlClient(player.imageUrl);
  if (safeImg) {
    payload.imageUrl = safeImg;
  }
  try {
    await setDoc(doc(db, 'players', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `players/${id}`);
  }
}

export async function deletePlayerDoc(playerId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'players', playerId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `players/${playerId}`);
  }
}

export async function saveNewsDoc(article: NewsArticle): Promise<void> {
  const id = slugId(article.id || article.title);
  const payload: Record<string, unknown> = {
    title: article.title.slice(0, 140),
    category: article.category,
    summary: article.summary.slice(0, 320),
    body: article.body.slice(0, 4000),
    author: article.author.slice(0, 80),
    publishedDate: article.publishedDate.slice(0, 30),
    readTime: article.readTime.slice(0, 20),
    featured: Boolean(article.featured),
    updatedAt: serverTimestamp(),
  };
  const safeImg = sanitizeImageUrlClient(article.imageUrl);
  if (safeImg) {
    payload.imageUrl = safeImg;
  }
  try {
    await setDoc(doc(db, 'news', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `news/${id}`);
  }
}

export async function deleteNewsDoc(articleId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'news', articleId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `news/${articleId}`);
  }
}

export async function saveMatchDoc(match: MatchRecord): Promise<void> {
  const id = slugId(match.id || `${match.opponent}-${match.date}`);
  try {
    await setDoc(doc(db, 'matches', id), {
      opponent: match.opponent.slice(0, 80),
      opponentCode: match.opponentCode.slice(0, 6).toUpperCase(),
      competition: match.competition.slice(0, 80),
      date: match.date.slice(0, 30),
      kickoff: match.kickoff.slice(0, 20),
      venue: match.venue.slice(0, 80),
      isHome: Boolean(match.isHome),
      status: match.status,
      nexoraScore: Math.max(0, Math.min(30, Math.round(match.nexoraScore))),
      opponentScore: Math.max(0, Math.min(30, Math.round(match.opponentScore))),
      possession: Math.max(0, Math.min(100, Math.round(match.possession))),
      shots: Math.max(0, Math.min(100, Math.round(match.shots))),
      shotsOnTarget: Math.max(0, Math.min(100, Math.round(match.shotsOnTarget))),
      xg: Math.max(0, Math.min(20, Number(match.xg) || 0)),
      motm: (match.motm || '').slice(0, 80),
      scorersSummary: (match.scorersSummary || '').slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `matches/${id}`);
  }
}

export async function deleteMatchDoc(matchId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'matches', matchId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `matches/${matchId}`);
  }
}

export async function saveTransferDoc(transfer: TransferRecord): Promise<void> {
  const id = slugId(transfer.id || `${transfer.playerName}-${Date.now()}`);
  try {
    await setDoc(doc(db, 'transfers', id), {
      playerName: transfer.playerName.slice(0, 80),
      position: transfer.position,
      fromClub: transfer.fromClub.slice(0, 80),
      toClub: transfer.toClub.slice(0, 80),
      direction: transfer.direction,
      feeM: Math.max(0, Math.min(100000, Number(transfer.feeM) || 0)),
      contractYears: Math.max(0, Math.min(15, Number(transfer.contractYears) || 0)),
      wageK: Math.max(0, Math.min(50000, Number(transfer.wageK) || 0)),
      status: transfer.status,
      windowLabel: transfer.windowLabel.slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `transfers/${id}`);
  }
}

export async function deleteTransferDoc(transferId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'transfers', transferId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `transfers/${transferId}`);
  }
}

export async function saveLineupDoc(lineup: Omit<TacticalLineup, 'ownerId'>): Promise<TacticalLineup> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in with Google to save tactical lineups.');
  }
  const id = slugId(lineup.id || lineup.name);
  const fullLineup: TacticalLineup = {
    ...lineup,
    id,
    ownerId: uid,
  };
  try {
    await setDoc(doc(db, 'lineups', id), {
      name: fullLineup.name.slice(0, 80),
      formation: fullLineup.formation,
      starters: fullLineup.starters.slice(0, 11),
      substitutes: fullLineup.substitutes.slice(0, 20),
      positions: fullLineup.positions,
      ownerId: uid,
      isOfficial: Boolean(fullLineup.isOfficial),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return fullLineup;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `lineups/${id}`);
  }
}
