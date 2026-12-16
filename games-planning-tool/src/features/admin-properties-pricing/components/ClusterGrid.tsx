//50% or more AI generated
'use client';

import { useMemo, useState } from 'react';
import BaseGridPage from '@/components/commons/BaseGridPage';
import type { ColumnDefinition } from '@/components/commons/Grid';
import type { listClustersForGame } from '@/server/queries/clusters';
import {
  saveClusterProperties,
  type SavedProperty,
} from '@/features/admin-properties-pricing/actions/saveClusterProperties';
import { deleteCluster } from '@/features/admin-properties-pricing/actions/deleteCluster';

type ClusterData = Awaited<ReturnType<typeof listClustersForGame>>[number];
type PriceRow = { id: string; name: string } & Record<string, unknown>;

const priceField = (occupancyTypeId: string) => `price_${occupancyTypeId}`;

export default function ClusterGrid({
  cluster,
  gameId,
}: {
  cluster: ClusterData;
  gameId: number;
}) {
  const [isDeleting, setIsDeleting] = useState(false);

  const columns = useMemo<ColumnDefinition<PriceRow>[]>(
    () => [
      {
        field: 'name',
        label: 'Hotel',
        type: 'text',
        placeholder: 'Hotel name',
      },
      ...cluster.occupancyTypes.map((t): ColumnDefinition<PriceRow> => ({
        field: priceField(t.id),
        label: t.label,
        type: 'number',
        min: 0,
        step: 0.01,
        align: 'center',
        placeholder: '0',
      })),
    ],
    [cluster.occupancyTypes],
  );

  const toRow = (p: SavedProperty): PriceRow => ({
    id: p.id,
    name: p.name,
    ...Object.fromEntries(
      cluster.occupancyTypes.map((t) => [
        priceField(t.id),
        p.prices[t.id] ?? '',
      ]),
    ),
  });

  const initialRows = useMemo<PriceRow[]>(
    () => cluster.properties.map(toRow),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cluster.properties, cluster.occupancyTypes],
  );

  const handleSave = async (rows: PriceRow[]) => {
    const result = await saveClusterProperties({
      gameId,
      clusterId: cluster.id,
      rows: rows.map((r) => ({
        id: r.id,
        name: String(r.name ?? ''),
        prices: Object.fromEntries(
          cluster.occupancyTypes.map((t) => [t.id, r[priceField(t.id)]]),
        ),
      })),
    });

    if (!result.ok) {
      alert(result.error);
      throw new Error(result.error);
    }

    return result.properties.map(toRow);
  };

  const handleDeleteCluster = async () => {
    if (
      !window.confirm(
        `Delete the cluster "${cluster.name}" and all its hotels and prices? This cannot be undone.`,
      )
    ) {
      return;
    }
    setIsDeleting(true);
    try {
      const result = await deleteCluster({ gameId, clusterId: cluster.id });
      if (!result.ok) alert(result.error);
    } catch (err) {
      console.error('deleteCluster failed:', err);
      alert('Could not delete the cluster. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <BaseGridPage<PriceRow>
        key={`${cluster.id}:${JSON.stringify(initialRows)}:${cluster.occupancyTypes.map((t) => t.id).join('|')}`}
        title={cluster.name}
        initialData={initialRows}
        columns={columns}
        createEmptyRow={() => ({ id: crypto.randomUUID(), name: '' })}
        addButtonLabel="Add Row"
        showSearch={false}
        fitWidth
        onSave={handleSave}
      />
      <div className="mt-2 flex justify-end">
        <button
          type="button"
          onClick={handleDeleteCluster}
          disabled={isDeleting}
          className="text-sm text-gray-500 hover:text-red-700 disabled:opacity-60"
        >
          {isDeleting ? 'Deleting…' : 'Delete cluster'}
        </button>
      </div>
    </div>
  );
}
