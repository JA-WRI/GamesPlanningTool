// AI contribution: 50% or more AI-generated.
'use client';

import { useState, useTransition, type FormEvent } from 'react';
import type { AccreditationStatus } from '@/generated/prisma/enums';
import {
  createAccreditationPeriod,
  deleteAccreditationPeriod,
  updateAccreditationPeriod,
} from '../../actions/accreditationPeriodActions';
import {
  MAX_DAYS_OUTSIDE,
  STATUSES,
  STATUS_LABELS,
  addDays,
  dayText,
  durationLabel,
  hotelStyles,
  statusStyle,
  type TimelineData,
  type TimelinePeriod,
} from '../../lib/timelineLogic';

const STATUS_HELP: Record<AccreditationStatus, string> = {
  CONFIRMED: 'The hotel and dates are confirmed with the Games organisers.',
  TENTATIVE: 'Not confirmed yet, the hotel or the dates can still change.',
  DEVIATION: 'An exception to the usual accreditation arrangement.',
};

const FIELD =
  'w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:border-[#B5650D] focus:bg-white focus:outline-none disabled:opacity-60';

type AccreditationPanelProps = {
  gameId: string;
  nsoId: string;
  timeline: TimelineData;
  editing: { memberId: string; period: TimelinePeriod } | null;
  onClose: () => void;
  onSaved: () => void;
};

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold text-foreground">
      {label}
      {children}
    </label>
  );
}

function StatusChoice({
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

function ExistingPeriods({
  periods,
  hotels,
  editingId,
}: {
  periods: TimelinePeriod[];
  hotels: Record<string, { name: string; color: string }>;
  editingId?: string;
}) {
  const others = periods.filter((period) => period.id !== editingId);
  if (others.length === 0) {
    return (
      <p className="text-xs text-muted">No periods for this person yet.</p>
    );
  }
  return (
    <ul className="divide-y divide-gray-100 text-sm">
      {others.map((period) => (
        <li key={period.id} className="flex justify-between gap-3 py-1.5">
          <span>
            {dayText(period.startDate)} to {dayText(period.endDate)}
          </span>
          <span className="truncate text-muted">
            {hotels[period.propertyId]?.name}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function AccreditationPanel({
  gameId,
  nsoId,
  timeline,
  editing,
  onClose,
  onSaved,
}: AccreditationPanelProps) {
  const [memberId, setMemberId] = useState(editing?.memberId ?? '');
  const [propertyId, setPropertyId] = useState(
    editing?.period.propertyId ?? '',
  );
  const [status, setStatus] = useState<AccreditationStatus>(
    editing?.period.status ?? 'CONFIRMED',
  );
  const [startDate, setStartDate] = useState(
    editing?.period.startDate ?? timeline.start,
  );
  const [endDate, setEndDate] = useState(
    editing?.period.endDate ?? timeline.end,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const hotels = hotelStyles(timeline.hotels);

  const minDate = addDays(timeline.start, -MAX_DAYS_OUTSIDE);
  const maxDate = addDays(timeline.end, MAX_DAYS_OUTSIDE);
  const unchanged =
    editing !== null &&
    startDate === editing.period.startDate &&
    endDate === editing.period.endDate;
  const inWindow = startDate >= minDate && endDate <= maxDate;
  const ready = Boolean(
    memberId && propertyId && startDate <= endDate && (inWindow || unchanged),
  );
  const member = timeline.members.find((row) => row.id === memberId);
  const run = (save: () => Promise<{ ok: boolean; error?: string }>) => {
    startTransition(async () => {
      try {
        const result = await save();
        if (!result.ok) {
          setError(result.error ?? 'The period could not be saved.');
          return;
        }
        onSaved();
        onClose();
      } catch {
        setError('The change could not be saved. Please try again.');
      }
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    const input = {
      gameMemberId: memberId,
      propertyId,
      startDate,
      endDate,
      status,
    };
    run(() =>
      editing
        ? updateAccreditationPeriod(gameId, nsoId, editing.period.id, input)
        : createAccreditationPeriod(gameId, nsoId, input),
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="accreditation-panel-title"
        onClick={(event) => event.stopPropagation()}
        className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col gap-4 overflow-y-auto bg-white p-6 shadow-2xl"
      >
        <h2
          id="accreditation-panel-title"
          className="text-lg font-semibold text-foreground"
        >
          {editing ? 'Edit Accreditation' : '+ Add Accreditation'}
        </h2>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <Field label="Person">
            <select
              aria-label="Person"
              className={FIELD}
              value={memberId}
              onChange={(event) => setMemberId(event.target.value)}
            >
              <option value="">Select a person</option>
              {timeline.members.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Hotel">
            <select
              aria-label="Hotel"
              className={FIELD}
              value={propertyId}
              onChange={(event) => setPropertyId(event.target.value)}
            >
              <option value="">Select a hotel</option>
              {timeline.hotels.map((hotel) => (
                <option key={hotel.id} value={hotel.id}>
                  {hotel.name}
                </option>
              ))}
            </select>
          </Field>
          <StatusChoice value={status} onChange={setStatus} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start Date">
              <input
                aria-label="Start Date"
                type="date"
                className={FIELD}
                min={minDate}
                max={maxDate}
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </Field>
            <Field label="End Date">
              <input
                aria-label="End Date"
                type="date"
                className={FIELD}
                min={minDate}
                max={maxDate}
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </Field>
          </div>
          {startDate && endDate && startDate <= endDate && (
            <div
              className="truncate rounded-sm border px-2 py-1 text-xs font-medium"
              style={statusStyle(
                status,
                hotels[propertyId]?.color ?? '#6f666b',
              )}
            >
              {hotels[propertyId]?.name ?? 'No hotel'} ·{' '}
              {durationLabel(startDate, endDate)}
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          )}
          <div className="flex items-center gap-2">
            {editing && (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  run(() =>
                    deleteAccreditationPeriod(gameId, nsoId, editing.period.id),
                  )
                }
                className="mr-auto text-sm font-semibold text-error hover:underline disabled:opacity-60"
              >
                Delete
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="ml-auto rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!ready || pending}
              className="rounded-lg bg-[#B5650D] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {editing ? 'Save' : 'Add'}
            </button>
          </div>
        </form>
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
            {member ? `${member.name}'s periods` : 'Periods'}
          </h3>
          <ExistingPeriods
            periods={member?.periods ?? []}
            hotels={hotels}
            editingId={editing?.period.id}
          />
        </section>
      </aside>
    </div>
  );
}
