// No Substantial AI contribution
import type { Season as PrismaSeason } from '@/generated/prisma/enums';

export type Season = PrismaSeason;

export type ParticipatingNso = {
  id: string;
  name: string;
  sport: string;
  isActive: boolean;
  seasons: Season[];
};

export type NsoDraftRow = Omit<ParticipatingNso, 'seasons'> & {
  seasons?: Season[];
  isNew?: boolean;
};

export type NsoViewMode = 'view' | 'edit' | 'preview';

export type ParticipatingNsosDraft = {
  savedNsos: NsoDraftRow[];
  draftNsos: NsoDraftRow[];
};

export type NewNso = {
  name: string;
  sport: string;
  seasons: Season[];
};

export type NsoStatusChange = {
  id: string;
  previousIsActive: boolean;
  isActive: boolean;
};

export type NsoMembershipChanges = {
  originalIds: string[];
  existingIds: string[];
  newNsos: NewNso[];
  statusChanges?: NsoStatusChange[];
};
