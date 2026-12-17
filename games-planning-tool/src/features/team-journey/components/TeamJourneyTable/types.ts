// AI contribution: 0%
import type { ReactNode } from 'react';
import type { ColumnDefinition } from '@/components/commons/Grid';

export interface TeamJourneyRow extends Record<string, unknown> {
  id: string;
  clientId: string;
  memberType: 'staff' | 'athlete';
  firstName: string;
  lastName: string;
  gender: string;
  gamesRole?: string;
  disciplineDetails?: string;
  rank?: string | number;
  eventsDiscipline?: string;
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
  timelineHeader?: ReactNode;
  renderRowTimeline?: (row: TeamJourneyRow) => ReactNode;
  timelineToolbar?: ReactNode;
  toolbarActions?: ReactNode;
}

export interface TeamJourneySectionProps {
  title: string;
  rows: TeamJourneyRow[];
  columns: ColumnDefinition<TeamJourneyRow>[];
  isEditing: boolean;
  onRowsChange: (rows: TeamJourneyRow[]) => void;
  onAddRow?: () => void;
  addButtonLabel?: string;
  onValidationChange?: (hasError: boolean) => void;
  onRemoveRow: (row: TeamJourneyRow) => void;
  timelineHeader?: ReactNode;
  renderRowTimeline?: (row: TeamJourneyRow) => ReactNode;
  pinnedFields?: string[];
}
