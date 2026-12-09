// No Substantial AI contribution
export type ParticipatingNso = {
  id: string;
  name: string;
  sport: string;
  isActive: boolean;
};

export type NewNso = {
  name: string;
  sport: string;
};

export type NsoMembershipChanges = {
  originalIds: string[];
  existingIds: string[];
  newNsos: NewNso[];
};
