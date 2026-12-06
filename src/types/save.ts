import { DevRuntimeOverrides } from './dev';
import { FinancialState } from './economy';
import { DevTeam, Employee, RecruitmentCandidate } from './employee';
import { GameEngineDef } from './history';
import { MarketState } from './market';
import { OfficeGrid } from './office';
import { GameProject, ReleasedGame } from './project';
import { SimDate } from './time';

export const SAVE_SCHEMA_VERSION = 3;

export interface ActiveResearch {
  techId: string;
  pointsCompleted: number;
  pointsRequired: number;
  assignedTeamId?: string | null;
}

export interface ResearchState {
  unlockedTechIds: string[];
  activeResearch: ActiveResearch | null;
  availableEngines: GameEngineDef[];
}

export interface CompanyInfo {
  name: string;
  foundedYear: number;
  reputation: number; // 0-100
  fans: number;
}

export interface GameState {
  version: number;
  slotId: string;
  company: CompanyInfo;
  date: SimDate;
  office: OfficeGrid;
  employees: Employee[];
  teams: DevTeam[];
  candidates: RecruitmentCandidate[];
  projects: GameProject[];
  releasedGames: ReleasedGame[];
  research: ResearchState;
  finance: FinancialState;
  market: MarketState;
  lastPlayedAt: number;
  devOverrides?: DevRuntimeOverrides;
}

export interface SaveSlotMeta {
  slotId: string;
  companyName: string;
  foundedYear: number;
  currentYear: number;
  currentMonth: number;
  cash: number;
  employeeCount: number;
  releasedCount: number;
  reputation: number;
  savedAt: number;
  version: number;
}

export interface SaveRecord {
  slotId: string;
  meta: SaveSlotMeta;
  state: GameState;
}
