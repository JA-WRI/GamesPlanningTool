//AI-usage: 30%
import 'server-only';
import { prisma } from '@/lib/prisma';

export async function getAccreditationTypes(gameId: number) {
  const types = await prisma.accreditationType.findMany({
    include: {
      gameAccreditationTypes: {
        where: { gameId },
      },
    },
    orderBy: {
      name: 'asc',
    },
  });

  return types.map((type) => ({
    id: type.id,
    name: type.name,
    isEnabled: type.gameAccreditationTypes.length > 0,
  }));
}
