//50% or more AI genrated
'use client';

import { useState } from 'react';
import NewClusterModal from './AddingPropertyClusterPopup';
import type { OccupancyTypeOption } from '@/features/admin-properties-pricing/actions/createOccupancyType';

export default function AddClusterButton({
  gameId,
  occupancyTypes,
}: {
  gameId: number;
  occupancyTypes: OccupancyTypeOption[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-medium text-gray-800 hover:text-[#B5650D]"
      >
        + Add Cluster
      </button>
      <NewClusterModal
        open={open}
        onClose={() => setOpen(false)}
        gameId={gameId}
        occupancyTypes={occupancyTypes}
      />
    </>
  );
}
