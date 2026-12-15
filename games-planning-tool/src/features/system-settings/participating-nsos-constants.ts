// No Substantial AI contribution
import type { Season } from './participating-nsos-types';

export const PARTICIPATING_NSO_SEASONS = [
  'Summer',
  'Winter',
] as const satisfies readonly Season[];

export const MAX_EXISTING_MEMBERSHIP_IDS = 1000;
export const MAX_NEW_NSOS = 1000;
export const MAX_STATUS_CHANGES = 1000;
export const MAX_COMBINED_DRAFT_ROWS =
  MAX_EXISTING_MEMBERSHIP_IDS + MAX_NEW_NSOS;
export const MAX_NSO_NAME_LENGTH = 255;
export const MAX_NSO_SPORT_LENGTH = 255;
