// AI contribution: 30%
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/server/auth/session';

export default async function NsoLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ gameId: string; nsoId: string }>;
}) {
  const { gameId, nsoId } = await params;

  const dbGameId = Number(gameId);
  const isUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(nsoId);

  if (
    !/^\d+$/.test(gameId) ||
    dbGameId < 1 ||
    dbGameId > 2_147_483_647 ||
    !isUuid
  ) {
    notFound();
  }

  const session = await getSession();
  if (
    session.user.role === 'nso' &&
    session.user.nsoId?.toLowerCase() !== nsoId.toLowerCase()
  ) {
    notFound();
  }

  const pairing = await prisma.gameNso.findUnique({
    where: {
      gameId_nsoId: { gameId: dbGameId, nsoId },
    },
    select: {
      id: true,
      nso: {
        select: { isActive: true },
      },
    },
  });

  if (!pairing || !pairing.nso.isActive) {
    notFound();
  }

  return <>{children}</>;
}
