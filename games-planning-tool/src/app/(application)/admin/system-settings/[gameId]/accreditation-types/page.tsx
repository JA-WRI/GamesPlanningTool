//50+% AI-generated code
import { getAccreditationTypes } from '@/server/queries/accreditation-types';
import AccreditationTypesForm from '../../../../../../features/system-settings/components/accreditation-types/AccreditationTypesForm';
import { requireRole } from '@/server/auth/guards';

export default async function AccreditationTypesPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  await requireRole('admin');
  const { gameId } = await params;
  const numericGameId = Number(gameId);

  const types = await getAccreditationTypes(numericGameId);

  return <AccreditationTypesForm gameId={numericGameId} initialTypes={types} />;
}
