// AI contribution: 0%
import { ColumnDefinition } from '@/components/commons/Grid';
import { TeamJourneyRow } from './types';

export const staffColumns: ColumnDefinition<TeamJourneyRow>[] = [
  { field: 'firstName', label: 'First Name' },
  { field: 'lastName', label: 'Last Name' },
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
  { field: 'roleDisciplineDetails', label: 'Role/Discipline Details' },
  { field: 'rank', label: 'Rank', type: 'number', min: 1, max: 25, step: 1 },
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
  { field: 'gamesArrival', label: 'Game Arrival', type: 'date' },
  { field: 'gamesDeparture', label: 'Game Departure', type: 'date' },
  { field: 'requestRoomNotes', label: 'Request Room Notes' },
  { field: 'clothing', label: 'Clothing' },
];

export const athleteColumns: ColumnDefinition<TeamJourneyRow>[] = [
  { field: 'firstName', label: 'First Name' },
  { field: 'lastName', label: 'Last Name' },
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
  { field: 'eventsDiscipline', label: 'Events/Discipline' },
  { field: 'details', label: 'Details' },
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
