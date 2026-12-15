// AI contribution: less than 50%
import type { TeamJourneyRow } from './types';

export function filterTeamJourneyRows(
  rows: TeamJourneyRow[],
  searchQuery: string,
): TeamJourneyRow[] {
  const query = searchQuery.trim().toLowerCase();

  if (!query) return rows;

  return rows.filter((row) => {
    const firstName = String(row.firstName ?? '').toLowerCase();
    const lastName = String(row.lastName ?? '').toLowerCase();

    return firstName.includes(query) || lastName.includes(query);
  });
}
