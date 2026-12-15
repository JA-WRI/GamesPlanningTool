// AI contribution: 0%
import type { ColumnDefinition } from '@/components/commons/Grid';

export interface TeamJourneyRow extends Record<string, unknown> {
  id: string;
  memberType: 'staff' | 'athlete';
  firstName: string;
  lastName: string;
  gender: string;
  gamesRole?: string;
  roleDisciplineDetails?: string;
  rank?: string | number;
  eventsDiscipline?: string;
  details?: string;
  medal?: string;
  fundedBy: string;
  outfittingBag: string;
  gamesArrival: string;
  gamesDeparture: string;
  requestRoomNotes: string;
  clothing: string;
}

export interface TeamJourneyTableProps {
  initialRows: TeamJourneyRow[];
  onSave: (rows: TeamJourneyRow[]) => void | Promise<unknown>;
}

export interface TeamJourneySectionProps {
  title: string;
  rows: TeamJourneyRow[];
  columns: ColumnDefinition<TeamJourneyRow>[];
  isEditing: boolean;
  onRowsChange: (rows: TeamJourneyRow[]) => void;
  onValidationChange?: (hasError: boolean) => void;
}
