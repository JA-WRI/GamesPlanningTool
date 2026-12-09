// No Substantial AI contribution
import { notFound } from 'next/navigation';
import { getActiveNsos, getParticipatingNsos } from '@/server/queries/nsos';
import { getGameById } from '@/server/queries/games';
import ParticipatingNsos from '@/features/system-settings/components/participating-nsos/ParticipatingNsos';
import { getDraftDocument } from '@/lib/draft-actions';
import { DRAFT_SCHEMA_VERSION, draftKeys } from '@/lib/draft-keys';
import { parseParticipatingNsosDraft } from '@/features/system-settings/participating-nsos-types';

export default async function ParticipatingNsosPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  const numericGameId = Number(gameId);
  if (!Number.isInteger(numericGameId)) notFound();
  const draftKey = draftKeys.participatingNsos(String(numericGameId));
  const [game, nsos, available, draft] = await Promise.all([
    getGameById(gameId),
    getParticipatingNsos(numericGameId),
    getActiveNsos(),
    getDraftDocument(draftKey, DRAFT_SCHEMA_VERSION),
  ]);
  if (!game) notFound();
  return (
    <ParticipatingNsos
      key={gameId}
      gameId={numericGameId}
      gameName={game.name}
      initialNsos={nsos}
      initialAvailableNsos={available}
      initialDraft={parseParticipatingNsosDraft(draft)}
      draftKey={draftKey}
    />
  );
}
