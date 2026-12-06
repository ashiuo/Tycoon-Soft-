import { RoomType } from './office';

export type Profession =
  | 'programmer'
  | 'designer'
  | 'artist'
  | 'animator'
  | 'sound_engineer'
  | 'qa_tester'
  | 'marketer'
  | 'researcher'
  | 'manager';

export type EmployeeSpecialization =
  | 'gameplay'
  | 'systems'
  | 'engine_tools'
  | 'narrative'
  | 'level_design'
  | 'pixel_2d'
  | 'modeling_3d'
  | 'soundtrack'
  | 'fx_audio'
  | 'automation_qa'
  | 'playtesting'
  | 'analytics_marketing'
  | 'community_pr'
  | 'rd_architecture'
  | 'ai_graphics'
  | 'agile_production'
  | 'people_ops';

export type PersonalityTrait =
  | 'perfectionist'
  | 'fast_worker'
  | 'team_player'
  | 'coffee_lover'
  | 'night_owl'
  | 'methodical'
  | 'creative'
  | 'frugal';

export interface EmployeeSkills {
  programming: number; // 1-100
  design: number;
  art: number;
  sound: number;
  qa: number;
  marketing: number;
  research: number;
  management: number;
}

export type EmployeeActivityState = 'working' | 'walking' | 'resting' | 'idle';

export type TeamTaskKind = 'idle' | 'project' | 'research';

export type TeamWorkloadMode = 'sustainable' | 'focused' | 'crunch';

export interface DevTeam {
  id: string;
  name: string;
  leaderId: string | null;
  memberIds: string[];
  taskKind: TeamTaskKind;
  assignedProjectId: string | null;
  assignedResearchTechId: string | null;
  workloadMode: TeamWorkloadMode;
}

export interface Employee {
  id: string;
  name: string;
  profession: Profession;
  specialization: EmployeeSpecialization;
  specializationLevel: number; // 1-5
  teamId: string | null;
  avatarSeed: number;
  shirtColor: string;
  hairColor: string;
  skinTone: string;
  monthlySalary: number;
  skills: EmployeeSkills;
  experience: number; // XP points
  level: number; // 1-10
  morale: number; // 0-100
  fatigue: number; // 0-100 (100 = exhausted)
  productivity: number; // computed 0.2 - 1.6
  traits: PersonalityTrait[];
  assignedDeskId: string | null;
  assignedRoomType: RoomType | null;
  assignedProjectId: string | null;
  // Spatial canvas coordinates (in grid tile units, float for smooth walking)
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  path: Array<{ x: number; y: number }>;
  activity: EmployeeActivityState;
  activityBubble: 'code' | 'art' | 'sound' | 'bug' | 'coffee' | 'idea' | null;
  animPhase: number;
  hiredDay: number;
}

export interface RecruitmentCandidate {
  id: string;
  name: string;
  profession: Profession;
  specialization: EmployeeSpecialization;
  avatarSeed: number;
  shirtColor: string;
  hairColor: string;
  skinTone: string;
  skills: EmployeeSkills;
  level: number;
  traits: PersonalityTrait[];
  requestedSalary: number;
  hiringFee: number;
  expiresDay: number;
}
