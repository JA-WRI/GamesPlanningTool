// AI contribution: 50% or more AI-generated.
import 'server-only';
import { prisma } from '@/lib/prisma';
import { formatDay } from '@/features/accreditation/lib/accreditationPeriodLogic';
import { toDbIds } from '@/features/team-size/lib/teamSizeDbMapping';
import type {
  TimelineData,
  TimelineMember,
} from '@/features/accreditation/lib/timelineLogic';

function findMembers(gameId: number, nsoId: string) {
  return prisma.gameMember.findMany({
    where: { gameId, member: { nsoId } },
    orderBy: [
      { member: { lastName: 'asc' } },
      { member: { firstName: 'asc' } },
    ],
    select: {
      id: true,
      gameArrival: true,
      gameDeparture: true,
      member: { select: { firstName: true, lastName: true } },
      accreditationPeriods: {
        orderBy: { startDate: 'asc' },
        select: {
          id: true,
          startDate: true,
          endDate: true,
          status: true,
          accreditationTypeId: true,
          gameProperty: { select: { propertyId: true } },
        },
      },
    },
  });
}

function toMember(
  member: Awaited<ReturnType<typeof findMembers>>[number],
): TimelineMember {
  return {
    id: member.id,
    name: `${member.member.firstName} ${member.member.lastName}`,
    arrival: member.gameArrival ? formatDay(member.gameArrival) : null,
    departure: member.gameDeparture ? formatDay(member.gameDeparture) : null,
    periods: member.accreditationPeriods.map((period) => ({
      id: period.id,
      gameMemberId: member.id,
      propertyId: period.gameProperty.propertyId,
      accreditationTypeId: period.accreditationTypeId,
      startDate: formatDay(period.startDate),
      endDate: formatDay(period.endDate),
      status: period.status,
    })),
  };
}

// everything the timeline needs for one game and NSO, null when the ids are not real
export async function getAccreditationTimeline(
  gameId: string,
  nsoId: string,
): Promise<TimelineData | null> {
  const ids = toDbIds(gameId, nsoId);
  if (!ids) return null;

  const [game, hotels, types, members] = await Promise.all([
    prisma.game.findUnique({
      where: { id: ids.gameId },
      select: { startDate: true, endDate: true },
    }),
    prisma.gameProperty.findMany({
      where: { gameId: ids.gameId },
      orderBy: [{ displayOrder: 'asc' }, { property: { name: 'asc' } }],
      select: { propertyId: true, property: { select: { name: true } } },
    }),
    prisma.gameAccreditationType.findMany({
      where: { gameId: ids.gameId },
      orderBy: { accreditationTypeId: 'asc' },
      select: {
        accreditationType: { select: { id: true, name: true } },
      },
    }),
    findMembers(ids.gameId, ids.nsoId),
  ]);

  if (!game?.startDate || !game.endDate) return null;

  return {
    start: formatDay(game.startDate),
    end: formatDay(game.endDate),
    hotels: hotels.map((hotel) => ({
      id: hotel.propertyId,
      name: hotel.property.name,
    })),
    types: types.map((row) => row.accreditationType),
    members: members.map(toMember),
  };
}
