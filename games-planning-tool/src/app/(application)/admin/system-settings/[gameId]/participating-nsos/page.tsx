// No Substantial AI contribution
import { notFound } from 'next/navigation';
import { getActiveNsos, getParticipatingNsos } from '@/server/queries/nsos';
import { getGameById } from '@/server/queries/games';
import ParticipatingNsos from '@/features/system-settings/components/participating-nsos/ParticipatingNsos';

export default async function ParticipatingNsosPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  const numericGameId = Number(gameId);
  if (!Number.isInteger(numericGameId)) notFound();
  const [game, nsos, available] = await Promise.all([
    getGameById(gameId),
    getParticipatingNsos(numericGameId),
    getActiveNsos(),
  ]);
  if (!game) notFound();
  return (
    <ParticipatingNsos
      key={gameId}
      gameId={numericGameId}
      gameName={game.name}
      initialNsos={nsos}
      initialAvailableNsos={available}
    />
  );
}
