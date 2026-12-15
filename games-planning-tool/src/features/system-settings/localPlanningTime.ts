// 50% or more AI generated code
'use client';

import { useSyncExternalStore } from 'react';
import {
  GAME_DATE_MIN,
  GAME_DATE_MAX,
  parsePlanningTimestamp,
} from './gameDetails';

const subscribe = () => () => {};
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

// Use the same empty snapshot for prerendering and initial hydration.
export function useBrowserTimeZone() {
  return useSyncExternalStore(subscribe, browserZone, () => '');
}

export function localPlanningTime(value: string) {
  if (!value.endsWith('Z')) return value;
  const date = parsePlanningTimestamp(value);
  if (!date) return '';
  const wallTime = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return wallTime.toISOString().slice(0, 16);
}

// Project the server's inclusive UTC range into local minutes for the picker.
export function planningTimeBounds() {
  return {
    min: localPlanningTime(GAME_DATE_MIN + 'T00:00:00.000Z'),
    max: localPlanningTime(GAME_DATE_MAX + 'T23:59:59.999Z'),
  };
}

// Date chooses the earlier occurrence of a repeated hour. Keep gaps as
// invalid input so validation can explain them instead of rolling forward.
export function planningTimeInput(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;
  const iso = date.toISOString();
  return localPlanningTime(iso) === value ? iso : value;
}
