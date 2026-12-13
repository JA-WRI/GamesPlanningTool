// No Substantial AI contribution
export type ParticipatingNso = {
  id: string;
  name: string;
  sport: string;
  isActive: boolean;
};

export type NsoDraftRow = ParticipatingNso & { isNew?: boolean };

export type NsoViewMode = 'view' | 'edit' | 'preview';

export type ParticipatingNsosDraft = {
  savedNsos: NsoDraftRow[];
  draftNsos: NsoDraftRow[];
};

export type NewNso = {
  name: string;
  sport: string;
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
