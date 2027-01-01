// AI contribution: 50% or more AI-generated.
import type { ReactNode } from 'react';

export const FIELD =
  'w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:border-[#B5650D] focus:bg-white focus:outline-none disabled:opacity-60';

export default function PanelField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold text-foreground">
      {label}
      {children}
    </label>
  );
}
