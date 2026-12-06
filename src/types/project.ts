import { GenreId, MarketingChannelId, TargetAudience } from './history';

export type DevStage =
  | 'concept'
  | 'pre_production'
  | 'core_development'
  | 'content_production'
  | 'testing'
  | 'polishing'
  | 'release_prep';

export type ProjectStatus = 'in_development' | 'ready_to_release' | 'released' | 'cancelled';

export type DistributionChannelId =
  | 'self_physical'
  | 'retail_partner'
  | 'digital_storefront'
  | 'self_digital';

export type PublisherId = 'self' | 'indie_label' | 'major_publisher';

export interface StageProgress {
  stage: DevStage;
  requiredPoints: number;
  completedPoints: number;
}

export interface GameReview {
  outlet: string;
  score: number; // 1-10 scale (e.g., 8.5)
  quote: string;
}

export interface GameProject {
  id: string;
  title: string;
  primaryGenre: GenreId;
  secondaryGenre: GenreId | null;
  platformId: string;
  engineId: string;
  targetAudience: TargetAudience;
  selectedFeatures: string[];
  budget: number;
  spentBudget: number;
  assignedTeamId: string | null;
  assignedEmployeeIds: string[];
  plannedReleaseDay: number;
  startedDay: number;
  currentStageIndex: number;
  stages: StageProgress[];
  status: ProjectStatus;
  // Accumulated production points per discipline
  points: {
    programming: number;
    design: number;
    art: number;
    sound: number;
    polish: number;
  };
  bugsFound: number;
  bugsFixed: number;
  openBugs: number;
  estimatedQuality: number; // 0-100 live indicator
  hype: number; // 0-100
  activeMarketing: MarketingChannelId[];
  marketingSpend: number;
  retailPrice: number;
  distributionChannel: DistributionChannelId;
  publisherId: PublisherId;
  publisherAdvance: number;
}

export interface ReleasedGame {
  id: string;
  title: string;
  primaryGenre: GenreId;
  secondaryGenre: GenreId | null;
  platformId: string;
  engineId: string;
  targetAudience: TargetAudience;
  selectedFeatures: string[];
  releaseDay: number;
  releaseYear: number;
  releaseMonth: number;
  developmentCost: number;
  marketingCost: number;
  retailPrice: number;
  distributionChannel: DistributionChannelId;
  publisherId: PublisherId;
  publisherAdvance: number;
  publisherAdvanceRemaining?: number;
  qualityScore: number; // 0-100
  reviewScore: number; // 1-10
  reviews: GameReview[];
  hypeAtLaunch: number;
  unitsSold: number;
  totalRevenue: number;
  weeklySalesHistory: number[];
  activeWeeksRemaining: number;
  reputationDelta: number;
}
