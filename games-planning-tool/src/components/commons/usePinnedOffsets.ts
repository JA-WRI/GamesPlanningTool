// AI contribution: 50% or more AI-generated.
'use client';

import { useLayoutEffect, useRef, useState } from 'react';

type PinnableColumn = { field: PropertyKey; width?: string | number };

function columnWidth(column: PinnableColumn, measured: Record<string, number>) {
  const field = String(column.field);
  if (measured[field]) return measured[field];
  if (typeof column.width === 'number') return column.width;
  return Number.parseFloat(String(column.width ?? '')) || 0;
}

export function computePinnedOffsets<T extends PinnableColumn>(
  columns: T[],
  pinnedFields: string[],
  measured: Record<string, number> = {},
) {
  const offsets: Record<string, number> = {};
  let left = 0;
  for (const column of columns) {
    const field = String(column.field);
    if (!pinnedFields.includes(field)) continue;
    offsets[field] = left;
    left += columnWidth(column, measured);
  }
  return offsets;
}

export function usePinnedOffsets<T extends PinnableColumn>(
  columns: T[],
  pinnedFields?: string[],
) {
  const headerCells = useRef(new Map<string, HTMLTableCellElement>());
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const key = (pinnedFields ?? []).join(',');

  useLayoutEffect(() => {
    if (!key || typeof ResizeObserver === 'undefined') return;
    const fields = key.split(',');
    const measure = () => {
      const next: Record<string, number> = {};
      for (const field of fields) {
        const width = headerCells.current.get(field)?.offsetWidth;
        if (width) next[field] = width;
      }
      setMeasured(next);
    };
    const observer = new ResizeObserver(measure);
    for (const field of fields) {
      const cell = headerCells.current.get(field);
      if (cell) observer.observe(cell);
    }
    return () => observer.disconnect();
  }, [key]);

  return {
    offsets: computePinnedOffsets(columns, pinnedFields ?? [], measured),
    register: (field: string) => (node: HTMLTableCellElement | null) => {
      if (node) headerCells.current.set(field, node);
      else headerCells.current.delete(field);
    },
  };
}
