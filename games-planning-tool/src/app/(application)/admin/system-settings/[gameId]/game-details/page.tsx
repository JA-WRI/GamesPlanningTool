// 50% or more AI generated code
import { notFound } from 'next/navigation';
import GameDetailsForm from '@/features/system-settings/components/GameDetailsForm';
import {
  formatGameDate,
  formatPlanningTimestamp,
} from '@/features/system-settings/gameDetails';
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
        startDate: formatGameDate(game.startDate),
        endDate: formatGameDate(game.endDate),
        planningPeriodStart: formatPlanningTimestamp(game.planningPeriodStart),
        planningPeriodEnd: formatPlanningTimestamp(game.planningPeriodEnd),
      }}
    />
  );
}
