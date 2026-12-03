// AI contribution: less than 50%
'use client';

import { useState } from 'react';
import Grid from '@/components/commons/Grid';
import { TeamJourneySectionProps } from './types';

export default function TeamJourneySection({
  title,
  rows,
  columns,
  isEditing,
  onRowsChange,
}: TeamJourneySectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <section className="space-y-3">
      <button
        type="button"
        onClick={() => setIsExpanded((expanded) => !expanded)}
        className="flex w-full items-center justify-between font-semibold"
        aria-expanded={isExpanded}
      >
        <span>
          {title} ({rows.length})
        </span>
        <span>{isExpanded ? '−' : '+'}</span>
      </button>

      {isExpanded && (
        <Grid
          columns={columns}
          rows={rows}
          isEditing={isEditing}
          onRowsChange={onRowsChange}
          allowDelete={false}
          allowAddRow={false}
          minWidth={1800}
        />
      )}
    </section>
  );
}
