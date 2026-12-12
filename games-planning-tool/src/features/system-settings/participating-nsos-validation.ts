// No Substantial AI Contribution
import type { NewNso } from './participating-nsos-types';

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidGameId(gameId: number): boolean {
  return Number.isSafeInteger(gameId) && gameId > 0 && gameId <= 2147483647;
}

export function isValidNsoId(id: unknown): id is string {
  return typeof id === 'string' && uuid.test(id);
}

export function nsoIdentityKey(nso: NewNso): string {
  return JSON.stringify([
    nso.name.trim().toLowerCase(),
    nso.sport.trim().toLowerCase(),
  ]);
}
