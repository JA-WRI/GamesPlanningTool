//50% or more AI generated
'use client';

import { useState } from 'react';
import FormModal, { inputClass } from '@/components/commons/PopForm';
import { createCluster } from '@/features/admin-properties-pricing/actions/createCluster';
import type { OccupancyTypeOption } from '@/features/admin-properties-pricing/actions/createOccupancyType';

const DEFAULT_CODES = ['single', 'double', 'triple', 'quad'];

const focusOnMount = (el: HTMLInputElement | null) => {
  el?.focus();
};

export default function NewClusterModal({
  open,
  onClose,
  gameId,
  occupancyTypes,
}: {
  open: boolean;
  onClose: () => void;
  gameId: number;
  occupancyTypes: OccupancyTypeOption[];
}) {
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const defaultTypes = DEFAULT_CODES.flatMap((code) =>
    occupancyTypes.filter((t) => t.code.toLowerCase() === code),
  );

  const reset = () => {
    setName('');
    setSelectedIds([]);
  };

  const toggle = (id: string) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  return (
    <FormModal
      open={open}
      onClose={onClose}
      onReset={reset}
      title="Cluster Detail"
      onSubmit={() =>
        createCluster({ gameId, name, occupancyTypeIds: selectedIds })
      }
    >
      {({ isPending }) => (
        <>
          <div>
            <label htmlFor="cluster-name" className="sr-only">
              Cluster name
            </label>
            <input
              id="cluster-name"
              required
              ref={focusOnMount}
              className={inputClass}
              placeholder="Cluster Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isPending}
            />
          </div>

          <div>
            <p className="mb-2 text-sm text-gray-900">Select Occupancy Type</p>
            <div className="flex flex-wrap items-center gap-2">
              {defaultTypes.map((t) => {
                const selected = selectedIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggle(t.id)}
                    disabled={isPending}
                    className={`rounded-md border px-3 py-1.5 text-sm transition disabled:opacity-60 ${
                      selected
                        ? 'border-[#B5650D]/30 bg-[#B5650D]/10 text-[#7A4308]'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </FormModal>
  );
}
