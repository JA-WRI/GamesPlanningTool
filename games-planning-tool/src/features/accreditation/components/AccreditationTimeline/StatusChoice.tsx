// AI contribution: 50% or more AI-generated.
import type { AccreditationStatus } from '@/generated/prisma/enums';
import { STATUSES, STATUS_LABELS } from '../../lib/timelineLogic';

const STATUS_HELP: Record<AccreditationStatus, string> = {
  CONFIRMED: 'The hotel and dates are confirmed with the Games organisers.',
  TENTATIVE: 'Not confirmed yet, the hotel or the dates can still change.',
  DEVIATION: 'An exception to the usual accreditation arrangement.',
};

export default function StatusChoice({
  value,
  onChange,
}: {
  value: AccreditationStatus;
  onChange: (status: AccreditationStatus) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div
        role="group"
        aria-label="Status"
        className="flex overflow-hidden rounded-lg border border-gray-200"
      >
        {STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={status === value}
            onClick={() => onChange(status)}
            className={`flex-1 px-2 py-2 text-xs font-semibold ${
              status === value
                ? 'bg-[#B5650D] text-white'
                : 'bg-white text-foreground hover:bg-gray-50'
            }`}
          >
            {STATUS_LABELS[status]}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-muted">{STATUS_HELP[value]}</p>
    </div>
  );
}
