export type TechCategory =
  | 'programming'
  | 'graphics'
  | 'audio'
  | 'ai'
  | 'physics'
  | 'networking'
  | 'design'
  | 'tools'
  | 'engine';

export type GenreId =
  | 'action'
  | 'adventure'
  | 'rpg'
  | 'strategy'
  | 'simulation'
  | 'sports'
  | 'racing'
  | 'puzzle'
  | 'horror'
  | 'platformer';

export type TargetAudience = 'everyone' | 'kids' | 'teens' | 'adults';

export type MarketingChannelId =
  | 'magazine_ads'
  | 'retail_displays'
  | 'trade_show'
  | 'press_tour'
  | 'web_banners'
  | 'social_media'
  | 'influencer_campaign'
  | 'launch_livestream';

export interface HistoricalEra {
  id: string;
  name: string;
  startYear: number;
  endYear: number | null; // null means open-ended future
  description: string;
  salaryMultiplier: number;
  operatingCostMultiplier: number;
  marketSizeMultiplier: number;
  qualityExpectation: number; // baseline quality expected by critics/consumers
  digitalShare: number; // 0-1
  availableMarketing: MarketingChannelId[];
}

export interface PlatformDef {
  id: string;
  name: string;
  manufacturer: string;
  category: 'computer' | 'console' | 'handheld' | 'mobile';
  releaseYear: number;
  retireYear: number | null;
  techTier: number; // 1-5
  devLicenseCost: number;
  baseMarketShare: number; // 0-1 relative weight
  royaltyRate: number; // 0-0.3
  genreAffinities: Partial<Record<GenreId, number>>; // 0.7 - 1.35
}

export interface TechnologyDef {
  id: string;
  name: string;
  category: TechCategory;
  techTier: number; // 1-5
  availableYear: number;
  researchCost: number;
  researchPoints: number;
  prerequisites: string[];
  qualityBonus: number;
  description: string;
}

export interface GameFeatureDef {
  id: string;
  name: string;
  category: 'gameplay' | 'graphics' | 'audio' | 'online';
  availableYear: number;
  requiredTechId?: string;
  devPointsCost: number;
  budgetCost: number;
  qualityImpact: number;
  bugRisk: number;
}

export interface GenreDef {
  id: GenreId;
  name: string;
  description: string;
  weights: {
    programming: number;
    design: number;
    art: number;
    sound: number;
  };
  compatibleSecondaries: GenreId[];
}

export interface GameEngineDef {
  id: string;
  name: string;
  isProprietary: boolean;
  version?: number;
  availableYear: number;
  licenseCost: number;
  techTier: number;
  supportedFeatures: string[];
  qualityBonus: number;
  speedBonus: number;
}
