// AI contribution: 50% or more AI-generated

// biggest number a Postgres int column can hold
export const MAX_DB_INT = 2_147_483_647;

// any uuid shape, like the ids Postgres makes
export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

// '12' -> 12, anything that is not a real game id -> null
export function toGameId(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const id = Number(value);
  return id >= 1 && id <= MAX_DB_INT ? id : null;
}

// url ids -> db ids, null for the fake ids from mock-data ('game_id_1', 'nso_1')
export function toDbIds(
  gameId: string,
  nsoId: string,
): { gameId: number; nsoId: string } | null {
  const dbGameId = toGameId(gameId);
  if (dbGameId === null || !isUuid(nsoId)) return null;
  return { gameId: dbGameId, nsoId };
}
