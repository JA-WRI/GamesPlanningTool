// AI contribution: 0%
import type { ColumnDefinition } from '@/components/commons/Grid';
import type { TeamJourneyRow } from './types';

const identityColumns: ColumnDefinition<TeamJourneyRow>[] = [
  { field: 'firstName', label: 'First Name', textOnly: true, required: true },
  { field: 'lastName', label: 'Last Name', textOnly: true, required: true },
  {
    field: 'gender',
    label: 'Gender',
    type: 'select',
    options: [
      { label: 'F', value: 'F' },
      { label: 'M', value: 'M' },
      { label: 'X', value: 'X' },
      { label: 'Prefer not to disclose', value: 'Prefer not to disclose' },
      { label: 'TBD', value: 'TBD' },
    ],
  },
];

const logisticsColumns: ColumnDefinition<TeamJourneyRow>[] = [
  {
    field: 'fundedBy',
    label: 'Funded by',
    type: 'select',
    options: [
      { label: 'COC', value: 'COC' },
      { label: 'NSO', value: 'NSO' },
    ],
  },
  { field: 'outfittingBag', label: 'Outfitting Bag' },
  { field: 'gamesArrival', label: 'Games Arrival', type: 'date' },
  { field: 'gamesDeparture', label: 'Games Departure', type: 'date' },
  { field: 'requestRoomNotes', label: 'Request Room Notes' },
  { field: 'clothing', label: 'Clothing' },
];

export const staffColumns: ColumnDefinition<TeamJourneyRow>[] = [
  ...identityColumns,
  {
    field: 'gamesRole',
    label: 'Games Role',
    type: 'select',
    options: [
      { label: 'Athletic Therapist', value: 'Athletic Therapist' },
      { label: 'Chiropractor', value: 'Chiropractor' },
      { label: 'Coach', value: 'Coach' },
      { label: 'Equipment Manager', value: 'Equipment Manager' },
      { label: 'Guest', value: 'Guest' },
      { label: 'Head Coach', value: 'Head Coach' },
      { label: 'Massage Therapist', value: 'Massage Therapist' },
      {
        label: 'Mental Performance Consultant',
        value: 'Mental Performance Consultant',
      },
      { label: 'Media Attaché', value: 'Media Attaché' },
      { label: 'NSO Leadership', value: 'NSO Leadership' },
      { label: 'Nutritionist', value: 'Nutritionist' },
      { label: 'Performance Analyst', value: 'Performance Analyst' },
      { label: 'Personal Coach', value: 'Personal Coach' },
      { label: 'Physician', value: 'Physician' },
      { label: 'Physiotherapist', value: 'Physiotherapist' },
      { label: 'Scout', value: 'Scout' },
      { label: 'Security', value: 'Security' },
      {
        label: 'Strength and Conditioning',
        value: 'Strength and Conditioning',
      },
      { label: 'Team Leader', value: 'Team Leader' },
      { label: 'Team Manager', value: 'Team Manager' },
      { label: 'Training Partner', value: 'Training Partner' },
      { label: 'Wax Technician', value: 'Wax Technician' },
    ],
  },
  { field: 'disciplineDetails', label: 'Role/Discipline Details' },
  {
    field: 'rank',
    label: 'Rank',
    type: 'number',
    min: 1,
    max: 25,
    step: 1,
    showValidationErrorsOnChange: true,
  },
  ...logisticsColumns,
];

export const athleteColumns: ColumnDefinition<TeamJourneyRow>[] = [
  ...identityColumns,
  { field: 'eventsDiscipline', label: 'Events/Discipline' },
  { field: 'disciplineDetails', label: 'Details' },
  {
    field: 'medal',
    label: 'Medal',
    type: 'select',
    options: [
      { label: 'SP', value: 'SP' },
      { label: 'MP', value: 'MP' },
      { label: 'LP', value: 'LP' },
      { label: 'NONE', value: 'NONE' },
    ],
  },
  ...logisticsColumns,
];

export const NON_HIDEABLE_TEAM_JOURNEY_FIELDS = ['firstName', 'lastName'];

export const TEAM_JOURNEY_COLUMN_OPTIONS = [
  ...staffColumns,
  ...athleteColumns.filter(
    (column) => !staffColumns.some((other) => other.field === column.field),
  ),
].map((column) => ({ field: String(column.field), label: column.label }));

export function getVisibleTeamJourneyColumns(
  columns: ColumnDefinition<TeamJourneyRow>[],
  hiddenFields: string[],
) {
  return columns.filter(
    (column) =>
      !hiddenFields.includes(String(column.field)) ||
      NON_HIDEABLE_TEAM_JOURNEY_FIELDS.includes(String(column.field)),
  );
}
