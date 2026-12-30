// 40% AI 
import { notFound } from 'next/navigation';
import EstimatedCostsForm from '@/features/system-settings/components/estimated-costs/EstimatedCostsForm';
import { isPositiveInt } from '@/features/system-settings/estimated-costs-validation';
import { getGameEstimatedCosts } from '@/server/queries/estimated-costs';

export default async function EstimatedCostsPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const gameId = Number((await params).gameId);
  if (!isPositiveInt(gameId)) notFound();

  const rows = await getGameEstimatedCosts(gameId);
  return <EstimatedCostsForm key={gameId} gameId={gameId} initialRows={rows} />;
}
