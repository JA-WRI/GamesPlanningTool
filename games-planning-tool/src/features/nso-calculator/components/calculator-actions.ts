// 50% AI generated
'use server';

import { saveTravelers } from '../action';
import type { CalculatorRow } from './CalculatorContent';
import { dbTravelerToRow } from '../lib/canonicalMapping';

export async function saveTravelerItems(
  nsoId: string,
  gameId: string,
  calculatorId: number,
  rows: CalculatorRow[],
) {
  if (calculatorId !== 1) throw new Error('Unknown calculator');
  return (await saveTravelers(Number(gameId), nsoId, rows)).map(
    dbTravelerToRow,
  );
}
