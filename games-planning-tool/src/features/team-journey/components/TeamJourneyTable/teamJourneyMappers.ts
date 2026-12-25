// AI contribution: more than 50% AI-generated
import type { TeamJourneyMembers } from '@/server/queries/teamjourneyDb';
import type { TeamJourneyRow } from './types';
import { toDayString } from '@/lib/dates';

const formatDate = (date: Date | null): string =>
  date ? toDayString(date) : '';

export function mapTeamJourneyMembers(
  members: TeamJourneyMembers,
): TeamJourneyRow[] {
  const staffRows: TeamJourneyRow[] = members.staff.map((row) => ({
    id: row.id,
    clientId: row.id,
    memberType: 'staff',
    firstName: row.member.firstName,
    lastName: row.member.lastName,
    gender: row.member.gender,
    gamesRole: row.gamesRole ?? '',
    rank: row.rank ?? '',
    fundedBy: row.fundedBy ?? '',
    outfittingBag: row.outfittingBag ?? '',
    gamesArrival: formatDate(row.gameArrival),
    gamesDeparture: formatDate(row.gameDeparture),
    requestRoomNotes: row.requestRoomNotes ?? '',
    clothing: row.clothing ?? '',
    disciplineDetails: row.member.discipline ?? '',
  }));

  const athleteRows: TeamJourneyRow[] = members.athletes.map((row) => ({
    id: row.id,
    clientId: row.id,
    memberType: 'athlete',
    firstName: row.member.firstName,
    lastName: row.member.lastName,
    gender: row.member.gender,
    eventsDiscipline: row.event ?? '',
    disciplineDetails: row.member.discipline ?? '',
    medal: row.medal ?? '',
    fundedBy: row.fundedBy ?? '',
    outfittingBag: row.outfittingBag ?? '',
    gamesArrival: formatDate(row.gameArrival),
    gamesDeparture: formatDate(row.gameDeparture),
    requestRoomNotes: row.requestRoomNotes ?? '',
    clothing: row.clothing ?? '',
  }));

  return [...staffRows, ...athleteRows];
}
