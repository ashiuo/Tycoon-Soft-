import { CompetitorCompany, EmployeeSpecialization, PersonalityTrait, Profession } from '../types';

export const FIRST_NAMES = [
  'Alex', 'Maya', 'Kenji', 'Elena', 'Marcus', 'Priya', 'Lucas', 'Sora',
  'Nadia', 'Daniel', 'Hana', 'Victor', 'Claire', 'Tariq', 'Owen', 'Yuki',
  'Samira', 'Leo', 'Freya', 'Mateo', 'Iris', 'Noah', 'Camille', 'Ren',
  'Tessa', 'Julian', 'Mina', 'Caleb', 'Anya', 'Darius',
];

export const LAST_NAMES = [
  'Vance', 'Sato', 'Kowalski', 'Chen', 'Mercer', 'Patel', 'Lindqvist', 'Takahashi',
  'Alvarez', 'Bennett', 'Nakamura', 'Fischer', 'Moreau', 'Okafor', 'Hayes', 'Kobayashi',
  'Reyes', 'Novak', 'Kim', 'Sterling', 'Silva', 'Park', 'Gallagher', 'Mori',
  'Holloway', 'Fernandez', 'Wright', 'Ito', 'Costa', 'Berger',
];

export const SKIN_TONES = ['#f5d0b5', '#e4b38d', '#c68b59', '#8d5524', '#fcdcc5'];
export const HAIR_COLORS = ['#221c1a', '#4a3222', '#9c6334', '#d4a656', '#7b2d26', '#475569'];

export const PROFESSION_META: Record<
  Profession,
  {
    label: string;
    shirtColor: string;
    baseSalary: number;
    primarySkill: 'programming' | 'design' | 'art' | 'sound' | 'qa' | 'marketing' | 'research' | 'management';
    preferredRoom: string;
    specializations: EmployeeSpecialization[];
  }
> = {
  programmer: {
    label: 'Programmer',
    shirtColor: '#3b82f6',
    baseSalary: 2800,
    primarySkill: 'programming',
    preferredRoom: 'programming',
    specializations: ['gameplay', 'systems', 'engine_tools'],
  },
  designer: {
    label: 'Game Designer',
    shirtColor: '#f59e0b',
    baseSalary: 2600,
    primarySkill: 'design',
    preferredRoom: 'design',
    specializations: ['narrative', 'level_design'],
  },
  artist: {
    label: 'Artist',
    shirtColor: '#ec4899',
    baseSalary: 2550,
    primarySkill: 'art',
    preferredRoom: 'graphics',
    specializations: ['pixel_2d', 'modeling_3d'],
  },
  animator: {
    label: 'Animator',
    shirtColor: '#d946ef',
    baseSalary: 2650,
    primarySkill: 'art',
    preferredRoom: 'graphics',
    specializations: ['pixel_2d', 'modeling_3d'],
  },
  sound_engineer: {
    label: 'Sound Engineer',
    shirtColor: '#8b5cf6',
    baseSalary: 2500,
    primarySkill: 'sound',
    preferredRoom: 'sound',
    specializations: ['soundtrack', 'fx_audio'],
  },
  qa_tester: {
    label: 'QA Tester',
    shirtColor: '#10b981',
    baseSalary: 2100,
    primarySkill: 'qa',
    preferredRoom: 'qa',
    specializations: ['automation_qa', 'playtesting'],
  },
  marketer: {
    label: 'Marketer',
    shirtColor: '#06b6d4',
    baseSalary: 2700,
    primarySkill: 'marketing',
    preferredRoom: 'management',
    specializations: ['analytics_marketing', 'community_pr'],
  },
  researcher: {
    label: 'Researcher',
    shirtColor: '#6366f1',
    baseSalary: 3100,
    primarySkill: 'research',
    preferredRoom: 'research',
    specializations: ['rd_architecture', 'ai_graphics'],
  },
  manager: {
    label: 'Producer / Manager',
    shirtColor: '#475569',
    baseSalary: 3400,
    primarySkill: 'management',
    preferredRoom: 'management',
    specializations: ['agile_production', 'people_ops'],
  },
};

export const SPECIALIZATION_META: Record<
  EmployeeSpecialization,
  {
    label: string;
    effectSummary: string;
    speedBonus: number;
    qualityBonus: number;
    bugReduction: number;
    researchBonus: number;
    favoredGenres: string[];
  }
> = {
  gameplay: {
    label: 'Gameplay & Combat',
    effectSummary: '+14% core dev speed for action, platformer, and sports.',
    speedBonus: 1.14,
    qualityBonus: 1.05,
    bugReduction: 0,
    researchBonus: 1.0,
    favoredGenres: ['action', 'platformer', 'sports'],
  },
  systems: {
    label: 'Systems & Simulation',
    effectSummary: '+14% output for RPG, strategy, and simulation.',
    speedBonus: 1.08,
    qualityBonus: 1.12,
    bugReduction: 0.08,
    researchBonus: 1.05,
    favoredGenres: ['rpg', 'strategy', 'simulation'],
  },
  engine_tools: {
    label: 'Engine & Tools',
    effectSummary: '+18% engine/R&D speed and -15% code defects.',
    speedBonus: 1.1,
    qualityBonus: 1.06,
    bugReduction: 0.15,
    researchBonus: 1.18,
    favoredGenres: ['racing', 'simulation', 'action'],
  },
  narrative: {
    label: 'Narrative Systems',
    effectSummary: '+15% concept/story depth in RPG and adventure.',
    speedBonus: 1.04,
    qualityBonus: 1.14,
    bugReduction: 0.04,
    researchBonus: 1.0,
    favoredGenres: ['rpg', 'adventure', 'horror'],
  },
  level_design: {
    label: 'Level & Flow Design',
    effectSummary: '+14% pacing quality for platformer, puzzle, and action.',
    speedBonus: 1.12,
    qualityBonus: 1.08,
    bugReduction: 0.05,
    researchBonus: 1.0,
    favoredGenres: ['platformer', 'puzzle', 'action'],
  },
  pixel_2d: {
    label: '2D Pixel & Sprite Art',
    effectSummary: '+14% visual polish on 2D and handheld/retro titles.',
    speedBonus: 1.1,
    qualityBonus: 1.12,
    bugReduction: 0,
    researchBonus: 1.0,
    favoredGenres: ['platformer', 'rpg', 'puzzle'],
  },
  modeling_3d: {
    label: '3D Worlds & Shaders',
    effectSummary: '+15% visual fidelity on 3D and modern consoles.',
    speedBonus: 1.06,
    qualityBonus: 1.15,
    bugReduction: 0,
    researchBonus: 1.08,
    favoredGenres: ['action', 'racing', 'horror'],
  },
  soundtrack: {
    label: 'Score & Composition',
    effectSummary: '+16% soundtrack quality and emotional resonance.',
    speedBonus: 1.05,
    qualityBonus: 1.14,
    bugReduction: 0,
    researchBonus: 1.0,
    favoredGenres: ['rpg', 'adventure', 'platformer'],
  },
  fx_audio: {
    label: 'Foley & Spatial Audio',
    effectSummary: '+16% audio impact for action, horror, and racing.',
    speedBonus: 1.12,
    qualityBonus: 1.1,
    bugReduction: 0,
    researchBonus: 1.05,
    favoredGenres: ['horror', 'action', 'racing'],
  },
  automation_qa: {
    label: 'QA Automation',
    effectSummary: '+25% bug resolution rate during testing and polish.',
    speedBonus: 1.1,
    qualityBonus: 1.05,
    bugReduction: 0.25,
    researchBonus: 1.08,
    favoredGenres: ['simulation', 'strategy', 'rpg'],
  },
  playtesting: {
    label: 'Playtest Tuning',
    effectSummary: '+15% polish points and user experience balance.',
    speedBonus: 1.08,
    qualityBonus: 1.12,
    bugReduction: 0.16,
    researchBonus: 1.0,
    favoredGenres: ['action', 'platformer', 'puzzle'],
  },
  analytics_marketing: {
    label: 'Launch Analytics',
    effectSummary: 'Generates stronger organic hype per development week.',
    speedBonus: 1.05,
    qualityBonus: 1.04,
    bugReduction: 0,
    researchBonus: 1.0,
    favoredGenres: ['sports', 'racing', 'simulation'],
  },
  community_pr: {
    label: 'Community & Press',
    effectSummary: 'Boosts fan retention and pre-release press buzz.',
    speedBonus: 1.06,
    qualityBonus: 1.05,
    bugReduction: 0,
    researchBonus: 1.0,
    favoredGenres: ['rpg', 'adventure', 'horror'],
  },
  rd_architecture: {
    label: 'Core Architecture R&D',
    effectSummary: '+24% research output on engine, tools, and networking.',
    speedBonus: 1.05,
    qualityBonus: 1.06,
    bugReduction: 0.08,
    researchBonus: 1.24,
    favoredGenres: ['simulation', 'strategy'],
  },
  ai_graphics: {
    label: 'Graphics & AI R&D',
    effectSummary: '+24% research output on rendering, physics, and AI.',
    speedBonus: 1.05,
    qualityBonus: 1.08,
    bugReduction: 0.05,
    researchBonus: 1.24,
    favoredGenres: ['action', 'rpg', 'racing'],
  },
  agile_production: {
    label: 'Sprint Production',
    effectSummary: 'Coordinates teams for +12% milestone velocity.',
    speedBonus: 1.14,
    qualityBonus: 1.06,
    bugReduction: 0.1,
    researchBonus: 1.05,
    favoredGenres: ['action', 'sports', 'strategy'],
  },
  people_ops: {
    label: 'Team Culture Lead',
    effectSummary: 'Reduces team fatigue accumulation and stabilizes morale.',
    speedBonus: 1.04,
    qualityBonus: 1.08,
    bugReduction: 0.08,
    researchBonus: 1.0,
    favoredGenres: ['adventure', 'rpg', 'puzzle'],
  },
};

export const TRAIT_META: Record<
  PersonalityTrait,
  { label: string; description: string; speedMod: number; qualityMod: number; fatigueMod: number }
> = {
  perfectionist: {
    label: 'Perfectionist',
    description: '+10% quality output, slightly slower pace.',
    speedMod: 0.94,
    qualityMod: 1.1,
    fatigueMod: 1.0,
  },
  fast_worker: {
    label: 'Fast Worker',
    description: '+14% output speed, builds fatigue slightly faster.',
    speedMod: 1.14,
    qualityMod: 0.98,
    fatigueMod: 1.1,
  },
  team_player: {
    label: 'Team Player',
    description: 'Thrives in shared rooms; boosts morale.',
    speedMod: 1.04,
    qualityMod: 1.04,
    fatigueMod: 0.95,
  },
  coffee_lover: {
    label: 'Coffee Lover',
    description: 'Recovers extra energy from coffee stations.',
    speedMod: 1.03,
    qualityMod: 1.0,
    fatigueMod: 0.88,
  },
  night_owl: {
    label: 'Deep Focus',
    description: 'Steady concentration during long dev sprints.',
    speedMod: 1.05,
    qualityMod: 1.05,
    fatigueMod: 0.95,
  },
  methodical: {
    label: 'Methodical',
    description: 'Introduces 20% fewer bugs during production.',
    speedMod: 1.0,
    qualityMod: 1.07,
    fatigueMod: 0.95,
  },
  creative: {
    label: 'Creative Spark',
    description: 'Elevates concept and content quality.',
    speedMod: 1.02,
    qualityMod: 1.09,
    fatigueMod: 1.02,
  },
  frugal: {
    label: 'Low Maintenance',
    description: 'Happy with modest office amenities.',
    speedMod: 1.0,
    qualityMod: 1.0,
    fatigueMod: 0.9,
  },
};

export const REVIEW_OUTLETS = [
  'Pixel & Byte Monthly',
  'Joystick Chronicle',
  'Interactive Digest',
  'BitStream Reviews',
  'Polygon Herald',
];

export const COMPETITOR_SEEDS: Array<
  Pick<
    CompetitorCompany,
    'id' | 'name' | 'foundedYear' | 'specialtyGenre' | 'reputation' | 'cashEstimate' | 'staffCount' | 'researchLevel' | 'marketingPower'
  >
> = [
  {
    id: 'comp_aurora',
    name: 'Aurora Interactive',
    foundedYear: 1980,
    specialtyGenre: 'rpg',
    reputation: 34,
    cashEstimate: 140000,
    staffCount: 6,
    researchLevel: 2,
    marketingPower: 38,
  },
  {
    id: 'comp_redline',
    name: 'Redline Arcade Works',
    foundedYear: 1980,
    specialtyGenre: 'racing',
    reputation: 38,
    cashEstimate: 185000,
    staffCount: 8,
    researchLevel: 2,
    marketingPower: 42,
  },
  {
    id: 'comp_halcyon',
    name: 'Halcyon Softworks',
    foundedYear: 1983,
    specialtyGenre: 'strategy',
    reputation: 30,
    cashEstimate: 110000,
    staffCount: 5,
    researchLevel: 2,
    marketingPower: 30,
  },
  {
    id: 'comp_kestrel',
    name: 'Kestrel Digital',
    foundedYear: 1988,
    specialtyGenre: 'action',
    reputation: 42,
    cashEstimate: 260000,
    staffCount: 12,
    researchLevel: 3,
    marketingPower: 52,
  },
  {
    id: 'comp_lantern',
    name: 'Lantern House Games',
    foundedYear: 1995,
    specialtyGenre: 'adventure',
    reputation: 36,
    cashEstimate: 210000,
    staffCount: 10,
    researchLevel: 3,
    marketingPower: 45,
  },
  {
    id: 'comp_cobalt',
    name: 'Cobalt Horizon Studios',
    foundedYear: 2004,
    specialtyGenre: 'simulation',
    reputation: 45,
    cashEstimate: 420000,
    staffCount: 18,
    researchLevel: 4,
    marketingPower: 60,
  },
];
