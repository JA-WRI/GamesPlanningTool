//50% or more AI generated
import { notFound } from 'next/navigation';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';
import { listOccupancyTypes } from '@/server/queries/occupancy-types';
import { listClustersForGame } from '@/server/queries/clusters';
import AddClusterButton from '@/features/admin-properties-pricing/components/AddClusterButton';
import ClusterGrid from '@/features/admin-properties-pricing/components/ClusterGrid';

export default async function PropertiesPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId: rawGameId } = await params;
  const gameId = Number(rawGameId);
  if (!Number.isInteger(gameId) || gameId <= 0 || gameId > 2147483647) {
    notFound();
  }

  const [occupancyTypes, clusters] = await Promise.all([
    listOccupancyTypes(),
    listClustersForGame(gameId),
  ]);

  return (
    <SettingsSectionCard title="Properties & Prices">
      <div className="flex justify-end">
        <AddClusterButton gameId={gameId} occupancyTypes={occupancyTypes} />
      </div>

      <div className="mt-4 space-y-6">
        {clusters.length === 0 ? (
          <p className="text-sm text-gray-500">
            No clusters yet. Use &quot;Add Cluster&quot; to create one
          </p>
        ) : (
          clusters.map((cluster) => (
            <ClusterGrid key={cluster.id} cluster={cluster} gameId={gameId} />
          ))
        )}
      </div>
    </SettingsSectionCard>
  );
}
