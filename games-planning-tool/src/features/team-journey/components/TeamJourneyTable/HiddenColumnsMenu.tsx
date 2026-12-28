// AI contribution: 50% or more AI-generated.
'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { EyeOff } from 'lucide-react';
import {
  NON_HIDEABLE_TEAM_JOURNEY_FIELDS,
  TEAM_JOURNEY_COLUMN_OPTIONS,
} from './teamJourneyColumns';

type HiddenColumnsMenuProps = {
  hidden: string[];
  onToggle: (field: string) => void;
};

function useCloseOnOutsideOrEscape(
  containerRef: RefObject<HTMLDivElement | null>,
  open: boolean,
  onClose: () => void,
) {
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) onClose();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, containerRef, onClose]);
}

function ColumnsList({
  hidden,
  onToggle,
}: {
  hidden: string[];
  onToggle: (field: string) => void;
}) {
  return (
    <div className="absolute left-0 z-20 mt-2 max-h-80 w-56 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-3 shadow-lg">
      <p className="mb-2 text-xs text-gray-600">Select columns to hide:</p>
      <ul className="flex flex-col gap-2">
        {TEAM_JOURNEY_COLUMN_OPTIONS.map((option) => {
          const cannotHide = NON_HIDEABLE_TEAM_JOURNEY_FIELDS.includes(
            option.field,
          );
          return (
            <li key={option.field}>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={hidden.includes(option.field)}
                  disabled={cannotHide}
                  onChange={() => onToggle(option.field)}
                />
                {option.label}
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function HiddenColumnsMenu({
  hidden,
  onToggle,
}: HiddenColumnsMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  useCloseOnOutsideOrEscape(containerRef, open, close);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((isOpen) => !isOpen)}
        className="flex h-10 shrink-0 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-foreground hover:bg-gray-50"
      >
        <EyeOff size={18} strokeWidth={2} />
        Hidden Columns
      </button>
      {open && <ColumnsList hidden={hidden} onToggle={onToggle} />}
    </div>
  );
}
