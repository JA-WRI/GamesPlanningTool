// AI contribution: 50% or more AI-generated.
import type { CSSProperties } from 'react';
import type { AccreditationStatus } from '@/generated/prisma/enums';
import { MAX_DAYS_OUTSIDE } from './accreditationPeriodLogic';

export const DAY_WIDTH = 40;
export { MAX_DAYS_OUTSIDE } from './accreditationPeriodLogic';
export const ROW_HEIGHT = 48;

export type TimelineHotel = { id: string; name: string };
export type TimelineType = { id: number; name: string };

export type TimelinePeriod = {
  id: string;
  gameMemberId: string;
  propertyId: string;
  accreditationTypeId: number;
  startDate: string;
  endDate: string;
  status: AccreditationStatus;
};

export type TimelineMember = {
  id: string;
  name: string;
  periods: TimelinePeriod[];
};

export type TimelineData = {
  start: string;
  end: string;
  hotels: TimelineHotel[];
  types: TimelineType[];
  members: TimelineMember[];
};

export type TimelineSpan = { left: number; width: number };

const DAY_MS = 86_400_000;

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const TYPE_COLORS = [
  '#8a181a',
  '#238db2',
  '#0b7a60',
  '#ab4c27',
  '#4f46e5',
  '#6d28d9',
  '#be185d',
  '#475569',
];

export const STATUSES: AccreditationStatus[] = [
  'CONFIRMED',
  'TENTATIVE',
  'DEVIATION',
];

export const STATUS_LABELS: Record<AccreditationStatus, string> = {
  CONFIRMED: 'Confirmed',
  TENTATIVE: 'Tentative',
  DEVIATION: 'Deviation',
};

const dayNumber = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;

export function gameDays(start: string, end: string): string[] {
  const first = dayNumber(start);
  const count = dayNumber(end) - first + 1;
  if (count < 1) return [];
  return Array.from({ length: count }, (_, index) =>
    new Date((first + index) * DAY_MS).toISOString().slice(0, 10),
  );
}

export function dayLabel(iso: string): string {
  return `${Number(iso.slice(8, 10))}-${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
}

export function addDays(iso: string, days: number): string {
  return new Date((dayNumber(iso) + days) * DAY_MS).toISOString().slice(0, 10);
}

export type TimelineBar = {
  period: TimelinePeriod;
  startDate: string;
  endDate: string;
};

export function mergePeriods(periods: TimelinePeriod[]): TimelineBar[] {
  const bars: TimelineBar[] = [];
  for (const period of [...periods].sort((a, b) =>
    a.startDate.localeCompare(b.startDate),
  )) {
    const last = bars[bars.length - 1];
    const joins =
      last !== undefined &&
      last.period.propertyId === period.propertyId &&
      last.period.accreditationTypeId === period.accreditationTypeId &&
      last.period.status === period.status &&
      addDays(last.endDate, 1) === period.startDate;
    if (joins) last.endDate = period.endDate;
    else
      bars.push({
        period,
        startDate: period.startDate,
        endDate: period.endDate,
      });
  }
  return bars;
}

export function timelineRange(
  start: string,
  end: string,
  periods: Pick<TimelinePeriod, 'startDate' | 'endDate'>[],
): { start: string; end: string } {
  const earliest = addDays(start, -MAX_DAYS_OUTSIDE);
  const latest = addDays(end, MAX_DAYS_OUTSIDE);
  const first = periods.reduce(
    (min, period) => (period.startDate < min ? period.startDate : min),
    start,
  );
  const last = periods.reduce(
    (max, period) => (period.endDate > max ? period.endDate : max),
    end,
  );
  return {
    start: first < earliest ? earliest : first,
    end: last > latest ? latest : last,
  };
}

export function dayText(iso: string): string {
  return `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
}

export function durationLabel(start: string, end: string): string {
  const days = dayNumber(end) - dayNumber(start) + 1;
  return `${dayText(start)} to ${dayText(end)} · ${days} ${days === 1 ? 'day' : 'days'}`;
}

export function periodSpan(
  period: Pick<TimelinePeriod, 'startDate' | 'endDate'>,
  start: string,
  end: string,
): TimelineSpan | null {
  const first = dayNumber(start);
  const left = Math.max(dayNumber(period.startDate), first);
  const right = Math.min(dayNumber(period.endDate), dayNumber(end));
  if (right < left) return null;
  return { left: left - first, width: right - left + 1 };
}

export function typeStyles(
  types: TimelineType[],
): Record<number, { name: string; color: string }> {
  return Object.fromEntries(
    types.map((type, index) => [
      type.id,
      {
        name: type.name,
        color:
          TYPE_COLORS[index] ??
          `hsl(${Math.round((index * 137.508) % 360)} 55% 35%)`,
      },
    ]),
  );
}

export function statusStyle(
  status: AccreditationStatus,
  color: string,
): CSSProperties {
  if (status === 'DEVIATION') {
    return {
      backgroundImage: `repeating-linear-gradient(45deg, ${color} 0 3px, #ffffff 3px 6px)`,
      borderStyle: 'solid',
      borderColor: color,
      color: '#2b2428',
    };
  }
  if (status === 'TENTATIVE') {
    return {
      backgroundColor: '#ffffff',
      borderStyle: 'dotted',
      borderColor: color,
      color: '#2b2428',
    };
  }
  return {
    backgroundColor: color,
    borderStyle: 'solid',
    borderColor: color,
    color: '#ffffff',
  };
}
