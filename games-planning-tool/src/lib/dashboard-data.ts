// AI contribution: Above 50% AI generated
import type { Status, StatusCounts } from '@/components/commons/status';
import type { Team, DashboardChart } from '@/lib/dashboard';
import { PlanningStepKey, TaskStatus } from '@/generated/prisma/enums';

// Db enum mapping to frontend status strings
const statusMap = {
  [TaskStatus.NOT_STARTED]: 'Not Started',
  [TaskStatus.IN_PROGRESS]: 'In Progress',
  [TaskStatus.COMPLETE]: 'Complete',
  [TaskStatus.SUBMITTED]: 'Submitted',
  [TaskStatus.ACTION_REQUIRED]: 'Action Required',
} as const satisfies Record<TaskStatus, Status>;

export const STEPS = [
  { key: PlanningStepKey.contactInfo, title: 'Contact Info' },
  { key: PlanningStepKey.teamSize, title: 'Team Size' },
  { key: PlanningStepKey.accreditation, title: 'Accreditation' },
  { key: PlanningStepKey.estimatedCosts, title: 'Estimated Costs' },
  { key: PlanningStepKey.reviewAndCompletion, title: 'Review and Completion' },
] as const;

export function isStepKey(key: string): key is PlanningStepKey {
  return STEPS.some((step) => step.key === key);
}

type StepTask = {
  stepKey: PlanningStepKey;
  status: TaskStatus;
  note?: string | null;
};

export function planningSteps(tasks: StepTask[]) {
  const byStep = new Map(tasks.map((task) => [task.stepKey, task]));
  return STEPS.map(({ key, title }) => {
    const task = byStep.get(key);
    return {
      key,
      title,
      status: task?.status ?? TaskStatus.NOT_STARTED,
      note: task?.note ?? null,
    };
  });
}

type GameNsoRecord = {
  nso: { name: string };
  tasks: StepTask[];
};

// Return logo path by parsing NSO name, e.g. "Badminton Canada" -> "Badminton_Canada_logo.png"
function getLogoPath(nsoName: string): string {
  return `/logos/${nsoName.replace(/\s+/g, '_')}_logo.png`;
}

export function transformDashboardData(records: GameNsoRecord[]) {
  const teams: Team[] = records.map(({ nso, tasks }) => ({
    name: nso.name,
    logo: getLogoPath(nso.name),
    columns: planningSteps(tasks).map((step) => ({
      stepKey: step.key,
      title: step.title,
      href: '#',
      status: statusMap[step.status],
    })),
  }));

  const dashboardData: DashboardChart[] = STEPS.map((step, index) => {
    const counts: StatusCounts = {
      'Not Started': 0,
      'In Progress': 0,
      Complete: 0,
      Submitted: 0,
      'Action Required': 0,
    };

    for (const team of teams) {
      counts[team.columns[index].status]++;
    }

    return {
      stepKey: step.key,
      title: step.title,
      counts,
    };
  });

  return { teams, dashboardData };
}
