// No Substantial AI contribution
import { notFound } from 'next/navigation';
import { getParticipatingNsos } from '@/server/queries/nsos';
import ParticipatingNsos from '@/features/system-settings/components/participating-nsos/ParticipatingNsos';

export default async function ParticipatingNsosPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  const numericGameId = Number(gameId);
  if (!Number.isInteger(numericGameId)) notFound();
  const nsos = await getParticipatingNsos(numericGameId);
  return <ParticipatingNsos key={gameId} initialNsos={nsos} />;
}
