// AI contribution: 50% or more AI-generated.
'use client';

import { useState } from 'react';
import type { AccreditationStatus } from '@/generated/prisma/enums';
import { FALLBACK_DAYS_OUTSIDE } from '../../lib/accreditationPeriodLogic';
import {
  shiftIsoDays,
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
  period: TimelinePeriod;
} | null;

function initialValues(
  editing: EditingPeriod,
  timeline: TimelineData,
): FormValues {
  return {
    memberId: editing?.period.gameMemberId ?? '',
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
): boolean {
  const inWindow = values.startDate >= minDate && values.endDate <= maxDate;
  return Boolean(
    values.memberId &&
    values.accreditationTypeId &&
    values.propertyId &&
    values.startDate <= values.endDate &&
    inWindow,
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
  const member = timeline.members.find((row) => row.id === values.memberId);
  const minDate =
    member?.arrival ?? shiftIsoDays(timeline.start, -FALLBACK_DAYS_OUTSIDE);
  const maxDate =
    member?.departure ?? shiftIsoDays(timeline.end, FALLBACK_DAYS_OUTSIDE);
  const ready = isReady(values, minDate, maxDate);
  return { values, setValue, minDate, maxDate, ready, member };
}
