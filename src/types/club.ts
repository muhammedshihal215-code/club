export type ViewKey =
  | 'home'
  | 'squad'
  | 'tactics'
  | 'leadership'
  | 'stadium'
  | 'shop'
  | 'market'
  | 'media'
  | 'matches'
  | 'admin';

export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'FWD';
export type FormationKey = '4-4-2' | '4-3-3' | '4-2-3-1';

export interface ClubInfo {
  id?: string;
  clubName: string;
  country: string;
  stadiumName: string;
  stadiumCapacity: number;
  chairman: string;
  headCoach: string;
  mainSponsor: string;
  kitManufacturer: string;
  motto: string;
  philosophy: string;
  transferBudgetBillions: number;
  leaguePosition: number;
  leaguePoints: number;
  seasonLabel: string;
}

export interface Player {
  id: string;
  name: string;
  shortName: string;
  number: number;
  position: PositionGroup;
  roleDetail: string;
  nationality: string;
  rating: number;
  marketValueM: number;
  contractEnd: string;
  goals: number;
  assists: number;
  appearances: number;
  heightCm: number;
  preferredFoot: 'Right' | 'Left' | 'Both';
  bio: string;
  imageUrl?: string;
  isCaptain?: boolean;
  isViceCaptain?: boolean;
  pace?: number;
  shooting?: number;
  passing?: number;
  dribbling?: number;
  defending?: number;
  physical?: number;
}

export type NewsCategory =
  | 'Club News'
  | 'Match Report'
  | 'Interview'
  | 'Press Conference'
  | 'Training'
  | 'Highlights';

export interface NewsArticle {
  id: string;
  title: string;
  category: NewsCategory;
  summary: string;
  body: string;
  author: string;
  publishedDate: string;
  readTime: string;
  imageUrl?: string;
  featured: boolean;
}

export interface MatchRecord {
  id: string;
  opponent: string;
  opponentCode: string;
  competition: string;
  date: string;
  kickoff: string;
  venue: string;
  isHome: boolean;
  status: 'upcoming' | 'live' | 'finished';
  nexoraScore: number;
  opponentScore: number;
  possession: number;
  shots: number;
  shotsOnTarget: number;
  xg: number;
  motm: string;
  scorersSummary: string;
}

export interface TransferRecord {
  id: string;
  playerName: string;
  position: PositionGroup;
  fromClub: string;
  toClub: string;
  direction: 'incoming' | 'outgoing' | 'proposal';
  feeM: number;
  contractYears: number;
  wageK: number;
  status: 'Completed' | 'In Talks' | 'Proposal Sent' | 'Declined';
  windowLabel: string;
}

export interface PitchCoord {
  x: number; // -1 to 1 across width
  z: number; // -1 (opponent goal) to 1 (own goal)
}

export interface TacticalLineup {
  id: string;
  name: string;
  formation: FormationKey;
  starters: string[];
  substitutes: string[];
  positions: Record<string, PitchCoord>;
  ownerId: string;
  isOfficial: boolean;
}

export interface ShopProduct {
  id: string;
  name: string;
  category: 'Jerseys' | 'Training' | 'Accessories';
  priceEur: number;
  description: string;
  edition: string;
  imageUrl?: string;
  variant: 'home' | 'away' | 'training' | 'scarf' | 'ball' | 'cap';
  customizable?: boolean;
}

export interface CartItem {
  key: string;
  product: ShopProduct;
  size: string;
  quantity: number;
  customName?: string;
  customNumber?: string;
}
