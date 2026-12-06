import { GenreId } from './history';

export interface CompetitorActiveProject {
  title: string;
  genre: GenreId;
  platformId: string;
  progressPct: number; // 0..100
  targetQuality: number;
  marketingBudget: number;
}

export interface CompetitorCompany {
  id: string;
  name: string;
  foundedYear: number;
  specialtyGenre: GenreId;
  reputation: number; // 0-100
  cashEstimate: number;
  staffCount: number;
  researchLevel: number; // 1-10
  marketingPower: number; // 0-100
  releasedCount: number;
  lastReleaseTitle: string | null;
  lastReleaseScore: number | null;
  lastReleaseGenre: GenreId | null;
  lastReleasePlatformId: string | null;
  lastReleaseDay: number | null;
  activeProject: CompetitorActiveProject | null;
  active: boolean;
}

export interface MarketTrend {
  hotGenres: GenreId[];
  coldGenres: GenreId[];
  platformShares: Record<string, number>; // platformId -> 0..1 share
  lastUpdatedDay: number;
}

export interface IndustryEvent {
  id: string;
  day: number;
  year: number;
  month: number;
  title: string;
  description: string;
  category: 'platform' | 'trend' | 'competitor' | 'milestone' | 'economy';
}

export interface MarketState {
  trends: MarketTrend;
  competitors: CompetitorCompany[];
  events: IndustryEvent[];
}
