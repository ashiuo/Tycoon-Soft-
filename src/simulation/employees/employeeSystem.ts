import { FURNITURE_CATALOG } from '../../data/furniture';
import {
  FIRST_NAMES,
  HAIR_COLORS,
  LAST_NAMES,
  PROFESSION_META,
  SKIN_TONES,
  SPECIALIZATION_META,
  TRAIT_META,
} from '../../data/names';
import {
  DevTeam,
  Employee,
  EmployeeSkills,
  EmployeeSpecialization,
  GameProject,
  HistoricalEra,
  OfficeGrid,
  PersonalityTrait,
  Profession,
  RecruitmentCandidate,
  RoomType,
} from '../../types';
import { computeRoomQuality, findWalkablePath } from '../office/gridSystem';

let empSeq = 0;

export function syncEmployeeIdCounter(employees: Array<{ id: string }>): void {
  let maxId = empSeq;
  for (const emp of employees) {
    if (emp.id.startsWith('emp_')) {
      const n = Number(emp.id.slice(4));
      if (Number.isFinite(n) && n > maxId) maxId = n;
    }
  }
  empSeq = maxId;
}

function nextEmployeeId(): string {
  empSeq += 1;
  return `emp_${empSeq}`;
}

function seededRand(seed: number): () => number {
  let s = (seed % 2147483647) || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getDefaultSpecialization(profession: Profession): EmployeeSpecialization {
  return PROFESSION_META[profession].specializations[0];
}

function buildSkillsForProfession(
  profession: Profession,
  level: number,
  rng: () => number
): EmployeeSkills {
  const base = 18 + level * 6;
  const secondary = 10 + level * 3;
  const skillVal = (boost: number) => Math.min(98, Math.max(8, Math.round(boost + (rng() - 0.5) * 14)));

  const skills: EmployeeSkills = {
    programming: skillVal(secondary),
    design: skillVal(secondary),
    art: skillVal(secondary),
    sound: skillVal(secondary),
    qa: skillVal(secondary),
    marketing: skillVal(secondary),
    research: skillVal(secondary),
    management: skillVal(secondary),
  };

  const primary = PROFESSION_META[profession].primarySkill;
  skills[primary] = skillVal(base + 14);
  if (profession === 'animator') {
    skills.art = skillVal(base + 12);
    skills.design = skillVal(base);
  }
  return skills;
}

export function generateCandidates(
  year: number,
  reputation: number,
  currentDay: number,
  era: HistoricalEra,
  count = 6,
  seedOffset = 0,
  receptionBonus = 0
): RecruitmentCandidate[] {
  const rng = seededRand(year * 97 + currentDay * 31 + reputation * 13 + seedOffset + 7);
  const professions: Profession[] = [
    'programmer',
    'designer',
    'artist',
    'sound_engineer',
    'qa_tester',
    'researcher',
    'marketer',
    'animator',
    'manager',
  ];
  const traitKeys = Object.keys(TRAIT_META) as PersonalityTrait[];
  const candidates: RecruitmentCandidate[] = [];

  for (let i = 0; i < count; i += 1) {
    const profession = professions[Math.floor(rng() * professions.length)];
    const maxLevel = Math.min(9, 2 + Math.floor((reputation + receptionBonus) / 18));
    const level = 1 + Math.floor(rng() * maxLevel);
    const first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
    const traits: PersonalityTrait[] = [
      traitKeys[Math.floor(rng() * traitKeys.length)],
    ];
    if (rng() > 0.55) {
      const t2 = traitKeys[Math.floor(rng() * traitKeys.length)];
      if (!traits.includes(t2)) traits.push(t2);
    }

    const specs = PROFESSION_META[profession].specializations;
    const specialization = specs[Math.floor(rng() * specs.length)];
    const skills = buildSkillsForProfession(profession, level, rng);
    const meta = PROFESSION_META[profession];
    const salary = Math.round(meta.baseSalary * era.salaryMultiplier * (0.85 + level * 0.16));

    candidates.push({
      id: `cand_${currentDay}_${i}_${Math.floor(rng() * 9999)}`,
      name: `${first} ${last}`,
      profession,
      specialization,
      avatarSeed: Math.floor(rng() * 10000),
      shirtColor: meta.shirtColor,
      hairColor: HAIR_COLORS[Math.floor(rng() * HAIR_COLORS.length)],
      skinTone: SKIN_TONES[Math.floor(rng() * SKIN_TONES.length)],
      skills,
      level,
      traits,
      requestedSalary: salary,
      hiringFee: Math.round(salary * 0.4),
      expiresDay: currentDay + 45,
    });
  }

  return candidates;
}

export function findAvailableWorkstation(
  office: OfficeGrid,
  profession: Profession
): { deskId: string; x: number; y: number; roomType: RoomType } | null {
  const preferredRoom = PROFESSION_META[profession].preferredRoom as RoomType;
  const catalogMap = new Map(FURNITURE_CATALOG.map((c) => [c.type, c]));

  const freeStations = office.furniture.filter((f) => {
    const def = catalogMap.get(f.type);
    return def?.isWorkstation && f.assignedEmployeeId === null;
  });

  if (freeStations.length === 0) return null;

  const best =
    freeStations.find((f) => {
      const tile = office.tiles[f.y]?.[f.x];
      const def = catalogMap.get(f.type);
      return tile?.roomType === preferredRoom && def?.preferredRoom === preferredRoom;
    }) ??
    freeStations.find((f) => {
      const tile = office.tiles[f.y]?.[f.x];
      const def = catalogMap.get(f.type);
      return tile?.roomType === preferredRoom || def?.preferredRoom === preferredRoom;
    }) ??
    freeStations[0];

  const tile = office.tiles[best.y]?.[best.x];
  return {
    deskId: best.id,
    x: best.x,
    y: best.y,
    roomType: tile?.roomType ?? 'unassigned',
  };
}

export function hireCandidate(
  candidate: RecruitmentCandidate,
  office: OfficeGrid,
  currentDay: number,
  defaultTeamId: string | null = null
): { employee: Employee; office: OfficeGrid } {
  const station = findAvailableWorkstation(office, candidate.profession);
  const empId = nextEmployeeId();

  let updatedOffice = office;
  let spawnX = 10;
  let spawnY = 10;

  if (station) {
    updatedOffice = {
      ...office,
      furniture: office.furniture.map((f) =>
        f.id === station.deskId ? { ...f, assignedEmployeeId: empId } : f
      ),
    };
    spawnX = station.x;
    spawnY = station.y;
  }

  const employee: Employee = {
    id: empId,
    name: candidate.name,
    profession: candidate.profession,
    specialization: candidate.specialization ?? getDefaultSpecialization(candidate.profession),
    specializationLevel: Math.min(5, Math.max(1, Math.ceil(candidate.level / 2))),
    teamId: defaultTeamId,
    avatarSeed: candidate.avatarSeed,
    shirtColor: candidate.shirtColor,
    hairColor: candidate.hairColor,
    skinTone: candidate.skinTone,
    monthlySalary: candidate.requestedSalary,
    skills: { ...candidate.skills },
    experience: (candidate.level - 1) * 100,
    level: candidate.level,
    morale: 82,
    fatigue: 8,
    productivity: 1.0,
    traits: [...candidate.traits],
    assignedDeskId: station?.deskId ?? null,
    assignedRoomType: station?.roomType ?? null,
    assignedProjectId: null,
    x: spawnX,
    y: spawnY,
    targetX: spawnX,
    targetY: spawnY,
    path: [],
    activity: station ? 'working' : 'idle',
    activityBubble: null,
    animPhase: Math.random() * Math.PI * 2,
    hiredDay: currentDay,
  };

  return { employee, office: updatedOffice };
}

export function createStarterEmployees(
  year: number,
  office: OfficeGrid,
  era: HistoricalEra,
  startDay: number,
  starterTeamId = 'team_core'
): { employees: Employee[]; office: OfficeGrid; teams: DevTeam[] } {
  const starterSpecs: Array<{
    name: string;
    profession: Profession;
    specialization: EmployeeSpecialization;
    trait: PersonalityTrait;
  }> = [
    { name: 'Alex Mercer', profession: 'programmer', specialization: 'gameplay', trait: 'fast_worker' },
    { name: 'Maya Sato', profession: 'designer', specialization: 'level_design', trait: 'creative' },
  ];

  let nextOffice = office;
  const employees: Employee[] = [];

  starterSpecs.forEach((spec, idx) => {
    const meta = PROFESSION_META[spec.profession];
    const rng = seededRand(year * 17 + idx * 53 + 9);
    const skills = buildSkillsForProfession(spec.profession, 2, rng);
    const cand: RecruitmentCandidate = {
      id: `starter_${idx}`,
      name: spec.name,
      profession: spec.profession,
      specialization: spec.specialization,
      avatarSeed: 100 + idx * 41,
      shirtColor: meta.shirtColor,
      hairColor: HAIR_COLORS[idx % HAIR_COLORS.length],
      skinTone: SKIN_TONES[idx % SKIN_TONES.length],
      skills,
      level: 2,
      traits: [spec.trait],
      requestedSalary: Math.round(meta.baseSalary * era.salaryMultiplier),
      hiringFee: 0,
      expiresDay: startDay + 30,
    };
    const res = hireCandidate(cand, nextOffice, startDay, starterTeamId);
    nextOffice = res.office;
    employees.push(res.employee);
  });

  const teams: DevTeam[] = [
    {
      id: starterTeamId,
      name: 'Core Studio Team',
      leaderId: employees[0]?.id ?? null,
      memberIds: employees.map((e) => e.id),
      taskKind: 'idle',
      assignedProjectId: null,
      assignedResearchTechId: null,
      workloadMode: 'focused',
    },
  ];

  return { employees, office: nextOffice, teams };
}

export function calculateEmployeeProductivity(
  emp: Employee,
  office: OfficeGrid,
  teams: DevTeam[] = []
): number {
  const fatigueFactor = emp.fatigue <= 55 ? 1.0 : Math.max(0.36, 1.0 - (emp.fatigue - 55) / 82);
  const moraleFactor = 0.65 + (emp.morale / 100) * 0.5;
  const deskFactor = emp.assignedDeskId ? 1.0 : 0.45;

  let traitSpeed = 1.0;
  for (const trait of emp.traits) {
    traitSpeed *= TRAIT_META[trait]?.speedMod ?? 1.0;
  }

  let roomBonus = 1.0;
  const preferredRoom = PROFESSION_META[emp.profession].preferredRoom as RoomType;
  if (emp.assignedDeskId) {
    const desk = office.furniture.find((f) => f.id === emp.assignedDeskId);
    if (desk) {
      const tile = office.tiles[desk.y]?.[desk.x];
      if (tile && tile.roomType !== 'unassigned') {
        const summary = computeRoomQuality(office, tile.roomType);
        roomBonus = summary.bonusMultiplier;
        // Room mismatch penalty if specialist placed inside another department's room
        if (tile.roomType !== preferredRoom) {
          roomBonus *= 0.86;
        }
      }
    }
  }

  // Team leadership & workload factor
  const team = emp.teamId ? teams.find((t) => t.id === emp.teamId) : undefined;
  let workloadSpeed = 1.0;
  if (team) {
    if (team.workloadMode === 'sustainable') workloadSpeed = 0.94;
    else if (team.workloadMode === 'focused') workloadSpeed = 1.05;
    else if (team.workloadMode === 'crunch') workloadSpeed = 1.18;
  }

  return Number((fatigueFactor * moraleFactor * deskFactor * traitSpeed * roomBonus * workloadSpeed).toFixed(3));
}

export function syncEmployeeDeskAssignments(
  employees: Employee[],
  office: OfficeGrid
): { employees: Employee[]; office: OfficeGrid } {
  const validDeskIds = new Set(office.furniture.map((f) => f.id));
  let updatedOffice = { ...office, furniture: office.furniture.map((f) => ({ ...f })) };

  const updatedEmployees = employees.map((emp) => {
    if (emp.assignedDeskId && !validDeskIds.has(emp.assignedDeskId)) {
      return { ...emp, assignedDeskId: null, assignedRoomType: null };
    }
    return emp;
  });

  const finalEmployees = updatedEmployees.map((emp) => {
    if (emp.assignedDeskId) {
      const desk = updatedOffice.furniture.find((f) => f.id === emp.assignedDeskId);
      const tile = desk ? updatedOffice.tiles[desk.y]?.[desk.x] : null;
      return {
        ...emp,
        assignedRoomType: tile?.roomType ?? 'unassigned',
      };
    }
    const free = findAvailableWorkstation(updatedOffice, emp.profession);
    if (!free) return emp;

    updatedOffice = {
      ...updatedOffice,
      furniture: updatedOffice.furniture.map((f) =>
        f.id === free.deskId ? { ...f, assignedEmployeeId: emp.id } : f
      ),
    };
    const path = findWalkablePath(updatedOffice, emp.x, emp.y, free.x, free.y);
    return {
      ...emp,
      assignedDeskId: free.deskId,
      assignedRoomType: free.roomType,
      targetX: free.x,
      targetY: free.y,
      path,
      activity: path.length > 0 ? ('walking' as const) : ('working' as const),
    };
  });

  return { employees: finalEmployees, office: updatedOffice };
}

export function stepEmployeesDaily(
  employees: Employee[],
  office: OfficeGrid,
  projects: GameProject[],
  hasActiveResearch: boolean,
  teams: DevTeam[] = []
): { employees: Employee[]; researchPointsEarned: number } {
  const restSpots = office.furniture.filter(
    (f) =>
      f.type === 'coffee_machine' ||
      f.type === 'espresso_bar' ||
      f.type === 'water_cooler' ||
      f.type === 'lounge_sofa' ||
      f.type === 'snack_vending' ||
      f.type === 'arcade_cabinet' ||
      f.type === 'arcade_twin'
  );
  const meetingTables = office.furniture.filter((f) => f.type === 'meeting_table');
  const restRoomQuality = computeRoomQuality(office, 'rest', employees);
  const researchRoomQuality = computeRoomQuality(office, 'research', employees);
  const managementRoomQuality = computeRoomQuality(office, 'management', employees);
  const hasRestRoom = restRoomQuality.tileCount > 0;
  const plantCount = office.furniture.filter(
    (f) =>
      f.type === 'potted_plant' ||
      f.type === 'floor_lamp' ||
      f.type === 'game_poster' ||
      f.type === 'trophy_case' ||
      f.type === 'studio_banner' ||
      f.type === 'ergo_chair'
  ).length;

  const activeProjectIds = new Set(
    projects.filter((p) => p.status === 'in_development').map((p) => p.id)
  );

  // Management & people_ops leadership bonus reduces crunch/work fatigue across the studio
  const activeManagers = employees.filter(
    (e) => e.profession === 'manager' && e.activity !== 'resting'
  );
  const managementMitigation =
    activeManagers.length > 0
      ? Math.max(0.75, 0.94 - (managementRoomQuality.tileCount > 0 ? 0.08 : 0))
      : 1.0;

  let researchPointsEarned = 0;

  const updated = employees.map((emp) => {
    const productivity = calculateEmployeeProductivity(emp, office, teams);
    const team = emp.teamId ? teams.find((t) => t.id === emp.teamId) : undefined;
    const isWorkingOnProject =
      emp.assignedProjectId !== null && activeProjectIds.has(emp.assignedProjectId);
    const isTeamResearching =
      hasActiveResearch && team?.taskKind === 'research' && !isWorkingOnProject;
    const isResearching =
      hasActiveResearch &&
      !isWorkingOnProject &&
      (isTeamResearching || emp.profession === 'researcher');

    let fatigue = emp.fatigue;
    let morale = emp.morale;
    let activity = emp.activity;
    let targetX = emp.targetX;
    let targetY = emp.targetY;
    let path = emp.path;
    let experience = emp.experience;
    let level = emp.level;
    let specializationLevel = emp.specializationLevel ?? 1;
    const skills = { ...emp.skills };
    let bubble: Employee['activityBubble'] = null;

    // Rest & break logic
    if (emp.fatigue >= 72 || (emp.activity === 'resting' && emp.fatigue > 22)) {
      activity = 'resting';
      bubble = 'coffee';
      const restRoomMult = hasRestRoom ? restRoomQuality.bonusMultiplier : 0.85;
      const restBonus = ((hasRestRoom ? 12 : 6) + restSpots.length * 3.5) * restRoomMult;
      const coffeeTrait = emp.traits.includes('coffee_lover') ? 1.25 : 1.0;
      fatigue = Math.max(0, fatigue - Math.round(restBonus * coffeeTrait));
      morale = Math.min(100, morale + 1.5);

      if (
        restSpots.length > 0 &&
        (Math.abs(emp.x - restSpots[0].x) > 1.5 || Math.abs(emp.y - restSpots[0].y) > 1.5)
      ) {
        const spot = restSpots[emp.avatarSeed % restSpots.length];
        const newPath = findWalkablePath(office, emp.x, emp.y, spot.x, spot.y);
        if (newPath.length > 0) {
          path = newPath;
          targetX = spot.x;
          targetY = spot.y;
        }
      }
    } else if (isWorkingOnProject || isResearching) {
      activity = 'working';
      let fatigueMod = 1.0;
      for (const trait of emp.traits) {
        fatigueMod *= TRAIT_META[trait]?.fatigueMod ?? 1.0;
      }
      if (team?.workloadMode === 'crunch') {
        fatigueMod *= 1.55;
        morale = Math.max(15, morale - 1.2);
      } else if (team?.workloadMode === 'sustainable') {
        fatigueMod *= 0.78;
      }
      if (emp.specialization === 'people_ops') {
        fatigueMod *= 0.88;
      }
      fatigueMod *= managementMitigation;

      fatigue = Math.min(100, fatigue + Math.round(5.5 * fatigueMod));

      // Occasionally sync at meeting table if team has 2+ members and a meeting table exists
      const shouldSyncAtMeeting =
        meetingTables.length > 0 &&
        team &&
        team.memberIds.length >= 2 &&
        (emp.experience % 17 === 0);

      if (shouldSyncAtMeeting) {
        const table = meetingTables[0];
        if (Math.round(emp.x) !== table.x || Math.round(emp.y) !== table.y) {
          const newPath = findWalkablePath(office, emp.x, emp.y, table.x, table.y);
          if (newPath.length > 0) {
            path = newPath;
            targetX = table.x;
            targetY = table.y;
          }
        }
      } else if (emp.assignedDeskId) {
        const desk = office.furniture.find((f) => f.id === emp.assignedDeskId);
        if (desk && (Math.round(emp.x) !== desk.x || Math.round(emp.y) !== desk.y)) {
          const newPath = findWalkablePath(office, emp.x, emp.y, desk.x, desk.y);
          if (newPath.length > 0) {
            path = newPath;
            targetX = desk.x;
            targetY = desk.y;
          }
        }
      }

      // Gain experience & advance specialization
      experience += Math.round(6 * productivity);
      if (experience >= level * 120 && level < 10) {
        level += 1;
        const primary = PROFESSION_META[emp.profession].primarySkill;
        skills[primary] = Math.min(99, skills[primary] + 4);
        specializationLevel = Math.min(5, Math.max(specializationLevel, Math.ceil(level / 2)));
      }

      if (isResearching) {
        const specMeta = SPECIALIZATION_META[emp.specialization ?? getDefaultSpecialization(emp.profession)];
        const researchDeskBonus =
          emp.assignedRoomType === 'research' ? researchRoomQuality.bonusMultiplier * 1.15 : 0.95;
        researchPointsEarned += Math.max(
          1,
          Math.round((skills.research / 17) * productivity * researchDeskBonus * specMeta.researchBonus)
        );
        bubble = 'idea';
      } else {
        switch (emp.profession) {
          case 'programmer':
            bubble = 'code';
            break;
          case 'artist':
          case 'animator':
            bubble = 'art';
            break;
          case 'sound_engineer':
            bubble = 'sound';
            break;
          case 'qa_tester':
            bubble = 'bug';
            break;
          default:
            bubble = 'idea';
        }
      }
    } else {
      activity = 'idle';
      fatigue = Math.max(0, fatigue - 7);
    }

    const envComfort =
      64 +
      Math.min(22, plantCount * 3 + restSpots.length * 4 + (meetingTables.length > 0 ? 4 : 0)) +
      (emp.assignedDeskId ? 8 : -16);
    if (morale < envComfort) morale = Math.min(100, morale + 0.8);
    else if (morale > envComfort) morale = Math.max(15, morale - 0.5);

    return {
      ...emp,
      fatigue: Number(fatigue.toFixed(1)),
      morale: Number(morale.toFixed(1)),
      productivity,
      activity,
      activityBubble: bubble,
      targetX,
      targetY,
      path,
      experience,
      level,
      specializationLevel,
      skills,
    };
  });

  if (hasActiveResearch && researchPointsEarned === 0) {
    const fallback = updated.find((e) => e.assignedProjectId === null && e.activity !== 'resting');
    if (fallback) {
      researchPointsEarned = Math.max(
        1,
        Math.round((fallback.skills.research / 28) * fallback.productivity)
      );
    }
  }

  return { employees: updated, researchPointsEarned };
}

export function stepEmployeesAnimation(
  employees: Employee[],
  dtSeconds: number
): Employee[] {
  const walkSpeed = 3.2;

  return employees.map((emp) => {
    let x = emp.x;
    let y = emp.y;
    let path = emp.path;
    const animPhase = (emp.animPhase + dtSeconds * (emp.activity === 'working' ? 6 : 4)) % (Math.PI * 2);

    if (path.length > 0) {
      const nextTile = path[0];
      const dx = nextTile.x - x;
      const dy = nextTile.y - y;
      const dist = Math.hypot(dx, dy);
      const step = walkSpeed * dtSeconds;
      if (dist <= step) {
        x = nextTile.x;
        y = nextTile.y;
        path = path.slice(1);
      } else {
        x += (dx / dist) * step;
        y += (dy / dist) * step;
      }
    }

    return {
      ...emp,
      x,
      y,
      path,
      animPhase,
    };
  });
}

export function trainEmployeeSkill(
  emp: Employee,
  skill: keyof EmployeeSkills
): Employee {
  const current = emp.skills[skill];
  const gain = current < 50 ? 6 : current < 80 ? 4 : 2;
  const nextVal = Math.min(99, current + gain);
  const nextExp = emp.experience + 35;
  const nextSpecLvl = Math.min(5, Math.max(emp.specializationLevel ?? 1, 1 + Math.floor(nextExp / 250)));

  return {
    ...emp,
    skills: {
      ...emp.skills,
      [skill]: nextVal,
    },
    experience: nextExp,
    specializationLevel: nextSpecLvl,
    morale: Math.min(100, emp.morale + 3),
    fatigue: Math.min(100, emp.fatigue + 10),
  };
}
