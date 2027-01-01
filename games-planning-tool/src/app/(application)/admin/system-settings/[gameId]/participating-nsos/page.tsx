// No Substantial AI contribution
import { notFound } from 'next/navigation';
import { getNsoCatalog, getParticipatingNsos } from '@/server/queries/nsos';
import { getGameById } from '@/server/queries/games';
import ParticipatingNsos from '@/features/system-settings/components/participating-nsos/ParticipatingNsos';
import { getDraftDocumentState } from '@/lib/draft-actions';
import { DRAFT_SCHEMA_VERSION, draftKeys } from '@/lib/draft-keys';
import {
  isParticipatingNsosDraft,
  isValidGameId,
} from '@/features/system-settings/participating-nsos-validation';
import { requireRole } from '@/server/auth/guards';

export default async function ParticipatingNsosPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  await requireRole('admin');
  const { gameId } = await params;
  const numericGameId = Number(gameId);
  if (!isValidGameId(numericGameId)) notFound();
  const draftKey = draftKeys.participatingNsos(String(numericGameId));
  const [game, nsos, catalog, draft] = await Promise.all([
    getGameById(gameId),
    getParticipatingNsos(numericGameId),
    getNsoCatalog(),
    getDraftDocumentState(draftKey, DRAFT_SCHEMA_VERSION),
  ]);
  if (!game) notFound();
  const initialDraft =
    draft.status === 'found' && isParticipatingNsosDraft(draft.payload)
      ? draft.payload
      : null;
  const draftIssue =
    draft.status === 'unsupported'
      ? 'unsupported'
      : draft.status === 'found' && !initialDraft
        ? 'malformed'
        : null;
  return (
    <ParticipatingNsos
      key={gameId}
      gameId={numericGameId}
      gameName={game.name}
      initialNsos={nsos}
      initialNsoCatalog={catalog}
      initialDraft={initialDraft}
      initialDraftIssue={draftIssue}
      draftKey={draftKey}
    />
  );
}
