// AI contribution: less than 50% AI-generated
import 'server-only';
import { prisma } from '@/lib/prisma';

export async function getTeamJourneyMembers(
  gameId: string,
  nsoId: string,
) {
  const parsedGameId = Number(gameId);

  if (!Number.isInteger(parsedGameId)) {
    throw new Error('Invalid game ID.');
  }

  const members = await prisma.gameMember.findMany({
    where: {
      gameId: parsedGameId,
      member: {
        nsoId,
      },
    },
    include: {
      member: true,
    },
    orderBy: {
      member: {
        lastName: 'asc',
      },
    },
  });

  return {
    staff: members.filter(
      (row) => row.member.type === 'Staff',
    ),
    athletes: members.filter(
      (row) => row.member.type === 'Athlete',
    ),
  };
}

export type TeamJourneyMembers = Awaited<
  ReturnType<typeof getTeamJourneyMembers>
>;