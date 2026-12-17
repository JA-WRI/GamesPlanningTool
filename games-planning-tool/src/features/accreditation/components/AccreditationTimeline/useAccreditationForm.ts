// AI contribution: 50% or more AI-generated.
'use client';

import { useState } from 'react';
import type { AccreditationStatus } from '@/generated/prisma/enums';
import {
  MAX_DAYS_OUTSIDE,
  addDays,
  type TimelineData,
  type TimelinePeriod,
} from '../../lib/timelineLogic';

export type FormValues = {
  memberId: string;
  accreditationTypeId: string;
  propertyId: string;
  status: AccreditationStatus;
  startDate: string;
  endDate: string;
};

export type EditingPeriod = {
  memberId: string;
  period: TimelinePeriod;
} | null;

function initialValues(
  editing: EditingPeriod,
  timeline: TimelineData,
): FormValues {
  return {
    memberId: editing?.memberId ?? '',
    accreditationTypeId: editing
      ? String(editing.period.accreditationTypeId)
      : '',
    propertyId: editing?.period.propertyId ?? '',
    status: editing?.period.status ?? 'CONFIRMED',
    startDate: editing?.period.startDate ?? timeline.start,
    endDate: editing?.period.endDate ?? timeline.end,
  };
}

function isReady(
  values: FormValues,
  minDate: string,
  maxDate: string,
  unchanged: boolean,
): boolean {
  const inWindow = values.startDate >= minDate && values.endDate <= maxDate;
  return Boolean(
    values.memberId &&
    values.accreditationTypeId &&
    values.propertyId &&
    values.startDate <= values.endDate &&
    (inWindow || unchanged),
  );
}

export function useAccreditationForm(
  editing: EditingPeriod,
  timeline: TimelineData,
) {
  const [values, setValues] = useState<FormValues>(() =>
    initialValues(editing, timeline),
  );
  const setValue = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));
  const minDate = addDays(timeline.start, -MAX_DAYS_OUTSIDE);
  const maxDate = addDays(timeline.end, MAX_DAYS_OUTSIDE);
  const unchanged =
    editing !== null &&
    values.startDate === editing.period.startDate &&
    values.endDate === editing.period.endDate;
  const ready = isReady(values, minDate, maxDate, unchanged);
  const member = timeline.members.find((row) => row.id === values.memberId);
  return { values, setValue, minDate, maxDate, ready, member };
}
