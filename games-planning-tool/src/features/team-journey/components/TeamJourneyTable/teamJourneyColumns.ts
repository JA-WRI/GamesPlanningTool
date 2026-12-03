// AI contribution: 0%
import { ColumnDefinition } from '@/components/commons/Grid';
import { TeamJourneyRow } from './types';

export const staffColumns: ColumnDefinition<TeamJourneyRow>[] = [
  { field: 'firstName', label: 'First Name' },
  { field: 'lastName', label: 'Last Name' },
  { field: 'gender', 
    label: 'Gender', 
    type: 'select', 
    options: [
      {label:'F', value:'F'}, 
      {label:'M', value:'M'},
    ]
  },
  { field: 'gamesRole', label: 'Games Role' },
  { field: 'roleDisciplineDetails', label: 'Role/Discipline Details' },
  { field: 'rank', label: 'Rank' },
  { field: 'fundedBy', label: 'Funded by' },
  { field: 'outfittingBag', label: 'Outfitting Bag' },
  { field: 'gamesArrival', label: 'Game Arrival', type: 'date' },
  { field: 'gamesDeparture', label: 'Game Departure', type: 'date' },
  { field: 'requestRoomNotes', label: 'Request Room Notes' },
  { field: 'clothing', label: 'Clothing' },
];

export const athleteColumns: ColumnDefinition<TeamJourneyRow>[] = [
  { field: 'firstName', label: 'First Name' },
  { field: 'lastName', label: 'Last Name' },
  { field: 'gender', 
    label: 'Gender', 
    type: 'select', 
    options: [
      {label:'F', value:'F'}, 
      {label:'M', value:'M'},
    ]
  },
  { field: 'eventsDiscipline', label: 'Events/Discipline' },
  { field: 'details', label: 'Details' },
  { field: 'medal', label: 'Medal' },
  { field: 'fundedBy', label: 'Funded by' },
  { field: 'outfittingBag', label: 'Outfitting Bag' },
  { field: 'gamesArrival', label: 'Games Arrival', type: 'date' },
  { field: 'gamesDeparture', label: 'Games Departure', type: 'date' },
  { field: 'requestRoomNotes', label: 'Request Room Notes' },
  { field: 'clothing', label: 'Clothing' },
];