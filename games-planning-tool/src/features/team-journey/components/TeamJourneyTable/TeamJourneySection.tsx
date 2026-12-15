// AI contribution: less than 50%
'use client';

import { useState } from 'react';
import Grid from '@/components/commons/Grid';
import type { TeamJourneySectionProps } from './types';
import { ChevronDown, ChevronRight } from 'lucide-react';

export default function TeamJourneySection({
  title,
  rows,
  columns,
  isEditing,
  onRowsChange,
  onValidationChange,
}: TeamJourneySectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <section className="space-y-3">
      <button
        type="button"
        onClick={() => setIsExpanded((expanded) => !expanded)}
        className="flex w-full items-center justify-start gap-2 font-semibold"
        aria-expanded={isExpanded}
      >
        <span>
          {isExpanded ? (
            <ChevronDown size={22} strokeWidth={2} />
          ) : (
            <ChevronRight size={22} strokeWidth={2} />
          )}
        </span>
        <span className="text-lg">{title}</span>
        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
          {rows.length} members
        </span>
      </button>

      {isExpanded && (
        <Grid
          columns={columns}
          rows={rows}
          isEditing={isEditing}
          onRowsChange={onRowsChange}
          onValidationChange={onValidationChange}
          allowDelete={false}
          allowAddRow={false}
          minWidth={1800}
        />
      )}
    </section>
  );
}
