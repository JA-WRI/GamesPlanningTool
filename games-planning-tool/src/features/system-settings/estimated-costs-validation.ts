// Above 50% AI generated
import type { EstimatedCostInput } from '@/lib/types';

export function isPositiveInt(value: number) {
  return Number.isInteger(value) && value > 0 && value <= 2147483647;
}

export function isValidAmount(amount: number) {
  const cents = Math.round(amount * 100);
  return isPositiveInt(cents) && cents / 100 === amount;
}

function isValidCost(row: EstimatedCostInput) {
  if (!row || typeof row.amountCad !== 'number') return false;
  return (
    typeof row.name === 'string' &&
    row.name.trim() !== '' &&
    typeof row.unitOfMeasure === 'string' &&
    row.unitOfMeasure.trim() !== '' &&
    isValidAmount(row.amountCad) &&
    (row.notes == null || typeof row.notes === 'string')
  );
}

export function validEstimatedCosts(rows: EstimatedCostInput[]) {
  if (!Array.isArray(rows)) return false;
  const ids = new Set<number>();
  for (const row of rows) {
    if (!isValidCost(row)) return false;
    if (row.id === undefined) continue;
    if (!isPositiveInt(row.id) || ids.has(row.id)) return false;
    ids.add(row.id);
  }
  return true;
}
