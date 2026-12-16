// AI contribution: less than 50%
import type { TeamJourneyRow } from './types';

function normalizeSearchText(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function filterTeamJourneyRows(
  rows: TeamJourneyRow[],
  searchQuery: string,
): TeamJourneyRow[] {
  const query = normalizeSearchText(searchQuery);

  if (!query) return rows;

  return rows.filter((row) => {
    const firstName = normalizeSearchText(String(row.firstName ?? ''));
    const lastName = normalizeSearchText(String(row.lastName ?? ''));

    return firstName.includes(query) || lastName.includes(query);
  });
}
