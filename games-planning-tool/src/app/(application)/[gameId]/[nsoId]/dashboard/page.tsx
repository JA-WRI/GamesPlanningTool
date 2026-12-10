// AI contribution: 50%
// This page has been coded by both me and AI
// I started coding the general structure of the page and used AI to accelerate the process and get the right placement of elements.

import ActionsRequiredCard from '../../../../../components/nso-dashboard/ActionsRequiredCard';
import DeadlinesAheadCard from '../../../../../components/nso-dashboard/DeadlinesAheadCard';
import PlanningProgressCard from '../../../../../components/nso-dashboard/PlanningProgressCard';
import AnnouncementsCard from '../../../../../components/nso-dashboard/AnnouncementsCard';
import { DashboardResourceRow } from '../../../../../components/resources/DashboardResourceRow';
import { prisma } from '../../../../../lib/prisma';
import { notFound } from 'next/navigation';
import type { Resource } from '@/features/resources/types/resource';
import { normalizeResourceCategories } from '@/lib/resources-data';
import { getNsoCategories } from '@/server/queries/nsos';
import { planningSteps } from '@/lib/dashboard-data';
import { TaskStatus } from '@/generated/prisma/enums';

type DashboardPageProps = {
  params: Promise<{
    gameId: string;
    nsoId: string;
  }>;
};

const MS_PER_DAY = 86_400_000;

const deadlineFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function getTodayInUtc() {
  const now = new Date();

  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

export default async function Page({ params }: DashboardPageProps) {
  const { gameId, nsoId } = await params;

  const dbGameId = Number(gameId);
  const isUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(nsoId);

  const isDatabaseRoute =
    /^\d+$/.test(gameId) &&
    dbGameId >= 1 &&
    dbGameId <= 2_147_483_647 &&
    isUuid;

  const pairing = isDatabaseRoute
    ? await prisma.gameNso.findUnique({
        where: {
          gameId_nsoId: {
            gameId: dbGameId,
            nsoId,
          },
        },
        select: {
          announcements: {
            select: { id: true, title: true, body: true, publishedAt: true },
            orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
          },
          game: {
            select: {
              season: true,
              stepDeadlines: { select: { stepKey: true, deadline: true } },
            },
          },
          tasks: { select: { stepKey: true, status: true, note: true } },
          nso: { select: { name: true } },
        },
      })
    : null;

  if (isDatabaseRoute && !pairing) notFound();

  const gameDeadlines = new Map(
    pairing?.game.stepDeadlines.map(({ stepKey, deadline }) => [
      stepKey,
      deadline,
    ]),
  );
  const steps = (pairing ? planningSteps(pairing.tasks) : [])
    .map((step) => ({ ...step, deadline: gameDeadlines.get(step.key) }))
    .sort((a, b) => {
      // Both cards show the earliest deadline first, with undated steps last.
      const first = a.deadline?.getTime() ?? Infinity;
      const second = b.deadline?.getTime() ?? Infinity;
      return first === second ? a.title.localeCompare(b.title) : first - second;
    });

  const counts: Record<TaskStatus, number> = {
    COMPLETE: 0,
    SUBMITTED: 0,
    ACTION_REQUIRED: 0,
    IN_PROGRESS: 0,
    NOT_STARTED: 0,
  };

  for (const step of steps) {
    counts[step.status] += 1;
  }

  const actions = steps
    .filter((step) => step.status === TaskStatus.ACTION_REQUIRED)
    .map((step) => ({
      id: step.key,
      title: step.title,
      description: step.note ?? '',
    }));

  const today = getTodayInUtc();

  const deadlines = steps.flatMap(({ key, title, note, status, deadline }) => {
    if (!deadline || status === TaskStatus.COMPLETE) return [];

    // Treat the stored deadline as a calendar date.
    const date = deadline.toISOString().slice(0, 10);
    const daysRemaining = (Date.parse(date) - today) / MS_PER_DAY;

    if (daysRemaining > 5) return [];

    return [
      {
        id: key,
        title,
        description: note ?? '',
        date,
        dateLabel: deadlineFormatter.format(deadline),
        daysRemaining,
      },
    ];
  });

  const announcements = (pairing?.announcements ?? []).map((announcement) => ({
    ...announcement,
    publishedAt: announcement.publishedAt.toISOString().slice(0, 10),
  }));

  const [resourceRows, nsoNames] = await Promise.all([
    prisma.resource.findMany({
      select: {
        id: true,
        name: true,
        categories: true,
        parentFolderId: true,
        fileOrWebpageURL: true,
        isWebpage: true,
      },
    }),
    getNsoCategories(),
  ]);

  const resources: Resource[] = resourceRows.map((row): Resource => {
    const base = {
      id: row.id,
      name: row.name,
      categories: normalizeResourceCategories(row.categories),
      parentId: row.parentFolderId,
    };

    if (row.fileOrWebpageURL === null) {
      return {
        ...base,
        type: 'folder',
      };
    }

    if (row.isWebpage) {
      return {
        ...base,
        type: 'link',
        URL: row.fileOrWebpageURL,
      };
    }

    return {
      ...base,
      type: 'file',
      fileUrl: row.fileOrWebpageURL,
    };
  });

  return (
    <div className="w-full bg-white px-2 py-6 text-foreground sm:px-4">
      <h1 className="sr-only">NSO Dashboard</h1>
      <div className="mx-auto grid w-full max-w-none grid-cols-1 gap-6 lg:grid-cols-2">
        <AnnouncementsCard announcements={announcements} />
        <PlanningProgressCard counts={counts} />
        <ActionsRequiredCard actions={actions} />
        <DeadlinesAheadCard deadlines={deadlines} />

        <div className="col-span-full min-w-0 rounded-xl border border-muted/30 bg-surface p-5 [&_h2]:text-base">
          <DashboardResourceRow
            nsoId={nsoId}
            gameSeason={pairing?.game.season}
            nsoName={pairing?.nso.name}
            nsoNames={nsoNames}
            viewerRole="nso"
            resources={resources}
          />
        </div>
      </div>
    </div>
  );
}
