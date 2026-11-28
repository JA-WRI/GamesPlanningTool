// More than 50% AI generated code
import { notFound } from 'next/navigation';
import GameDetailsForm from '@/features/system-settings/components/GameDetailsForm';
import { isAdmin } from '@/server/auth/permissions';
import { getGameById } from '@/server/queries/games';

export default async function GameDetailsPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  if (!(await isAdmin())) notFound();
  const { gameId } = await params;
  const game = await getGameById(gameId);
  if (!game) notFound();

  return (
    <GameDetailsForm
      key={game.id}
      gameId={game.id}
      initialValues={{
        name: game.name,
        country: game.country,
        city: game.city,
        startDate: game.startDate?.toISOString().slice(0, 10) ?? '',
        endDate: game.endDate?.toISOString().slice(0, 10) ?? '',
        planningPeriodStart:
          game.planningPeriodStart?.toISOString().slice(0, 10) ?? '',
        planningPeriodEnd:
          game.planningPeriodEnd?.toISOString().slice(0, 10) ?? '',
        isActive: game.isActive,
      }}
    />
  );
}
