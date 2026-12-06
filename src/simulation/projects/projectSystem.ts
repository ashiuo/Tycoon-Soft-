import { DISTRIBUTION_CHANNELS, PUBLISHER_OFFERS } from '../../data/eras';
import { GAME_FEATURES, GENRES, LICENSED_ENGINES } from '../../data/genres';
import { PLATFORMS } from '../../data/platforms';
import { REVIEW_OUTLETS, SPECIALIZATION_META, TRAIT_META } from '../../data/names';
import { TECHNOLOGIES } from '../../data/technologies';
import {
  CompanyInfo,
  DevStage,
  DevTeam,
  DistributionChannelId,
  Employee,
  GameEngineDef,
  GameProject,
  GameReview,
  GenreId,
  HistoricalEra,
  MarketState,
  OfficeGrid,
  ProjectStatus,
  PublisherId,
  ReleasedGame,
  ResearchState,
  SimDate,
  StageProgress,
  TargetAudience,
} from '../../types';
import { computeRoomQuality, getCatalogItem } from '../office/gridSystem';

export const DEV_STAGE_LABELS: Record<DevStage, string> = {
  concept: '1. Concept',
  pre_production: '2. Pre-production',
  core_development: '3. Core Development',
  content_production: '4. Content Production',
  testing: '5. Testing',
  polishing: '6. Polishing',
  release_prep: '7. Release Preparation',
};

const STAGE_ORDER: DevStage[] = [
  'concept',
  'pre_production',
  'core_development',
  'content_production',
  'testing',
  'polishing',
  'release_prep',
];

let projectSeq = 0;

export function syncProjectIdCounter(
  projects: Array<{ id: string }>,
  releasedGames: Array<{ id: string }>
): void {
  let maxId = projectSeq;
  for (const item of [...projects, ...releasedGames]) {
    if (item.id.startsWith('proj_')) {
      const n = Number(item.id.slice(5));
      if (Number.isFinite(n) && n > maxId) maxId = n;
    }
  }
  projectSeq = maxId;
}

function nextProjectId(): string {
  projectSeq += 1;
  return `proj_${projectSeq}`;
}

export interface CreateProjectInput {
  title: string;
  primaryGenre: GenreId;
  secondaryGenre: GenreId | null;
  platformId: string;
  engineId: string;
  targetAudience: TargetAudience;
  selectedFeatures: string[];
  budget: number;
  assignedTeamId?: string | null;
  assignedEmployeeIds: string[];
  retailPrice: number;
  distributionChannel?: DistributionChannelId;
  publisherId?: PublisherId;
  startedDay: number;
  plannedDays?: number;
}

export interface TeamCompositionEvaluation {
  synergyBonus: number;
  skillGapPenalty: number;
  skillGaps: string[];
  matchedSpecialists: number;
}

export function evaluateTeamForProject(
  teamMembers: Employee[],
  primaryGenre: GenreId,
  engine?: GameEngineDef,
  selectedFeatures: string[] = []
): TeamCompositionEvaluation {
  if (teamMembers.length === 0) {
    return {
      synergyBonus: 0,
      skillGapPenalty: 14,
      skillGaps: ['No staff assigned'],
      matchedSpecialists: 0,
    };
  }

  const skillGaps: string[] = [];
  let skillGapPenalty = 0;

  const maxProg = Math.max(...teamMembers.map((e) => e.skills.programming));
  const maxDesign = Math.max(...teamMembers.map((e) => e.skills.design));
  const maxArt = Math.max(...teamMembers.map((e) => e.skills.art));
  const maxSound = Math.max(...teamMembers.map((e) => e.skills.sound));

  if (maxProg < 28) {
    skillGaps.push('Weak engineering coverage');
    skillGapPenalty += 5;
  }
  if (maxDesign < 28) {
    skillGaps.push('Weak game design coverage');
    skillGapPenalty += 4;
  }
  if (selectedFeatures.length >= 3 && maxArt < 24) {
    skillGaps.push('Art pipeline bottleneck');
    skillGapPenalty += 3;
  }
  if (selectedFeatures.includes('feat_chiptune_ost') && maxSound < 24) {
    skillGaps.push('Low audio specialization');
    skillGapPenalty += 3;
  }

  // Complementary professions & specialization matches
  const uniqueProfessions = new Set(teamMembers.map((e) => e.profession));
  const matchedSpecialists = teamMembers.filter((e) => {
    const spec = e.specialization ? SPECIALIZATION_META[e.specialization] : null;
    return spec ? spec.favoredGenres.includes(primaryGenre) : false;
  }).length;

  const hasManager = teamMembers.some((e) => e.profession === 'manager');
  const synergyBonus =
    Math.min(8, Math.max(0, uniqueProfessions.size - 1) * 2) +
    Math.min(7, matchedSpecialists * 2.5) +
    (hasManager && teamMembers.length >= 3 ? 3 : 0);

  // Unsupported features on chosen engine introduce technical debt
  if (engine) {
    const unsupportedCount = selectedFeatures.filter(
      (fid) => !engine.supportedFeatures.includes(fid)
    ).length;
    if (unsupportedCount > 0) {
      skillGaps.push(`${unsupportedCount} feature(s) outside engine spec`);
      skillGapPenalty += unsupportedCount * 2.5;
    }
  }

  return {
    synergyBonus,
    skillGapPenalty,
    skillGaps,
    matchedSpecialists,
  };
}

export function createGameProject(input: CreateProjectInput): GameProject {
  const platform = PLATFORMS.find((p) => p.id === input.platformId);
  const featureCostPoints = input.selectedFeatures.reduce((sum, fid) => {
    const feat = GAME_FEATURES.find((f) => f.id === fid);
    return sum + (feat ? feat.devPointsCost : 0);
  }, 0);

  const tierScale = 1 + ((platform?.techTier ?? 1) - 1) * 0.35;
  const scopeBase = Math.round((55 + featureCostPoints * 1.1) * tierScale);

  const stages: StageProgress[] = [
    { stage: 'concept', requiredPoints: Math.round(scopeBase * 0.12), completedPoints: 0 },
    { stage: 'pre_production', requiredPoints: Math.round(scopeBase * 0.14), completedPoints: 0 },
    { stage: 'core_development', requiredPoints: Math.round(scopeBase * 0.28), completedPoints: 0 },
    { stage: 'content_production', requiredPoints: Math.round(scopeBase * 0.24), completedPoints: 0 },
    { stage: 'testing', requiredPoints: Math.round(scopeBase * 0.12), completedPoints: 0 },
    { stage: 'polishing', requiredPoints: Math.round(scopeBase * 0.06), completedPoints: 0 },
    { stage: 'release_prep', requiredPoints: Math.max(8, Math.round(scopeBase * 0.04)), completedPoints: 0 },
  ];

  const publisherId: PublisherId = input.publisherId ?? 'self';
  const pubOffer = PUBLISHER_OFFERS.find((p) => p.id === publisherId);

  return {
    id: nextProjectId(),
    title: input.title.trim() || 'Untitled Project',
    primaryGenre: input.primaryGenre,
    secondaryGenre: input.secondaryGenre,
    platformId: input.platformId,
    engineId: input.engineId,
    targetAudience: input.targetAudience,
    selectedFeatures: [...input.selectedFeatures],
    budget: input.budget,
    spentBudget: 0,
    assignedTeamId: input.assignedTeamId ?? null,
    assignedEmployeeIds: [...input.assignedEmployeeIds],
    plannedReleaseDay: input.startedDay + (input.plannedDays ?? 90),
    startedDay: input.startedDay,
    currentStageIndex: 0,
    stages,
    status: 'in_development',
    points: {
      programming: 0,
      design: 0,
      art: 0,
      sound: 0,
      polish: 0,
    },
    bugsFound: 0,
    bugsFixed: 0,
    openBugs: 0,
    estimatedQuality: 35,
    hype: 5 + (pubOffer?.launchHypeBonus ?? 0) * 0.3,
    activeMarketing: [],
    marketingSpend: 0,
    retailPrice: input.retailPrice,
    distributionChannel: input.distributionChannel ?? 'self_physical',
    publisherId,
    publisherAdvance: pubOffer?.advanceAmount ?? 0,
  };
}

export function getGenreComboMultiplier(primary: GenreId, secondary: GenreId | null): number {
  if (!secondary) return 1.0;
  const genreDef = GENRES.find((g) => g.id === primary);
  if (!genreDef) return 1.0;
  return genreDef.compatibleSecondaries.includes(secondary) ? 1.12 : 0.92;
}

export function computeProjectQualityScore(
  project: GameProject,
  employees: Employee[],
  office: OfficeGrid,
  research: ResearchState,
  era: HistoricalEra,
  teams: DevTeam[] = []
): number {
  const genreDef = GENRES.find((g) => g.id === project.primaryGenre) ?? GENRES[0];
  const platform = PLATFORMS.find((p) => p.id === project.platformId);
  const engine =
    research.availableEngines.find((e) => e.id === project.engineId) ??
    LICENSED_ENGINES.find((e) => e.id === project.engineId);

  const teamMembers = employees.filter((e) => project.assignedEmployeeIds.includes(e.id));
  const avgSkills = {
    programming:
      teamMembers.length > 0
        ? Math.max(...teamMembers.map((e) => e.skills.programming)) * 0.65 +
          (teamMembers.reduce((s, e) => s + e.skills.programming, 0) / teamMembers.length) * 0.35
        : 20,
    design:
      teamMembers.length > 0
        ? Math.max(...teamMembers.map((e) => e.skills.design)) * 0.65 +
          (teamMembers.reduce((s, e) => s + e.skills.design, 0) / teamMembers.length) * 0.35
        : 20,
    art:
      teamMembers.length > 0
        ? Math.max(...teamMembers.map((e) => e.skills.art)) * 0.65 +
          (teamMembers.reduce((s, e) => s + e.skills.art, 0) / teamMembers.length) * 0.35
        : 20,
    sound:
      teamMembers.length > 0
        ? Math.max(...teamMembers.map((e) => e.skills.sound)) * 0.65 +
          (teamMembers.reduce((s, e) => s + e.skills.sound, 0) / teamMembers.length) * 0.35
        : 20,
  };

  const skillScore =
    avgSkills.programming * genreDef.weights.programming +
    avgSkills.design * genreDef.weights.design +
    avgSkills.art * genreDef.weights.art +
    avgSkills.sound * genreDef.weights.sound;

  const totalPoints =
    project.points.programming +
    project.points.design +
    project.points.art +
    project.points.sound +
    project.points.polish;
  const productionDepth = Math.min(20, totalPoints / 14);

  const unlockedTechBonus = project.selectedFeatures.reduce((sum, fid) => {
    const feat = GAME_FEATURES.find((f) => f.id === fid);
    return sum + (feat ? feat.qualityImpact : 0);
  }, 0);
  const researchTechBonus = Math.min(
    14,
    research.unlockedTechIds.reduce((sum, tid) => {
      const t = TECHNOLOGIES.find((item) => item.id === tid);
      return sum + (t ? t.qualityBonus * 0.35 : 0);
    }, 0)
  );
  const engineBonus = engine ? engine.qualityBonus : 0;

  // Platform tech tier vs Engine tech tier compatibility penalty
  const tierGap = Math.max(0, (platform?.techTier ?? 1) - (engine?.techTier ?? 1));
  const engineTierPenalty = tierGap * 3.5;

  // Equipment quality across used workstations
  let equipmentScore = 0;
  const assignedDesks = teamMembers
    .map((e) => office.furniture.find((f) => f.id === e.assignedDeskId))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));
  if (assignedDesks.length > 0) {
    equipmentScore =
      assignedDesks.reduce((sum, d) => sum + getCatalogItem(d.type).qualityBonus, 0) /
      assignedDesks.length;
  }

  // Team synergy, specialization match & skill gap evaluation
  const compEval = evaluateTeamForProject(
    teamMembers,
    project.primaryGenre,
    engine,
    project.selectedFeatures
  );

  // Crunch workload hurts polish quality slightly
  const assignedTeam = project.assignedTeamId
    ? teams.find((t) => t.id === project.assignedTeamId)
    : undefined;
  const crunchQualityPenalty = assignedTeam?.workloadMode === 'crunch' ? 4 : 0;

  // Meeting room synergy for multi-person teams
  const meetingRoom = computeRoomQuality(office, 'meeting', teamMembers);
  const meetingBonus =
    teamMembers.length >= 2 && meetingRoom.tileCount > 0 ? Math.min(4, meetingRoom.qualityScore / 25) : 0;

  const comboMult = getGenreComboMultiplier(project.primaryGenre, project.secondaryGenre);
  const platformAffinity = platform?.genreAffinities[project.primaryGenre] ?? 1.0;
  const bugPenalty = Math.min(35, project.openBugs * 2.2);
  const eraDelta = Math.max(0, (era.qualityExpectation - 42) * 0.25);

  const raw =
    (skillScore * 0.46 +
      productionDepth +
      Math.min(18, unlockedTechBonus * 0.65) +
      researchTechBonus +
      engineBonus * 0.65 +
      equipmentScore * 0.8 +
      compEval.synergyBonus * 0.6 +
      meetingBonus -
      compEval.skillGapPenalty -
      engineTierPenalty -
      crunchQualityPenalty -
      eraDelta) *
      comboMult *
      platformAffinity -
    bugPenalty;

  return Math.max(10, Math.min(99, Math.round(raw)));
}

export function stepProjectsDaily(
  projects: GameProject[],
  employees: Employee[],
  office: OfficeGrid,
  research: ResearchState,
  era: HistoricalEra,
  teams: DevTeam[] = []
): GameProject[] {
  const qaRoomSummary = computeRoomQuality(office, 'qa', employees);
  const meetingRoomSummary = computeRoomQuality(office, 'meeting', employees);
  const progRoomSummary = computeRoomQuality(office, 'programming', employees);
  const designRoomSummary = computeRoomQuality(office, 'design', employees);
  const gfxRoomSummary = computeRoomQuality(office, 'graphics', employees);
  const soundRoomSummary = computeRoomQuality(office, 'sound', employees);

  return projects.map((project) => {
    if (project.status !== 'in_development') return project;

    const assignedStaff = employees.filter((e) => project.assignedEmployeeIds.includes(e.id));
    if (assignedStaff.length === 0) return project;

    const stage = project.stages[project.currentStageIndex];
    if (!stage) return project;

    const engine: GameEngineDef | undefined =
      research.availableEngines.find((e) => e.id === project.engineId) ??
      LICENSED_ENGINES.find((e) => e.id === project.engineId);
    const engineSpeed = engine?.speedBonus ?? 1.0;

    // Unsupported engine feature speed friction
    const unsupportedFeatures = engine
      ? project.selectedFeatures.filter((fid) => !engine.supportedFeatures.includes(fid)).length
      : 0;
    const compatSpeedMod = unsupportedFeatures > 0 ? Math.max(0.75, 1 - unsupportedFeatures * 0.08) : 1.0;

    const assignedTeam = project.assignedTeamId
      ? teams.find((t) => t.id === project.assignedTeamId)
      : undefined;
    const teamCrunchBugMod = assignedTeam?.workloadMode === 'crunch' ? 1.35 : 1.0;
    const meetingBugReduction =
      assignedStaff.length >= 2 && meetingRoomSummary.tileCount > 0 ? 0.85 : 1.0;

    let dailyStagePoints = 0;
    const pointsDelta = {
      programming: 0,
      design: 0,
      art: 0,
      sound: 0,
      polish: 0,
    };

    let bugGen = 0;
    let bugFix = 0;

    for (const emp of assignedStaff) {
      if (emp.activity === 'resting') continue;
      const prod = emp.productivity;
      let traitQualityMod = 1.0;
      for (const tr of emp.traits) {
        traitQualityMod *= TRAIT_META[tr]?.qualityMod ?? 1.0;
      }

      const specMeta = emp.specialization ? SPECIALIZATION_META[emp.specialization] : null;
      const specGenreMatch = specMeta?.favoredGenres.includes(project.primaryGenre) ? 1.12 : 1.0;
      const specSpeed = (specMeta?.speedBonus ?? 1.0) * specGenreMatch;
      const specQuality = specMeta?.qualityBonus ?? 1.0;
      const specBugRed = specMeta?.bugReduction ?? 0;

      let stageWeight = 0.85;
      switch (stage.stage) {
        case 'concept':
        case 'pre_production':
          stageWeight = emp.profession === 'designer' || emp.profession === 'manager' ? 1.45 : 0.75;
          pointsDelta.design +=
            (emp.skills.design / 16) *
            prod *
            traitQualityMod *
            specQuality *
            (emp.assignedRoomType === 'design' ? designRoomSummary.bonusMultiplier : 1.0);
          break;
        case 'core_development':
          stageWeight = emp.profession === 'programmer' ? 1.5 : 0.8;
          pointsDelta.programming +=
            (emp.skills.programming / 15) *
            prod *
            traitQualityMod *
            specQuality *
            (emp.assignedRoomType === 'programming' ? progRoomSummary.bonusMultiplier : 1.0);
          if (!emp.traits.includes('methodical') || Math.random() > 0.2) {
            bugGen += 0.14 * (1 - specBugRed) * teamCrunchBugMod * meetingBugReduction;
          }
          break;
        case 'content_production':
          stageWeight =
            emp.profession === 'artist' || emp.profession === 'animator' || emp.profession === 'sound_engineer'
              ? 1.45
              : 0.9;
          pointsDelta.art +=
            (emp.skills.art / 16) *
            prod *
            traitQualityMod *
            specQuality *
            (emp.assignedRoomType === 'graphics' ? gfxRoomSummary.bonusMultiplier : 1.0);
          pointsDelta.sound +=
            (emp.skills.sound / 18) *
            prod *
            traitQualityMod *
            specQuality *
            (emp.assignedRoomType === 'sound' ? soundRoomSummary.bonusMultiplier : 1.0);
          bugGen += 0.08 * (1 - specBugRed) * teamCrunchBugMod * meetingBugReduction;
          break;
        case 'testing':
          stageWeight = emp.profession === 'qa_tester' ? 1.7 : 0.95;
          bugFix += (emp.skills.qa / 20) * prod * qaRoomSummary.bonusMultiplier * (1 + specBugRed);
          pointsDelta.polish += (emp.skills.qa / 22) * prod;
          break;
        case 'polishing':
        case 'release_prep':
          stageWeight = 1.15;
          pointsDelta.polish +=
            ((emp.skills.programming + emp.skills.design + emp.skills.qa) / 55) *
            prod *
            traitQualityMod *
            specQuality;
          bugFix += (emp.skills.qa / 26) * prod * (1 + specBugRed);
          break;
      }

      const avgRelevantSkill =
        (emp.skills.programming + emp.skills.design + emp.skills.art + emp.skills.sound + emp.skills.qa) / 5;
      dailyStagePoints +=
        (1.2 + avgRelevantSkill / 28) * prod * stageWeight * engineSpeed * compatSpeedMod * specSpeed;
    }

    const featureBugRisk = project.selectedFeatures.reduce((s, fid) => {
      const f = GAME_FEATURES.find((item) => item.id === fid);
      return s + (f ? f.bugRisk : 0);
    }, 0);
    const newBugs = Math.floor(bugGen * (1 + (featureBugRisk + unsupportedFeatures * 3) * 0.06));
    const fixedBugs = Math.min(
      project.openBugs + newBugs,
      Math.floor(bugFix + (stage.stage === 'testing' ? 1 : 0))
    );

    const nextStages = project.stages.map((s, idx) =>
      idx === project.currentStageIndex
        ? { ...s, completedPoints: Math.min(s.requiredPoints, s.completedPoints + dailyStagePoints) }
        : s
    );

    let nextStageIndex = project.currentStageIndex;
    let nextStatus: ProjectStatus = project.status;

    if (nextStages[nextStageIndex].completedPoints >= nextStages[nextStageIndex].requiredPoints) {
      if (nextStageIndex < STAGE_ORDER.length - 1) {
        nextStageIndex += 1;
      } else {
        nextStatus = 'ready_to_release';
      }
    }

    const marketerBonus = assignedStaff
      .filter((e) => e.profession === 'marketer')
      .reduce((s, e) => s + (e.specialization === 'community_pr' ? 0.8 : 0.6), 0);
    const nextHype = Math.min(100, project.hype + marketerBonus);

    const updatedProject: GameProject = {
      ...project,
      currentStageIndex: nextStageIndex,
      stages: nextStages,
      status: nextStatus,
      points: {
        programming: Number((project.points.programming + pointsDelta.programming).toFixed(1)),
        design: Number((project.points.design + pointsDelta.design).toFixed(1)),
        art: Number((project.points.art + pointsDelta.art).toFixed(1)),
        sound: Number((project.points.sound + pointsDelta.sound).toFixed(1)),
        polish: Number((project.points.polish + pointsDelta.polish).toFixed(1)),
      },
      bugsFound: project.bugsFound + newBugs,
      bugsFixed: project.bugsFixed + fixedBugs,
      openBugs: Math.max(0, project.openBugs + newBugs - fixedBugs),
      hype: Number(nextHype.toFixed(1)),
    };

    updatedProject.estimatedQuality = computeProjectQualityScore(
      updatedProject,
      employees,
      office,
      research,
      era,
      teams
    );

    return updatedProject;
  });
}

export function getProjectOverallProgress(project: GameProject): number {
  const totalReq = project.stages.reduce((s, st) => s + st.requiredPoints, 0);
  const totalDone = project.stages.reduce((s, st) => s + st.completedPoints, 0);
  if (totalReq <= 0) return 0;
  return Math.min(100, Math.round((totalDone / totalReq) * 100));
}

export function generateCriticReviews(
  project: GameProject,
  qualityScore: number,
  market: MarketState
): { reviewScore: number; reviews: GameReview[] } {
  const isHotGenre = market.trends.hotGenres.includes(project.primaryGenre);
  const trendBonus = isHotGenre ? 4 : 0;
  const baseTen = Math.max(1.5, Math.min(9.9, (qualityScore + trendBonus) / 10));

  const outlets = REVIEW_OUTLETS.slice(0, 3);
  const reviews: GameReview[] = outlets.map((outlet, idx) => {
    const variance = (idx - 1) * 0.35;
    const score = Number(Math.max(1.0, Math.min(10.0, baseTen + variance)).toFixed(1));
    let quote = 'A solid effort that delivers on its premise.';
    if (score >= 8.8) {
      quote = `"${project.title}" sets a remarkable benchmark for the genre with extraordinary polish.`;
    } else if (score >= 7.5) {
      quote = `Engaging design and crisp execution make "${project.title}" an easy recommendation.`;
    } else if (score >= 6.0) {
      quote = `Fun core ideas in "${project.title}", though rough edges hold back greatness.`;
    } else if (project.openBugs > 5) {
      quote = `"${project.title}" suffers from noticeable bugs that dampen an otherwise intriguing concept.`;
    } else {
      quote = `"${project.title}" struggles to stand out against stiffer competition this year.`;
    }

    return { outlet, score, quote };
  });

  const avg = Number(
    (reviews.reduce((s, r) => s + r.score, 0) / reviews.length).toFixed(1)
  );
  return { reviewScore: avg, reviews };
}

export function finalizeGameRelease(
  project: GameProject,
  date: SimDate,
  employees: Employee[],
  office: OfficeGrid,
  research: ResearchState,
  market: MarketState,
  era: HistoricalEra,
  company: CompanyInfo,
  teams: DevTeam[] = []
): ReleasedGame {
  const qualityScore = computeProjectQualityScore(project, employees, office, research, era, teams);
  const { reviewScore, reviews } = generateCriticReviews(project, qualityScore, market);
  const reputationDelta = Number(((reviewScore - 5.8) * 1.6).toFixed(1));

  const pubOffer = PUBLISHER_OFFERS.find((p) => p.id === project.publisherId);
  const distDef = DISTRIBUTION_CHANNELS.find((d) => d.id === project.distributionChannel);

  const hypeAtLaunch = Math.min(
    100,
    Math.round(
      project.hype +
        company.reputation * 0.35 +
        (pubOffer?.launchHypeBonus ?? 0) * 0.65 +
        ((distDef?.reachMultiplier ?? 1) > 1.2 ? 5 : 0)
    )
  );

  return {
    id: project.id,
    title: project.title,
    primaryGenre: project.primaryGenre,
    secondaryGenre: project.secondaryGenre,
    platformId: project.platformId,
    engineId: project.engineId,
    targetAudience: project.targetAudience,
    selectedFeatures: [...project.selectedFeatures],
    releaseDay: date.totalDays,
    releaseYear: date.year,
    releaseMonth: date.month,
    developmentCost: project.budget + project.spentBudget,
    marketingCost: project.marketingSpend,
    retailPrice: project.retailPrice,
    distributionChannel: project.distributionChannel ?? 'self_physical',
    publisherId: project.publisherId ?? 'self',
    publisherAdvance: project.publisherAdvance ?? 0,
    publisherAdvanceRemaining: project.publisherAdvance ?? 0,
    qualityScore,
    reviewScore,
    reviews,
    hypeAtLaunch,
    unitsSold: 0,
    totalRevenue: 0,
    weeklySalesHistory: [],
    activeWeeksRemaining: 10,
    reputationDelta,
  };
}
