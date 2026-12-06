import { Employee, GameState } from '../../types';

export type VisualActivityPose =
  | 'walking'
  | 'programming'
  | 'designing'
  | 'art'
  | 'sound'
  | 'testing'
  | 'researching'
  | 'meeting'
  | 'resting'
  | 'celebrating'
  | 'fatigued'
  | 'idle';

export type VisualFacing = 'down' | 'up' | 'left' | 'right';

export interface EmployeeVisualState {
  pose: VisualActivityPose;
  facing: VisualFacing;
  phase: number;
  isFatigued: boolean;
  isAtDesk: boolean;
}

/**
 * Pure visual-layer derivation from real simulation state.
 * Never mutates simulation entities or influences gameplay outcomes.
 */
export function resolveEmployeeVisualState(
  emp: Employee,
  state: GameState,
  nowMs: number,
  celebrateUntilMs: number,
  animationsEnabled: boolean,
  reducedMotion: boolean
): EmployeeVisualState {
  const phase = animationsEnabled && !reducedMotion ? emp.animPhase : 0;
  const isFatigued = emp.fatigue >= 72 || emp.morale < 35;

  // Directional facing while walking
  let facing: VisualFacing = 'down';
  if (emp.path.length > 0) {
    const next = emp.path[0];
    const dx = next.x - emp.x;
    const dy = next.y - emp.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      facing = dx >= 0 ? 'right' : 'left';
    } else if (Math.abs(dy) > 0.01) {
      facing = dy >= 0 ? 'down' : 'up';
    }
    return {
      pose: 'walking',
      facing,
      phase,
      isFatigued,
      isAtDesk: false,
    };
  }

  // Celebration window after launching a game or completing R&D
  if (nowMs < celebrateUntilMs && emp.activity !== 'resting' && !isFatigued) {
    return {
      pose: 'celebrating',
      facing: 'down',
      phase,
      isFatigued: false,
      isAtDesk: false,
    };
  }

  // Resting / coffee break near breakroom furniture
  if (emp.activity === 'resting') {
    return {
      pose: 'resting',
      facing: 'down',
      phase,
      isFatigued,
      isAtDesk: false,
    };
  }

  // Visibly slumped posture when exhausted or demoralized
  if (isFatigued && emp.activity !== 'working') {
    return {
      pose: 'fatigued',
      facing: 'down',
      phase,
      isFatigued: true,
      isAtDesk: Boolean(emp.assignedDeskId),
    };
  }

  // Check if standing at a meeting table with another coworker
  const meetingTables = state.office.furniture.filter((f) => f.type === 'meeting_table');
  const nearMeetingTable = meetingTables.some(
    (mt) => Math.abs(emp.x - mt.x) <= 1.6 && Math.abs(emp.y - mt.y) <= 1.6
  );
  if (nearMeetingTable) {
    const peerAtMeeting = state.employees.some(
      (other) =>
        other.id !== emp.id &&
        Math.hypot(other.x - emp.x, other.y - emp.y) <= 2.2
    );
    if (peerAtMeeting) {
      return {
        pose: 'meeting',
        facing: 'down',
        phase,
        isFatigued,
        isAtDesk: false,
      };
    }
  }

  // Workstation proximity & active role pose
  const desk = emp.assignedDeskId
    ? state.office.furniture.find((f) => f.id === emp.assignedDeskId)
    : undefined;
  const isAtDesk = Boolean(desk && Math.hypot(emp.x - desk.x, emp.y - desk.y) <= 0.75);

  if (desk) {
    if (desk.direction === 1) facing = 'right';
    else if (desk.direction === 2) facing = 'down';
    else if (desk.direction === 3) facing = 'left';
    else facing = 'up';
  }

  if (emp.activity === 'working') {
    if (isFatigued) {
      return { pose: 'fatigued', facing, phase, isFatigued: true, isAtDesk };
    }
    if (emp.activityBubble === 'idea' && (emp.profession === 'researcher' || state.research.activeResearch)) {
      if (emp.profession === 'researcher') {
        return { pose: 'researching', facing, phase, isFatigued, isAtDesk };
      }
    }
    switch (emp.profession) {
      case 'programmer':
        return { pose: 'programming', facing, phase, isFatigued, isAtDesk };
      case 'designer':
      case 'manager':
      case 'marketer':
        return { pose: 'designing', facing, phase, isFatigued, isAtDesk };
      case 'artist':
      case 'animator':
        return { pose: 'art', facing, phase, isFatigued, isAtDesk };
      case 'sound_engineer':
        return { pose: 'sound', facing, phase, isFatigued, isAtDesk };
      case 'qa_tester':
        return { pose: 'testing', facing, phase, isFatigued, isAtDesk };
      case 'researcher':
        return { pose: 'researching', facing, phase, isFatigued, isAtDesk };
    }
  }

  return {
    pose: 'idle',
    facing: 'down',
    phase,
    isFatigued,
    isAtDesk,
  };
}
